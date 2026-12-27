"""Isolated Playwright browser verification + screenshot capture for SATYA."""

from __future__ import annotations

from pathlib import Path
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "docs" / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)


def main() -> None:
    api = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "scripts.api_server:app", "--host", "127.0.0.1", "--port", "8000"],
        cwd=str(ROOT),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    # Start preview server for built frontend/dist
    preview = subprocess.Popen(
        ["npm", "run", "preview", "--", "--port", "4173", "--host", "127.0.0.1"],
        cwd=str(ROOT / "frontend"),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        shell=True,
    )
    time.sleep(3)
    console_errors: list[str] = []
    page_errors: list[str] = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(headless=True)
            page = browser.new_page(viewport={"width": 1440, "height": 900})
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("pageerror", lambda err: page_errors.append(str(err)))

            page.goto("http://127.0.0.1:4173", wait_until="networkidle")
            page.wait_for_selector("text=Change Register & Current Requirements", timeout=10000)
            page.screenshot(path=str(SHOTS / "01_investigation_desktop.png"), full_page=False)

            # Screen 2: Impact Map + Digital Twin + Shockwave
            page.get_by_role("button", name="Change Impact Map").click()
            page.wait_for_selector("text=Bidder Digital Twin", timeout=5000)
            page.get_by_role("button", name="Trigger Amendment Shockwave").click()
            page.screenshot(path=str(SHOTS / "02_impact_shockwave.png"), full_page=False)

            # Screen 3: Evidence Lab
            page.get_by_role("button", name="Evidence Lab").click()
            page.wait_for_selector("text=Temporal Evidence Graph", timeout=5000)
            page.screenshot(path=str(SHOTS / "03_evidence_lab.png"), full_page=False)

            # Screen 4: Reliability Observatory
            page.get_by_role("button", name="Evaluation").click()
            page.wait_for_selector("text=Reliability Observatory", timeout=5000)
            page.screenshot(path=str(SHOTS / "04_reliability_observatory.png"), full_page=False)

            # Judge Mode + Mobile viewport check
            page.set_viewport_size({"width": 390, "height": 844})
            page.get_by_role("button", name="Judge Mode").click()
            page.wait_for_selector("text=Judge Mode (1/11)", timeout=5000)
            page.screenshot(path=str(SHOTS / "05_judge_mode_mobile.png"), full_page=False)

            # Step through Judge Mode to 11/11
            for _ in range(10):
                page.get_by_role("button", name="Next", exact=True).click()
            page.wait_for_selector("text=Judge Mode (11/11)", timeout=5000)

            browser.close()
    finally:
        preview.terminate()
        api.terminate()
        preview.wait(timeout=5)
        api.wait(timeout=5)

    print(f"Screenshots saved to {SHOTS}")
    print(f"Console errors: {len(console_errors)}, Page errors: {len(page_errors)}")
    if console_errors or page_errors:
        print("ERRORS:", console_errors, page_errors)
        sys.exit(1)


if __name__ == "__main__":
    main()
