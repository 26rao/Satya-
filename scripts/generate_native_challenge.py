"""Generate 7 diverse enhanced challenge cases (TEST-10-V2..TEST-16-V2) under data/native_challenge/."""

from __future__ import annotations

import json
from pathlib import Path
import sys

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate_satyabench import DocSpec, _base_tender, _draw_watermark, _draw_wrapped_text  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "data" / "native_challenge"
GT_DIR = OUT_DIR / "ground_truth"


def _render_custom_page(c: canvas.Canvas, doc: DocSpec, page_num: int, total_pages: int, table_rows: list[tuple[str, str]] | None = None) -> None:
    width, height = A4
    _draw_watermark(c, width, height)
    if doc.degraded:
        c.saveState()
        c.translate(width / 2, height / 2)
        c.rotate(1.6)
        c.translate(-width / 2, -height / 2)
        ink = colors.Color(0.36, 0.36, 0.38)
    else:
        ink = colors.Color(0.08, 0.10, 0.14)

    margin = 18 * mm
    y = height - 20 * mm
    c.setFillColor(ink)
    c.setFont("Helvetica-Bold" if doc.layout != "layout_c" else "Times-Bold", 12.5)
    c.drawString(margin, y, f"{doc.org_name} | {doc.doc_type}")
    y -= 15
    c.setFont("Helvetica-Bold", 10.5)
    c.drawString(margin, y, doc.title)
    y -= 14
    c.setFont("Helvetica", 9.5)
    c.drawString(margin, y, f"Tender Ref: {doc.tender_ref}")
    c.drawRightString(width - margin, y, f"Date: {doc.issue_date}")
    y -= 10
    c.setStrokeColor(ink)
    c.line(margin, y, width - margin, y)
    y -= 16

    for label, text in doc.clauses:
        c.setFont("Helvetica-Bold", 9.5)
        c.drawString(margin, y, f"{label}:")
        y -= 12
        y = _draw_wrapped_text(c, text, margin + 8, y, width - 2 * margin - 8, "Helvetica", 9.5, 13)
        y -= 4

    if table_rows:
        y -= 6
        c.setFont("Helvetica-Bold", 9)
        c.rect(margin, y - 14, width - 2 * margin, 16, stroke=1, fill=0)
        c.drawString(margin + 6, y - 10, "Requirement / Lot")
        c.drawString(margin + 170, y - 10, "Stated Value")
        y -= 14
        c.setFont("Helvetica", 9)
        for k, v in table_rows:
            c.rect(margin, y - 16, width - 2 * margin, 16, stroke=1, fill=0)
            c.drawString(margin + 6, y - 12, k[:32])
            c.drawString(margin + 170, y - 12, v[:55])
            y -= 16

    if doc.degraded:
        c.restoreState()

    c.setFillColor(colors.Color(0.35, 0.35, 0.35))
    c.setFont("Helvetica", 8)
    c.drawString(margin, 12 * mm, f"SYNTHETIC DEMO | {doc.tender_ref}")
    c.drawRightString(width - margin, 12 * mm, f"Page {page_num} of {total_pages}")


def _write_bundle(path: Path, docs: list[tuple[DocSpec, list[tuple[str, str]] | None]]) -> int:
    c = canvas.Canvas(str(path), pagesize=A4)
    total = len(docs)
    for i, (doc, tbl) in enumerate(docs, start=1):
        _render_custom_page(c, doc, i, total, tbl)
        if i < total:
            c.showPage()
    c.save()
    return total


