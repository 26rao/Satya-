"""Score native BharatGen Playground v6 execution JSONs against data/ground_truth/."""

from __future__ import annotations

import json
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parent.parent
V6_DIR = ROOT / "results" / "native_v6"
GT_DIR = ROOT / "data" / "ground_truth"


def map_v6_decision(raw: dict) -> str:
    blocks = {b["id"]: b for b in raw.get("blocks", [])}
    if blocks.get("r2", {}).get("status") == "done":
        return "RESOLVED"
    if blocks.get("r3", {}).get("status") == "done":
        return "REVIEW REQUIRED"
    if blocks.get("r4", {}).get("status") == "done":
        return "INCOMPLETE"
    # Fallback if stopped at r1
    return "REJECTED_OR_STOPPED"


def main() -> None:
    files = sorted(V6_DIR.glob("TEST-*-v6.json"))
    rows = []
    passed = 0
    for f in files:
        cid = f.name.replace("-v6.json", "")
        gt_path = GT_DIR / f"{cid}.json"
        if not gt_path.exists():
            continue
        raw = json.loads(f.read_text(encoding="utf-8"))
        gt = json.loads(gt_path.read_text(encoding="utf-8"))
        if "decision" not in raw:
            continue
        pred_dec = map_v6_decision(raw)
        exp_dec = gt["expected_decision"]
        ok = pred_dec == exp_dec
        if ok:
            passed += 1
        rows.append({
            "case_id": cid,
            "expected": exp_dec,
            "predicted": pred_dec,
            "pass": ok,
            "checks_outcome": raw["decision"]["outcome"]["status"],
            "file": str(f.relative_to(ROOT)).replace("\\", "/"),
        })

    summary = {
        "workflow": "satya-workflow-v6.json",
        "cases_evaluated": len(rows),
        "passed": passed,
        "accuracy": round(passed / len(rows), 4) if rows else 0.0,
        "per_case": rows,
    }
    out = V6_DIR / "native_v6_summary.json"
    out.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
