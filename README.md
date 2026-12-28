<div align="center">

# SATYA

### Smart Tender Amendment Auditor — Never miss what changed.

Evidence-backed tender intelligence that transforms government tender amendments into verified requirement changes, bidder-specific consequences, and actionable preparation checklists.

[Live Application](https://satya-teal.vercel.app/) · [Watch Demo](https://drive.google.com/file/d/1gRg1W8-UNFgfmuDWI5lqQikg3mESuWwf/view?usp=sharing) · [Architecture](ARCHITECTURE.md) · [Evaluation](#8-evaluation-and-benchmark-results) · [Native Workflow](workflow/satya-workflow-v6.json)

![React 19](https://img.shields.io/badge/React-19-183B56?logo=react&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-Python_3-183B56?logo=fastapi&logoColor=white)
![Patram 1.5](https://img.shields.io/badge/BharatGen-Patram_1.5-183B56)
![Tests 45/45](https://img.shields.io/badge/Tests-45%2F45_Passed-15803D)
![Vercel](https://img.shields.io/badge/Frontend-Vercel-17212B?logo=vercel&logoColor=white)
![Render](https://img.shields.io/badge/Backend-Render-183B56?logo=render&logoColor=white)

</div>

[![SATYA Overview Workspace](docs/screenshots/prod_overview.png)](https://satya-teal.vercel.app/)

---

## 1. Centered Product Hero

SATYA pairs **BharatGen Patram 1.5** (`patram1.5-7B`) with deterministic verification so Indian procurement teams can audit multi-corrigendum government tenders without missing revised clauses, misinterpreting partial updates, or overlooking financial shortfalls.

---

## 2. Quick Navigation and Live Demonstration Links

| Resource | Destination | Notes |
| --- | --- | --- |
| **Live Application** | https://satya-teal.vercel.app/ | Production React workspace on Vercel |
| **Backend API** | https://satya-backend-osdf.onrender.com/ | FastAPI + Patram 1.5 bridge on Render |
| **Backend Health** | https://satya-backend-osdf.onrender.com/api/health | Live status (`patram_configured`, `patram1.5-7B`) |
| **GitHub Repository** | https://github.com/26rao/Satya- | Source, workflows, datasets, and evaluators |

**Jump to section:** [Product Overview](#3-product-overview) · [Walkthrough](#5-product-walkthrough) · [Innovations](#6-signature-innovations) · [Evaluation](#8-evaluation-and-benchmark-results) · [Architecture](#10-system-architecture) · [Getting Started](#12-getting-started) · [Native Playground](#13-native-playground-reproduction)

---

## 3. Product Overview

**Target Users:** Indian MSMEs, government contractors, suppliers, and bid/procurement teams.

**Primary Product Journey:**

`Upload documents` → `Identify changes` → `Verify evidence` → `Understand business impact` → `Update preparation tasks`

Within seconds of opening a tender bundle, SATYA surfaces unresolved conflicts first, highlights amended clauses with exact page anchors, calculates bidder-specific EMD or turnover shortfalls, and reopens any previously completed preparation work invalidated by new corrigenda.

---

## 4. Real-World Problem

Indian government Notices Inviting Tender (NITs) are routinely followed by multiple corrigenda revising submission deadlines, Earnest Money Deposit (EMD), turnover thresholds, mandatory certificates, and portal procedures. Reading these PDFs manually introduces three costly failure modes:

- **Silent misses:** Overlooking a single new certificate or eligibility change in a later corrigendum disqualifies an otherwise eligible bid.
- **False overwriting:** Assuming a later EMD-only corrigendum replaces an earlier deadline extension erases valid prior revisions.
- **Unnoticed conflicts & schedule bugs:** Same-day contradictory corrigenda or a revised submission deadline falling after the technical bid opening date go undetected until submission fails.

---

## 5. Product Walkthrough

All screenshots below are captured directly from the live production deployment at [satya-teal.vercel.app](https://satya-teal.vercel.app/).

| Overview & Interactive Pipeline | Tender Summary |
| --- | --- |
| ![SATYA Overview](docs/screenshots/prod_overview.png) | ![SATYA Tender Summary](docs/screenshots/prod_summary.png) |
| Upload tenders or step through the genuine `DEV-03` document-to-decision preview. | Unresolved warnings first, financial/deadline deltas, amended rows above collapsible unchanged terms. |

| Document Review | Business Impact |
| --- | --- |
| ![SATYA Document Review](docs/screenshots/prod_review.png) | ![SATYA Business Impact](docs/screenshots/prod_impact.png) |
| Page-linked PDF viewer alongside clause redlining and Tender Time Machine history. | Enter EMD budget, turnover, and certificates to separate requirement increases from actual shortfalls. |

| Action Checklist | Impact Map |
| --- | --- |
| ![SATYA Action Checklist](docs/screenshots/prod_checklist.png) | ![SATYA Impact Map](docs/screenshots/prod_map.png) |
| Amendment Shockwave reopens invalidated tasks while preserving unaffected work; exports PDF/JSON. | Interactive React Flow graph tracing corrigendum page → requirement → impact → action. |

| Accuracy & Testing | Guided Demo |
| --- | --- |
| ![SATYA Accuracy & Testing](docs/screenshots/prod_evaluation.png) | ![SATYA Guided Demo](docs/screenshots/prod_guided_demo.png) |
| Consolidated evaluation overview with baseline charts and strictly separated benchmark suites. | Eight-step jury walkthrough covering confirmed changes, shockwave, conflicts, and evaluation. |

---

## 6. Signature Innovations

- **Temporal Evidence Graph:** Tracks requirement revisions across documents using `SUPERSEDES`, `UNCHANGED`, `CONTRADICTS`, `DIFFERENT_FIELD`, `UNRESOLVED`, and `SUPPORTS` relationships.
- **Amendment Shockwave:** Reopens completed preparation tasks invalidated by confirmed amendments with explicit reasons while preserving unaffected work.
- **Bidder Digital Twin (`My Business Profile`):** Calculates bidder-specific financial shortfalls, requirement compatibility, and missing documentation against confirmed terms.
- **Tender Time Machine:** Displays field-level revision history with clickable original and amended page evidence.
- **Tender Consequence Engine:** Connects confirmed document changes to business consequences and preparation actions while quarantining unresolved fields.
- **Document Reliability Firewall:** Flags unsupported, ambiguous, mismatched-reference, or conflicting information instead of guessing.
- **Judge Challenge Arena:** Provides reproducible walkthroughs of difficult tender scenarios inside Guided Demo.

---

## 7. End-to-End Workflow

SATYA maintains two distinct execution paths:
1. **Track 1 Native Playground Workflow ([satya-workflow-v6.json](workflow/satya-workflow-v6.json)):** Independently executable inside BharatGen Playground using native `document`, `extract`, `check`, and `review` blocks.
2. **Supplementary API-Powered Workspace:** Uses hosted Patram 1.5 inference for structured claim extraction, followed by deterministic Python/TypeScript resolution, consequence mapping, and interactive evidence review.

```mermaid
flowchart LR
  A[Original Tender & Corrigenda] --> B[Extracted Requirement Claims]
  B --> C[Temporal Evidence Graph]
  C --> D[Conflict & Completeness Checks]
  D -->|Confirmed| E[Confirmed Requirements]
  D -->|Ambiguous / Missing| F[Unresolved / Escalated]
  E --> G[Bidder Digital Twin]
  G --> H[Amendment Shockwave]
  H --> I[Updated Action Checklist & PDF Report]
```

---

## 8. Evaluation and Benchmark Results

All metrics are derived directly from saved artifacts and kept strictly separate across **API Benchmarks**, **Native Playground**, **Live Metamorphic**, and **Automated Engineering Tests**:

- **56** held-out and extended API document cases (`16` Frozen Held-Out + `40` SATYABENCH-X, `0` SATYA parse failures vs. `5` baseline parse failures).
- **504** requirement-level API assessments (`482/504` strict matched across 9 fields per case).
- **+50 percentage-point** decision accuracy gain over the fair baseline on **SATYABENCH-X** (`85.0%` vs. `35.0%`).
- **+25 percentage-point** gain on the 4 **Native Consolidated Challenge** bundles (`3/4` vs. `2/4`).
- **7/7** live paired metamorphic Patram 1.5 experiments passed ([metamorphic_live_report.json](results/metamorphic_live_report.json)).
- **45/45** automated engineering tests passed (`40` Python unit/firewall/workflow tests + `5` Frontend Vitest tests).

### API Benchmark Comparison (Patram 1.5 API — Separate from Native Playground)

| Benchmark | Plain Patram Baseline | SATYA | Raw Artifact |
| --- | ---: | ---: | --- |
| Frozen held-out decision accuracy (`16` cases) | `11/16` (`68.75%`) | **`16/16` (`100%`)** | [api_evaluation_summary.json](results/api_test_eval/api_evaluation_summary.json) |
| Frozen held-out requirement accuracy (`144` reqs) | `88/144` (`61.11%`) | **`140/144` (`97.22%` strict)** | [frozen_eval_manifest.json](results/api_test_eval/frozen_eval_manifest.json) |
| SATYABENCH-X decision accuracy (`40` cases) | `14/40` (`35.0%`) | **`34/40` (`85.0%`)** | [satyabench_x_summary.json](results/satyabench_x_eval/satyabench_x_summary.json) |
| SATYABENCH-X requirement accuracy (`360` reqs) | `288/360` (`80.0%`) | **`342/360` (`95.0%`)** | [satyabench_x_summary.json](results/satyabench_x_eval/satyabench_x_summary.json) |

### Native Playground Comparison (`FINAL-01` – `FINAL-04`)

| Method | Successful Challenge Cases | Context Failures | Incorrect Approvals | Raw Artifact |
| --- | ---: | ---: | ---: | --- |
| Native Patram baseline ([patram-native-baseline.json](workflow/patram-native-baseline.json)) | `2/4` (`50%`) | `1` (`FINAL-02`) | `0` | [native_comparison_summary.json](results/native_baseline/native_comparison_summary.json) |
| **SATYA v6** ([satya-workflow-v6.json](workflow/satya-workflow-v6.json)) | **`3/4` (`75%`)*** | `1` (`FINAL-02`) | `0` | [native_comparison_summary.json](results/native_baseline/native_comparison_summary.json) |

*\*`FINAL-04` dual-routing caveat: `FINAL-04` intentionally combines a missing referenced `Corrigendum-1` and an obscured stamp, triggering both `r3` (`REVIEW REQUIRED`) and `r4` (`INCOMPLETE`) in SATYA v6.*

**Failure Analysis Highlights:**
- **Frozen Held-Out (`16`):** `140/144` strict (`142/144` semantic-adjudicated); `1` requirement-level false accept (`TEST-11` retained EMD while the overall decision flagged `INCOMPLETE`).
- **SATYABENCH-X (`40`):** `6/40` decision failures remain preserved in [satyabench_x_summary.json](results/satyabench_x_eval/satyabench_x_summary.json); `0` parse failures vs. `3` baseline parse failures.
- **Native Playground:** `FINAL-02` (4 pages) hit the Playground context limit on both `v6` and baseline; baseline misclassified `FINAL-03` as `INCOMPLETE` and set `effective_emd_amount: 75000`.

---

## 9. Reliability and Failure Handling

- **Deterministic Schedule Consistency Warning:** Flags cross-field anomalies when an amended submission deadline falls after the bid opening date (such as `DEV-03`: 31 Dec submission vs. 29 Dec opening) without altering frozen evaluation metrics.
- **Abstention over Guessing:** Mismatched tender references, same-day contradictions, and missing referenced documents escalate to `REVIEW REQUIRED` or `INCOMPLETE`.
- **Zero Parse Failures:** Structured normalization and deterministic validation reduced API parse failures from `5/56` (baseline) to `0/56` (SATYA).

---

## 10. System Architecture

```mermaid
flowchart TB
  U[User / Bidder] --> V[Vercel React Frontend]
  V -->|HTTPS + CORS| R[Render FastAPI Backend]
  R -->|pypdfium2 Page Render| P[Official BharatGen Patram 1.5 API]
  P -->|Structured Claim Extraction| D[Deterministic Verification & Firewall]
  D -->|Evidence-Backed Audit Response| V
  N[Native Playground v6 Workflow] -.->|Independent Track 1 Path| PG[BharatGen Playground]
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for full system internals, why CORD/FUNSD are insufficient, and detailed `FINAL-02` / `FINAL-04` failure investigations.

---

## 11. Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion, React Flow (`@xyflow/react`), Recharts, Lucide React |
| **Backend** | Python 3.13, FastAPI, Uvicorn, Pydantic, ReportLab, `pypdfium2`, Requests |
| **AI & Document Processing** | BharatGen Patram 1.5 (`patram1.5-7B` via `/chat/completions` multimodal image input), BharatGen Playground v2 workflow engine |
| **Verification & Evaluation** | Custom Python Document Reliability Firewall, Temporal Evidence Graph, Tender Consequence Engine, reproducible evaluators |
| **Testing** | Python `unittest` (`40` tests), Vitest + Testing Library (`5` tests), Playwright (isolated headless verification) |
| **Deployment** | Vercel (static frontend), Render (FastAPI backend), Docker (`Dockerfile`) |

---

## 12. Getting Started

### Local Setup

```bash
git clone https://github.com/26rao/Satya-.git
cd Satya-

# Backend
pip install -r requirements.txt
cp .env.example .env   # Add your PATRAM_API_KEY in .env (never commit .env)
uvicorn scripts.api_server:app --host 127.0.0.1 --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev -- --port 5173
```

### Tests & Reproducible Evaluation (No New Inference Credits Used)

```bash
# Score saved API & Native evaluation artifacts (no new inference)
python scripts/reproduce_all_evals.py
python scripts/evaluate_native_comparison.py

# Run all 40 Python unit, firewall, and workflow tests
python -m unittest discover -s tests -v

# Run all 5 frontend Vitest tests
cd frontend && npm test
```

> Scoring saved predictions via `reproduce_all_evals.py` and `evaluate_native_comparison.py` consumes **0** credits; running `scripts/api_server.py` or live benchmark scripts executes **new** Patram 1.5 inference.

---

## 13. Native Playground Reproduction

Judges can test SATYA's Track 1 workflows independently in [BharatGen Playground](https://playground.bharatgen.com/vision):

1. Import [workflow/satya-workflow-v6.json](workflow/satya-workflow-v6.json) (or [workflow/patram-native-baseline.json](workflow/patram-native-baseline.json) for baseline comparison).
2. Upload challenge bundles from [data/native_final_challenge/](data/native_final_challenge/) (`FINAL-01`–`FINAL-04`) or [data/test/](data/test/).
3. Export execution results via **All results** and compare against [data/native_final_challenge/ground_truth/](data/native_final_challenge/ground_truth/) and [results/native_baseline/](results/native_baseline/) using `python scripts/evaluate_native_comparison.py`.

---

## 14. Repository Structure

```text
Satya-/
├── data/               # SATYABENCH (21), SATYABENCH-X (40), native challenge bundles & ground truth
├── docs/               # Submission write-up, 3-min demo script, HackerEarth answers & screenshots
├── frontend/           # React + TypeScript + Vite web application
├── results/            # Frozen API, SATYABENCH-X, metamorphic, and native Playground outputs
├── scripts/            # FastAPI bridge, Patram client, firewall, auditor, and evaluators
├── tests/              # 40 Python unit, security, firewall, and workflow truth-table tests
├── workflow/           # Importable BharatGen Playground workflows (v1–v6 + native baseline)
├── ARCHITECTURE.md     # Detailed system architecture and failure investigations
├── Dockerfile          # Container configuration for FastAPI backend
└── requirements.txt    # Python dependencies
```

---

## 15. Security, Data Safety and Limitations

- **Implemented Safeguards:** `PATRAM_API_KEY` is stored exclusively server-side on Render (never in Git or frontend bundles); `ALLOWED_ORIGINS` restricts production CORS to `https://satya-teal.vercel.app`; uploads enforce `%PDF-` headers, `20 MB` max size, `1–8` pages, `60s` upstream Patram timeouts, `60 req/min` per-IP rate limiting, `threading.Semaphore(4)` bounded concurrency, and temp-file cleanup.
- **Public Inference Note:** The Render `/api/audit/upload` endpoint is rate-limited and bounded but does not require per-user login; Render free-tier cold starts take ~15–30 seconds on first wake-up.
- **Known Limitations & Disclosures:**
  - `FINAL-02` (4 pages) fails in Playground `mode: "all"` due to context limits.
  - `FINAL-04` triggers dual routing (`r3` + `r4`) in SATYA v6.
  - Mandatory native `TEST-01`–`TEST-05` and `TEST-11`–`TEST-16` captures remain incomplete on `v6` (`TEST-06`–`10` + `FINAL-01`–`04` captured); API benchmarks do not replace native Playground runs.
  - All benchmark datasets are synthetic watermarked procurement bundles.
  - **SATYA is an advisory audit tool and does not guarantee legal bidder eligibility.**

---

## 16. Competition Submission and Acknowledgements

Submitted to **BharatGen Patram Innovision Hackathon 2026** — **Track 1: Paperwork on Autopilot**.

- **Native Track 1 Workflow:** [workflow/satya-workflow-v6.json](workflow/satya-workflow-v6.json)
- **Native Baseline Workflow:** [workflow/patram-native-baseline.json](workflow/patram-native-baseline.json)
- **Evaluation Evidence:** [results/native_baseline/native_comparison_summary.json](results/native_baseline/native_comparison_summary.json) · [results/api_test_eval/api_evaluation_summary.json](results/api_test_eval/api_evaluation_summary.json) · [results/satyabench_x_eval/satyabench_x_summary.json](results/satyabench_x_eval/satyabench_x_summary.json)
- **Documentation:** [ARCHITECTURE.md](ARCHITECTURE.md) · [Submission Write-Up](docs/submission-writeup.md) · [3-Minute Demo Script](docs/demo-script.md) · [HackerEarth Answers](docs/HACKEREARTH_SUBMISSION.md)

Built with **BharatGen Patram 1.5** and **HackerEarth**.
