"""Focused automated tests for SATYABENCH, Temporal Evidence Graph, normalization, impact mapping, and evaluation."""

from __future__ import annotations

import json
from pathlib import Path
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

from evaluate import evaluate, values_match  # noqa: E402
from satya_schema import (  # noqa: E402
    EvidenceEdge,
    EvidenceNode,
    TemporalEvidenceGraph,
    map_change_to_impact,
    normalize_currency,
    normalize_date,
)


class TestNormalization(unittest.TestCase):
    def test_currency_parsing(self) -> None:
        self.assertEqual(normalize_currency("Rs. 75,000"), 75_000)
        self.assertEqual(normalize_currency("₹1,25,000"), 125_000)
        self.assertEqual(normalize_currency("INR 2.5 Lakhs"), 250_000)
        self.assertEqual(normalize_currency("Rs 1.2 Crore"), 12_000_000)
        self.assertIsNone(normalize_currency("To be announced"))
        self.assertIsNone(normalize_currency(None))

    def test_date_parsing(self) -> None:
        self.assertEqual(normalize_date("28 December 2026 at 15:00 hrs"), "2026-12-28")
        self.assertEqual(normalize_date("05/01/2027"), "2027-01-05")
        self.assertEqual(normalize_date("31st Dec 2026"), "2026-12-31")
        self.assertIsNone(normalize_date("second week of January 2027"))
        self.assertIsNone(normalize_date(None))


class TestTemporalEvidenceGraph(unittest.TestCase):
    def test_partial_amendment_preserves_prior_deadline(self) -> None:
        g = TemporalEvidenceGraph()
        g.add_node(EvidenceNode("n1", "01_original_tender.pdf", 1, "submission_deadline", "28 December 2026", "28 December 2026", "NJVA/2026/W-204", 1))
        g.add_node(EvidenceNode("n2", "01_original_tender.pdf", 1, "emd_amount", "Rs. 50,000", "Rs. 50,000", "NJVA/2026/W-204", 1))
        g.add_node(EvidenceNode("n3", "02_corrigendum_1.pdf", 2, "submission_deadline", "31 December 2026", "revised to 31 December 2026", "NJVA/2026/W-204", 2))
        g.add_edge(EvidenceEdge("n3", "n1", "SUPERSEDES", "submission_deadline", "Explicit deadline revision", "02_corrigendum_1.pdf", 2))
        g.add_node(EvidenceNode("n4", "03_corrigendum_2.pdf", 3, "emd_amount", "Rs. 75,000", "EMD revised to Rs. 75,000; other conditions unchanged", "NJVA/2026/W-204", 3))
        g.add_edge(EvidenceEdge("n4", "n2", "SUPERSEDES", "emd_amount", "Explicit EMD revision", "03_corrigendum_2.pdf", 3))

        deadline_val, deadline_status, _ = g.resolve_field("submission_deadline")
        emd_val, emd_status, _ = g.resolve_field("emd_amount")
        self.assertEqual(deadline_val, "31 December 2026")
        self.assertEqual(deadline_status, "RESOLVED")
        self.assertEqual(emd_val, "Rs. 75,000")
        self.assertEqual(emd_status, "RESOLVED")

    def test_conflicting_amendments_flag_review(self) -> None:
        g = TemporalEvidenceGraph()
        g.add_node(EvidenceNode("c1", "02_corrigendum_1.pdf", 2, "emd_amount", "Rs. 80,000", "Rs. 80,000", "NJVA/2026/W-209", 2))
        g.add_node(EvidenceNode("c2", "03_corrigendum_2.pdf", 3, "emd_amount", "Rs. 1,20,000", "Rs. 1,20,000", "NJVA/2026/W-209", 2))
        g.add_edge(EvidenceEdge("c2", "c1", "CONTRADICTS", "emd_amount", "Same-day conflicting EMD", "03_corrigendum_2.pdf", 3))

        val, status, _ = g.resolve_field("emd_amount")
        self.assertIsNone(val)
        self.assertEqual(status, "REVIEW_REQUIRED")

    def test_missing_field_returns_incomplete(self) -> None:
        g = TemporalEvidenceGraph()
        val, status, _ = g.resolve_field("emd_amount")
        self.assertIsNone(val)
        self.assertEqual(status, "INCOMPLETE")


class TestImpactMapping(unittest.TestCase):
    def test_impact_and_action_distinction(self) -> None:
        impact, action = map_change_to_impact("emd_amount", "financial", "Rs. 50,000", "Rs. 75,000", "RESOLVED")
        self.assertIn("Rs. 75,000", impact)
        self.assertIn("payment mode", action)

        rev_impact, rev_action = map_change_to_impact("emd_amount", "financial", "Rs. 50,000", None, "REVIEW_REQUIRED")
        self.assertIn("Conflicting or ambiguous", rev_impact)
        self.assertIn("human procurement officer", rev_action)


class TestSatyabenchIntegrity(unittest.TestCase):
    def test_manifest_and_ground_truth_consistent(self) -> None:
        manifest_path = ROOT / "data" / "manifests" / "satyabench_manifest.json"
        self.assertTrue(manifest_path.exists())
        manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
        self.assertEqual(manifest["development_cases"], 5)
        self.assertGreaterEqual(manifest["test_cases"], 15)
        self.assertEqual(manifest["total_cases"], len(manifest["cases"]))

        for entry in manifest["cases"]:
            bundle = ROOT / entry["bundle_pdf"]
            gt_file = ROOT / entry["ground_truth_file"]
            self.assertTrue(bundle.exists(), f"Missing bundle: {bundle}")
            self.assertTrue(gt_file.exists(), f"Missing GT: {gt_file}")
            self.assertLessEqual(entry["total_pages"], 8, f"Bundle exceeds 8-page Patram step limit: {entry['case_id']}")
            gt = json.loads(gt_file.read_text(encoding="utf-8"))
            self.assertIn(gt["expected_decision"], {"RESOLVED", "REVIEW REQUIRED", "INCOMPLETE"})


class TestEvaluationScoring(unittest.TestCase):
    def test_values_match_and_scoring(self) -> None:
        self.assertTrue(values_match("₹75,000", "Rs. 75,000 via DD", "emd_amount"))
        self.assertTrue(values_match("05/01/2027", "05 January 2027 at 15:00 hrs", "submission_deadline"))

        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            (tmp_path / "satya").mkdir()
            pred = {
                "case_id": "DEV-02",
                "provenance": "test_fixture_only",
                "credits_used": 15,
                "execution_seconds": 12.0,
                "overall_decision": "RESOLVED",
                "current_requirements": json.loads((ROOT / "data/ground_truth/DEV-02.json").read_text(encoding="utf-8"))["expected_current_requirements"],
                "confirmed_amendments": [
                    {"field_name": "submission_deadline", "revised_value": "05 January 2027 at 15:00 hrs", "amendment_page": 2, "supporting_quote": "extended", "recommended_action": "update"},
                    {"field_name": "bid_opening_date", "revised_value": "06 January 2027 at 11:00 hrs", "amendment_page": 2, "supporting_quote": "revised", "recommended_action": "update"},
                ],
                "unresolved_conflicts": [],
            }
            (tmp_path / "satya" / "DEV-02.json").write_text(json.dumps(pred), encoding="utf-8")
            report = evaluate(tmp_path, ROOT / "data" / "ground_truth")
            self.assertEqual(report["satya"]["cases_evaluated"], 1)
            self.assertEqual(report["satya"]["decision_accuracy"], 1.0)
            self.assertEqual(report["satya"]["change_recall"], 1.0)


if __name__ == "__main__":
    unittest.main()
