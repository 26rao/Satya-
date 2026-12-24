"""Reproducible evaluation script for SATYA vs Baseline recorded outputs.

Usage:
    python scripts/evaluate.py --predictions results/ --ground-truth data/ground_truth/
"""

from __future__ import annotations

import argparse
from dataclasses import dataclass
import json
from pathlib import Path
import re
import sys
from typing import Any, Optional

sys.path.insert(0, str(Path(__file__).resolve().parent))
from satya_schema import normalize_currency, normalize_date  # noqa: E402


def _norm_text(val: Optional[str]) -> str:
    if val is None:
        return ""
    return re.sub(r"\s+", " ", str(val).strip().lower())


def values_match(pred: Optional[str], truth: Optional[str], field_name: str) -> bool:
    if pred is None and truth is None:
        return True
    if pred is None or truth is None:
        return False
    if field_name in ("submission_deadline", "bid_opening_date"):
        d_p, d_t = normalize_date(pred), normalize_date(truth)
        if d_p and d_t:
            return d_p == d_t
    if field_name == "emd_amount":
        c_p, c_t = normalize_currency(pred), normalize_currency(truth)
        if c_p is not None and c_t is not None:
            return c_p == c_t
    p_n, t_n = _norm_text(pred), _norm_text(truth)
    return p_n == t_n or (t_n in p_n and len(t_n) >= 6)


@dataclass
class SystemMetrics:
    system_name: str
    cases_evaluated: int
    parse_failures: int
    decision_correct_count: int
    decision_accuracy: float
    tp_changes: int
    fp_changes: int
    fn_changes: int
    change_precision: float
    change_recall: float
    req_correct: int
    req_total: int
    current_req_accuracy: float
    amendment_resolution_accuracy: float
    incorrect_accepted_count: int
    unnecessary_review_count: int
    conflict_cases_correct: int
    conflict_cases_total: int
    conflict_detection_accuracy: float
    evidence_correct: int
    evidence_total: int
    evidence_correctness: float
    action_complete: int
    action_total: int
    action_checklist_completeness: float
    total_credits: float
    total_tokens: int
    total_model_calls: int
    avg_execution_seconds: Optional[float]
    per_case: list[dict[str, Any]]


