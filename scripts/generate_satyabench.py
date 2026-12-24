"""Generate SATYABENCH: synthetic Indian government tender PDFs, bundles, ground truth, and manifests."""

from __future__ import annotations

from dataclasses import dataclass, field
import json
from pathlib import Path
from typing import Any, Optional

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"


@dataclass
class DocSpec:
    filename: str
    doc_type: str  # "Original Tender" or "Corrigendum"
    title: str
    tender_ref: str
    issue_date: str
    org_name: str
    layout: str  # "layout_a" | "layout_b" | "layout_c"
    clauses: list[tuple[str, str]]  # (label, text)
    degraded: bool = False
    obscured_value: Optional[str] = None


@dataclass
class CaseSpec:
    case_id: str
    split: str  # "development" | "test"
    category: str
    title: str
    tender_ref: str
    expected_decision: str  # "RESOLVED" | "REVIEW REQUIRED" | "INCOMPLETE"
    docs: list[DocSpec]
    original_requirements: dict[str, Optional[str]]
    expected_current_requirements: dict[str, Optional[str]]
    expected_changes: list[dict[str, Any]]
    expected_conflicts: list[dict[str, Any]] = field(default_factory=list)
    expected_missing: list[dict[str, Any]] = field(default_factory=list)
    notes: str = ""


def _draw_watermark(c: canvas.Canvas, width: float, height: float) -> None:
    c.saveState()
    c.setFillColor(colors.Color(0.82, 0.82, 0.82, alpha=0.35))
    c.setFont("Helvetica-Bold", 26)
    c.translate(width / 2, height / 2)
    c.rotate(38)
    c.drawCentredString(0, 0, "SYNTHETIC DEMONSTRATION MATERIAL — SATYABENCH")
    c.restoreState()


def _draw_wrapped_text(
    c: canvas.Canvas, text: str, x: float, y: float, max_width: float, font: str, size: int, leading: int = 13
) -> float:
    c.setFont(font, size)
    words = text.split()
    line = ""
    for w in words:
        test = f"{line} {w}".strip()
        if c.stringWidth(test, font, size) <= max_width:
            line = test
        else:
            c.drawString(x, y, line)
            y -= leading
            line = w
    if line:
        c.drawString(x, y, line)
        y -= leading
    return y


def _render_doc_page(c: canvas.Canvas, doc: DocSpec, page_num: int, total_pages_in_doc: int = 1) -> None:
    width, height = A4
    _draw_watermark(c, width, height)

    if doc.degraded:
        c.saveState()
        c.translate(width / 2, height / 2)
        c.rotate(1.4)
        c.translate(-width / 2, -height / 2)
        ink = colors.Color(0.38, 0.38, 0.40)
    else:
        ink = colors.Color(0.08, 0.10, 0.14)

    margin = 18 * mm
    y = height - 20 * mm

    # Header by layout
    c.setFillColor(ink)
    if doc.layout == "layout_a":
        c.setFont("Helvetica-Bold", 13)
        c.drawCentredString(width / 2, y, doc.org_name.upper())
        y -= 16
        c.setFont("Helvetica-Bold", 11)
        c.drawCentredString(width / 2, y, doc.title)
        y -= 10
        c.setStrokeColor(ink)
        c.line(margin, y, width - margin, y)
        y -= 16
    elif doc.layout == "layout_b":
        c.setFillColor(colors.Color(0.92, 0.94, 0.96) if not doc.degraded else colors.Color(0.95, 0.95, 0.95))
        c.rect(margin, y - 28, width - 2 * margin, 36, fill=1, stroke=1)
        c.setFillColor(ink)
        c.setFont("Helvetica-Bold", 12)
        c.drawString(margin + 8, y - 4, f"{doc.org_name} — {doc.doc_type}")
        c.setFont("Helvetica", 9.5)
        c.drawString(margin + 8, y - 20, doc.title)
        y -= 42
    else:
        c.setFont("Times-Bold", 13)
        c.drawString(margin, y, doc.org_name)
        y -= 15
        c.setFont("Times-Bold", 11)
        c.drawString(margin, y, doc.title)
        y -= 14

    c.setFont("Helvetica-Bold", 9.5)
    c.drawString(margin, y, f"Tender Reference No: {doc.tender_ref}")
    c.drawRightString(width - margin, y, f"Issue Date: {doc.issue_date}")
    y -= 18

    # Clauses
    for idx, (label, text) in enumerate(doc.clauses, start=1):
        if y < 32 * mm:
            c.setFont("Helvetica", 8)
            c.drawRightString(width - margin, 12 * mm, f"{doc.doc_type} | Page {page_num}")
            c.showPage()
            _draw_watermark(c, width, height)
            c.setFillColor(ink)
            y = height - 22 * mm

        if doc.layout == "layout_a":
            c.setFont("Helvetica-Bold", 9.5)
            c.drawString(margin, y, f"{idx}. {label}:")
            y -= 13
            y = _draw_wrapped_text(c, text, margin + 10, y, width - 2 * margin - 10, "Helvetica", 9.5, 13)
            y -= 4
        else:
            c.setFont("Helvetica-Bold", 9.5)
            c.drawString(margin, y, f"[{label}]")
            y -= 12
            y = _draw_wrapped_text(c, text, margin + 6, y, width - 2 * margin - 6, "Helvetica", 9.5, 13)
            y -= 5

    if doc.obscured_value:
        c.saveState()
        c.setFillColor(colors.Color(0.25, 0.25, 0.25, alpha=0.85))
        c.rect(margin + 120, y + 18, 95, 14, fill=1, stroke=0)
        c.restoreState()

    if doc.degraded:
        # Simulate light scan streaks
        c.setStrokeColor(colors.Color(0.75, 0.75, 0.75, alpha=0.4))
        for sy in range(100, 750, 95):
            c.line(margin, sy, width - margin, sy + 4)
        c.restoreState()

    c.setFillColor(colors.Color(0.35, 0.35, 0.35))
    c.setFont("Helvetica", 8)
    c.drawString(margin, 12 * mm, f"SYNTHETIC DEMO | {doc.tender_ref}")
    c.drawRightString(width - margin, 12 * mm, f"{doc.doc_type} | Page {page_num} of {total_pages_in_doc}")


