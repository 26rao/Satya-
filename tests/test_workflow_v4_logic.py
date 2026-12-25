"""Decision truth-table tests for SATYA v4 Playground checks and direct review routing."""

from __future__ import annotations

import unittest


def simulate_v4(e1: dict, e2: dict | None, r1_outcome: str = "approve") -> dict:
    """Mirror satya-workflow-v4.json c1 checks and r2/r3/r4 when-routing."""
    e1_ok = bool(e1.get("tender_reference")) and bool(e1.get("submission_deadline")) and bool(e1.get("emd_amount"))
    if e2 is None or e2.get("has_corrigenda") is None:
        return {"c1_pass": False, "routed_to": None, "note": "Extraction failed; r2/r3 blocked"}

    e2_ok = (e2["has_corrigenda"] > 0) or (e2["has_corrigenda"] == 0)
    ref_valid = (e2.get("amendment_tender_ref") == e1.get("tender_reference")) if e2["has_corrigenda"] > 0 else True
    needs_review = (e2.get("has_conflict_or_ambiguity", 0) > 0) or (not ref_valid)
    missing = e2.get("has_missing_evidence", 0)

    c1_pass = e1_ok and e2_ok and ref_valid and (not needs_review) and (missing == 0)

    routed = None
    if r1_outcome != "reject":
        if e2_ok and (not needs_review) and (missing == 0):
            routed = "r2_resolved"
        elif e2_ok and needs_review:
            routed = "r3_review"
        elif missing == 1:
            routed = "r4_incomplete"

    return {"c1_pass": c1_pass, "e2_ok": e2_ok, "ref_valid": ref_valid, "needs_review": needs_review, "routed_to": routed}


class TestWorkflowV4TruthTable(unittest.TestCase):
    def test_dev01_clean_tender(self) -> None:
        e1 = {"tender_reference": "BSRN/2026/NIT-101", "submission_deadline": "28/12/2026", "emd_amount": 50000}
        e2 = {"has_corrigenda": 0, "amendment_tender_ref": None, "has_conflict_or_ambiguity": 0, "has_missing_evidence": 0}
        res = simulate_v4(e1, e2)
        self.assertTrue(res["c1_pass"])
        self.assertEqual(res["routed_to"], "r2_resolved")

    def test_dev02_deadline_only(self) -> None:
        e1 = {"tender_reference": "BSRN/2026/NIT-102", "submission_deadline": "28/12/2026", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "BSRN/2026/NIT-102", "revised_emd_amount": None, "has_conflict_or_ambiguity": 0, "has_missing_evidence": 0}
        res = simulate_v4(e1, e2)
        self.assertTrue(res["c1_pass"])
        self.assertEqual(res["routed_to"], "r2_resolved")

    def test_dev03_sequential_amendments(self) -> None:
        e1 = {"tender_reference": "NJVA/2026/W-204", "submission_deadline": "28/12/2026", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "NJVA/2026/W-204", "revised_emd_amount": 75000, "has_conflict_or_ambiguity": 0, "has_missing_evidence": 0}
        res = simulate_v4(e1, e2)
        self.assertTrue(res["c1_pass"])
        self.assertEqual(res["routed_to"], "r2_resolved")

    def test_dev04_conflict(self) -> None:
        e1 = {"tender_reference": "NJVA/2026/W-209", "submission_deadline": "28/12/2026", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "NJVA/2026/W-209", "has_conflict_or_ambiguity": 1, "has_missing_evidence": 0}
        res = simulate_v4(e1, e2)
        self.assertFalse(res["c1_pass"])
        self.assertEqual(res["routed_to"], "r3_review")

    def test_dev05_wrong_ref(self) -> None:
        e1 = {"tender_reference": "BSRN/2026/NIT-110", "submission_deadline": "28/12/2026", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "BSRN/2026/NIT-999", "has_conflict_or_ambiguity": 0, "has_missing_evidence": 0}
        res = simulate_v4(e1, e2)
        self.assertFalse(res["c1_pass"])
        self.assertEqual(res["routed_to"], "r3_review")

    def test_missing_evidence(self) -> None:
        e1 = {"tender_reference": "DHIC/2026/MED-30", "submission_deadline": "28/12/2026", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "DHIC/2026/MED-30", "has_conflict_or_ambiguity": 0, "has_missing_evidence": 1}
        res = simulate_v4(e1, e2)
        self.assertFalse(res["c1_pass"])
        self.assertEqual(res["routed_to"], "r4_incomplete")

    def test_failed_extraction_blocked(self) -> None:
        e1 = {"tender_reference": "BSRN/2026/NIT-101", "submission_deadline": "28/12/2026", "emd_amount": 50000}
        res = simulate_v4(e1, None)
        self.assertFalse(res["c1_pass"])
        self.assertNotEqual(res["routed_to"], "r2_resolved")


if __name__ == "__main__":
    unittest.main()
