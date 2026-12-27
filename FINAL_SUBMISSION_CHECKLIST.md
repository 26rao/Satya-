# SATYA — Final Submission Checklist (Track 1: Paperwork on Autopilot)

**Deadline:** December 28, 2026  
**Public Repository:** https://github.com/26rao/Satya-

## 1. Official Track 1 Deliverables
- [x] **Importable Native Playground Workflow:** `workflow/satya-workflow-v4.json` (validated `version: 2` schema; `DEV-01` passed all 9 checks in Playground).
- [x] **Labelled Test Cases (≥15 required):** 5 dev (`data/development/`) + 16 held-out test (`data/test/`) + 40 adversarial SATYABENCH-X (`data/satyabench_x/`).
- [ ] **Native Playground Results Table (`TEST-01`–`TEST-16`):** Template ready in `workflow/NATIVE_TEST_MATRIX.md`; requires manual Playground execution (~240 credits) & scoring via `python scripts/evaluate.py --predictions results/ --ground-truth data/ground_truth/`.
- [x] **Supplementary API Evaluation Results (Kept Separate):**
  - Frozen Held-Out (`16` cases): `results/api_test_eval/api_evaluation_summary.json` (SATYA **16/16** decision acc, **140/144** strict / **142/144** adjudicated reqs, **0/16** parse failures vs Baseline **11/16**).
  - SATYABENCH-X (`40` cases): `results/satyabench_x_eval/satyabench_x_summary.json` (SATYA Firewall v2 **34/40** decision acc, **342/360** reqs, **0/40** parse failures vs Baseline **14/40**).
  - Live Metamorphic Patram 1.5 (`7` pairs): `results/metamorphic_live_report.json` (**7/7** passed).
- [x] **Two-Page Write-Up:** `docs/submission-writeup.md`.
- [x] **Three-Minute Demo Script:** `docs/demo-script.md` (aligned with 11-step Judge Mode).
- [ ] **Recorded ≤3-Minute Demo Video:** To be screen-recorded by the user using `docs/demo-script.md`.
- [x] **Screenshots, Architecture, Deployment & Audit:** `docs/screenshots/`, `docs/architecture.md`, `docs/DEPLOYMENT.md`, `RELEASE_AUDIT.md`, `README.md`.

## 2. Deployment & Verification Status
- **Vercel / Static Frontend (`frontend/vercel.json`):** Configured for `npm run build` → `dist/` (`tsc -b && vite build` verified passing). Public Vercel URL not yet deployed (Vercel CLI not installed / awaiting your `vercel --prod` or GitHub-connected Vercel import).
- **FastAPI Backend (`Dockerfile`, `requirements.txt`, `scripts/api_server.py`):** Hardened (`.pdf` + `%PDF-` + ≤20 MB + 1–8 pages + rate limit + bounded concurrency + `ALLOWED_ORIGINS` CORS + server-side `PATRAM_API_KEY`). Verified locally with `TestClient` and Playwright (`0` console/page errors).
- **Tests:** **33/33** Python tests passing; **5/5** Frontend Vitest tests passing.
