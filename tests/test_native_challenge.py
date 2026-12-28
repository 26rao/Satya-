"""Validate enhanced native challenge cases TEST-10-V2..TEST-16-V2."""

from __future__ import annotations

import json
from pathlib import Path
import unittest

import pypdfium2 as pdfium

ROOT = Path(__file__).resolve().parent.parent


class TestNativeChallengeV2(unittest.TestCase):
    def test_all_seven_cases_valid(self) -> None:
        m_path = ROOT / "data" / "native_challenge" / "manifest.json"
        self.assertTrue(m_path.exists())
        m = json.loads(m_path.read_text(encoding="utf-8"))
        self.assertEqual(len(m["cases"]), 7)
        for entry in m["cases"]:
            pdf_path = ROOT / entry["bundle_pdf"]
            self.assertTrue(pdf_path.exists())
            self.assertLessEqual(entry["size_mb"], 20.0)
            doc = pdfium.PdfDocument(str(pdf_path))
            self.assertLessEqual(len(doc), 8)
            doc.close()
            gt_path = ROOT / "data" / "native_challenge" / "ground_truth" / f"{entry['case_id']}.json"
            self.assertTrue(gt_path.exists())
            gt = json.loads(gt_path.read_text(encoding="utf-8"))
            self.assertIn(gt["expected_decision"], {"RESOLVED", "REVIEW REQUIRED", "INCOMPLETE"})


if __name__ == "__main__":
    unittest.main()