def build_cases() -> list[dict]:
    cases: list[dict] = []

    # TEST-10-V2: Conditional MSME EMD exemption
    d10, r10 = _base_tender(
        "BRTC/2026/FERRY-104", "Brahmaputra River Transport Corp", "River Ferry Jetty Maintenance", "layout_b",
        submission_deadline="30 December 2026 at 16:00 hrs", bid_opening_date="31 December 2026 at 11:30 hrs",
        emd="Rs. 1,20,000", min_turnover="Rs. 45 Lakhs", experience="Minimum 3 river-vessel maintenance works",
        req_docs="PAN, GST, Udyam Registration (if MSE), Class-I Marine License", sub_method="GeM Portal only",
    )
    c10 = DocSpec("02_corr.pdf", "Corrigendum 1", "Corrigendum-1: Conditional MSE EMD Exemption", "BRTC/2026/FERRY-104", "2026-12-19", "Brahmaputra River Transport Corp", "layout_b", [
        ("EMD Exemption", "EMD of Rs. 1,20,000 is exempted ONLY for Micro & Small Enterprises (MSEs) submitting a valid Udyam Registration Certificate; non-MSE bidders must pay Rs. 1,20,000."),
    ])
    r10_cur = dict(r10)
    r10_cur["emd_amount"] = "Rs. 0 (Exempted for valid Udyam MSEs); Rs. 1,20,000 for non-MSEs"
    cases.append({
        "case_id": "TEST-10-V2", "category": "conditional_msme_emd_exemption", "expected_decision": "RESOLVED",
        "v4_support": "Supported (verify e2 does not flag conditional exemption as conflict)",
        "docs": [(d10, None), (c10, [("Bidder Category", "Applicable EMD"), ("Valid Udyam MSE", "Rs. 0 (Exempt)"), ("Non-MSE Bidder", "Rs. 1,20,000")])],
        "orig": r10, "curr": r10_cur,
        "changes": [{"field_name": "emd_amount", "category": "financial", "previous_value": r10["emd_amount"], "revised_value": r10_cur["emd_amount"], "original_page": 1, "amendment_page": 2}],
        "conflicts": [], "missing": [],
    })

    # TEST-11-V2: Contradictory financial amount in words and numbers
    d11, r11 = _base_tender(
        "SREA/2026/SOLAR-211", "Satpura Renewable Energy Agency", "Rooftop Solar Micro-Inverters", "layout_a",
        submission_deadline="29 December 2026 at 15:00 hrs", bid_opening_date="30 December 2026 at 12:00 hrs",
        emd="Rs. 40,000", min_turnover="Rs. 30 Lakhs",
    )
    c11 = DocSpec("02_corr.pdf", "Corrigendum 1", "Corrigendum-1: EMD Revision", "SREA/2026/SOLAR-211", "2026-12-20", "Satpura Renewable Energy Agency", "layout_a", [
        ("EMD Clause", "Earnest Money Deposit (EMD) is revised to Rs. 85,000 (Rupees Ninety-Five Thousand Only) via NEFT."),
    ])
    r11_cur = dict(r11); r11_cur["emd_amount"] = None
    cases.append({
        "case_id": "TEST-11-V2", "category": "words_vs_numbers_conflict", "expected_decision": "REVIEW REQUIRED",
        "v4_support": "Partial (relies on e2.has_conflict_or_ambiguity=1 detecting Rs. 85,000 vs Ninety-Five Thousand)",
        "docs": [(d11, None), (c11, None)],
        "orig": r11, "curr": r11_cur, "changes": [],
        "conflicts": [{"field_name": "emd_amount", "reason": "Numeric Rs. 85,000 contradicts words 'Rupees Ninety-Five Thousand Only'."}], "missing": [],
    })

    # TEST-12-V2: Explicit cancellation of an earlier corrigendum
    d12, r12 = _base_tender(
        "KFIL/2026/ICE-309", "Konkan Fisheries Infrastructure Ltd", "Cold Storage Compressor Plant", "layout_c",
        submission_deadline="30 December 2026 at 16:00 hrs", bid_opening_date="31 December 2026 at 11:00 hrs",
        emd="Rs. 65,000", min_turnover="Rs. 55 Lakhs",
    )
    c12_1 = DocSpec("02_c1.pdf", "Corrigendum 1", "Corrigendum-1: Extension & EMD Hike", "KFIL/2026/ICE-309", "2026-12-18", "Konkan Fisheries Infrastructure Ltd", "layout_c", [
        ("Deadline", "Submission deadline extended to 14 January 2027 at 16:00 hrs."),
        ("EMD", "EMD revised to Rs. 1,10,000."),
    ])
    c12_2 = DocSpec("03_c2.pdf", "Corrigendum 2", "Corrigendum-2: Cancellation of Corrigendum-1", "KFIL/2026/ICE-309", "2026-12-22", "Konkan Fisheries Infrastructure Ltd", "layout_c", [
        ("Cancellation Notice", "Corrigendum-1 dated 18-12-2026 is hereby CANCELLED in full. Original NIT deadline (30 December 2026 at 16:00 hrs) and original EMD (Rs. 65,000) stand restored."),
    ])
    cases.append({
        "case_id": "TEST-12-V2", "category": "corrigendum_cancellation", "expected_decision": "RESOLVED",
        "v4_support": "Supported (e2 extracts restored Page 1 values; c1 resolves to RESOLVED)",
        "docs": [(d12, None), (c12_1, None), (c12_2, None)],
        "orig": r12, "curr": dict(r12), "changes": [], "conflicts": [], "missing": [],
    })

    # TEST-13-V2: Time-only submission deadline amendment
    d13, r13 = _base_tender(
        "GAWN/2026/SILO-412", "Godavari Agro Warehousing Nigam", "Grain Silo Automation", "layout_b",
        submission_deadline="30 December 2026 at 14:00 hrs", bid_opening_date="31 December 2026 at 11:00 hrs",
        emd="Rs. 90,000", min_turnover="Rs. 80 Lakhs",
    )
    c13 = DocSpec("02_corr.pdf", "Corrigendum 1", "Corrigendum-1: Closing Time Adjustment", "GAWN/2026/SILO-412", "2026-12-21", "Godavari Agro Warehousing Nigam", "layout_b", [
        ("Closing Time", "Bid closing time on 30 December 2026 shall be 17:30 hrs instead of 14:00 hrs. All other dates and EMD remain unchanged."),
    ])
    r13_cur = dict(r13); r13_cur["submission_deadline"] = "30 December 2026 at 17:30 hrs"
    cases.append({
        "case_id": "TEST-13-V2", "category": "time_only_deadline_amendment", "expected_decision": "RESOLVED",
        "v4_support": "Supported (date stays 30/12/2026; time updated to 17:30 hrs in summary)",
        "docs": [(d13, None), (c13, None)],
        "orig": r13, "curr": r13_cur,
        "changes": [{"field_name": "submission_deadline", "category": "deadline", "previous_value": r13["submission_deadline"], "revised_value": r13_cur["submission_deadline"], "original_page": 1, "amendment_page": 2}],
        "conflicts": [], "missing": [],
    })

    # TEST-14-V2: Different requirements for different tender lots
    d14, r14 = _base_tender(
        "MCHA/2026/HWY-518", "Malabar Coastal Highways Authority", "Highway Guardrail Supply (Lot-A & Lot-B)", "layout_a",
        submission_deadline="04 January 2027 at 15:00 hrs", bid_opening_date="05 January 2027 at 11:00 hrs",
        emd="Rs. 70,000", min_turnover="Rs. 50 Lakhs",
    )
    c14 = DocSpec("02_corr.pdf", "Corrigendum 1", "Corrigendum-1: Lot-Wise EMD Schedule", "MCHA/2026/HWY-518", "2026-12-22", "Malabar Coastal Highways Authority", "layout_a", [
        ("Lot-Wise EMD", "EMD is split by lot: Lot-A (North Zone) requires Rs. 45,000; Lot-B (South Zone) requires Rs. 1,35,000."),
    ])
    r14_cur = dict(r14); r14_cur["emd_amount"] = None
    cases.append({
        "case_id": "TEST-14-V2", "category": "lot_specific_requirements", "expected_decision": "REVIEW REQUIRED",
        "v4_support": "Unsupported as multi-lot scalar in v4 (must flag ambiguity/review rather than picking one lot)",
        "docs": [(d14, None), (c14, [("Lot-A (North Zone)", "EMD Rs. 45,000"), ("Lot-B (South Zone)", "EMD Rs. 1,35,000")])],
        "orig": r14, "curr": r14_cur, "changes": [],
        "conflicts": [{"field_name": "emd_amount", "reason": "Lot-specific EMDs (Rs. 45,000 vs Rs. 1,35,000) require lot-level human selection."}], "missing": [],
    })

    # TEST-15-V2: Revised submission deadline AFTER bid opening date
    d15, r15 = _base_tender(
        "AMEB/2026/DRILL-605", "Aravalli Mineral Exploration Board", "Core Drilling Rig Hiring", "layout_c",
        submission_deadline="30 December 2026 at 15:00 hrs", bid_opening_date="02 January 2027 at 11:00 hrs",
        emd="Rs. 85,000", min_turnover="Rs. 60 Lakhs",
    )
    c15 = DocSpec("02_corr.pdf", "Corrigendum 1", "Corrigendum-1: Deadline Extension Only", "AMEB/2026/DRILL-605", "2026-12-23", "Aravalli Mineral Exploration Board", "layout_c", [
        ("Deadline Extended", "Bid Submission Deadline is extended to 08 January 2027 at 15:00 hrs. Bid Opening Date (02 January 2027) is not modified."),
    ])
    r15_cur = dict(r15); r15_cur["submission_deadline"] = None
    cases.append({
        "case_id": "TEST-15-V2", "category": "deadline_after_opening_temporal_error", "expected_decision": "REVIEW REQUIRED",
        "v4_support": "Unsupported deterministically in v4 c1 (no date-order check; relies on e2.has_conflict_or_ambiguity=1)",
        "docs": [(d15, None), (c15, None)],
        "orig": r15, "curr": r15_cur, "changes": [],
        "conflicts": [{"field_name": "submission_deadline", "reason": "Revised submission deadline (08 Jan 2027) falls after unchanged bid opening date (02 Jan 2027)."}], "missing": [],
    })

    # TEST-16-V2: Multiple simultaneous changes in a scanned, unfamiliar document layout
    d16, r16 = _base_tender(
        "CWGC/2026/PIPE-721", "Chambal Water Grid Corporation", "DI Pipeline Laying Works", "layout_b",
        submission_deadline="29 December 2026 at 15:00 hrs", bid_opening_date="30 December 2026 at 11:00 hrs",
        emd="Rs. 55,000", min_turnover="Rs. 40 Lakhs",
    )
    c16 = DocSpec("02_scan_tbl.pdf", "Corrigendum 1 (Scanned)", "Consolidated Amendment Schedule", "CWGC/2026/PIPE-721", "2026-12-24", "Chambal Water Grid Corporation", "layout_b", [
        ("Schedule Notice", "The following fields stand modified as tabulated below; all other clauses remain unchanged."),
    ], degraded=True)
    r16_cur = dict(r16)
    r16_cur["submission_deadline"] = "11 January 2027 at 15:00 hrs"
    r16_cur["emd_amount"] = "Rs. 95,000"
    r16_cur["minimum_turnover"] = "Rs. 75 Lakhs"
    r16_cur["required_documents"] = f"{r16['required_documents']}, NSIC / Udyam Certificate"
    cases.append({
        "case_id": "TEST-16-V2", "category": "multi_change_scanned_table", "expected_decision": "RESOLVED",
        "v4_support": "Supported (v4 captures deadline & EMD; turnover/docs captured in summary)",
        "docs": [(d16, None), (c16, [
            ("Bid Submission Deadline", "11 January 2027 at 15:00 hrs"),
            ("Earnest Money Deposit (EMD)", "Rs. 95,000"),
            ("Minimum Annual Turnover", "Rs. 75 Lakhs"),
            ("Additional Document", "NSIC / Udyam Certificate"),
        ])],
        "orig": r16, "curr": r16_cur,
        "changes": [
            {"field_name": "submission_deadline", "category": "deadline", "previous_value": r16["submission_deadline"], "revised_value": r16_cur["submission_deadline"], "original_page": 1, "amendment_page": 2},
            {"field_name": "emd_amount", "category": "financial", "previous_value": r16["emd_amount"], "revised_value": r16_cur["emd_amount"], "original_page": 1, "amendment_page": 2},
            {"field_name": "minimum_turnover", "category": "eligibility", "previous_value": r16["minimum_turnover"], "revised_value": r16_cur["minimum_turnover"], "original_page": 1, "amendment_page": 2},
            {"field_name": "required_documents", "category": "documentation", "previous_value": r16["required_documents"], "revised_value": r16_cur["required_documents"], "original_page": 1, "amendment_page": 2},
        ],
        "conflicts": [], "missing": [],
    })

    return cases


