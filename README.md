# SATYA — Smart Tender Amendment Auditor

**Every amendment understood. Every bid requirement accounted for.**

Submission for **BharatGen Patram Innovision Hackathon 2026 — Track 1: Paperwork on Autopilot**.

SATYA transforms changing Indian government tender documents into evidence-backed, bidder-specific decisions and automatically reopens preparation tasks invalidated by revisions.

---

## Key Capabilities
- **Native Track 1 Playground Workflow (`workflow/satya-workflow-v4.json`):** Independently executable BharatGen Playground v2 workflow (`e1` page-1 baseline, `e2` all-page corrigenda scan, `c1` deterministic integrity/reference/conflict checks, `r1`–`r4` outcome routing).
- **Hosted Patram 1.5 API + Document Reliability Firewall (`scripts/patram_client.py`, `scripts/satya_auditor.py`, `scripts/satya_firewall.py`):** Multimodal page-image inference (`patram1.5-7B`) paired with `TemporalEvidenceGraph` (`SUPERSEDES`, `UNCHANGED`, `CONTRADICTS`, `DIFFERENT_FIELD`, `UNRESOLVED`, `SUPPORTS`) and a 10-point deterministic validation pipeline.
- **Signature Operational Features (`frontend/`):**
  - **Tender Investigation & Time Machine:** 3-panel PDF viewer, filterable Change Register, field-level version history, and word-level evidence redlining.
  - **Tender Consequence Engine, Amendment Shockwave & Bidder Digital Twin:** Distinguishes requirement increases from actual bidder funding shortfalls, quarantines unresolved conflicts, reopens invalidated preparation tasks with history, and exports JSON & ReportLab PDF **Bid Readiness Reports**.
  - **Reliability Observatory & 11-Step Judge Mode:** Displays frozen held-out (`16` cases) and SATYABENCH-X (`40` cases) results separately from native Playground imports, plus a ≤3-minute guided demonstration with Challenge Arena.

---

## Measured Benchmarks (`patram1.5-7B`, Supplementary API — Kept Separate from Playground)

| Suite | Cases | SATYA Decision Acc | Baseline Decision Acc | SATYA Req Acc | SATYA Parse Fails |
| --- | --- | --- | --- | --- | --- |
| Development (`DEV-01`–`DEV-05`) | 5 | **5/5 (100%)** | 3/5 (60%) | 45/45 (100%) | 0/5 |
| Frozen Held-Out (`TEST-01`–`TEST-16`, strict) | 16 | **16/16 (100%)** | 11/16 (68.75%) | 140/144 (97.22%) | 0/16 |
| Frozen Held-Out (semantic-adjudicated) | 16 | **16/16 (100%)** | 11/16 (68.75%) | 142/144 (98.61%) | 0/16 |
| SATYABENCH-X Adversarial (`X-01`–`X-40`) | 40 | **34/40 (85.0%)** | 14/40 (35.0%) | 342/360 (95.0%) | 0/40 |
| Live Paired Metamorphic | 7 pairs | **7/7 passed** | — | — | 0 |

---

## Quick Start & Reproduction

### 1. Run Automated Verification
```powershell
python scripts/validate_workflow.py workflow/satya-workflow-v4.json
python -m unittest discover -s tests -v
cd frontend; npm test; npm run build
```

### 2. Local Live Demo (FastAPI + React)
```powershell
# Copy .env.example to .env and set PATRAM_API_KEY (never commit .env)
uvicorn scripts.api_server:app --host 127.0.0.1 --port 8000

# In a second terminal:
cd frontend
npm run dev
```

### 3. Deployment
- **Static / Recorded-Results Frontend (Vercel):** `frontend/vercel.json` is configured for `Root Directory: frontend` (`npm run build` → `dist/`). Without a public backend, the website runs as a complete recorded-results & benchmark demonstration.
- **FastAPI Backend (`Dockerfile`, `requirements.txt`):** Configure `PATRAM_API_KEY` and `ALLOWED_ORIGINS` in backend environment secrets only. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

---

## Submission Artifacts
- Native Playground Workflow: [workflow/satya-workflow-v4.json](workflow/satya-workflow-v4.json) & [workflow/NATIVE_TEST_MATRIX.md](workflow/NATIVE_TEST_MATRIX.md)
- Architecture & Licences: [docs/architecture.md](docs/architecture.md)
- Two-Page Write-Up: [docs/submission-writeup.md](docs/submission-writeup.md)
- Three-Minute Demo Script: [docs/demo-script.md](docs/demo-script.md)
- Release Audit & Checklist: [RELEASE_AUDIT.md](RELEASE_AUDIT.md) & [FINAL_SUBMISSION_CHECKLIST.md](FINAL_SUBMISSION_CHECKLIST.md)
