"""Semi-automated BharatGen Playground runner using an isolated Playwright Chromium profile.

- Never accesses personal Chrome profile or extracts session tokens.
- Opens headed Chromium with a dedicated profile (~/.satya_playground_profile) for manual sign-in.
- Automates workflow import, PDF upload, run trigger, and saving exported 'All results' JSONs.
- Pauses at human review (r1/r2/r3/r4) so the user approves genuine human review steps.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys
import time
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "results" / "native_v6"
WORKFLOW_PATH = ROOT / "workflow" / "satya-workflow-v6.json"
PROFILE_DIR = Path.home() / ".satya_playground_profile"


def main() -> None:
    parser = argparse.ArgumentParser(description="Run remaining TEST cases on BharatGen Playground via isolated Playwright.")
    parser.add_argument("--cases", nargs="*", default=None, help="Specific case IDs (default: all missing TEST-01..TEST-16).")
    args = parser.parse_args()

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    PROFILE_DIR.mkdir(parents=True, exist_ok=True)

    all_cases = [f"TEST-{i:02d}" for i in range(1, 17)]
    target_cases = args.cases if args.cases else [
        cid for cid in all_cases if not (OUT_DIR / f"{cid}-v6.json").exists()
    ]
    if not target_cases:
        print("All TEST-01..TEST-16 v6 results already exist in results/native_v6/!")
        return

    print(f"Missing v6 cases ({len(target_cases)}): {', '.join(target_cases)}")
    print(f"Isolated browser profile: {PROFILE_DIR}")

    with sync_playwright() as p:
        ctx = p.chromium.launch_persistent_context(
            user_data_dir=str(PROFILE_DIR),
            headless=False,
            accept_downloads=True,
            viewport={"width": 1440, "height": 900},
        )
        page = ctx.pages[0] if ctx.pages else ctx.new_page()
        page.goto("https://playground.bharatgen.com/vision", wait_until="domcontentloaded")

        print("\n[STEP 1] Sign in manually in the opened Chromium window if prompted.")
        input("Press ENTER here once you are inside the BharatGen Playground workflow builder...")

        # Attempt automatic import of satya-workflow-v6.json if an Import file input is present
        file_inputs = page.locator("input[type='file']")
        print(f"\n[STEP 2] Ensure '{WORKFLOW_PATH.name}' is imported (or import it now in UI).")
        print(f"Workflow path: {WORKFLOW_PATH}")
        input("Press ENTER once SATYA v6 is loaded on screen...")

        for cid in target_cases:
            pdf_path = ROOT / "data" / "test" / cid / f"{cid}_bundle.pdf"
            out_path = OUT_DIR / f"{cid}-v6.json"
            if out_path.exists():
                continue

            print(f"\n=== Running {cid} ({pdf_path.name}) ===")
            # Upload PDF into the document block input if found
            try:
                pdf_input = page.locator("input[type='file'][accept*='pdf'], input[type='file']").first
                if pdf_input.count() > 0:
                    pdf_input.set_input_files(str(pdf_path))
                    print(f"Uploaded {pdf_path.name} into document input.")
            except Exception as exc:
                print(f"Auto-upload skipped ({exc}); please drop {pdf_path} manually.")

            # Click Run if visible
            try:
                run_btn = page.get_by_role("button", name="Run").first
                if run_btn.is_visible():
                    run_btn.click()
                    print("Clicked Run. Waiting for e1/e2/c1...")
            except Exception:
                print("Click Run manually in the Playground UI.")

            print("Complete human review (r1 -> r2/r3/r4) in the browser, then click 'All results' / Download result JSON.")
            try:
                with page.expect_download(timeout=180_000) as dl_info:
                    print("Waiting up to 180s for result JSON download...")
                dl = dl_info.value
                tmp_dl = OUT_DIR / f"_tmp_{cid}.json"
                dl.save_as(str(tmp_dl))
                data = json.loads(tmp_dl.read_text(encoding="utf-8"))
                if "decision" not in data:
                    print(f"WARNING: {dl.suggested_filename} looks like a workflow definition, not 'All results' execution JSON! Skipping save.")
                    tmp_dl.unlink(missing_ok=True)
                else:
                    tmp_dl.replace(out_path)
                    print(f"Saved genuine v6 result -> {out_path} ({data['decision']['outcome']['status']})")
            except Exception as exc:
                print(f"Download capture timed out or failed for {cid}: {exc}")
                cont = input("Press ENTER to continue to next case (or 'q' to quit): ").strip().lower()
                if cont == "q":
                    break

        ctx.close()


if __name__ == "__main__":
    main()