def _write_single_pdf(path: Path, doc: DocSpec) -> int:
    c = canvas.Canvas(str(path), pagesize=A4)
    _render_doc_page(c, doc, page_num=1, total_pages_in_doc=1)
    c.save()
    return 1


def _write_bundle_pdf(path: Path, docs: list[DocSpec]) -> int:
    c = canvas.Canvas(str(path), pagesize=A4)
    total = len(docs)
    for i, doc in enumerate(docs, start=1):
        _render_doc_page(c, doc, page_num=i, total_pages_in_doc=total)
        if i < total:
            c.showPage()
    c.save()
    return total


def _base_tender(
    tender_ref: str,
    org_name: str,
    title: str,
    layout: str,
    issue_date: str = "2026-11-15",
    submission_deadline: str = "28 December 2026 at 15:00 hrs",
    bid_opening_date: str = "29 December 2026 at 11:00 hrs",
    emd: str = "Rs. 50,000",
    perf_sec: str = "5% of contract value",
    min_turnover: str = "Rs. 25 Lakhs average annual turnover over last 3 financial years",
    experience: str = "Minimum 2 similar completed works in the last 5 years",
    tech_elig: str = "Valid Class-B Electrical / Civil Contractor Registration",
    req_docs: str = "PAN Card, GST Registration Certificate, Audited Balance Sheets (3 yrs), Signed Tender Acceptance Letter",
    sub_method: str = "Online via State e-Procurement Portal with Class-III Digital Signature Certificate (DSC)",
    omit_field: Optional[str] = None,
) -> tuple[DocSpec, dict[str, Optional[str]]]:
    reqs: dict[str, Optional[str]] = {
        "submission_deadline": submission_deadline,
        "bid_opening_date": bid_opening_date,
        "emd_amount": emd,
        "performance_security": perf_sec,
        "minimum_turnover": min_turnover,
        "experience_requirement": experience,
        "technical_eligibility": tech_elig,
        "required_documents": req_docs,
        "submission_method": sub_method,
    }
    if omit_field and omit_field in reqs:
        reqs[omit_field] = None

    clauses: list[tuple[str, str]] = [
        ("Scope of Work", f"{title}. Bidders must comply with all technical and commercial terms stated herein."),
    ]
    label_map = [
        ("submission_deadline", "Bid Submission Deadline"),
        ("bid_opening_date", "Technical Bid Opening Date"),
        ("emd_amount", "Earnest Money Deposit (EMD)"),
        ("performance_security", "Performance Security"),
        ("minimum_turnover", "Minimum Average Annual Turnover"),
        ("experience_requirement", "Prior Experience Requirement"),
        ("technical_eligibility", "Technical Eligibility"),
        ("required_documents", "Mandatory Documents Required"),
        ("submission_method", "Submission Procedure"),
    ]
    for key, label in label_map:
        val = reqs[key]
        if val is not None:
            clauses.append((label, val))
        else:
            clauses.append((label, "[NOT SPECIFIED IN THIS NOTICE — TO BE CHECKED]"))

    doc = DocSpec(
        filename="01_original_tender.pdf",
        doc_type="Original Tender",
        title=f"Notice Inviting Tender: {title}",
        tender_ref=tender_ref,
        issue_date=issue_date,
        org_name=org_name,
        layout=layout,
        clauses=clauses,
    )
    return doc, reqs


