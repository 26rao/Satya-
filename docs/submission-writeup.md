# SATYA — Smart Tender Amendment Auditor
**Track 1: Paperwork on Autopilot | BharatGen Patram Innovision Hackathon 2026**
**Live App:** https://satya-teal.vercel.app/ | **Backend:** https://satya-backend-osdf.onrender.com/ | **Repo:** https://github.com/26rao/Satya-

## 1. Problem Statement
Indian MSMEs, small contractors, and suppliers participating in government tenders routinely face multi-corrigendum procurement notices. Successive corrigenda revise submission deadlines, Earnest Money Deposit (EMD), turnover thresholds, mandatory certificates, and portal procedures. Manually reconciling these documents is error-prone: missing an amendment or letting a later EMD corrigendum erase an earlier deadline extension leads to bid disqualification.

## 2. Technical Approach
SATYA pairs **BharatGen Patram 1.5** (`patram1.5-7B`) with deterministic verification across two complementary layers:
- **Independent Track 1 Native Workflow (`workflow/satya-workflow-v6.json`):** Runs directly inside BharatGen Playground (`d1` document → `e1` Page 1 baseline + `e2` corrigenda scan → `c1` deterministic checks → `r1..r4` decision routing to `RESOLVED`, `REVIEW REQUIRED`, or `INCOMPLETE`).
- **Supplementary Hosted Patram 1.5 Workspace (Vercel + Render):**
  - **Document Reliability Firewall & Temporal Evidence Graph:** Models `SUPERSEDES`, `UNCHANGED`, `CONTRADICTS`, `DIFFERENT_FIELD`, `UNRESOLVED`, and `SUPPORTS` deterministically, flagging mismatched tender references, same-day conflicts, and cross-field schedule inconsistencies (e.g., `submission_deadline > bid_opening_date` in `DEV-03`).
  - **My Business Profile (Bidder Digital Twin):** Distinguishes tender requirement increases from actual bidder funding shortfalls and missing certificates.
  - **Amendment Shockwave:** Automatically reopens completed preparation tasks invalidated by confirmed amendments while preserving unaffected work.

## 3. Evaluation & Genuine Results
*(Native Playground and API benchmarks are kept strictly separate and reproducible via `python scripts/reproduce_all_evals.py`.)*

### Native Playground Evaluation (`workflow/satya-workflow-v6.json` vs. `workflow/patram-native-baseline.json`)
- **`FINAL-01`–`FINAL-04` Comparison:** SATYA v6 scored **3/4** (`36/36` orig req accuracy, `0` false approvals, `1` context failure on `FINAL-02`, dual-routing caveat on `FINAL-04`) vs. Native Patram Baseline **2/4** (`0` false approvals, `1` context failure on `FINAL-02`, misclassified `FINAL-03` as `INCOMPLETE` and set `effective_emd_amount: 75000`).
- **`TEST-06`–`TEST-10` on `v6`:** `4/4` saved captures pass + `TEST-08` inline pass.

### Supplementary Hosted Patram 1.5 API Benchmarks (`56` cases, `504` requirement assessments)
- **Frozen Held-Out (`16` cases):** SATYA **16/16 (100%)** decision accuracy, **140/144 (97.2%)** strict / **142/144 (98.6%)** adjudicated reqs, **0/16** parse failures vs. Baseline **11/16 (68.8%)**, **2/16** parse failures.
- **SATYABENCH-X (`40` cases):** SATYA **34/40 (85.0%)** decision accuracy and **342/360 (95.0%)** req accuracy (**+50 pp** decision gain over Baseline **14/40 = 35.0%**), **0** parse failures vs. **3** baseline parse failures.
- **Live Paired Metamorphic (`7` pairs) & Engineering Tests:** **7/7** metamorphic pairs passed; **45/45** automated tests (`40` Python + `5` Frontend Vitest) passed.

## 4. Disclosed Limitations & Gaps
- **Incomplete Mandatory Native Coverage:** `TEST-01`–`TEST-05` and `TEST-11`–`TEST-16` remain pending on `v6` because BharatGen Playground has no public workflow-execution API (`v4` & `v5` earlier runs are preserved separately).
- **Playground Context Ceiling:** `pages.mode: "all"` hits context overflow at 4+ pages (`FINAL-02`, `TEST-05`).
- **Synthetic Benchmark Scope:** All 56 API cases and native bundles are synthetic watermarked tender documents rather than live public-portal tenders.
