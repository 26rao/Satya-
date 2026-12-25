"""Decision truth-table tests for SATYA v3 Playground check logic."""

from __future__ import annotations

import unittest


def simulate_c1_v3(e1: dict, e2: dict | None) -> dict:
    """Mirror satya-workflow-v3.json c1 rules deterministically."""
    if e2 is None or e2.get("has_corrigenda") is None:
        e2_ok = False
        ref_valid = False
        effective_emd = e1.get("emd_amount") or 0
        emd_delta_inr = 0
        route = "incomplete"
        return {
            "e2_ok": e2_ok,
            "ref_valid": ref_valid,
            "effective_emd": effective_emd,
            "emd_delta_inr": emd_delta_inr,
            "route": route,
        }

    e2_ok = (e2["has_corrigenda"] > 0) or (e2["has_corrigenda"] == 0)
    ref_valid = (e2.get("amendment_tender_ref") == e1.get("tender_reference")) if e2["has_corrigenda"] > 0 else True

    rev_emd = e2.get("revised_emd_amount") or 0
    orig_emd = e1.get("emd_amount") or 0
    effective_emd = rev_emd if rev_emd > 0 else (orig_emd if orig_emd > 0 else 0)
    emd_delta_inr = (rev_emd - orig_emd) if (rev_emd > 0 and orig_emd > 0) else 0

    if not e2_ok:
        route = "incomplete"
    elif (e2.get("has_missing_evidence") or 0) > 0 or not (effective_emd > 0):
        route = "incomplete"
    elif (e2.get("has_conflict_or_ambiguity") or 0) > 0 or not ref_valid:
        route = "review"
    else:
        route = "resolved"

    return {
        "e2_ok": e2_ok,
        "ref_valid": ref_valid,
        "effective_emd": effective_emd,
        "emd_delta_inr": emd_delta_inr,
        "route": route,
    }


class TestWorkflowV3TruthTable(unittest.TestCase):
    def test_dev01_clean_no_amendment(self) -> None:
        e1 = {"tender_reference": "BSRN/2026/NIT-101", "emd_amount": 50000}
        e2 = {"has_corrigenda": 0, "amendment_tender_ref": None, "revised_emd_amount": None, "revised_submission_deadline": None, "has_conflict_or_ambiguity": 0, "has_missing_evidence": 0}
        res = simulate_c1_v3(e1, e2)
        self.assertEqual(res["route"], "resolved")
        self.assertEqual(res["effective_emd"], 50000)
        self.assertEqual(res["emd_delta_inr"], 0)

    def test_dev02_deadline_only_amendment(self) -> None:
        e1 = {"tender_reference": "BSRN/2026/NIT-102", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "BSRN/2026/NIT-102", "revised_emd_amount": None, "revised_submission_deadline": "05/01/2027", "has_conflict_or_ambiguity": 0, "has_missing_evidence": 0}
        res = simulate_c1_v3(e1, e2)
        self.assertEqual(res["route"], "resolved")
        self.assertEqual(res["effective_emd"], 50000)
        self.assertEqual(res["emd_delta_inr"], 0)

    def test_dev03_sequential_deadline_and_emd(self) -> None:
        e1 = {"tender_reference": "NJVA/2026/W-204", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "NJVA/2026/W-204", "revised_emd_amount": 75000, "revised_submission_deadline": "31/12/2026", "has_conflict_or_ambiguity": 0, "has_missing_evidence": 0}
        res = simulate_c1_v3(e1, e2)
        self.assertEqual(res["route"], "resolved")
        self.assertEqual(res["effective_emd"], 75000)
        self.assertEqual(res["emd_delta_inr"], 25000)

    def test_dev04_conflicting_amendments(self) -> None:
        e1 = {"tender_reference": "NJVA/2026/W-209", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "NJVA/2026/W-209", "revised_emd_amount": None, "has_conflict_or_ambiguity": 1, "has_missing_evidence": 0}
        res = simulate_c1_v3(e1, e2)
        self.assertEqual(res["route"], "review")

    def test_dev05_wrong_tender_ref(self) -> None:
        e1 = {"tender_reference": "BSRN/2026/NIT-110", "emd_amount": 50000}
        e2 = {"has_corrigenda": 1, "amendment_tender_ref": "BSRN/2026/NIT-999", "revised_emd_amount": 200000, "has_conflict_or_ambiguity": 0, "has_missing_evidence": 0}
        res = simulate_c1_v3(e1, e2)
        self.assertFalse(res["ref_valid"])
        self.assertEqual(res["route"], "review")

    def test_missing_referenced_doc_or_missing_emd(self) -> None:
        e1 = {"tender_reference": "KREB/2026/EL-29", "emd_amount": None}
        e2 = {"has_corrigenda": 0, "has_conflict_or_ambiguity": 0, "has_missing_evidence": 1}
        res = simulate_c1_v3(e1, e2)
        self.assertEqual(res["route"], "incomplete")

    def test_failed_e2_extraction_never_resolved(self) -> None:
        e1 = {"tender_reference": "BSRN/2026/NIT-101", "emd_amount": 50000}
        res = simulate_c1_v3(e1, None)
        self.assertFalse(res["e2_ok"])
        self.assertEqual(res["route"], "incomplete")


if __name__ == "__main__":
    unittest.main()
