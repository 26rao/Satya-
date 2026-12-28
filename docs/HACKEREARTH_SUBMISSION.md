# HackerEarth Submission Answers (Copy-Paste Ready)

## Project Title
**SATYA — Smart Tender Amendment Auditor**

## Tagline
Every amendment understood. Every bid requirement accounted for.

## Problem Statement
Indian MSMEs, small contractors, and procurement teams routinely bid on government tenders followed by multiple corrigenda that alter deadlines, Earnest Money Deposit (EMD), turnover thresholds, mandatory certificates, and portal procedures. Missing a single clause—or letting a later EMD corrigendum overwrite an earlier deadline extension—leads to bid rejection.

## Technical Approach
SATYA pairs **BharatGen Patram 1.5** (`patram1.5-7B`) with deterministic verification:
- **Native Playground Workflow (`workflow/satya-workflow-v6.json`):** Extracts Page 1 baseline (`e1`), scans corrigenda (`e2`), enforces deterministic tender-reference, conflict, and non-empty checks (`c1`), and routes to `r2` (`RESOLVED`), `r3` (`REVIEW REQUIRED`), or `r4` (`INCOMPLETE`). On `FINAL-01` (3 pages), `v6` extracted all 9 amended fields (10/10 checks); on `FINAL-03`, it caught mismatched tender ref `WPDC/2026/OTHER-99`, conflicting same-day EMDs, and a vague date (`r3`).
- **Signature Innovations (Supplementary Workspace):**
  - **Amendment Shockwave:** Reopens previously completed preparation tasks when a confirmed amendment invalidates them, while preserving unaffected tasks.
  - **My Business Profile (Bidder Digital Twin):** Distinguishes requirement increases from actual bidder funding shortfalls and missing certificates.

## Evaluation & Honest Limitations
- **Supplementary API Benchmarks (`patram1.5-7B`, kept separate from Playground):**
  - Frozen Held-Out (`16` cases): SATYA **16/16 (100%)** decision accuracy, **140/144 (97.22%)** strict / **142/144 (98.61%)** adjudicated reqs, **0/16** parse failures vs Baseline **11/16 (68.75%)**, **2/16** parse failures.
  - SATYABENCH-X (`40` cases): SATYA Firewall v2 **34/40 (85.0%)** decision accuracy vs Baseline **14/40 (35.0%)**.
  - Live Metamorphic (`7` pairs): **7/7** passed.
- **Native Playground (`v6` vs. Native Patram Baseline):** `4/4` saved `TEST-*` (`TEST-06, 07, 09, 10`) + `TEST-08` inline pass; on `FINAL-01`–`FINAL-04`, **SATYA v6 scored 3/4** (`36/36` orig req, `0` false approvals, `1` context failure on `FINAL-02`, dual-routing caveat on `FINAL-04`) vs **Native Patram Baseline (`patram-native-baseline.json`) 2/4** (`0` false approvals, `1` context failure on `FINAL-02`, misclassified `FINAL-03` as `INCOMPLETE` and set `effective_emd_amount: 75000`).
- **Limitations:** Playground `mode: "all"` hits context limits at 4+ pages; native `TEST-01..05` & `TEST-11..16` captures remain manual Playground steps.

## Links
- **GitHub Repository:** https://github.com/26rao/Satya-
- **Native Workflow:** `workflow/satya-workflow-v6.json`
- **Native Baseline Workflow:** `workflow/patram-native-baseline.json`
