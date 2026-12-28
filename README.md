# SATYA — Smart Tender Amendment Auditor

**Every amendment understood. Every bid requirement accounted for.**

SATYA helps Indian MSMEs, small contractors, and procurement teams understand what changed across government tender corrigenda, quantify how those changes affect their business capacity, and automatically reopen preparation tasks invalidated by revised terms.

Built for **BharatGen Patram Innovision Hackathon 2026** (**Track 1 — Paperwork on Autopilot**).

---

## Live Production Deployment

| Surface | URL | Status & Notes |
| --- | --- | --- |
| **Frontend (Vercel)** | https://satya-teal.vercel.app/ | Live production UI (`VITE_API_BASE_URL` configured, zero `localhost` calls) |
| **Backend (Render)** | https://satya-backend-osdf.onrender.com/ | Live FastAPI + Patram 1.5 (`GET /api/health` 200, `POST /api/audit/upload` verified on `FINAL-01_bundle.pdf` in `9.79s`) |
| **GitHub Repository** | https://github.com/26rao/Satya- | Public source, workflows, datasets, and reproducible evaluators |

> **Cold-Start & Access Controls:** Render free-tier instances sleep after inactivity (~15–30s wake-up). Server-side safeguards include `PATRAM_API_KEY` stored exclusively in Render secrets, `ALLOWED_ORIGINS` CORS restricted to `https://satya-teal.vercel.app`, `20 MB` & `1–8` page PDF limits, `threading.Semaphore(4)` bounded concurrency, and `60 req/min` per-IP rate limiting.

![SATYA Overview](docs/screenshots/overview_desktop.png)
![SATYA Tender Summary](docs/screenshots/tender_summary_desktop.png)
![SATYA Evaluation Overview](docs/screenshots/evaluation_overview_desktop.png)

---

## Core User Workflow

1. **Upload tender documents** on https://satya-teal.vercel.app/ (or explore a genuine sample audit).
2. **Tender Summary:** Review unresolved issues and deterministic schedule consistency warnings first, inspect prominent EMD/deadline deltas, and review amended requirements above a collapsible unchanged-requirements table.
3. **Document Review:** Inspect side-by-side clauses, page-linked PDF evidence, and the **Tender Time Machine** revision timeline.
4. **Business Impact (`My Business Profile`):** Enter EMD budget, annual turnover, experience, completed works, and certificates to separate tender increases from actual bidder shortfalls.
5. **Action Checklist (`Amendment Shockwave`):** Automatically reopen completed tasks invalidated by confirmed amendments while preserving unaffected work, and export a Bid Readiness PDF/JSON report.
6. **Accuracy & Testing:** Inspect the consolidated evaluation overview and expandable individual API and Native Playground suites.

---

## System Architecture

