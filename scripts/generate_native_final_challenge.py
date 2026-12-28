"""Generate 4 consolidated synthetic challenge bundles (FINAL-01..FINAL-04) under data/native_final_challenge/."""

from __future__ import annotations

import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate_satyabench import DocSpec, _base_tender, _write_bundle_pdf  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "data" / "native_final_challenge"
GT_DIR = OUT_DIR / "ground_truth"


def build_bundles() -> list[dict]:
    bundles = []

    # FINAL-01: Complete Amendment Audit (3 pages, RESOLVED)
    d1, r1 = _base_tender(
        "NGTC/2026/CH-01", "Narmada Grid Transmission Corp", "220kV Substation Protection Panels", "layout_a",
        emd="Rs. 60,000", min_turnover="Rs. 30 Lakhs", sub_method="Physical sealed tender box at Corporate Bhavan",
    )
    c1_1 = DocSpec("02_corr1.pdf", "Corrigendum 1", "Corrigendum-1: Schedule & Financial Revisions", "NGTC/2026/CH-01", "2026-12-16", "Narmada Grid Transmission Corp", "layout_a", [
        ("Submission Deadline", "Bid Submission Deadline is extended from 28 December 2026 at 15:00 hrs to 09 January 2027 at 15:00 hrs."),
        ("Bid Opening Date", "Technical Bid Opening Date is revised to 10 January 2027 at 11:00 hrs."),
        ("EMD Revision", "Earnest Money Deposit (EMD) is revised from Rs. 60,000 to Rs. 95,000."),
        ("Performance Security", "Performance Security is revised from 5% of contract value to 3% of contract value."),
    ])
    c1_2 = DocSpec("03_corr2.pdf", "Corrigendum 2", "Corrigendum-2: Eligibility, Docs & Portal Submission", "NGTC/2026/CH-01", "2026-12-20", "Narmada Grid Transmission Corp", "layout_a", [
        ("Turnover & Experience", "Minimum Average Annual Turnover is revised to Rs. 70 Lakhs; Prior Experience is revised to Minimum 3 similar completed works in the last 5 years."),
        ("Technical Eligibility", "Technical Eligibility is revised to Valid Class-A HV Electrical License."),
        ("Additional Certificate", "In addition to original documents, bidders must submit a valid CEA Safety Clearance Certificate."),
        ("Submission Procedure", "Physical tender box is discontinued; submit strictly online via GeM / State e-Procurement Portal with Class-III DSC."),
    ])
    r1_cur = {
        "submission_deadline": "09 January 2027 at 15:00 hrs",
        "bid_opening_date": "10 January 2027 at 11:00 hrs",
        "emd_amount": "Rs. 95,000",
        "performance_security": "3% of contract value",
        "minimum_turnover": "Rs. 70 Lakhs",
        "experience_requirement": "Minimum 3 similar completed works in the last 5 years",
        "technical_eligibility": "Valid Class-A HV Electrical License",
        "required_documents": f"{r1['required_documents']}, CEA Safety Clearance Certificate",
        "submission_method": "Online strictly via GeM / State e-Procurement Portal with Class-III DSC",
    }
    bundles.append({
        "case_id": "FINAL-01", "title": "Complete Amendment Audit (All 9 Fields)", "expected_decision": "RESOLVED",
        "docs": [d1, c1_1, c1_2], "orig": r1, "curr": r1_cur,
        "changes": [
            {"field_name": "submission_deadline", "previous_value": r1["submission_deadline"], "revised_value": r1_cur["submission_deadline"], "original_page": 1, "amendment_page": 2},
            {"field_name": "bid_opening_date", "previous_value": r1["bid_opening_date"], "revised_value": r1_cur["bid_opening_date"], "original_page": 1, "amendment_page": 2},
            {"field_name": "emd_amount", "previous_value": r1["emd_amount"], "revised_value": r1_cur["emd_amount"], "original_page": 1, "amendment_page": 2},
            {"field_name": "performance_security", "previous_value": r1["performance_security"], "revised_value": r1_cur["performance_security"], "original_page": 1, "amendment_page": 2},
            {"field_name": "minimum_turnover", "previous_value": r1["minimum_turnover"], "revised_value": r1_cur["minimum_turnover"], "original_page": 1, "amendment_page": 3},
            {"field_name": "experience_requirement", "previous_value": r1["experience_requirement"], "revised_value": r1_cur["experience_requirement"], "original_page": 1, "amendment_page": 3},
            {"field_name": "technical_eligibility", "previous_value": r1["technical_eligibility"], "revised_value": r1_cur["technical_eligibility"], "original_page": 1, "amendment_page": 3},
            {"field_name": "required_documents", "previous_value": r1["required_documents"], "revised_value": r1_cur["required_documents"], "original_page": 1, "amendment_page": 3},
            {"field_name": "submission_method", "previous_value": r1["submission_method"], "revised_value": r1_cur["submission_method"], "original_page": 1, "amendment_page": 3},
        ],
        "conflicts": [], "missing": [],
    })

    # FINAL-02: Amendment Time Machine (4 pages, RESOLVED)
    d2, r2 = _base_tender("ERLA/2026/CH-02", "Eastern Rail Logistics Authority", "Automated Wagon Weighbridge", "layout_b")
    c2_1 = DocSpec("02_c1.pdf", "Corrigendum 1", "Corrigendum-1: Deadline Extension", "ERLA/2026/CH-02", "2026-12-15", "Eastern Rail Logistics Authority", "layout_b", [
        ("Deadline", "Bid Submission Deadline is extended from 28 December 2026 at 15:00 hrs to 06 January 2027 at 15:00 hrs. All other terms unchanged."),
    ])
    c2_2 = DocSpec("03_c2.pdf", "Corrigendum 2", "Corrigendum-2: EMD Revision (Partial)", "ERLA/2026/CH-02", "2026-12-19", "Eastern Rail Logistics Authority", "layout_b", [
        ("EMD", "Earnest Money Deposit (EMD) is revised from Rs. 50,000 to Rs. 85,000. Earlier deadline extension and other terms remain unchanged."),
    ])
    c2_3 = DocSpec("04_c3.pdf", "Corrigendum 3", "Corrigendum-3: Bid Opening Only", "ERLA/2026/CH-02", "2026-12-22", "Eastern Rail Logistics Authority", "layout_b", [
        ("Bid Opening", "Technical Bid Opening Date is rescheduled to 07 January 2027 at 11:00 hrs. Submission Deadline (06 January 2027 at 15:00 hrs) remains UNCHANGED."),
    ])
    r2_cur = dict(r2)
    r2_cur["submission_deadline"] = "06 January 2027 at 15:00 hrs"
    r2_cur["emd_amount"] = "Rs. 85,000"
    r2_cur["bid_opening_date"] = "07 January 2027 at 11:00 hrs"
    bundles.append({
        "case_id": "FINAL-02", "title": "Amendment Time Machine (Sequential + Partial + Distractor)", "expected_decision": "RESOLVED",
        "docs": [d2, c2_1, c2_2, c2_3], "orig": r2, "curr": r2_cur,
        "changes": [
            {"field_name": "submission_deadline", "previous_value": r2["submission_deadline"], "revised_value": r2_cur["submission_deadline"], "original_page": 1, "amendment_page": 2},
            {"field_name": "emd_amount", "previous_value": r2["emd_amount"], "revised_value": r2_cur["emd_amount"], "original_page": 1, "amendment_page": 3},
            {"field_name": "bid_opening_date", "previous_value": r2["bid_opening_date"], "revised_value": r2_cur["bid_opening_date"], "original_page": 1, "amendment_page": 4},
        ],
        "conflicts": [], "missing": [],
    })

    # FINAL-03: Conflict Challenge (3 pages, REVIEW REQUIRED)
    d3, r3 = _base_tender("WPDC/2026/CH-03", "Western Port Dredging Corp", "Channel Buoy Telemetry", "layout_c")
    c3_1 = DocSpec("02_c1.pdf", "Corrigendum 1", "Corrigendum-1: EMD & Tentative Postponement", "WPDC/2026/CH-03", "2026-12-20", "Western Port Dredging Corp", "layout_c", [
        ("EMD", "Earnest Money Deposit (EMD) shall be Rs. 75,000."),
        ("Deadline", "Bid Submission Deadline is postponed to the third week of January 2027 (exact date to be notified separately)."),
    ])
    c3_2 = DocSpec("03_c2.pdf", "Corrigendum 2", "Corrigendum-2: Conflicting EMD & Mismatched Ref", "WPDC/2026/OTHER-99", "2026-12-20", "Western Port Dredging Corp", "layout_c", [
        ("Ref", "Applies to Tender Ref: WPDC/2026/OTHER-99."),
        ("EMD", "Earnest Money Deposit (EMD) shall be Rs. 1,15,000."),
    ])
    r3_cur = dict(r3); r3_cur["emd_amount"] = None; r3_cur["submission_deadline"] = None
    bundles.append({
        "case_id": "FINAL-03", "title": "Conflict Challenge (Same-Day Conflict + Ambiguous Date + Wrong Ref)", "expected_decision": "REVIEW REQUIRED",
        "docs": [d3, c3_1, c3_2], "orig": r3, "curr": r3_cur, "changes": [],
        "conflicts": [
            {"field_name": "emd_amount", "reason": "Same-day conflicting EMDs (Rs. 75,000 vs Rs. 1,15,000)"},
            {"field_name": "submission_deadline", "reason": "Ambiguous tentative postponement"},
            {"field_name": "tender_reference", "reason": "Page 3 references WPDC/2026/OTHER-99"},
        ],
        "missing": [],
    })

    # FINAL-04: Missing Evidence Challenge (3 pages, INCOMPLETE)
    d4, r4 = _base_tender("SMPB/2026/CH-04", "Southern MedTech Procurement Board", "Dialysis Water RO Plants", "layout_a", omit_field="emd_amount")
    c4_1 = DocSpec("02_c2.pdf", "Corrigendum 2", "Corrigendum-2: References Missing Corrigendum-1", "SMPB/2026/CH-04", "2026-12-21", "Southern MedTech Procurement Board", "layout_a", [
        ("Missing Reference", "In continuation of Corrigendum-1 (dated 18-12-2026, not attached) which specified the revised EMD schedule, bidders must submit an OEM Authorization Letter."),
    ])
    c4_2 = DocSpec("03_c3_scan.pdf", "Corrigendum 3 (Damaged Scan)", "Corrigendum-3", "SMPB/2026/CH-04", "2026-12-23", "Southern MedTech Procurement Board", "layout_a", [
        ("Performance Security", "Performance Security is revised to [OBSCURED STAMP]."),
    ], degraded=True, obscured_value="perf")
    r4_cur = dict(r4); r4_cur["emd_amount"] = None; r4_cur["performance_security"] = None
    bundles.append({
        "case_id": "FINAL-04", "title": "Missing Evidence Challenge (Omitted EMD + Missing Corrigendum-1 + Obscured Scan)", "expected_decision": "INCOMPLETE",
        "docs": [d4, c4_1, c4_2], "orig": r4, "curr": r4_cur, "changes": [],
        "conflicts": [{"field_name": "performance_security", "reason": "Obscured value on page 3"}],
        "missing": [
            {"field_name": "emd_amount", "reason": "EMD omitted in Original Tender (Page 1)"},
            {"field_name": "Corrigendum-1", "reason": "Referenced on Page 2 but absent from bundle"},
        ],
    })

    return bundles