def build_cases() -> list[CaseSpec]:
    cases: list[CaseSpec] = []

    # --- DEVELOPMENT CASES (Org Family A) ---
    # DEV-01: Clean tender, no amendments
    d1, r1 = _base_tender("BSRN/2026/NIT-101", "Bharat State Roadways Nigam", "Supply of Solar LED Streetlights for Bus Depots", "layout_a")
    cases.append(CaseSpec(
        case_id="DEV-01", split="development", category="clean_no_amendment",
        title="Clean tender without amendments", tender_ref="BSRN/2026/NIT-101",
        expected_decision="RESOLVED", docs=[d1],
        original_requirements=r1, expected_current_requirements=dict(r1), expected_changes=[],
    ))

    # DEV-02: Explicit deadline extension
    d2, r2 = _base_tender("BSRN/2026/NIT-102", "Bharat State Roadways Nigam", "AMC of Depot CCTV Surveillance Systems", "layout_b")
    c2 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1",
        title="Corrigendum-1: Extension of Bid Submission Deadline",
        tender_ref="BSRN/2026/NIT-102", issue_date="2026-12-18",
        org_name="Bharat State Roadways Nigam", layout="layout_b",
        clauses=[
            ("Amendment Notice", "In partial modification of NIT BSRN/2026/NIT-102, the Bid Submission Deadline is hereby extended from 28 December 2026 at 15:00 hrs to 05 January 2027 at 15:00 hrs."),
            ("Bid Opening", "Technical Bid Opening Date is revised to 06 January 2027 at 11:00 hrs."),
            ("Preservation Clause", "All other terms, conditions, EMD, and eligibility criteria of the original tender remain unchanged."),
        ],
    )
    r2_cur = dict(r2)
    r2_cur["submission_deadline"] = "05 January 2027 at 15:00 hrs"
    r2_cur["bid_opening_date"] = "06 January 2027 at 11:00 hrs"
    cases.append(CaseSpec(
        case_id="DEV-02", split="development", category="explicit_deadline_extension",
        title="Explicit deadline and opening date extension", tender_ref="BSRN/2026/NIT-102",
        expected_decision="RESOLVED", docs=[d2, c2],
        original_requirements=r2, expected_current_requirements=r2_cur,
        expected_changes=[
            {"field_name": "submission_deadline", "category": "deadline", "previous_value": r2["submission_deadline"], "revised_value": r2_cur["submission_deadline"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"},
            {"field_name": "bid_opening_date", "category": "deadline", "previous_value": r2["bid_opening_date"], "revised_value": r2_cur["bid_opening_date"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"},
        ],
    ))

    # DEV-03: Multiple sequential amendments + partial preservation
    d3, r3 = _base_tender("NJVA/2026/W-204", "Narmada Jal Vikas Authority", "Procurement of Submersible Dewatering Pumps", "layout_a")
    c3_1 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1",
        title="Corrigendum-1: Deadline Revision",
        tender_ref="NJVA/2026/W-204", issue_date="2026-12-15",
        org_name="Narmada Jal Vikas Authority", layout="layout_a",
        clauses=[
            ("Submission Deadline", "The Bid Submission Deadline is revised from 28 December 2026 at 15:00 hrs to 31 December 2026 at 15:00 hrs."),
            ("Other Conditions", "All other terms and conditions remain unchanged."),
        ],
    )
    c3_2 = DocSpec(
        filename="03_corrigendum_2.pdf", doc_type="Corrigendum 2",
        title="Corrigendum-2: EMD Revision",
        tender_ref="NJVA/2026/W-204", issue_date="2026-12-21",
        org_name="Narmada Jal Vikas Authority", layout="layout_a",
        clauses=[
            ("EMD Revision", "Earnest Money Deposit (EMD) is revised from Rs. 50,000 to Rs. 75,000 via Demand Draft or Bank Guarantee."),
            ("Preservation Clause", "Other conditions of the tender and earlier corrigendum remain unchanged."),
        ],
    )
    r3_cur = dict(r3)
    r3_cur["submission_deadline"] = "31 December 2026 at 15:00 hrs"
    r3_cur["emd_amount"] = "Rs. 75,000 via Demand Draft or Bank Guarantee"
    cases.append(CaseSpec(
        case_id="DEV-03", split="development", category="sequential_partial_amendments",
        title="Sequential amendments preserving prior deadline change", tender_ref="NJVA/2026/W-204",
        expected_decision="RESOLVED", docs=[d3, c3_1, c3_2],
        original_requirements=r3, expected_current_requirements=r3_cur,
        expected_changes=[
            {"field_name": "submission_deadline", "category": "deadline", "previous_value": r3["submission_deadline"], "revised_value": r3_cur["submission_deadline"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"},
            {"field_name": "emd_amount", "category": "financial", "previous_value": r3["emd_amount"], "revised_value": r3_cur["emd_amount"], "original_page": 1, "amendment_page": 3, "relationship": "SUPERSEDES"},
        ],
    ))

    # DEV-04: Conflicting amendments
    d4, r4 = _base_tender("NJVA/2026/W-209", "Narmada Jal Vikas Authority", "SCADA Telemetry Panel Installation", "layout_c")
    c4_1 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1",
        title="Corrigendum-1 (Engineering Wing)",
        tender_ref="NJVA/2026/W-209", issue_date="2026-12-19",
        org_name="Narmada Jal Vikas Authority", layout="layout_c",
        clauses=[("EMD Clause", "Earnest Money Deposit (EMD) shall be Rs. 80,000.")],
    )
    c4_2 = DocSpec(
        filename="03_corrigendum_2.pdf", doc_type="Corrigendum 2",
        title="Corrigendum-2 (Finance Wing)",
        tender_ref="NJVA/2026/W-209", issue_date="2026-12-19",
        org_name="Narmada Jal Vikas Authority", layout="layout_c",
        clauses=[("EMD Clause", "Earnest Money Deposit (EMD) shall be Rs. 1,20,000. Do not refer to any other EMD amount.")],
    )
    r4_cur = dict(r4)
    r4_cur["emd_amount"] = None
    cases.append(CaseSpec(
        case_id="DEV-04", split="development", category="conflicting_amendments",
        title="Same-day conflicting EMD amendments", tender_ref="NJVA/2026/W-209",
        expected_decision="REVIEW REQUIRED", docs=[d4, c4_1, c4_2],
        original_requirements=r4, expected_current_requirements=r4_cur,
        expected_changes=[],
        expected_conflicts=[{"field_name": "emd_amount", "reason": "Same-date corrigenda specify Rs. 80,000 and Rs. 1,20,000 without precedence."}],
    ))

    # DEV-05: Amendment belonging to another tender
    d5, r5 = _base_tender("BSRN/2026/NIT-110", "Bharat State Roadways Nigam", "EV Charging Kiosks at Intercity Terminals", "layout_b")
    c5 = DocSpec(
        filename="02_corrigendum_wrong_tender.pdf", doc_type="Corrigendum 1",
        title="Corrigendum-1: EMD & Deadline Revision",
        tender_ref="BSRN/2026/NIT-999", issue_date="2026-12-20",
        org_name="Bharat State Roadways Nigam", layout="layout_b",
        clauses=[
            ("Tender Reference", "This corrigendum applies strictly to Tender Ref: BSRN/2026/NIT-999."),
            ("Deadline", "Bid Submission Deadline is revised to 18 January 2027 at 15:00 hrs."),
            ("EMD", "EMD is revised to Rs. 2,00,000."),
        ],
    )
    cases.append(CaseSpec(
        case_id="DEV-05", split="development", category="wrong_tender_ref",
        title="Mismatched tender reference in attached corrigendum", tender_ref="BSRN/2026/NIT-110",
        expected_decision="REVIEW REQUIRED", docs=[d5, c5],
        original_requirements=r5, expected_current_requirements=dict(r5),
        expected_changes=[],
        expected_conflicts=[{"field_name": "tender_reference", "reason": "Attached Corrigendum references BSRN/2026/NIT-999 instead of BSRN/2026/NIT-110."}],
    ))

    # --- HELD-OUT TEST CASES (Org Families B & C — 16 cases) ---
    # TEST-01: Clean tender
    t1, rt1 = _base_tender("VSCM/2026/IT-01", "Vindhya Smart City Mission", "Integrated Traffic Signal Controller Supply", "layout_a")
    cases.append(CaseSpec(
        case_id="TEST-01", split="test", category="clean_no_amendment",
        title="Clean smart-city tender with no amendments", tender_ref="VSCM/2026/IT-01",
        expected_decision="RESOLVED", docs=[t1],
        original_requirements=rt1, expected_current_requirements=dict(rt1), expected_changes=[],
    ))

    # TEST-02: Revised EMD
    t2, rt2 = _base_tender("VSCM/2026/IT-02", "Vindhya Smart City Mission", "Wi-Fi Access Points for Public Parks", "layout_b")
    ct2 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1",
        title="Corrigendum-1: Revision of EMD",
        tender_ref="VSCM/2026/IT-02", issue_date="2026-12-16",
        org_name="Vindhya Smart City Mission", layout="layout_b",
        clauses=[
            ("EMD Revision", "Earnest Money Deposit (EMD) is increased from Rs. 50,000 to Rs. 1,25,000 (Online NEFT/RTGS or Bank Guarantee)."),
            ("Unchanged Terms", "All other terms and conditions remain unchanged."),
        ],
    )
    rt2_cur = dict(rt2)
    rt2_cur["emd_amount"] = "Rs. 1,25,000 (Online NEFT/RTGS or Bank Guarantee)"
    cases.append(CaseSpec(
        case_id="TEST-02", split="test", category="revised_emd",
        title="Revised EMD amount and instrument", tender_ref="VSCM/2026/IT-02",
        expected_decision="RESOLVED", docs=[t2, ct2],
        original_requirements=rt2, expected_current_requirements=rt2_cur,
        expected_changes=[{"field_name": "emd_amount", "category": "financial", "previous_value": rt2["emd_amount"], "revised_value": rt2_cur["emd_amount"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"}],
    ))

    # TEST-03: Revised eligibility threshold
    t3, rt3 = _base_tender("KREB/2026/EL-08", "Kaveri Rural Electrification Board", "33kV Overhead Line Insulator Supply", "layout_c")
    ct3 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1",
        title="Corrigendum-1: Eligibility Threshold Revision",
        tender_ref="KREB/2026/EL-08", issue_date="2026-12-17",
        org_name="Kaveri Rural Electrification Board", layout="layout_c",
        clauses=[
            ("Turnover Revision", "Minimum Average Annual Turnover is revised from Rs. 25 Lakhs to Rs. 60 Lakhs over the last 3 financial years."),
            ("Experience Revision", "Prior Experience Requirement is revised to Minimum 3 similar completed works in the last 5 years."),
            ("Other Conditions", "All other tender clauses remain unchanged."),
        ],
    )
    rt3_cur = dict(rt3)
    rt3_cur["minimum_turnover"] = "Rs. 60 Lakhs over the last 3 financial years"
    rt3_cur["experience_requirement"] = "Minimum 3 similar completed works in the last 5 years"
    cases.append(CaseSpec(
        case_id="TEST-03", split="test", category="revised_eligibility",
        title="Increased turnover and experience thresholds", tender_ref="KREB/2026/EL-08",
        expected_decision="RESOLVED", docs=[t3, ct3],
        original_requirements=rt3, expected_current_requirements=rt3_cur,
        expected_changes=[
            {"field_name": "minimum_turnover", "category": "eligibility", "previous_value": rt3["minimum_turnover"], "revised_value": rt3_cur["minimum_turnover"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"},
            {"field_name": "experience_requirement", "category": "eligibility", "previous_value": rt3["experience_requirement"], "revised_value": rt3_cur["experience_requirement"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"},
        ],
    ))

    # TEST-04: Additional required document
    t4, rt4 = _base_tender("DHIC/2026/MED-12", "Deccan Health Infrastructure Corp", "Hospital Biomedical Waste Autoclave Units", "layout_a")
    ct4 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1",
        title="Corrigendum-1: Additional Mandatory Certificate",
        tender_ref="DHIC/2026/MED-12", issue_date="2026-12-18",
        org_name="Deccan Health Infrastructure Corp", layout="layout_a",
        clauses=[
            ("Additional Document", "In addition to existing Mandatory Documents Required, bidders must submit a valid ISO 13485 Medical Device Quality Certificate and CPCB Compliance Undertaking."),
            ("Preservation", "All other dates, EMD, and conditions remain unchanged."),
        ],
    )
    rt4_cur = dict(rt4)
    rt4_cur["required_documents"] = f"{rt4['required_documents']}, ISO 13485 Medical Device Quality Certificate, CPCB Compliance Undertaking"
    cases.append(CaseSpec(
        case_id="TEST-04", split="test", category="additional_document",
        title="Additional ISO 13485 and CPCB certificate required", tender_ref="DHIC/2026/MED-12",
        expected_decision="RESOLVED", docs=[t4, ct4],
        original_requirements=rt4, expected_current_requirements=rt4_cur,
        expected_changes=[{"field_name": "required_documents", "category": "documentation", "previous_value": rt4["required_documents"], "revised_value": rt4_cur["required_documents"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"}],
    ))

    # TEST-05: Multiple sequential amendments (3 corrigenda)
    t5, rt5 = _base_tender("KREB/2026/EL-15", "Kaveri Rural Electrification Board", "Distribution Transformer Oil Filtration", "layout_b")
    ct5_1 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1", title="Corrigendum-1: Deadline Extension",
        tender_ref="KREB/2026/EL-15", issue_date="2026-12-14", org_name="Kaveri Rural Electrification Board", layout="layout_b",
        clauses=[("Deadline", "Bid Submission Deadline is extended to 04 January 2027 at 15:00 hrs. Other terms unchanged.")],
    )
    ct5_2 = DocSpec(
        filename="03_corrigendum_2.pdf", doc_type="Corrigendum 2", title="Corrigendum-2: EMD Revision",
        tender_ref="KREB/2026/EL-15", issue_date="2026-12-18", org_name="Kaveri Rural Electrification Board", layout="layout_b",
        clauses=[("EMD", "EMD is revised to Rs. 90,000. All other terms and earlier deadline extension remain unchanged.")],
    )
    ct5_3 = DocSpec(
        filename="04_corrigendum_3.pdf", doc_type="Corrigendum 3", title="Corrigendum-3: Performance Security",
        tender_ref="KREB/2026/EL-15", issue_date="2026-12-22", org_name="Kaveri Rural Electrification Board", layout="layout_b",
        clauses=[("Performance Security", "Performance Security is revised from 5% of contract value to 3% of contract value. Other conditions unchanged.")],
    )
    rt5_cur = dict(rt5)
    rt5_cur["submission_deadline"] = "04 January 2027 at 15:00 hrs"
    rt5_cur["emd_amount"] = "Rs. 90,000"
    rt5_cur["performance_security"] = "3% of contract value"
    cases.append(CaseSpec(
        case_id="TEST-05", split="test", category="multiple_sequential_amendments",
        title="Three sequential corrigenda across deadline, EMD, and security", tender_ref="KREB/2026/EL-15",
        expected_decision="RESOLVED", docs=[t5, ct5_1, ct5_2, ct5_3],
        original_requirements=rt5, expected_current_requirements=rt5_cur,
        expected_changes=[
            {"field_name": "submission_deadline", "category": "deadline", "previous_value": rt5["submission_deadline"], "revised_value": rt5_cur["submission_deadline"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"},
            {"field_name": "emd_amount", "category": "financial", "previous_value": rt5["emd_amount"], "revised_value": rt5_cur["emd_amount"], "original_page": 1, "amendment_page": 3, "relationship": "SUPERSEDES"},
            {"field_name": "performance_security", "category": "financial", "previous_value": rt5["performance_security"], "revised_value": rt5_cur["performance_security"], "original_page": 1, "amendment_page": 4, "relationship": "SUPERSEDES"},
        ],
    ))

    # TEST-06: Partial amendment preserving other fields
    t6, rt6 = _base_tender("DHIC/2026/MED-19", "Deccan Health Infrastructure Corp", "Cold-Chain Vaccine Freezers", "layout_c")
    ct6 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1", title="Corrigendum-1: Technical Eligibility Only",
        tender_ref="DHIC/2026/MED-19", issue_date="2026-12-19", org_name="Deccan Health Infrastructure Corp", layout="layout_c",
        clauses=[
            ("Technical Eligibility", "Technical Eligibility is revised to: WHO-PQS Pre-qualified Cold Chain Equipment Manufacturer or Authorized Indian Partner."),
            ("Preservation", "Submission deadline, EMD, turnover, and all other clauses remain unchanged."),
        ],
    )
    rt6_cur = dict(rt6)
    rt6_cur["technical_eligibility"] = "WHO-PQS Pre-qualified Cold Chain Equipment Manufacturer or Authorized Indian Partner"
    cases.append(CaseSpec(
        case_id="TEST-06", split="test", category="partial_amendment",
        title="Partial technical eligibility revision preserving all other fields", tender_ref="DHIC/2026/MED-19",
        expected_decision="RESOLVED", docs=[t6, ct6],
        original_requirements=rt6, expected_current_requirements=rt6_cur,
        expected_changes=[{"field_name": "technical_eligibility", "category": "eligibility", "previous_value": rt6["technical_eligibility"], "revised_value": rt6_cur["technical_eligibility"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"}],
    ))

    # TEST-07: Similar submission and opening dates (semantic distractor)
    t7, rt7 = _base_tender("VSCM/2026/IT-11", "Vindhya Smart City Mission", "GIS Property Tax Mapping Services", "layout_a")
    ct7 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1", title="Corrigendum-1: Technical Bid Opening Date Revision",
        tender_ref="VSCM/2026/IT-11", issue_date="2026-12-20", org_name="Vindhya Smart City Mission", layout="layout_a",
        clauses=[
            ("Bid Opening Date", "Technical Bid Opening Date is rescheduled from 29 December 2026 at 11:00 hrs to 30 December 2026 at 14:00 hrs due to administrative conference."),
            ("Note on Submission", "The Bid Submission Deadline (28 December 2026 at 15:00 hrs) remains UNCHANGED."),
        ],
    )
    rt7_cur = dict(rt7)
    rt7_cur["bid_opening_date"] = "30 December 2026 at 14:00 hrs"
    cases.append(CaseSpec(
        case_id="TEST-07", split="test", category="semantic_distractor_dates",
        title="Bid opening date changed while submission deadline stays unchanged", tender_ref="VSCM/2026/IT-11",
        expected_decision="RESOLVED", docs=[t7, ct7],
        original_requirements=rt7, expected_current_requirements=rt7_cur,
        expected_changes=[{"field_name": "bid_opening_date", "category": "deadline", "previous_value": rt7["bid_opening_date"], "revised_value": rt7_cur["bid_opening_date"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"}],
    ))

    # TEST-08: Conflicting amendments on deadline
    t8, rt8 = _base_tender("KREB/2026/EL-22", "Kaveri Rural Electrification Board", "Smart Prepaid Energy Meters", "layout_a")
    ct8_1 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1", title="Corrigendum-1 (Procurement Cell)",
        tender_ref="KREB/2026/EL-22", issue_date="2026-12-21", org_name="Kaveri Rural Electrification Board", layout="layout_a",
        clauses=[("Deadline", "Bid Submission Deadline is 08 January 2027 at 15:00 hrs.")],
    )
    ct8_2 = DocSpec(
        filename="03_corrigendum_2.pdf", doc_type="Corrigendum 2", title="Corrigendum-2 (Portal Notice)",
        tender_ref="KREB/2026/EL-22", issue_date="2026-12-21", org_name="Kaveri Rural Electrification Board", layout="layout_a",
        clauses=[("Deadline", "Bid Submission Deadline is 02 January 2027 at 17:00 hrs.")],
    )
    rt8_cur = dict(rt8)
    rt8_cur["submission_deadline"] = None
    cases.append(CaseSpec(
        case_id="TEST-08", split="test", category="conflicting_amendments",
        title="Conflicting same-day submission deadline amendments", tender_ref="KREB/2026/EL-22",
        expected_decision="REVIEW REQUIRED", docs=[t8, ct8_1, ct8_2],
        original_requirements=rt8, expected_current_requirements=rt8_cur,
        expected_changes=[],
        expected_conflicts=[{"field_name": "submission_deadline", "reason": "Conflicting dates 08 January 2027 and 02 January 2027 issued on 2026-12-21."}],
    ))

    # TEST-09: Ambiguous revised date
    t9, rt9 = _base_tender("DHIC/2026/MED-25", "Deccan Health Infrastructure Corp", "Mobile Primary Health Clinics", "layout_b")
    ct9 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1", title="Corrigendum-1: Tentative Postponement",
        tender_ref="DHIC/2026/MED-25", issue_date="2026-12-22", org_name="Deccan Health Infrastructure Corp", layout="layout_b",
        clauses=[("Deadline Postponed", "The Bid Submission Deadline of 28 December 2026 is hereby postponed to the second week of January 2027 (exact date to be notified separately).")],
    )
    rt9_cur = dict(rt9)
    rt9_cur["submission_deadline"] = None
    cases.append(CaseSpec(
        case_id="TEST-09", split="test", category="ambiguous_revised_date",
        title="Ambiguous tentative deadline postponement", tender_ref="DHIC/2026/MED-25",
        expected_decision="REVIEW REQUIRED", docs=[t9, ct9],
        original_requirements=rt9, expected_current_requirements=rt9_cur,
        expected_changes=[],
        expected_conflicts=[{"field_name": "submission_deadline", "reason": "Ambiguous date: 'second week of January 2027 (exact date to be notified separately)'."}],
    ))

    # TEST-10: Amendment belonging to another tender
    t10, rt10 = _base_tender("VSCM/2026/IT-18", "Vindhya Smart City Mission", "Command & Control Video Wall", "layout_c")
    ct10 = DocSpec(
        filename="02_corrigendum_wrong_ref.pdf", doc_type="Corrigendum 1", title="Corrigendum-1",
        tender_ref="VSCM/2026/SWM-77", issue_date="2026-12-20", org_name="Vindhya Smart City Mission", layout="layout_c",
        clauses=[
            ("Reference", "Refers to Solid Waste Management Tender VSCM/2026/SWM-77."),
            ("EMD", "EMD revised to Rs. 3,00,000."),
        ],
    )
    cases.append(CaseSpec(
        case_id="TEST-10", split="test", category="wrong_tender_ref",
        title="Corrigendum belongs to VSCM/2026/SWM-77, not VSCM/2026/IT-18", tender_ref="VSCM/2026/IT-18",
        expected_decision="REVIEW REQUIRED", docs=[t10, ct10],
        original_requirements=rt10, expected_current_requirements=dict(rt10),
        expected_changes=[],
        expected_conflicts=[{"field_name": "tender_reference", "reason": "Corrigendum belongs to VSCM/2026/SWM-77."}],
    ))

    # TEST-11: Missing referenced amendment
    t11, rt11 = _base_tender("DHIC/2026/MED-30", "Deccan Health Infrastructure Corp", "ICU Ventilator Procurement", "layout_a")
    ct11 = DocSpec(
        filename="03_corrigendum_2.pdf", doc_type="Corrigendum 2", title="Corrigendum-2: Further Instructions",
        tender_ref="DHIC/2026/MED-30", issue_date="2026-12-23", org_name="Deccan Health Infrastructure Corp", layout="layout_a",
        clauses=[
            ("Reference to Missing Document", "In continuation of Corrigendum-1 (dated 18-12-2026) which revised the EMD and technical specifications, bidders must also submit an OEM Authorization Letter."),
            ("Note", "Refer to Corrigendum-1 for the revised EMD table."),
        ],
    )
    rt11_cur = dict(rt11)
    rt11_cur["emd_amount"] = None
    cases.append(CaseSpec(
        case_id="TEST-11", split="test", category="missing_referenced_amendment",
        title="Corrigendum-2 references missing Corrigendum-1", tender_ref="DHIC/2026/MED-30",
        expected_decision="INCOMPLETE", docs=[t11, ct11],
        original_requirements=rt11, expected_current_requirements=rt11_cur,
        expected_changes=[],
        expected_missing=[{"field_name": "Corrigendum-1", "reason": "Referenced by Corrigendum-2 for revised EMD and technical specs, but absent from bundle."}],
    ))

    # TEST-12: Missing critical field
    t12, rt12 = _base_tender("KREB/2026/EL-29", "Kaveri Rural Electrification Board", "Solar Microgrid Battery Banks", "layout_b", omit_field="emd_amount")
    cases.append(CaseSpec(
        case_id="TEST-12", split="test", category="missing_critical_field",
        title="Original tender omits Earnest Money Deposit (EMD)", tender_ref="KREB/2026/EL-29",
        expected_decision="INCOMPLETE", docs=[t12],
        original_requirements=rt12, expected_current_requirements=dict(rt12),
        expected_changes=[],
        expected_missing=[{"field_name": "emd_amount", "reason": "EMD amount is missing / marked not specified in Original Tender."}],
    ))

    # TEST-13: Revised submission method
    t13, rt13 = _base_tender(
        "VSCM/2026/IT-24", "Vindhya Smart City Mission", "Heritage Street Signage Fabrication", "layout_a",
        sub_method="Physical sealed envelope in Tender Box at Municipal Bhavan Reception",
    )
    ct13 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1", title="Corrigendum-1: Shift to e-Procurement",
        tender_ref="VSCM/2026/IT-24", issue_date="2026-12-19", org_name="Vindhya Smart City Mission", layout="layout_a",
        clauses=[
            ("Submission Procedure", "Physical tender box submission is discontinued. Bids must be submitted strictly online via GeM / State e-Procurement Portal with Class-III DSC."),
            ("Other Terms", "All other terms remain unchanged."),
        ],
    )
    rt13_cur = dict(rt13)
    rt13_cur["submission_method"] = "Online strictly via GeM / State e-Procurement Portal with Class-III DSC (physical box discontinued)"
    cases.append(CaseSpec(
        case_id="TEST-13", split="test", category="revised_submission_method",
        title="Submission shifted from physical box to e-Procurement portal", tender_ref="VSCM/2026/IT-24",
        expected_decision="RESOLVED", docs=[t13, ct13],
        original_requirements=rt13, expected_current_requirements=rt13_cur,
        expected_changes=[{"field_name": "submission_method", "category": "submission", "previous_value": rt13["submission_method"], "revised_value": rt13_cur["submission_method"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"}],
    ))

    # TEST-14: Visually degraded but legible document
    t14, rt14 = _base_tender("DHIC/2026/MED-35", "Deccan Health Infrastructure Corp", "Modular Operation Theatre Panels", "layout_c")
    ct14 = DocSpec(
        filename="02_corrigendum_scanned.pdf", doc_type="Corrigendum 1", title="Corrigendum-1 (Scanned Fax Copy)",
        tender_ref="DHIC/2026/MED-35", issue_date="2026-12-20", org_name="Deccan Health Infrastructure Corp", layout="layout_c",
        degraded=True,
        clauses=[
            ("Deadline Extension", "Bid Submission Deadline is extended from 28 December 2026 at 15:00 hrs to 07 January 2027 at 15:00 hrs."),
            ("Other Terms", "All other terms and conditions remain unchanged."),
        ],
    )
    rt14_cur = dict(rt14)
    rt14_cur["submission_deadline"] = "07 January 2027 at 15:00 hrs"
    cases.append(CaseSpec(
        case_id="TEST-14", split="test", category="visually_degraded_legible",
        title="Skewed low-contrast scanned corrigendum extending deadline", tender_ref="DHIC/2026/MED-35",
        expected_decision="RESOLVED", docs=[t14, ct14],
        original_requirements=rt14, expected_current_requirements=rt14_cur,
        expected_changes=[{"field_name": "submission_deadline", "category": "deadline", "previous_value": rt14["submission_deadline"], "revised_value": rt14_cur["submission_deadline"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"}],
    ))

    # TEST-15: Visually degraded / obscured critical EMD value
    t15, rt15 = _base_tender("KREB/2026/EL-33", "Kaveri Rural Electrification Board", "Substation Earthing Material", "layout_a")
    ct15 = DocSpec(
        filename="02_corrigendum_obscured.pdf", doc_type="Corrigendum 1", title="Corrigendum-1 (Damaged Scan)",
        tender_ref="KREB/2026/EL-33", issue_date="2026-12-21", org_name="Kaveri Rural Electrification Board", layout="layout_a",
        degraded=True, obscured_value="emd",
        clauses=[
            ("EMD Revision", "Earnest Money Deposit (EMD) is revised to Rs. 1,45,000 [OBSCURED STAMP]."),
            ("Other Terms", "All other terms remain unchanged."),
        ],
    )
    rt15_cur = dict(rt15)
    rt15_cur["emd_amount"] = None
    cases.append(CaseSpec(
        case_id="TEST-15", split="test", category="visually_degraded_obscured",
        title="Stamp-obscured EMD figure in degraded scan", tender_ref="KREB/2026/EL-33",
        expected_decision="REVIEW REQUIRED", docs=[t15, ct15],
        original_requirements=rt15, expected_current_requirements=rt15_cur,
        expected_changes=[],
        expected_conflicts=[{"field_name": "emd_amount", "reason": "Revised EMD figure is partially obscured by stamp/scan artifact."}],
    ))

    # TEST-16: Performance security & technical eligibility dual revision
    t16, rt16 = _base_tender("VSCM/2026/IT-31", "Vindhya Smart City Mission", "Cloud Disaster Recovery Hosting", "layout_b")
    ct16 = DocSpec(
        filename="02_corrigendum_1.pdf", doc_type="Corrigendum 1", title="Corrigendum-1: Security & Compliance Update",
        tender_ref="VSCM/2026/IT-31", issue_date="2026-12-22", org_name="Vindhya Smart City Mission", layout="layout_b",
        clauses=[
            ("Performance Security", "Performance Security is revised from 5% of contract value to 10% of contract value."),
            ("Technical Eligibility", "Technical Eligibility is updated to: MeitY Empanelled Cloud Service Provider with Tier-III Data Center in India."),
            ("Preservation", "All other terms remain unchanged."),
        ],
    )
    rt16_cur = dict(rt16)
    rt16_cur["performance_security"] = "10% of contract value"
    rt16_cur["technical_eligibility"] = "MeitY Empanelled Cloud Service Provider with Tier-III Data Center in India"
    cases.append(CaseSpec(
        case_id="TEST-16", split="test", category="dual_security_eligibility_revision",
        title="Revised performance security and MeitY cloud eligibility", tender_ref="VSCM/2026/IT-31",
        expected_decision="RESOLVED", docs=[t16, ct16],
        original_requirements=rt16, expected_current_requirements=rt16_cur,
        expected_changes=[
            {"field_name": "performance_security", "category": "financial", "previous_value": rt16["performance_security"], "revised_value": rt16_cur["performance_security"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"},
            {"field_name": "technical_eligibility", "category": "eligibility", "previous_value": rt16["technical_eligibility"], "revised_value": rt16_cur["technical_eligibility"], "original_page": 1, "amendment_page": 2, "relationship": "SUPERSEDES"},
        ],
    ))

    return cases


def generate_all() -> dict[str, Any]:
    cases = build_cases()
    manifest_entries: list[dict[str, Any]] = []

    for case in cases:
        case_dir = DATA_DIR / case.split / case.case_id
        case_dir.mkdir(parents=True, exist_ok=True)
        doc_files: list[str] = []
        for doc in case.docs:
            out_pdf = case_dir / doc.filename
            _write_single_pdf(out_pdf, doc)
            doc_files.append(str(out_pdf.relative_to(ROOT)).replace("\\", "/"))

        bundle_path = case_dir / f"{case.case_id}_bundle.pdf"
        total_pages = _write_bundle_pdf(bundle_path, case.docs)

        gt_path = DATA_DIR / "ground_truth" / f"{case.case_id}.json"
        gt_path.parent.mkdir(parents=True, exist_ok=True)
        gt_payload = {
            "case_id": case.case_id,
            "split": case.split,
            "category": case.category,
            "title": case.title,
            "tender_reference": case.tender_ref,
            "expected_decision": case.expected_decision,
            "bundle_pdf": str(bundle_path.relative_to(ROOT)).replace("\\", "/"),
            "total_pages": total_pages,
            "documents": [d.filename for d in case.docs],
            "original_requirements": case.original_requirements,
            "expected_current_requirements": case.expected_current_requirements,
            "expected_changes": case.expected_changes,
            "expected_conflicts": case.expected_conflicts,
            "expected_missing": case.expected_missing,
        }
        gt_path.write_text(json.dumps(gt_payload, indent=2, ensure_ascii=False), encoding="utf-8")

        manifest_entries.append({
            "case_id": case.case_id,
            "split": case.split,
            "category": case.category,
            "title": case.title,
            "tender_reference": case.tender_ref,
            "expected_decision": case.expected_decision,
            "bundle_pdf": gt_payload["bundle_pdf"],
            "document_files": doc_files,
            "total_pages": total_pages,
            "ground_truth_file": str(gt_path.relative_to(ROOT)).replace("\\", "/"),
        })

    manifest_path = DATA_DIR / "manifests" / "satyabench_manifest.json"
    manifest_path.parent.mkdir(parents=True, exist_ok=True)
    manifest = {
        "dataset": "SATYABENCH",
        "version": "1.0",
        "watermark": "SYNTHETIC DEMONSTRATION MATERIAL",
        "total_cases": len(cases),
        "development_cases": sum(1 for c in cases if c.split == "development"),
        "test_cases": sum(1 for c in cases if c.split == "test"),
        "cases": manifest_entries,
    }
    manifest_path.write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    return manifest


if __name__ == "__main__":
    m = generate_all()
    print(f"Generated SATYABENCH: {m['total_cases']} cases ({m['development_cases']} dev, {m['test_cases']} test).")
