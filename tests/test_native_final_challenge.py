"""Validate the 4 consolidated native_final_challenge bundles (FINAL-01..FINAL-04)."""

from __future__ import annotations

import json
from pathlib import Path
import unittest

import pypdfium2 as pdfium

ROOT = Path(__file__).resolve().parent.parent


class TestNativeFinalChallenge(unittest.TestCase):
    def test_four_bundles_valid(self) -> None:
        m_path = ROOT / "data" / "native_final_challenge" / "manifest.json"
        self.assertTrue(m_path.exists())
        m = json.loads(m_path.read_text(encoding="utf-8"))
        self.assertEqual(len(m["cases"]), 4)
        for entry in m["cases"]:
            pdf = ROOT / entry["bundle_pdf"]
            self.assertTrue(pdf.exists())
            self.assertLessEqual(entry["size_mb"], 20.0)
            doc = pdfium.PdfDocument(str(pdf))
            self.assertIn(len(doc), (3, 4))
            doc.close()
            gt = ROOT / "data" / "native_final_challenge" / "ground_truth" / f"{entry['case_id']}.json"
            self.assertTrue(gt.exists())


if __name__ == "__main__":
    unittest.main()