def main() -> None:
    GT_DIR.mkdir(parents=True, exist_ok=True)
    bundles = build_bundles()
    manifest_entries = []
    for b in bundles:
        cid = b["case_id"]
        cdir = OUT_DIR / cid
        cdir.mkdir(parents=True, exist_ok=True)
        pdf = cdir / f"{cid}_bundle.pdf"
        pages = _write_bundle_pdf(pdf, b["docs"])
        size_mb = round(pdf.stat().st_size / (1024 * 1024), 4)
        assert pages <= 8 and size_mb <= 20.0
        gt = {
            "case_id": cid,
            "split": "native_final_challenge",
            "title": b["title"],
            "tender_reference": b["docs"][0].tender_ref,
            "expected_decision": b["expected_decision"],
            "bundle_pdf": str(pdf.relative_to(ROOT)).replace("\\", "/"),
            "total_pages": pages,
            "size_mb": size_mb,
            "original_requirements": b["orig"],
            "expected_current_requirements": b["curr"],
            "expected_changes": b["changes"],
            "expected_conflicts": b["conflicts"],
            "expected_missing": b["missing"],
        }
        (GT_DIR / f"{cid}.json").write_text(json.dumps(gt, indent=2), encoding="utf-8")
        manifest_entries.append({"case_id": cid, "title": b["title"], "bundle_pdf": gt["bundle_pdf"], "total_pages": pages, "size_mb": size_mb, "expected_decision": b["expected_decision"]})

    (OUT_DIR / "manifest.json").write_text(json.dumps({"dataset": "SATYA-Native-Final-Challenge", "note": "4 supplementary end-to-end bundles; does NOT replace mandatory 15-case test set.", "cases": manifest_entries}, indent=2), encoding="utf-8")
    print(f"Generated {len(bundles)} native_final_challenge bundles.")


if __name__ == "__main__":
    main()
