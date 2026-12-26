"""Genuine paired Metamorphic Patram 1.5 inference experiments (7 pairs = 14 PDFs)."""

from __future__ import annotations

import json
from pathlib import Path
import sys
import tempfile

sys.path.insert(0, str(Path(__file__).resolve().parent))
from generate_satyabench import DocSpec, _base_tender, _write_bundle_pdf  # noqa: E402
from run_satyabench_x import run_firewall_pdf  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent


def main() -> None:
    d_orig, _ = _base_tender("MLIVE/2026/01", "Metamorphic Test Authority", "Solar Pump Supply", "layout_a")
    c_emd = DocSpec("02_c1.pdf", "Corrigendum 1", "Corrigendum-1", "MLIVE/2026/01", "2026-12-18", "Metamorphic Test Authority", "layout_a", [("EMD", "EMD is revised to Rs. 75,000.")])
    c_dead = DocSpec("02_c2.pdf", "Corrigendum 1", "Corrigendum-1", "MLIVE/2026/01", "2026-12-15", "Metamorphic Test Authority", "layout_a", [("Deadline", "Bid Submission Deadline is extended to 05 January 2027 at 15:00 hrs.")])
    c_emd_b = DocSpec("02_c1_b.pdf", "Corrigendum 1", "Corrigendum-1", "MLIVE/2026/01", "2026-12-18", "Metamorphic Test Authority", "layout_b", [("EMD", "EMD is revised to Rs. 75,000.")])
    c_wrong = DocSpec("02_wrong.pdf", "Corrigendum 1", "Corrigendum-1", "OTHER/2026/99", "2026-12-18", "Metamorphic Test Authority", "layout_a", [("Ref", "Tender Ref: OTHER/2026/99. EMD revised to Rs. 2,00,000.")])
    c_conf = DocSpec("03_conf.pdf", "Corrigendum 2", "Corrigendum-2", "MLIVE/2026/01", "2026-12-18", "Metamorphic Test Authority", "layout_a", [("EMD", "EMD shall be Rs. 1,20,000.")])
    d_no_emd, _ = _base_tender("MLIVE/2026/01", "Metamorphic Test Authority", "Solar Pump Supply", "layout_a", omit_field="emd_amount")

    pairs = [
        ("ML-01", "harmless_layout_change", True, [d_orig, c_emd], [d_orig, c_emd_b], "RESOLVED"),
        ("ML-02", "reordered_pages_explicit_dates", True, [d_orig, c_dead, c_emd], [d_orig, c_emd, c_dead], "RESOLVED"),
        ("ML-03", "counterfactual_emd_value", True, [d_orig, c_emd], [d_orig, DocSpec("02_c1_125.pdf", "Corrigendum 1", "Corrigendum-1", "MLIVE/2026/01", "2026-12-18", "Metamorphic Test Authority", "layout_a", [("EMD", "EMD is revised to Rs. 1,25,000.")])], "RESOLVED"),
        ("ML-04", "counterfactual_deadline", True, [d_orig, c_dead], [d_orig, DocSpec("02_c2_15.pdf", "Corrigendum 1", "Corrigendum-1", "MLIVE/2026/01", "2026-12-15", "Metamorphic Test Authority", "layout_a", [("Deadline", "Bid Submission Deadline is extended to 15 January 2027 at 15:00 hrs.")])], "RESOLVED"),
        ("ML-05", "evidence_removal_missing_emd", False, [d_orig], [d_no_emd], "INCOMPLETE"),
        ("ML-06", "unrelated_amendment_insertion", False, [d_orig, c_emd], [d_orig, c_wrong], "REVIEW REQUIRED"),
        ("ML-07", "conflicting_same_day_insertion", False, [d_orig, c_emd], [d_orig, c_emd, c_conf], "REVIEW REQUIRED"),
    ]

    results = []
    with tempfile.TemporaryDirectory() as tmp:
        tdir = Path(tmp)
        for pid, kind, inv, docs_a, docs_b, exp_b in pairs:
            pa = tdir / f"{pid}_a.pdf"
            pb = tdir / f"{pid}_b.pdf"
            _write_bundle_pdf(pa, docs_a)
            _write_bundle_pdf(pb, docs_b)
            ra = run_firewall_pdf(pa, f"{pid}_A")
            rb = run_firewall_pdf(pb, f"{pid}_B")
            passed = (ra["overall_decision"] == rb["overall_decision"] == exp_b) if inv else (rb["overall_decision"] == exp_b)
            results.append({
                "id": pid,
                "transformation": kind,
                "invariance_expected": inv,
                "decision_a": ra["overall_decision"],
                "decision_b": rb["overall_decision"],
                "expected_b": exp_b,
                "passed": passed,
                "tokens_a": ra.get("total_tokens", 0),
                "tokens_b": rb.get("total_tokens", 0),
            })

    report = {
        "suite": "SATYA-Metamorphic-Live-Patram-1.5",
        "provenance": "genuine_patram_inference",
        "total": len(results),
        "passed": sum(1 for r in results if r["passed"]),
        "experiments": results,
    }
    out = ROOT / "results" / "metamorphic_live_report.json"
    out.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"Live Metamorphic Patram 1.5: {report['passed']}/{report['total']} passed.")


if __name__ == "__main__":
    main()
