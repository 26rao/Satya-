"""Truth-table tests for SATYA v5 Playground checks (addressing TEST-04, TEST-06, TEST-09, empty corrigenda)."""

from __future__ import annotations

import unittest


def simulate_v5(e1: dict, e2: dict | None, r1_outcome: str = "approve") -> dict:
    e1_ok = bool(e1.get("tender_reference")) and bool(e1.get("submission_deadline")) and bool(e1.get("emd_amount"))
    if e2 is None or e2.get("has_corrigenda") is None or not e2.get("amendment_summary"):
        return {"c1_pass": False, "routed_to": None}

    e2_ok = (e2["has_corrigenda"] > 0) or (e2["has_corrigenda"] == 0)
    ref_valid = (e2.get("amendment_tender_ref") == e1.get("tender_reference")) if e2["has_corrigenda"] > 0 else True
    corr_has_detail = (e2.get("amendment_summary") != "No amendments") if e2["has_corrigenda"] > 0 else True
    needs_review = (e2.get("has_conflict_or_ambiguity", 0) > 0) or (not ref_valid) or (not corr_has_detail)
    missing = e2.get("has_missing_evidence", 0)

    c1_pass = e1_ok and e2_ok and ref_valid and corr_has_detail and (not needs_review) and (missing == 0)
    routed = None
    if r1_outcome != "reject":
        if e2_ok and (not needs_review) and (missing == 0):
            routed = "r2_resolved"
        elif e2_ok and needs_review:
            routed = "r3_review"
        elif missing == 1:
            routed = "r4_incomplete"
    return {"c1_pass": c1_pass, "routed_to": routed, "needs_review": needs_review}


class TestWorkflowV5TruthTable(unittest.TestCase):
    def test_test04_additional_documents_captured(self) -> None:
        e1 = {"tender_reference": "DHIC/2026/MED-12", "submission_deadline": "28/12/2026", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "DHIC/2026/MED-12", "revised_required_documents": "ISO 13485, CPCB", "has_conflict_or_ambiguity": 0, "has_missing_evidence": 0, "amendment_summary": "Added ISO 13485 and CPCB"}
        self.assertEqual(simulate_v5(e1, e2)["routed_to"], "r2_resolved")

    def test_test06_technical_eligibility_captured(self) -> None:
        e1 = {"tender_reference": "DHIC/2026/MED-19", "submission_deadline": "28/12/2026", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "DHIC/2026/MED-19", "revised_technical_eligibility": "WHO-PQS Pre-qualified", "has_conflict_or_ambiguity": 0, "has_missing_evidence": 0, "amendment_summary": "Technical eligibility revised to WHO-PQS"}
        self.assertEqual(simulate_v5(e1, e2)["routed_to"], "r2_resolved")

    def test_test09_ambiguous_date_flagged_review(self) -> None:
        e1 = {"tender_reference": "DHIC/2026/MED-25", "submission_deadline": "28/12/2026", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "DHIC/2026/MED-25", "revised_submission_deadline": None, "has_conflict_or_ambiguity": 1, "has_missing_evidence": 0, "amendment_summary": "Postponed to second week of January 2027"}
        self.assertEqual(simulate_v5(e1, e2)["routed_to"], "r3_review")

    def test_empty_corrigendum_scan_flagged_review(self) -> None:
        e1 = {"tender_reference": "X/1", "submission_deadline": "28/12/2026", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "X/1", "has_conflict_or_ambiguity": 0, "has_missing_evidence": 0, "amendment_summary": "No amendments"}
        self.assertEqual(simulate_v5(e1, e2)["routed_to"], "r3_review")

    def test_failed_extraction_blocked(self) -> None:
        e1 = {"tender_reference": "X/1", "submission_deadline": "28/12/2026", "emd_amount": 50000}
        self.assertNotEqual(simulate_v5(e1, None)["routed_to"], "r2_resolved")


if __name__ == "__main__":
    unittest.main()
