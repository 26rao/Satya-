"""Regression tests for SATYA semantic claim resolution, conflicts, and edge cases."""

from __future__ import annotations

from pathlib import Path
import sys
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "scripts"))
from satya_auditor import resolve_tender_audit  # noqa: E402


BASE_ORIG = {
    "tender_reference": "NJVA/2026/W-209",
    "issue_date": "2026-11-15",
    "submission_deadline": "28 December 2026 at 15:00 hrs",
    "bid_opening_date": "29 December 2026 at 11:00 hrs",
    "emd_amount": "Rs. 50,000",
    "performance_security": "5% of contract value",
    "minimum_turnover": "Rs. 25 Lakhs",
    "experience_requirement": "2 works",
    "technical_eligibility": "Class-B",
    "required_documents": "PAN, GST",
    "submission_method": "Online",
}


class TestAuditorResolution(unittest.TestCase):
    def test_implicit_amendment_without_revision_keywords(self) -> None:
        corrigenda = [{
            "bundle_page": 2,
            "tender_reference": "NJVA/2026/W-209",
            "document_date": "2026-12-19",
            "claims": [{
                "field_name": "emd_amount",
                "stated_value": "Rs. 80,000",
                "previous_value": None,
                "quote": "Earnest Money Deposit (EMD) shall be Rs. 80,000.",
                "is_ambiguous": False,
                "is_obscured": False,
            }],
        }]
        res = resolve_tender_audit(BASE_ORIG, corrigenda, case_id="IMPL")
        self.assertEqual(res["overall_decision"], "RESOLVED")
        self.assertEqual(res["current_requirements"]["emd_amount"], "Rs. 80,000")
        self.assertEqual(res["emd_delta_inr"], 30000)

    def test_same_day_conflicting_claims_flag_review(self) -> None:
        corrigenda = [
            {
                "bundle_page": 2,
                "tender_reference": "NJVA/2026/W-209",
                "document_date": "2026-12-19",
                "claims": [{"field_name": "emd_amount", "stated_value": "Rs. 80,000", "quote": "EMD shall be Rs. 80,000.", "is_ambiguous": False, "is_obscured": False}],
            },
            {
                "bundle_page": 3,
                "tender_reference": "NJVA/2026/W-209",
                "document_date": "2026-12-19",
                "claims": [{"field_name": "emd_amount", "stated_value": "Rs. 1,20,000", "quote": "EMD shall be Rs. 1,20,000.", "is_ambiguous": False, "is_obscured": False}],
            },
        ]
        res = resolve_tender_audit(BASE_ORIG, corrigenda, case_id="DEV-04")
        self.assertEqual(res["overall_decision"], "REVIEW REQUIRED")
        self.assertIsNone(res["current_requirements"]["emd_amount"])
        self.assertTrue(any(e["relationship"] == "CONTRADICTS" for e in res["evidence_edges"]))

    def test_empty_corrigendum_claims_never_resolved(self) -> None:
        corrigenda = [{"bundle_page": 2, "tender_reference": "NJVA/2026/W-209", "document_date": "2026-12-19", "claims": []}]
        res = resolve_tender_audit(BASE_ORIG, corrigenda, case_id="EMPTY")
        self.assertEqual(res["overall_decision"], "REVIEW REQUIRED")

    def test_unrelated_tender_ref_flags_review(self) -> None:
        corrigenda = [{
            "bundle_page": 2,
            "tender_reference": "BSRN/2026/NIT-999",
            "document_date": "2026-12-20",
            "claims": [{"field_name": "emd_amount", "stated_value": "Rs. 2,00,000", "quote": "EMD Rs. 2,00,000", "is_ambiguous": False, "is_obscured": False}],
        }]
        res = resolve_tender_audit(BASE_ORIG, corrigenda, case_id="DEV-05")
        self.assertEqual(res["overall_decision"], "REVIEW REQUIRED")
        self.assertEqual(res["current_requirements"]["emd_amount"], "Rs. 50,000")

    def test_missing_referenced_doc_flags_incomplete(self) -> None:
        corrigenda = [{
            "bundle_page": 2,
            "tender_reference": "NJVA/2026/W-209",
            "document_date": "2026-12-23",
            "referenced_missing_doc": "Corrigendum-1",
            "claims": [{"field_name": "required_documents", "stated_value": "OEM Authorization Letter", "quote": "submit OEM Letter", "is_ambiguous": False, "is_obscured": False}],
        }]
        res = resolve_tender_audit(BASE_ORIG, corrigenda, case_id="TEST-11")
        self.assertEqual(res["overall_decision"], "INCOMPLETE")


if __name__ == "__main__":
    unittest.main()
