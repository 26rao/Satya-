# SATYA Native Final Challenge — Field-Level Evaluation Matrix

> **Note:** These 4 consolidated bundles (`FINAL-01`–`FINAL-04`) are **supplementary end-to-end workflow tests** for `workflow/satya-workflow-v6.json` (kept frozen). They do **not** replace the mandatory 15-case Track 1 test set.

| Bundle ID | PDF Path | Pages | Expected Decision | Actual `v6` Result | Pass/Fail | Result File |
| --- | --- | --- | --- | --- | --- | --- |
| `FINAL-01` | `data/native_final_challenge/FINAL-01/FINAL-01_bundle.pdf` | 3 | `RESOLVED` (`r2`) | `RESOLVED` (`r2`, all 9 amended fields extracted, 10/10 checks) | **PASS** | `results/native_final_challenge/FINAL-01-v6.json` |
| `FINAL-02` | `data/native_final_challenge/FINAL-02/FINAL-02_bundle.pdf` | 4 | `RESOLVED` (`r2`) | `e2` context-limit error (`"This chat has filled the model's context"`), safely rejected at `c1` | **FAIL (Context Limit at 4 pages)** | `results/native_final_challenge/FINAL-02-v6.json` |
| `FINAL-03` | `data/native_final_challenge/FINAL-03/FINAL-03_bundle.pdf` | 3 | `REVIEW REQUIRED` (`r3`) | `REVIEW REQUIRED` (`r3`, caught ref mismatch `OTHER-99`, conflicting EMDs, vague date) | **PASS** | `results/native_final_challenge/FINAL-03-v6.json` |
| `FINAL-04` | `data/native_final_challenge/FINAL-04/FINAL-04_bundle.pdf` | 3 | `INCOMPLETE` (`r4`) | `REVIEW REQUIRED` (`r3`) + `INCOMPLETE` (`r4`) (caught missing `Corrigendum-1` & obscured scan) | **PASS** | `results/native_final_challenge/FINAL-04-v6.json` |