def score_directory(pred_dir: Path, gt_dir: Path, system_name: str) -> SystemMetrics:
    gt_files = {p.stem: json.loads(p.read_text(encoding="utf-8")) for p in sorted(gt_dir.glob("*.json"))}
    pred_files = [p for p in sorted(pred_dir.glob("*.json")) if not p.name.startswith("_")]

    if not pred_files:
        return SystemMetrics(
            system_name=system_name,
            cases_evaluated=0,
            parse_failures=0,
            decision_correct_count=0,
            decision_accuracy=0.0,
            tp_changes=0,
            fp_changes=0,
            fn_changes=0,
            change_precision=0.0,
            change_recall=0.0,
            req_correct=0,
            req_total=0,
            current_req_accuracy=0.0,
            amendment_resolution_accuracy=0.0,
            incorrect_accepted_count=0,
            unnecessary_review_count=0,
            conflict_cases_correct=0,
            conflict_cases_total=0,
            conflict_detection_accuracy=0.0,
            evidence_correct=0,
            evidence_total=0,
            evidence_correctness=0.0,
            action_complete=0,
            action_total=0,
            action_checklist_completeness=0.0,
            total_credits=0.0,
            total_tokens=0,
            total_model_calls=0,
            avg_execution_seconds=None,
            per_case=[],
        )

    tp_changes = 0
    fp_changes = 0
    fn_changes = 0
    req_correct = 0
    req_total = 0
    decision_correct = 0
    parse_failures = 0
    incorrect_accepted = 0
    unnecessary_review = 0
    conflict_cases_total = 0
    conflict_cases_correct = 0
    evidence_correct = 0
    evidence_total = 0
    action_complete = 0
    action_total = 0
    total_credits = 0.0
    total_tokens = 0
    total_model_calls = 0
    exec_times: list[float] = []
    per_case: list[dict[str, Any]] = []

    for pf in pred_files:
        pred = json.loads(pf.read_text(encoding="utf-8"))
        cid = pred.get("case_id", pf.stem)
        gt = gt_files.get(cid)
        if not gt:
            continue

        if pred.get("parse_error"):
            parse_failures += 1

        # Decision
        p_dec = str(pred.get("overall_decision", "")).upper().strip()
        g_dec = str(gt["expected_decision"]).upper().strip()
        dec_ok = p_dec == g_dec
        if dec_ok:
            decision_correct += 1
        if g_dec in ("REVIEW REQUIRED", "INCOMPLETE") and p_dec == "RESOLVED":
            incorrect_accepted += 1
        if g_dec == "RESOLVED" and p_dec == "REVIEW REQUIRED":
            unnecessary_review += 1

        # Current requirements (never skip failed cases)
        p_reqs = pred.get("current_requirements") or {}
        g_reqs = gt["expected_current_requirements"]
        case_req_ok = 0
        for k, g_val in g_reqs.items():
            req_total += 1
            if values_match(p_reqs.get(k), g_val, k):
                req_correct += 1
                case_req_ok += 1

        # Changes (precision, recall, evidence, action — denominator is all GT changes!)
        p_changes = {
            c.get("field_name"): c
            for c in (pred.get("confirmed_amendments") or [])
            if isinstance(c, dict) and c.get("field_name")
        }
        g_changes = {c["field_name"]: c for c in gt["expected_changes"]}
        for fname, gc in g_changes.items():
            evidence_total += 1
            action_total += 1
            pc = p_changes.get(fname)
            if pc and values_match(pc.get("revised_value"), gc.get("revised_value"), fname):
                tp_changes += 1
                if pc.get("amendment_page") == gc.get("amendment_page") and bool(str(pc.get("supporting_quote") or "").strip()):
                    evidence_correct += 1
                if bool(str(pc.get("recommended_action") or "").strip()):
                    action_complete += 1
            else:
                fn_changes += 1
        for fname in p_changes:
            if fname not in g_changes:
                fp_changes += 1

        # Conflicts
        if gt.get("expected_conflicts"):
            conflict_cases_total += 1
            if pred.get("unresolved_conflicts") or p_dec == "REVIEW REQUIRED":
                conflict_cases_correct += 1

        total_credits += float(pred.get("credits_used", 0.0) or 0.0)
        total_tokens += int(pred.get("total_tokens", 0) or 0)
        total_model_calls += int(pred.get("model_calls", 0) or 0)
        if pred.get("execution_seconds") is not None:
            exec_times.append(float(pred["execution_seconds"]))

        per_case.append({
            "case_id": cid,
            "expected_decision": g_dec,
            "predicted_decision": p_dec,
            "decision_correct": dec_ok,
            "requirements_matched": f"{case_req_ok}/{len(g_reqs)}",
            "parse_error": bool(pred.get("parse_error", False)),
            "provenance": pred.get("provenance", "unknown"),
            "credits_used": pred.get("credits_used", 0),
            "execution_seconds": pred.get("execution_seconds"),
        })

    n = len(per_case)
    prec = tp_changes / (tp_changes + fp_changes) if (tp_changes + fp_changes) else (1.0 if fn_changes == 0 and n > 0 else 0.0)
    rec = tp_changes / (tp_changes + fn_changes) if (tp_changes + fn_changes) else (1.0 if fp_changes == 0 and n > 0 else 0.0)

    return SystemMetrics(
        system_name=system_name,
        cases_evaluated=n,
        parse_failures=parse_failures,
        decision_correct_count=decision_correct,
        decision_accuracy=round(decision_correct / n, 4) if n else 0.0,
        tp_changes=tp_changes,
        fp_changes=fp_changes,
        fn_changes=fn_changes,
        change_precision=round(prec, 4),
        change_recall=round(rec, 4),
        req_correct=req_correct,
        req_total=req_total,
        current_req_accuracy=round(req_correct / req_total, 4) if req_total else 0.0,
        amendment_resolution_accuracy=round(rec, 4),
        incorrect_accepted_count=incorrect_accepted,
        unnecessary_review_count=unnecessary_review,
        conflict_cases_correct=conflict_cases_correct,
        conflict_cases_total=conflict_cases_total,
        conflict_detection_accuracy=round(conflict_cases_correct / conflict_cases_total, 4) if conflict_cases_total else 1.0,
        evidence_correct=evidence_correct,
        evidence_total=evidence_total,
        evidence_correctness=round(evidence_correct / evidence_total, 4) if evidence_total else 1.0,
        action_complete=action_complete,
        action_total=action_total,
        action_checklist_completeness=round(action_complete / action_total, 4) if action_total else 1.0,
        total_credits=round(total_credits, 2),
        total_tokens=total_tokens,
        total_model_calls=total_model_calls,
        avg_execution_seconds=round(sum(exec_times) / len(exec_times), 2) if exec_times else None,
        per_case=per_case,
    )


def evaluate(predictions_root: Path, gt_dir: Path) -> dict[str, Any]:
    baseline_dir = predictions_root / "baseline"
    satya_dir = predictions_root / "satya"
    if not baseline_dir.exists() and not satya_dir.exists():
        single = score_directory(predictions_root, gt_dir, "system")
        return {"mode": "single", "system": single.__dict__}

    baseline = score_directory(baseline_dir, gt_dir, "baseline") if baseline_dir.exists() else None
    satya = score_directory(satya_dir, gt_dir, "satya") if satya_dir.exists() else None
    return {
        "mode": "comparison",
        "baseline": baseline.__dict__ if baseline else None,
        "satya": satya.__dict__ if satya else None,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Score recorded SATYA / Baseline predictions against ground truth.")
    parser.add_argument("--predictions", type=Path, required=True, help="Directory containing baseline/ and satya/ prediction JSONs.")
    parser.add_argument("--ground-truth", type=Path, required=True, help="Directory containing ground-truth JSON files.")
    parser.add_argument("--out", type=Path, default=None, help="Optional output JSON summary path.")
    args = parser.parse_args()

    report = evaluate(args.predictions, args.ground_truth)
    text = json.dumps(report, indent=2)
    if args.out:
        args.out.write_text(text, encoding="utf-8")
    print(text)


if __name__ == "__main__":
    main()
