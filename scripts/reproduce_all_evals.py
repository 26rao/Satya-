"""Single reproducible evaluation command scoring ALL saved suites (no new inference)."""

from __future__ import annotations

import json
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from evaluate import evaluate  # noqa: E402
from evaluate_native_comparison import _score_native_baseline, _score_v6_final  # noqa: E402
from score_native_v6 import map_v6_decision  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent


def main() -> None:
    api_dev = evaluate(ROOT / "results" / "api_dev_eval", ROOT / "data" / "ground_truth")
    api_held_out = evaluate(ROOT / "results" / "api_test_eval", ROOT / "data" / "ground_truth")
    api_x = evaluate(ROOT / "results" / "satyabench_x_eval", ROOT / "data" / "satyabench_x_gt")
    adj = json.loads((ROOT / "results" / "api_test_eval" / "adjudication_report.json").read_text(encoding="utf-8"))
    meta_live = json.loads((ROOT / "results" / "metamorphic_live_report.json").read_text(encoding="utf-8"))
    v6_final = _score_v6_final(ROOT / "results" / "native_final_challenge", ROOT / "data" / "native_final_challenge" / "ground_truth")
    base_final = _score_native_baseline(ROOT / "results" / "native_baseline", ROOT / "data" / "native_final_challenge" / "ground_truth")

    summary = {
        "mode": "score_saved_predictions_only_no_new_inference",
        "api_development_5": {
            "satya_decision": f"{api_dev['satya']['decision_correct_count']}/{api_dev['satya']['cases_evaluated']}",
            "baseline_decision": f"{api_dev['baseline']['decision_correct_count']}/{api_dev['baseline']['cases_evaluated']}",
        },
        "api_frozen_held_out_16": {
            "satya_decision": f"{api_held_out['satya']['decision_correct_count']}/{api_held_out['satya']['cases_evaluated']}",
            "satya_req_strict": f"{api_held_out['satya']['req_correct']}/{api_held_out['satya']['req_total']}",
            "satya_req_adjudicated": f"{adj['adjudicated']['satya']['adjudicated_req_correct']}/{adj['adjudicated']['satya']['adjudicated_req_total']}",
            "satya_parse_failures": api_held_out["satya"]["parse_failures"],
            "baseline_decision": f"{api_held_out['baseline']['decision_correct_count']}/{api_held_out['baseline']['cases_evaluated']}",
            "baseline_parse_failures": api_held_out["baseline"]["parse_failures"],
        },
        "api_satyabench_x_40": {
            "satya_decision": f"{api_x['satya']['decision_correct_count']}/{api_x['satya']['cases_evaluated']}",
            "satya_req": f"{api_x['satya']['req_correct']}/{api_x['satya']['req_total']}",
            "satya_parse_failures": api_x["satya"]["parse_failures"],
            "baseline_decision": f"{api_x['baseline']['decision_correct_count']}/{api_x['baseline']['cases_evaluated']}",
            "baseline_parse_failures": api_x["baseline"]["parse_failures"],
        },
        "api_live_metamorphic": f"{meta_live['passed']}/{meta_live['total']}",
        "native_final_challenge_4": {
            "satya_v6": v6_final["decision_accuracy"],
            "satya_v6_context_failures": v6_final["context_runtime_failures"],
            "native_baseline": base_final["decision_accuracy"],
            "native_baseline_status": base_final["status"],
        },
    }
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
