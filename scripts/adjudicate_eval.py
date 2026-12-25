"""Transparent strict vs semantic-adjudicated scoring on frozen 16-case held-out benchmark.

Does NOT modify historical metrics or predictions. Applies identical semantic rules to Baseline and SATYA.
"""

from __future__ import annotations

import json
from pathlib import Path
import re
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from evaluate import evaluate, values_match  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent


def semantic_match(pred: str | None, truth: str | None, field_name: str) -> bool:
    if values_match(pred, truth, field_name):
        return True
    if pred is None or truth is None:
        return False
    p_toks = set(re.findall(r"[a-z0-9]+", pred.lower()))
    t_toks = set(re.findall(r"[a-z0-9]+", truth.lower()))
    if not p_toks or not t_toks:
        return False
    # Key numeric tokens must match if present in truth
    t_nums = {t for t in t_toks if any(ch.isdigit() for ch in t)}
    if t_nums and not t_nums.issubset(p_toks):
        return False
    overlap = len(p_toks & t_toks) / len(t_toks)
    return overlap >= 0.6


def adjudicate_system(pred_dir: Path, gt_dir: Path) -> dict:
    gt_files = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in sorted(gt_dir.glob("*.json"))}
    req_ok = 0
    req_tot = 0
    chg_tp = 0
    chg_tot = 0
    for pf in sorted(pred_dir.glob("*.json")):
        pred = json.loads(pf.read_text(encoding="utf-8"))
        gt = gt_files.get(pred.get("case_id", pf.stem))
        if not gt:
            continue
        p_reqs = pred.get("current_requirements") or {}
        for k, gv in gt["expected_current_requirements"].items():
            req_tot += 1
            if semantic_match(p_reqs.get(k), gv, k):
                req_ok += 1
        p_chgs = {c.get("field_name"): c for c in (pred.get("confirmed_amendments") or []) if isinstance(c, dict)}
        for gc in gt["expected_changes"]:
            chg_tot += 1
            pc = p_chgs.get(gc["field_name"])
            if pc and semantic_match(pc.get("revised_value"), gc.get("revised_value"), gc["field_name"]):
                chg_tp += 1
    return {
        "adjudicated_req_correct": req_ok,
        "adjudicated_req_total": req_tot,
        "adjudicated_req_accuracy": round(req_ok / req_tot, 4) if req_tot else 0.0,
        "adjudicated_change_recall_tp": chg_tp,
        "adjudicated_change_total": chg_tot,
        "adjudicated_change_recall": round(chg_tp / chg_tot, 4) if chg_tot else 0.0,
    }


def main() -> None:
    eval_dir = ROOT / "results" / "api_test_eval"
    gt_dir = ROOT / "data" / "ground_truth"
    strict = evaluate(eval_dir, gt_dir)
    report = {
        "note": "Strict scores preserved from frozen evaluation; semantic adjudication applied identically to Baseline and SATYA.",
        "strict": {
            "baseline": {
                "decision": f"{strict['baseline']['decision_correct_count']}/{strict['baseline']['cases_evaluated']}",
                "req_acc": f"{strict['baseline']['req_correct']}/{strict['baseline']['req_total']}",
                "change_recall": f"{strict['baseline']['tp_changes']}/{strict['baseline']['tp_changes'] + strict['baseline']['fn_changes']}",
            },
            "satya": {
                "decision": f"{strict['satya']['decision_correct_count']}/{strict['satya']['cases_evaluated']}",
                "req_acc": f"{strict['satya']['req_correct']}/{strict['satya']['req_total']}",
                "change_recall": f"{strict['satya']['tp_changes']}/{strict['satya']['tp_changes'] + strict['satya']['fn_changes']}",
            },
        },
        "adjudicated": {
            "baseline": adjudicate_system(eval_dir / "baseline", gt_dir),
            "satya": adjudicate_system(eval_dir / "satya", gt_dir),
        },
    }
    out = eval_dir / "adjudication_report.json"
    out.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
