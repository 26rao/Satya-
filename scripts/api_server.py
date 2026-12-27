"""Lightweight FastAPI backend for SATYA live Patram 1.5 API auditing & Bid Readiness PDF export.

Run:
    uvicorn scripts.api_server:app --host 127.0.0.1 --port 8000
"""

from __future__ import annotations

from collections import defaultdict
import io
import json
import os
from pathlib import Path
import sys
import tempfile
import threading
import time
from typing import Any

from fastapi import FastAPI, File, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

sys.path.insert(0, str(Path(__file__).resolve().parent))
from patram_client import load_dotenv  # noqa: E402
from satya_auditor import audit_pdf  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
MANIFEST_PATH = ROOT / "data" / "manifests" / "satyabench_manifest.json"

app = FastAPI(title="SATYA Patram 1.5 API Bridge", version="1.1.0")
_default_origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
    "http://127.0.0.1:4173",
]
_extra_origins = [o.strip() for o in os.environ.get("ALLOWED_ORIGINS", "").split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_default_origins + _extra_origins,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# Bounded concurrency & per-IP rate limiting (60 req/min)
_INFERENCE_SEMAPHORE = threading.Semaphore(4)
_RATE_LOCK = threading.Lock()
_RATE_BUCKETS: dict[str, list[float]] = defaultdict(list)


def _check_rate_limit(request: Request, limit: int = 60, window: float = 60.0) -> None:
    ip = request.client.host if request.client else "local"
    now = time.time()
    with _RATE_LOCK:
        bucket = [t for t in _RATE_BUCKETS[ip] if now - t < window]
        if len(bucket) >= limit:
            raise HTTPException(status_code=429, detail="Rate limit exceeded. Try again shortly.")
        bucket.append(now)
        _RATE_BUCKETS[ip] = bucket


class ReportRequest(BaseModel):
    case_id: str
    tender_reference: str | None = None
    documents_processed: list[str] = []
    overall_decision: str = "RESOLVED"
    confirmed_effective_requirements: dict[str, Any] = {}
    amendment_register: list[dict[str, Any]] = []
    unresolved_issues: list[dict[str, Any]] = []
    bidder_profile: str = "Not specified"
    checklist: list[dict[str, Any]] = []


@app.get("/api/health")
def health() -> dict:
    load_dotenv()
    configured = bool((os.environ.get("PATRAM_API_KEY") or os.environ.get("API_KEY") or "").strip())
    return {
        "status": "ok",
        "patram_configured": configured,
        "model": os.environ.get("PATRAM_MODEL", "patram1.5-7B"),
    }


@app.post("/api/audit/case/{case_id}")
def audit_case(case_id: str, request: Request, baseline: bool = False) -> dict:
    _check_rate_limit(request)
    if not MANIFEST_PATH.exists():
        raise HTTPException(status_code=404, detail="SATYABENCH manifest not found.")
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    entry = next((c for c in manifest.get("cases", []) if c["case_id"] == case_id), None)
    if not entry:
        raise HTTPException(status_code=404, detail=f"Case {case_id} not found.")
    pdf_path = ROOT / entry["bundle_pdf"]
    if not pdf_path.exists():
        raise HTTPException(status_code=404, detail=f"Bundle PDF missing for {case_id}.")
    with _INFERENCE_SEMAPHORE:
        try:
            return audit_pdf(pdf_path, case_id=case_id, baseline=baseline)
        except Exception:
            raise HTTPException(status_code=502, detail="Upstream Patram inference failed.") from None


@app.post("/api/audit/upload")
async def audit_upload(request: Request, file: UploadFile = File(...), baseline: bool = False) -> dict:
    _check_rate_limit(request)
    safe_name = Path(file.filename or "").name
    if not safe_name.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    data = await file.read()
    if len(data) == 0:
        raise HTTPException(status_code=400, detail="Uploaded PDF is empty.")
    if len(data) > 20 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="PDF exceeds 20 MB limit.")
    if not data.startswith(b"%PDF-"):
        raise HTTPException(status_code=400, detail="Invalid PDF file header.")

    import pypdfium2 as pdfium
    with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as tmp:
        tmp.write(data)
        tmp_path = Path(tmp.name)
    try:
        try:
            doc = pdfium.PdfDocument(str(tmp_path))
            page_count = len(doc)
            doc.close()
        except Exception:
            raise HTTPException(status_code=400, detail="Corrupted or password-protected PDF.") from None
        if page_count == 0 or page_count > 8:
            raise HTTPException(status_code=400, detail=f"PDF must have 1-8 pages (got {page_count}).")
        with _INFERENCE_SEMAPHORE:
            return audit_pdf(tmp_path, case_id=Path(safe_name).stem, baseline=baseline)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=502, detail="Upstream Patram inference failed.") from None
    finally:
        tmp_path.unlink(missing_ok=True)


