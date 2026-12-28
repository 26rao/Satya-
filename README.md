# SATYA — Smart Tender Amendment Auditor

**Every amendment understood. Every bid requirement accounted for.**

SATYA helps Indian MSMEs, contractors, and procurement teams understand what changed across government tender corrigenda, how those changes affect their business capacity, and which preparation tasks need immediate attention.

Built for **BharatGen Patram Innovision Hackathon 2026** (**Track 1 — Paperwork on Autopilot**).

---

## Live Demo & Screenshots

- **Local Live Application:** `http://localhost:5173` (with FastAPI backend at `http://127.0.0.1:8000`)
- **Public Deployment Status:** Static recorded-results frontend is configured for Vercel (`frontend/vercel.json`, `frontend/dist` verified) without exposing `PATRAM_API_KEY` or calling `localhost` from hosted visitors. Vercel CLI is currently logged out (`vercel login` required to publish). No paid backend hosting was provisioned.

![SATYA Overview](docs/screenshots/overview_desktop.png)
![SATYA Tender Summary](docs/screenshots/tender_summary_desktop.png)
![SATYA Native Comparison](docs/screenshots/evaluation_native_comparison.png)

---

## Core User Workflow

1. **Upload tender documents** (or explore a genuine sample audit on the landing workspace).
2. **Tender Summary:** Review unresolved issues and deterministic schedule consistency warnings first, inspect prominent financial/deadline deltas, and review changed requirements above a collapsible unchanged-requirements section.
3. **Document Review:** Inspect side-by-side clauses, page-linked PDF evidence, and the **Tender Time Machine** revision timeline.
4. **Business Impact (`My Business Profile`):** Enter EMD budget, annual turnover, experience, completed works, and certificates to separate requirement increases from actual bidder shortfalls.
5. **Action Checklist (`Amendment Shockwave`):** Automatically reopen completed tasks invalidated by confirmed amendments while preserving unaffected work, and export a Bid Readiness PDF/JSON report.
6. **Accuracy & Testing:** Inspect strictly separated API and Native Playground evaluation suites.

---

## Architecture

See [ARCHITECTURE.md](ARCHITECTURE.md) for full details and component diagrams.

- **Track 1 Native Playground Workflow:** [workflow/satya-workflow-v6.json](workflow/satya-workflow-v6.json) (independently executable in BharatGen Playground without the custom website).
- **Native Playground Baseline:** [workflow/patram-native-baseline.json](workflow/patram-native-baseline.json) (same `Patram 1.5` model, direct evidence-aware extraction, no SATYA deterministic `c1` checks or `r2`/`r3`/`r4` routing).
- **Supplementary API & Deterministic Engine:** FastAPI (`scripts/api_server.py`) + Patram 1.5 (`patram1.5-7B` at `https://api-fnvaqy8u.bharatgen.com/v1/chat/completions`) + Document Reliability Firewall (`satya/firewall.py`) + Temporal Evidence Graph (`satya/evidence_graph.py`) + Tender Consequence Engine.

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

- **Completed on `v6`:** `TEST-06`–`TEST-10` (5/5 saved + inline pass) plus `FINAL-01`–`FINAL-04` (3/4).
- **Incomplete Mandatory Native Coverage:** `TEST-01`–`TEST-05` and `TEST-11`–`TEST-16` remain pending on `v6` because BharatGen Playground has no public workflow-execution API (`v4` & `v5` earlier results are preserved separately). API benchmarks below do **not** substitute for native Playground runs.

---

## Supplementary API Benchmarks (Patram 1.5 API)

Kept strictly separate from native Playground runs; reproducible without new inference via `python scripts/reproduce_all_evals.py`:

| Suite | SATYA Decision | Baseline Decision | SATYA Req Accuracy | SATYA Parse Fails |
| --- | --- | --- | --- | --- |
| Development (`5` cases) | **5/5** | 3/5 | — | 0 |
| Frozen Held-Out (`16` cases) | **16/16** | 11/16 | **140/144** strict (`142/144` adj.) | 0 (Baseline: 2) |
| SATYABENCH-X (`40` cases) | **34/40** | 14/40 | **342/360** | 0 (Baseline: 3) |
| Live Paired Metamorphic | **7/7** | — | — | 0 |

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

# 4. Start local backend (requires PATRAM_API_KEY in .env) & frontend
uvicorn scripts.api_server:app --host 127.0.0.1 --port 8000
cd frontend && npm run dev -- --port 5173
```

---

## Data Safety, Limitations & Licences

- **Security:** `.env` is excluded from Git and frontend bundles; hosted static builds never call `localhost`.
- **Known Limitations:** Playground `pages.mode: "all"` hits context overflow at 4+ pages (`FINAL-02`, `TEST-05`); SATYABENCH-X has 6 remaining failures out of 40 cases; all benchmark bundles are synthetic watermarked procurement documents.
- **Model & Licence:** Built on BharatGen `Patram 1.5` (`patram1.5-7B`); repository code is MIT-licensed.
