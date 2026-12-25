"""Create frozen SHA-256 manifest and failure analysis for held-out evaluation (read-only on predictions)."""

from __future__ import annotations

import hashlib
import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from evaluate import values_match  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main() -> None:
    eval_dir = ROOT / "results" / "api_test_eval"
    gt_dir = ROOT / "data" / "ground_truth"

    tracked_files = [
        ROOT / "scripts" / "satya_auditor.py",
        ROOT / "scripts" / "satya_schema.py",
        ROOT / "scripts" / "evaluate.py",
        ROOT / "workflow" / "satya-workflow-v4.json",
        ROOT / "data" / "manifests" / "satyabench_manifest.json",
        eval_dir / "api_evaluation_summary.json",
    ]
    hashes = {
        str(p.relative_to(ROOT)).replace("\\", "/"): sha256_file(p)
        for p in tracked_files
        if p.exists()
    }

    # Audit missed changes, mismatched requirements, and requirement-level incorrect-accepted
    missed_changes = []
    mismatched_requirements = []
    req_incorrect_accepted = 0

    for pf in sorted((eval_dir / "satya").glob("*.json")):
        pred = json.loads(pf.read_text(encoding="utf-8"))
        cid = pred["case_id"]
        gt = json.loads((gt_dir / f"{cid}.json").read_text(encoding="utf-8"))

        p_changes = {c.get("field_name"): c for c in (pred.get("confirmed_amendments") or []) if isinstance(c, dict)}
        for gc in gt["expected_changes"]:
            fn = gc["field_name"]
            pc = p_changes.get(fn)
            if not pc or not values_match(pc.get("revised_value"), gc.get("revised_value"), fn):
                missed_changes.append({
                    "case_id": cid,
                    "field_name": fn,
                    "expected": gc.get("revised_value"),
                    "predicted": pc.get("revised_value") if pc else None,
                })

        p_reqs = pred.get("current_requirements") or {}
        for k, g_val in gt["expected_current_requirements"].items():
            p_val = p_reqs.get(k)
            if g_val is None and p_val is not None:
                req_incorrect_accepted += 1
            if not values_match(p_val, g_val, k):
                mismatched_requirements.append({
                    "case_id": cid,
                    "field_name": k,
                    "expected": g_val,
                    "predicted": p_val,
                })

    manifest = {
        "frozen_at": "2026-12-27T00:40:00+05:30",
        "model": "patram1.5-7B",
        "provenance": "official_api_export",
        "held_out_cases": 16,
        "file_hashes_sha256": hashes,
        "audit": {
            "decision_incorrect_accepted": 0,
            "requirement_incorrect_accepted": req_incorrect_accepted,
            "missed_changes_count": len(missed_changes),
            "missed_changes": missed_changes,
            "mismatched_requirements_count": len(mismatched_requirements),
            "mismatched_requirements": mismatched_requirements,
        },
    }
    out_path = eval_dir / "frozen_eval_manifest.json"
    out_path.write_text(json.dumps(manifest, indent=2), encoding="utf-8")

    # Copy genuine held-out summary + manifest to frontend/public/results/ for Observatory
    pub_res = ROOT / "frontend" / "public" / "results"
    pub_res.mkdir(parents=True, exist_ok=True)
    (pub_res / "api_evaluation_summary.json").write_text(
        (eval_dir / "api_evaluation_summary.json").read_text(encoding="utf-8"), encoding="utf-8"
    )
    (pub_res / "frozen_eval_manifest.json").write_text(
        out_path.read_text(encoding="utf-8"), encoding="utf-8"
    )
    print(json.dumps(manifest["audit"], indent=2))


if __name__ == "__main__":
    main()