```mermaid
flowchart LR
  U[Bidder / Judge PDF Upload] --> FE[Vercel React UI]
  FE -->|CORS + HTTPS| API[Render FastAPI Bridge]
  API -->|20MB / 1-8p / Rate Limit| P[BharatGen Patram 1.5 API]
  P -->|Extracted Claims + Quotes| FW[Document Reliability Firewall]
  FW --> TEG[Temporal Evidence Graph]
  TEG --> CE[Tender Consequence Engine]
  CE --> FE
  NW[Native Playground v6 Workflow] -.->|Track 1 Independent Execution| PG[BharatGen Playground]
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for component details, security controls, and failure investigations.

---

## Native Playground Evaluation (Track 1)

### Consolidated Native Challenge (`FINAL-01` – `FINAL-04`): SATYA v6 vs. Native Patram Baseline

Scored with `python scripts/evaluate_native_comparison.py` against identical ground truth ([native_comparison_summary.json](results/native_baseline/native_comparison_summary.json)):

| Bundle | Pages | Expected | SATYA v6 (`satya-workflow-v6.json`) | Native Patram Baseline (`patram-native-baseline.json`) |
| --- | --- | --- | --- | --- |
| `FINAL-01` | 3 | `RESOLVED` | **PASS** (`RESOLVED`, 9/9 fields) | **PASS** (`RESOLVED`, 9/9 fields) |
| `FINAL-02` | 4 | `RESOLVED` | **FAIL** (4-page context overflow; safely rejected) | **FAIL** (4-page context overflow at `e1`) |
| `FINAL-03` | 3 | `REVIEW REQUIRED` | **PASS** (`REVIEW REQUIRED`) | **FAIL** (predicted `INCOMPLETE`; set `effective_emd_amount: 75000`) |
| `FINAL-04` | 3 | `INCOMPLETE` | **PASS*** (`r3` + `r4` dual-routing caveat) | **PASS** (`INCOMPLETE`, flagged missing + obscured) |
| **Total** | — | — | **3/4** (`36/36` orig req, `0` false approvals, `1` context fail) | **2/4** (`0` false approvals, `1` context fail) |

*\*`FINAL-04` intentionally combines a missing Corrigendum-1 and an obscured stamp, triggering both `r3` (`REVIEW REQUIRED`) and `r4` (`INCOMPLETE`) in SATYA v6.*

### Native Coverage Disclosure

- **Completed on `v6`:** `TEST-06`–`TEST-10` (4/4 saved + `TEST-08` inline pass) plus `FINAL-01`–`FINAL-04` (`3/4`).
- **Incomplete Mandatory Native Coverage:** `TEST-01`–`TEST-05` and `TEST-11`–`TEST-16` remain pending on `v6` because BharatGen Playground has no public workflow-execution API (`v4` & `v5` earlier runs are preserved separately). API benchmarks do **not** substitute for native Playground runs.

---

## Supplementary API Benchmarks (Patram 1.5 API)

Kept strictly separate from native Playground runs; reproducible without new inference via `python scripts/reproduce_all_evals.py`:

| Suite | SATYA Decision | Baseline Decision | SATYA Req Accuracy | SATYA Parse Fails |
| --- | --- | --- | --- | --- |
| Development (`5` cases) | **5/5** | 3/5 | — | 0 |
| Frozen Held-Out (`16` cases) | **16/16** | 11/16 | **140/144** strict (`142/144` adj.) | 0 (Baseline: 2) |
| SATYABENCH-X (`40` cases) | **34/40 (85%)** | 14/40 (35%) | **342/360 (95.0%)** | 0 (Baseline: 3) |
| Live Paired Metamorphic | **7/7** | — | — | 0 |

- **Consolidated API Totals:** **56** held-out & challenge cases, **504** requirement-level assessments (`482/504` strict matched), **+50 pp** decision accuracy gain over baseline on SATYABENCH-X, and **45/45** automated engineering tests (`40` Python + `5` Frontend Vitest).

---

## Quickstart & Reproduction

```bash
# 1. Run Python unit tests (40 tests)
python -m unittest discover -s tests -v

# 2. Reproduce all saved evaluation metrics (zero new inference)
python scripts/reproduce_all_evals.py
python scripts/evaluate_native_comparison.py

# 3. Run frontend tests and production build
cd frontend && npm test && npm run build

# 4. Run local live-inference stack (requires PATRAM_API_KEY in .env)
uvicorn scripts.api_server:app --host 127.0.0.1 --port 8000
cd frontend && npm run dev -- --port 5173
```

---

## Data Safety, Limitations & Licences

- **Security:** `.env` is excluded from Git and frontend bundles; `PATRAM_API_KEY` resides exclusively on Render.
- **Known Limitations:** Playground `pages.mode: "all"` hits context overflow at 4+ pages (`FINAL-02`, `TEST-05`); `SATYABENCH-X` has 6 remaining failures out of 40; `TEST-11` had 1 requirement-level false accept while flagging `INCOMPLETE`; all benchmark bundles are synthetic watermarked documents.
- **Model & Licence:** Built on BharatGen `Patram 1.5` (`patram1.5-7B`); repository code is MIT-licensed.
