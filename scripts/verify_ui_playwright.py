"""Isolated Playwright browser verification across 5 viewports + screenshot capture."""

from __future__ import annotations

from pathlib import Path
import subprocess
import sys
import time
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "docs" / "screenshots"
SHOTS.mkdir(parents=True, exist_ok=True)

VIEWPORTS = [
    ("1440x900", 1440, 900),
    ("1280x800", 1280, 800),
    ("768x1024", 768, 1024),
    ("390x844", 390, 844),
    ("360x800", 360, 800),
]


def main() -> None:
    api = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "scripts.api_server:app", "--host", "127.0.0.1", "--port", "8000"],
        cwd=str(ROOT),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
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
            page.wait_for_selector("text=Never miss a tender change.", timeout=10000)
            page.screenshot(path=str(SHOTS / "01_overview_light.png"), full_page=False)

            page.get_by_role("button", name="Explore a sample audit").click()
            page.wait_for_selector("text=Before vs. current requirements", timeout=5000)
            page.screenshot(path=str(SHOTS / "02_tender_summary.png"), full_page=False)

            page.get_by_role("button", name="Document Review").click()
            page.wait_for_selector("text=Clause & Evidence Review", timeout=5000)
            page.screenshot(path=str(SHOTS / "03_document_review.png"), full_page=False)

            page.get_by_role("button", name="Business Impact").click()
            page.wait_for_selector("text=My Business Profile", timeout=5000)
            page.screenshot(path=str(SHOTS / "04_business_impact.png"), full_page=False)

            page.get_by_role("button", name="Action Checklist").click()
            page.wait_for_selector("text=Simulate amendment update", timeout=5000)
            page.get_by_role("button", name="Simulate amendment update").click()
            page.screenshot(path=str(SHOTS / "05_action_checklist.png"), full_page=False)

            page.get_by_role("button", name="Impact Map").click()
            page.wait_for_selector("text=Amendment Impact Map", timeout=5000)
            page.screenshot(path=str(SHOTS / "06_impact_map.png"), full_page=False)

            page.get_by_role("button", name="Accuracy & Testing").click()
            page.wait_for_selector("text=All benchmark suites are kept strictly separate", timeout=5000)
            page.screenshot(path=str(SHOTS / "07_accuracy_testing.png"), full_page=False)

            # Check all 5 viewports for overflow + Guided Demo
            for label, w, h in VIEWPORTS:
                page.set_viewport_size({"width": w, "height": h})
                overflow = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
                print(f"Viewport {label}: overflow={overflow}")
                if overflow:
                    raise RuntimeError(f"Horizontal overflow at {label}")

            page.get_by_role("button", name="Guided Demo").click()
            page.wait_for_selector("text=Guided Demo (1/8)", timeout=5000)
            for _ in range(7):
                page.get_by_role("button", name="Next", exact=True).click()
            page.wait_for_selector("text=Guided Demo (8/8)", timeout=5000)
            page.screenshot(path=str(SHOTS / "08_guided_demo_mobile.png"), full_page=False)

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