@app.post("/api/report/pdf")
def generate_bid_readiness_pdf(payload: ReportRequest) -> StreamingResponse:
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    w, h = A4
    margin = 18 * mm
    y = h - 20 * mm

    def line_out(text: str, font: str = "Helvetica", size: int = 9.5, step: int = 13, color=colors.black):
        nonlocal y
        if y < 24 * mm:
            c.showPage()
            y = h - 20 * mm
        c.setFillColor(color)
        c.setFont(font, size)
        c.drawString(margin, y, text[:110])
        y -= step

    line_out("SATYA — BID READINESS AUDIT REPORT", "Helvetica-Bold", 14, 18, colors.HexColor("#0F172A"))
    line_out(f"Case: {payload.case_id} | Tender Ref: {payload.tender_reference or 'N/A'} | Decision: {payload.overall_decision}", "Helvetica-Bold", 10, 15)
    line_out(f"Generated: {time.strftime('%Y-%m-%d %H:%M:%S')} | Bidder Profile: {payload.bidder_profile}", "Helvetica", 9, 14, colors.HexColor("#475569"))
    line_out(f"Documents: {', '.join(payload.documents_processed) or 'Bundled PDF'}", "Helvetica", 9, 16, colors.HexColor("#475569"))

    line_out("1. Confirmed Effective Requirements", "Helvetica-Bold", 11, 15)
    for k, v in payload.confirmed_effective_requirements.items():
        line_out(f"  - {k}: {v if v is not None else 'UNRESOLVED / MISSING'}", "Helvetica", 9, 12)

    y -= 4
    line_out(f"2. Amendment Change Register ({len(payload.amendment_register)})", "Helvetica-Bold", 11, 15)
    if not payload.amendment_register:
        line_out("  - No confirmed amendments.", "Helvetica", 9, 12)
    for ch in payload.amendment_register:
        line_out(f"  - {ch.get('field_name')}: {ch.get('previous_value')} -> {ch.get('revised_value')} (Page {ch.get('amendment_page', '?')})", "Helvetica", 9, 12)

    y -= 4
    line_out(f"3. Unresolved Risks & Conflicts ({len(payload.unresolved_issues)})", "Helvetica-Bold", 11, 15)
    if not payload.unresolved_issues:
        line_out("  - None detected.", "Helvetica", 9, 12)
    for u in payload.unresolved_issues:
        line_out(f"  - {u.get('field_name')}: {u.get('reason')}", "Helvetica", 9, 12)

    y -= 4
    line_out(f"4. Preparation Checklist ({len(payload.checklist)} tasks)", "Helvetica-Bold", 11, 15)
    for t in payload.checklist:
        line_out(f"  - [{str(t.get('status', 'pending')).upper()}] {t.get('title')}", "Helvetica", 9, 12)

    y -= 8
    line_out("LIMITATION: Advisory bid readiness report only. Does not constitute official certification or guaranteed legal eligibility.", "Helvetica-Oblique", 8.5, 12, colors.HexColor("#64748B"))

    c.save()
    buf.seek(0)
    return StreamingResponse(
        buf,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{payload.case_id}_bid_readiness_report.pdf"'},
    )
