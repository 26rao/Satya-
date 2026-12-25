"""Automated SATYABENCH runner using official hosted Patram 1.5 API.

Saves API results separately from native Playground results:
- results/api_eval/satya/<CASE_ID>.json
- results/api_eval/baseline/<CASE_ID>.json
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from evaluate import evaluate  # noqa: E402
from satya_auditor import audit_pdf  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent


def main() -> None:
    parser = argparse.ArgumentParser(description="Run SATYABENCH via official Patram 1.5 API.")
    parser.add_argument("--split", choices=["development", "test", "all"], default="development")
    parser.add_argument("--include-baseline", action="store_true")
    parser.add_argument("--max-cases", type=int, default=5)
    parser.add_argument("--out-dir", type=Path, default=ROOT / "results" / "api_eval")
    args = parser.parse_args()

    manifest = json.loads((ROOT / "data" / "manifests" / "satyabench_manifest.json").read_text(encoding="utf-8"))
    cases = [c for c in manifest["cases"] if args.split == "all" or c["split"] == args.split][: args.max_cases]

    satya_dir = args.out_dir / "satya"
    baseline_dir = args.out_dir / "baseline"
    satya_dir.mkdir(parents=True, exist_ok=True)
    if args.include_baseline:
        baseline_dir.mkdir(parents=True, exist_ok=True)

    for entry in cases:
        cid = entry["case_id"]
        pdf = ROOT / entry["bundle_pdf"]
        satya_out = satya_dir / f"{cid}.json"
        if not satya_out.exists():
            print(f"Running SATYA API on {cid} ({pdf.name})...", flush=True)
            res = audit_pdf(pdf, case_id=cid, baseline=False)
            satya_out.write_text(json.dumps(res, indent=2, ensure_ascii=False), encoding="utf-8")
        else:
            print(f"Skipping SATYA {cid} (already captured).", flush=True)

        if args.include_baseline:
            base_out = baseline_dir / f"{cid}.json"
            if not base_out.exists():
                print(f"Running Baseline API on {cid}...", flush=True)
                bres = audit_pdf(pdf, case_id=cid, baseline=True)
                base_out.write_text(json.dumps(bres, indent=2, ensure_ascii=False), encoding="utf-8")
            else:
                print(f"Skipping Baseline {cid} (already captured).", flush=True)

    summary = evaluate(args.out_dir, ROOT / "data" / "ground_truth")
    summary_path = args.out_dir / "api_evaluation_summary.json"
    summary_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"Saved API evaluation summary to {summary_path}")


if __name__ == "__main__":
    main()
