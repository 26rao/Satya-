# SATYA — Smart Tender Amendment Auditor

**Every amendment understood. Every bid requirement accounted for.**

Submission for **BharatGen Patram Innovision Hackathon 2026 — Track 1: Paperwork on Autopilot**.

## Repository Structure
- `workflow/` — Native BharatGen Playground workflow (`satya-workflow.json` upon export) and `PLAYGROUND_GUIDE.md`.
- `scripts/` — `satya_schema.py` (Temporal Evidence Graph, normalization, impact mapping), `generate_satyabench.py` (synthetic Indian tender generator), and `evaluate.py` (reproducible scoring).
- `data/` — `development/` (5 cases), `test/` (16 held-out cases), `ground_truth/`, and `manifests/satyabench_manifest.json`.
- `results/` — Recorded Playground outputs (`baseline/`, `satya/`) and `RESULT_FORMAT.md`.
- `frontend/` — Supplementary React + TypeScript + Tailwind + React Flow + Recharts intelligence workspace.
- `tests/` — Automated Python unit tests (`tests/test_satya_core.py`) and frontend tests.
- `docs/` — Two-page submission write-up (`submission-writeup.md`) and 3-minute demo script (`demo-script.md`).

## Quick Reproduction

### 1. Generate SATYABENCH Dataset & Run Core Tests
```bash
python scripts/generate_satyabench.py
python -m unittest discover -s tests -v
```

### 2. Run Evaluation on Recorded Playground Outputs
```bash
python scripts/evaluate.py --predictions results/ --ground-truth data/ground_truth/
```

### 3. Launch Supplementary SATYA Web App
```bash
cd frontend
npm install
npm run dev
```

### 4. Native BharatGen Playground Workflow
Follow [workflow/PLAYGROUND_GUIDE.md](workflow/PLAYGROUND_GUIDE.md) to import/run the workflow in `https://playground.bharatgen.com/vision` and export `workflow/satya-workflow.json`.
