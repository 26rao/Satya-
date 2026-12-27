# SATYA — Smart Tender Amendment Auditor
**Track 1: Paperwork on Autopilot | BharatGen Patram Innovision Hackathon 2026**

## 1. Problem Statement
Indian MSMEs, small contractors, and suppliers participating in government procurement frequently face multi-corrigendum tenders. A single Notice Inviting Tender (NIT) may be followed by several corrigenda revising submission deadlines, Earnest Money Deposit (EMD), turnover thresholds, mandatory certificates, or portal submission procedures. Manually reconciling these documents is error-prone: missing an amendment or letting an unrelated corrigendum overwrite an earlier revision leads to bid disqualification.

## 2. Technical Approach
SATYA automates tender amendment auditing on **BharatGen Playground** using **Patram 1.5** (7B vision-language model) paired with native Check and Review gates:
- **Bundle Ingestion (≤ 8 pages/step):** Reads original tender and sequential corrigenda directly as document images without separate OCR.
- **Field-Level Amendment Resolution (Temporal Evidence Graph):** Models claims using explicit relationships (`SUPERSEDES`, `UNCHANGED`, `CONTRADICTS`, `DIFFERENT_FIELD`, `UNRESOLVED`, `SUPPORTS`). A later corrigendum revising EMD (`"other conditions unchanged"`) preserves an earlier deadline extension rather than erasing it.
- **Trustworthy by Design:** Mismatched tender references, same-day contradictory revisions, ambiguous dates (`"second week of January"`), and missing referenced corrigenda trigger `REVIEW REQUIRED` or `INCOMPLETE` instead of silent guessing.
- **Change Impact Map:** Translates each confirmed revision into practical bidder impact and an actionable checklist grouped by Financial Preparation, Documentation, Eligibility Reassessment, Submission Scheduling, and Human Review.
- **Supplementary Intelligence Workspace:** A static React + TypeScript application (`frontend/`) that visualizes SATYABENCH documents, Temporal Evidence Graphs, Change Impact Maps, and imported Playground evaluation results.

## 3. Evaluation Setup (SATYABENCH)
We constructed **SATYABENCH** (21 synthetic Indian government tender bundles, watermarked as demonstration material, with pre-registered ground truth in `data/ground_truth/`):
- **Development split (5 cases):** Clean tender, deadline extension, sequential partial amendments, conflicting EMDs, mismatched tender reference.
- **Held-out test split (16 cases, distinct org families):** Covers clean tenders, revised EMD, turnover/experience thresholds, additional certificates, 3-step sequential revisions, semantic date distractors (bid opening vs submission deadline), conflicting deadlines, ambiguous dates, wrong tender refs, missing referenced corrigendum, omitted critical fields, submission method changes, and visually degraded/obscured scans.

## 4. Results & Reproducibility
> **Track 1 Native Playground Status:** `workflow/satya-workflow-v4.json` passed all 9 automated checks on the genuine `DEV-01` Playground run. Full 16-case Playground capture is to be recorded in `results/satya/` and scored via `python scripts/evaluate.py --predictions results/ --ground-truth data/ground_truth/`.

### Supplementary Hosted Patram 1.5 API Evaluation (16 Untouched Held-Out Cases)
*(Kept strictly separate from native Playground workflow evaluation; frozen manifest in `results/api_test_eval/frozen_eval_manifest.json`.)*

| Metric | Fair Baseline (Patram 1.5) | SATYA (Patram 1.5 + Engine) |
| --- | --- | --- |
| Decision Accuracy | 11/16 (68.75%) | **16/16 (100.0%)** |
| Parse Failures | 2/16 (`TEST-01`, `TEST-14`) | **0/16** |
| Current Requirement Accuracy | 88/144 (61.11%) | **140/144 (97.22%)** |
| Change Precision / Recall | 7/12 (58.33%) / 7/13 (53.85%) | **10/10 (100%) / 10/13 (76.92%)** |
| Conflict Detection Accuracy | 4/4 (100%) | **4/4 (100%)** |
| Incorrect Accepted (Decision / Req) | 0 / — | **0 / 1** (`TEST-11` EMD) |
| Model Calls / Tokens / Avg Latency | 16 / 91,812 / 7.75s | 30 / 94,692 / 11.40s |

## 5. Limitations, Gaps & Future Work
- **Native Playground vs API Gap:** The native Playground v2 schema (`satya-workflow-v4.json`) handles core extraction, tender-reference checks, conflict/missing flags, and `RESOLVED` / `REVIEW REQUIRED` / `INCOMPLETE` routing; richer features (Temporal Evidence Graph visualization, Amendment Shockwave task reopening, and Bidder Digital Twin) live in the supplementary web app / FastAPI bridge (`scripts/api_server.py`).
- **8-page per-step ceiling:** Large NITs require pre-splitting into relevant NIT + Corrigendum sections.
- **Held-out failure analysis:** All 3 missed changes (`TEST-03`, `TEST-04`, `TEST-13`) were actually extracted by Patram 1.5 but failed strict string containment against ground truth phrasing.
