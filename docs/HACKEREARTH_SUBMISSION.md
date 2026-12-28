# HackerEarth Submission Answers (Copy-Paste Ready)

## Project Title
**SATYA — Smart Tender Amendment Auditor**

## Tagline
Every amendment understood. Every bid requirement accounted for.

## Problem Statement
Indian MSMEs, small contractors, and procurement teams routinely bid on government tenders followed by multiple corrigenda that alter deadlines, Earnest Money Deposit (EMD), turnover thresholds, mandatory certificates, and portal procedures. Missing a single clause—or letting a later EMD corrigendum overwrite an earlier deadline extension—leads to bid rejection.

## Technical Approach
SATYA pairs **BharatGen Patram 1.5** (`patram1.5-7B`) with deterministic verification:
- **Native Playground Workflow (`workflow/satya-workflow-v6.json`):** Extracts Page 1 baseline (`e1`), scans corrigenda (`e2`), enforces deterministic tender-reference, conflict, and non-empty checks (`c1`), and routes to `r2` (`RESOLVED`), `r3` (`REVIEW REQUIRED`), or `r4` (`INCOMPLETE`).
- **Signature Innovations (Live Web Workspace):**
  - **Amendment Shockwave:** Automatically reopens completed preparation tasks invalidated by confirmed amendments while preserving unaffected tasks.
  - **My Business Profile (Bidder Digital Twin):** Distinguishes requirement increases from actual bidder funding shortfalls and missing certificates.
  - **Schedule Consistency & Reliability Firewall:** Flags cross-field scheduling anomalies (`submission_deadline > bid_opening_date`) and conflicting/missing evidence instead of guessing.

## Evaluation & Honest Limitations
- **Native Playground (`v6` vs. Native Patram Baseline):** `4/4` saved `TEST-*` (`TEST-06, 07, 09, 10`) + `TEST-08` inline pass; on `FINAL-01`–`FINAL-04`, **SATYA v6 scored 3/4** (`36/36` orig req, `0` false approvals, `1` context failure on `FINAL-02`, dual-routing caveat on `FINAL-04`) vs. **Native Patram Baseline (`patram-native-baseline.json`) 2/4** (`0` false approvals, `1` context failure on `FINAL-02`, misclassified `FINAL-03` as `INCOMPLETE` and set `effective_emd_amount: 75000`).
- **Supplementary API Benchmarks (`56` cases, `504` requirement assessments, kept separate from Playground):**
  - Frozen Held-Out (`16` cases): SATYA **16/16 (100%)** decision accuracy, **140/144 (97.2%)** strict / **142/144 (98.6%)** adjudicated reqs, **0/16** parse failures vs. Baseline **11/16 (68.8%)**, **2/16** parse failures.
  - SATYABENCH-X (`40` cases): SATYA **34/40 (85.0%)** decision accuracy & **342/360 (95.0%)** req accuracy (**+50 pp** over Baseline **14/40 = 35.0%**).
  - Live Metamorphic (`7` pairs): **7/7** passed. Automated tests: **45/45** passed.
- **Disclosed Limitations:** Playground `mode: "all"` hits context limits at 4+ pages (`FINAL-02`, `TEST-05`); mandatory native `TEST-01..05` & `TEST-11..16` captures remain incomplete; benchmark documents are synthetic watermarked bundles.

## Links
- **Live Frontend (Vercel):** https://satya-teal.vercel.app/
- **Live Backend (Render):** https://satya-backend-osdf.onrender.com/
- **GitHub Repository:** https://github.com/26rao/Satya-
- **Native Workflow:** `workflow/satya-workflow-v6.json`
- **Native Baseline Workflow:** `workflow/patram-native-baseline.json`
