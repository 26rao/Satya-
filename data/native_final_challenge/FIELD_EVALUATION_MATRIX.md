# SATYA Native Final Challenge — Field-Level Evaluation Matrix

> **Note:** These 4 consolidated bundles (`FINAL-01`–`FINAL-04`) are **supplementary end-to-end workflow tests** for `workflow/satya-workflow-v6.json` (kept frozen). They do **not** replace the mandatory 15-case Track 1 test set.

| Bundle ID | PDF Path | Pages | Expected Decision | Scenarios & Fields Covered | Ground Truth File |
| --- | --- | --- | --- | --- | --- |
| `FINAL-01` | `data/native_final_challenge/FINAL-01/FINAL-01_bundle.pdf` | 3 | `RESOLVED` (`r2`) | Deadline, Bid Opening, EMD, Perf Security, Turnover, Experience, Tech Eligibility (`Class-A HV`), Additional Doc (`CEA Safety`), Portal Submission | `data/native_final_challenge/ground_truth/FINAL-01.json` |
| `FINAL-02` | `data/native_final_challenge/FINAL-02/FINAL-02_bundle.pdf` | 4 | `RESOLVED` (`r2`) | Sequential 3-corrigenda Time Machine: P2 Deadline (`06 Jan`), P3 EMD (`Rs. 85,000`, preserves deadline), P4 Bid Opening (`07 Jan`, deadline unchanged) | `data/native_final_challenge/ground_truth/FINAL-02.json` |
| `FINAL-03` | `data/native_final_challenge/FINAL-03/FINAL-03_bundle.pdf` | 3 | `REVIEW REQUIRED` (`r3`) | Same-day conflicting EMDs (`75k` vs `115k`), Ambiguous date (`third week of Jan`), Mismatched tender ref (`OTHER-99`) | `data/native_final_challenge/ground_truth/FINAL-03.json` |
| `FINAL-04` | `data/native_final_challenge/FINAL-04/FINAL-04_bundle.pdf` | 3 | `INCOMPLETE` (`r4`) | Omitted Original EMD (`[NOT SPECIFIED]`), Missing referenced `Corrigendum-1`, Obscured scan value | `data/native_final_challenge/ground_truth/FINAL-04.json` |