def main() -> None:
    GT_DIR.mkdir(parents=True, exist_ok=True)
    cases = build_cases()
    manifest_entries = []
    for c in cases:
        cid = c["case_id"]
        cdir = OUT_DIR / cid
        cdir.mkdir(parents=True, exist_ok=True)
        bundle = cdir / f"{cid}_bundle.pdf"
        pages = _write_bundle(bundle, c["docs"])
        size_mb = round(bundle.stat().st_size / (1024 * 1024), 4)
        assert pages <= 8 and size_mb <= 20.0
        gt = {
            "case_id": cid,
            "split": "native_challenge",
            "category": c["category"],
            "tender_reference": c["docs"][0][0].tender_ref,
            "expected_decision": c["expected_decision"],
            "v4_support": c["v4_support"],
            "bundle_pdf": str(bundle.relative_to(ROOT)).replace("\\", "/"),
            "total_pages": pages,
            "size_mb": size_mb,
            "original_requirements": c["orig"],
            "expected_current_requirements": c["curr"],
            "expected_changes": c["changes"],
            "expected_conflicts": c["conflicts"],
            "expected_missing": c["missing"],
        }
        (GT_DIR / f"{cid}.json").write_text(json.dumps(gt, indent=2), encoding="utf-8")
        manifest_entries.append({
            "case_id": cid,
            "bundle_pdf": gt["bundle_pdf"],
            "expected_decision": c["expected_decision"],
            "v4_support": c["v4_support"],
            "total_pages": pages,
            "size_mb": size_mb,
        })
    (OUT_DIR / "manifest.json").write_text(json.dumps({"dataset": "SATYA-Native-Challenge-V2", "cases": manifest_entries}, indent=2), encoding="utf-8")
    print(f"Generated {len(cases)} native_challenge cases.")


if __name__ == "__main__":
    main()
