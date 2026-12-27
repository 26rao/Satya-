"""Run real Patram 1.5 inference on SATYABENCH-X (40 cases) with Firewall v2 vs Fair Baseline."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys
import time

sys.path.insert(0, str(Path(__file__).resolve().parent))
from evaluate import evaluate  # noqa: E402
from patram_client import chat_images  # noqa: E402
from pdf_render import render_pdf_pages_png  # noqa: E402
from satya_auditor import BASELINE_PROMPT, CORRIGENDA_PROMPT, ORIGINAL_PROMPT, _extract_json  # noqa: E402
from satya_firewall import run_firewall  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent


def run_firewall_pdf(pdf_path: Path, case_id: str) -> dict:
    pages = render_pdf_pages_png(pdf_path, max_pages=8)
    t0 = time.perf_counter()
    total_tokens = 0
    model_calls = 1

    res1 = chat_images(ORIGINAL_PROMPT, [pages[0]], max_tokens=800)
    total_tokens += res1["usage"].get("total_tokens", 0)
    try:
        orig = _extract_json(res1["content"])
    except Exception as exc:
        return {
            "case_id": case_id,
            "system": "satya",
            "engine_version": "satya-firewall-v2",
            "provenance": "official_api_export",
            "model": "patram1.5-7B",
            "model_calls": model_calls,
            "total_tokens": total_tokens,
            "execution_seconds": round(time.perf_counter() - t0, 2),
            "parse_error": True,
            "error_detail": str(exc),
            "overall_decision": "PARSE_ERROR",
            "current_requirements": {},
            "confirmed_amendments": [],
            "unresolved_conflicts": [],
            "missing_information": [],
        }

    corrigenda = []
    if len(pages) > 1:
        model_calls += 1
        res2 = chat_images(CORRIGENDA_PROMPT.format(num_pages=len(pages) - 1), pages[1:], max_tokens=1400)
        total_tokens += res2["usage"].get("total_tokens", 0)
        try:
            parsed2 = _extract_json(res2["content"])
            corrigenda = parsed2 if isinstance(parsed2, list) else [parsed2]
        except Exception as exc:
            return {
                "case_id": case_id,
                "system": "satya",
                "engine_version": "satya-firewall-v2",
                "provenance": "official_api_export",
                "model": "patram1.5-7B",
                "model_calls": model_calls,
                "total_tokens": total_tokens,
                "execution_seconds": round(time.perf_counter() - t0, 2),
                "parse_error": True,
                "error_detail": str(exc),
                "overall_decision": "PARSE_ERROR",
                "current_requirements": {},
                "confirmed_amendments": [],
                "unresolved_conflicts": [],
                "missing_information": [],
            }

    out = run_firewall(orig, corrigenda, case_id=case_id)
    out["system"] = "satya"
    out["provenance"] = "official_api_export"
    out["model"] = "patram1.5-7B"
    out["model_calls"] = model_calls
    out["total_tokens"] = total_tokens
    out["execution_seconds"] = round(time.perf_counter() - t0, 2)
    out["parse_error"] = False
    return out


def run_baseline_pdf(pdf_path: Path, case_id: str) -> dict:
    pages = render_pdf_pages_png(pdf_path, max_pages=8)
    t0 = time.perf_counter()
    res = chat_images(BASELINE_PROMPT, pages, max_tokens=1400)
    total_tokens = res["usage"].get("total_tokens", 0)
    elapsed = round(time.perf_counter() - t0, 2)
    try:
        parsed = _extract_json(res["content"])
        if not isinstance(parsed, dict):
            raise ValueError("Not a JSON object")
        parsed.update({
            "case_id": case_id,
            "system": "baseline",
            "provenance": "official_api_export",
            "model": "patram1.5-7B",
            "model_calls": 1,
            "total_tokens": total_tokens,
            "execution_seconds": elapsed,
            "parse_error": False,
        })
        return parsed
    except Exception as exc:
        return {
            "case_id": case_id,
            "system": "baseline",
            "provenance": "official_api_export",
            "model": "patram1.5-7B",
            "model_calls": 1,
            "total_tokens": total_tokens,
            "execution_seconds": elapsed,
            "parse_error": True,
            "error_detail": str(exc),
            "overall_decision": "PARSE_ERROR",
            "current_requirements": {},
            "confirmed_amendments": [],
            "unresolved_conflicts": [],
            "missing_information": [],
        }


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--max-cases", type=int, default=40)
    parser.add_argument("--out-dir", type=Path, default=ROOT / "results" / "satyabench_x_eval")
    args = parser.parse_args()

    manifest = json.loads((ROOT / "data" / "manifests" / "satyabench_x_manifest.json").read_text(encoding="utf-8"))
    satya_dir = args.out_dir / "satya"
    base_dir = args.out_dir / "baseline"
    satya_dir.mkdir(parents=True, exist_ok=True)
    base_dir.mkdir(parents=True, exist_ok=True)

    for entry in manifest["cases"][: args.max_cases]:
        cid = entry["case_id"]
        pdf = ROOT / "data" / "satyabench_x" / cid / f"{cid}_bundle.pdf"
        s_out = satya_dir / f"{cid}.json"
        if not s_out.exists():
            print(f"SATYA-X {cid}...", flush=True)
            s_out.write_text(json.dumps(run_firewall_pdf(pdf, cid), indent=2, ensure_ascii=False), encoding="utf-8")
        b_out = base_dir / f"{cid}.json"
        if not b_out.exists():
            print(f"Baseline-X {cid}...", flush=True)
            b_out.write_text(json.dumps(run_baseline_pdf(pdf, cid), indent=2, ensure_ascii=False), encoding="utf-8")

    summary = evaluate(args.out_dir, ROOT / "data" / "satyabench_x_gt")
    summary_path = args.out_dir / "satyabench_x_summary.json"
    summary_path.write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"Saved SATYABENCH-X summary to {summary_path}")


if __name__ == "__main__":
    main()
