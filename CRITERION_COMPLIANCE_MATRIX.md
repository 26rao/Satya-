# SATYA — Criterion-by-Criterion Compliance Matrix (100-Point Rubric)

*(Status key: **VERIFIED** = backed by runnable code/artifacts; **PARTIAL** = implemented with explicit remaining manual step; **MISSING** = not yet captured.)*

| Criterion | Requirement | Status | Supporting Artifact(s) |
| --- | --- | --- | --- |
| **Evaluation Quality (25 pts)** | ≥15 labelled test cases + edge cases | **VERIFIED** | `data/test/` (`16` cases), `data/satyabench_x/` (`40`), `data/native_challenge/` (`7`), `data/native_final_challenge/` (`4`) |
| | Single reproducible evaluation command (scores saved outputs) | **VERIFIED** | `python scripts/reproduce_all_evals.py` & `python scripts/evaluate.py` |
| | Native Playground Baseline workflow | **VERIFIED** | `workflow/patram-native-baseline.json` + `scripts/evaluate_native_comparison.py` |
| | Public Indian tender evaluation (3–5 cases) | **MISSING** | Synthetic watermarked tenders only (no public-portal claims made) |
| **Results (25 pts)** | Frozen 16-case API Baseline vs SATYA | **VERIFIED** | `results/api_test_eval/api_evaluation_summary.json` (`16/16` vs `11/16`), `adjudication_report.json` |
| | SATYABENCH-X 40-case + Live Metamorphic 7-pair | **VERIFIED** | `results/satyabench_x_eval/satyabench_x_summary.json` (`34/40` vs `14/40`), `results/metamorphic_live_report.json` (`7/7`) |
| | Native Playground Baseline comparison (`FINAL-01..04`) | **VERIFIED** | `results/native_baseline/native_comparison_summary.json` (`SATYA v6 3/4` vs `Baseline 2/4`, `0` false approvals) |
| | Complete 15+ native Playground `v6` captures | **PARTIAL** | `v6` has `TEST-06..10` + `FINAL-01..04` (`3/4`); `TEST-01..05, 11..16` pending manual Playground execution |
| **Use of Patram 1.5 (20 pts)** | Importable native Playground `v2` workflow (`satya-workflow-v6.json`) | **VERIFIED** | `workflow/satya-workflow-v6.json` (validated + executed on `TEST-06..10`, `FINAL-01..04`) |
| | Hosted Patram 1.5 API (`patram1.5-7B`) + abstention + page evidence | **VERIFIED** | `scripts/patram_client.py`, `scripts/satya_auditor.py`, `scripts/satya_firewall.py` |
| **Problem & Impact (15 pts)** | Real-world MSME impact, Amendment Shockwave, My Business Profile | **VERIFIED** | `frontend/src/utils/consequenceEngine.ts`, `BidderTwinPanel.tsx`, `ActionChecklistScreen.tsx` |
| **Demo & Docs (15 pts)** | Polished light-mode UI + 5-viewport Playwright check (`0` console errors) | **VERIFIED** | `frontend/`, `docs/screenshots/`, `scripts/verify_ui_playwright.py` |
| | README, Architecture, 2-page Write-up, 3-min Script, HackerEarth Answers | **VERIFIED** | `README.md`, `ARCHITECTURE.md`, `docs/submission-writeup.md`, `docs/demo-script.md`, `docs/HACKEREARTH_SUBMISSION.md` |
| | Recorded ≤3-minute demo video | **MISSING** | Script ready (`docs/demo-script.md`); user screen recording pending |
