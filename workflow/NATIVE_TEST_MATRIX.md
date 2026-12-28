# Track 1 Native BharatGen Playground Test Matrix

**Workflow:** `workflow/satya-workflow-v4.json`  
**Platform:** `https://playground.bharatgen.com/vision`  
*(API results in `results/api_test_eval/` are supplementary and kept strictly separate from this native Playground matrix.)*

| Test ID | Input PDF | Expected Result | Actual Result | Pass/Fail | Evidence | Failure Explanation |
| --- | --- | --- | --- | --- | --- | --- |
| `DEV-01` | `data/development/DEV-01/DEV-01_bundle.pdf` | `RESOLVED` (`r2`) | `RESOLVED` (all 9 checks passed) | **PASS** | Genuine Playground run (15 credits) | — |
| `TEST-01` | `data/test/TEST-01/TEST-01_bundle.pdf` | `RESOLVED` (`r2`) | *Pending manual Playground run* | — | Save to `results/satya/TEST-01.json` | — |
| `TEST-02` | `data/test/TEST-02/TEST-02_bundle.pdf` | `RESOLVED` (`r2`) | *Pending manual Playground run* | — | Save to `results/satya/TEST-02.json` | — |
| `TEST-03` | `data/test/TEST-03/TEST-03_bundle.pdf` | `RESOLVED` (`r2`) | *Pending manual Playground run* | — | Save to `results/satya/TEST-03.json` | — |
| `TEST-04` | `data/test/TEST-04/TEST-04_bundle.pdf` | `RESOLVED` (`r2`) | *Pending manual Playground run* | — | Save to `results/satya/TEST-04.json` | — |
| `TEST-05` | `data/test/TEST-05/TEST-05_bundle.pdf` | `RESOLVED` (`r2`) | *Pending manual Playground run* | — | Save to `results/satya/TEST-05.json` | — |
| `TEST-06` | `data/test/TEST-06/TEST-06_bundle.pdf` | `RESOLVED` (`r2`) | `RESOLVED` (`r2`, `v6` 10/10 checks) | **PASS** | `results/native_v6/TEST-06-v6.json` | — |
| `TEST-07` | `data/test/TEST-07/TEST-07_bundle.pdf` | `RESOLVED` (`r2`) | `RESOLVED` (`r2`, `v6` 10/10 checks) | **PASS** | `results/native_v6/TEST-07-v6.json` | — |
| `TEST-08` | `data/test/TEST-08/TEST-08_bundle.pdf` | `REVIEW REQUIRED` (`r3`) | `REVIEW REQUIRED` (`r3`, `v6` conflict flagged) | **PASS** | Inline `v6` Playground run | — |
| `TEST-09` | `data/test/TEST-09/TEST-09_bundle.pdf` | `REVIEW REQUIRED` (`r3`) | `REVIEW REQUIRED` (`r3`, `v6` ambiguous date flagged) | **PASS** | `results/native_v6/TEST-09-v6.json` | — |
| `TEST-10` | `data/test/TEST-10/TEST-10_bundle.pdf` | `REVIEW REQUIRED` (`r3`) | `REVIEW REQUIRED` (`r3`, `v6` ref mismatch `SWM-77`) | **PASS** | `results/native_v6/TEST-10-v6.json` | — |
| `TEST-11` | `data/test/TEST-11/TEST-11_bundle.pdf` | `INCOMPLETE` (`r4`) | *Pending manual Playground run* | — | Save to `results/satya/TEST-11.json` | — |
| `TEST-12` | `data/test/TEST-12/TEST-12_bundle.pdf` | `INCOMPLETE` (`r4`) | *Pending manual Playground run* | — | Save to `results/satya/TEST-12.json` | — |
| `TEST-13` | `data/test/TEST-13/TEST-13_bundle.pdf` | `RESOLVED` (`r2`) | *Pending manual Playground run* | — | Save to `results/satya/TEST-13.json` | — |
| `TEST-14` | `data/test/TEST-14/TEST-14_bundle.pdf` | `RESOLVED` (`r2`) | *Pending manual Playground run* | — | Save to `results/satya/TEST-14.json` | — |
| `TEST-15` | `data/test/TEST-15/TEST-15_bundle.pdf` | `REVIEW REQUIRED` (`r3`) | *Pending manual Playground run* | — | Save to `results/satya/TEST-15.json` | — |
| `TEST-16` | `data/test/TEST-16/TEST-16_bundle.pdf` | `RESOLVED` (`r2`) | *Pending manual Playground run* | — | Save to `results/satyabench/TEST-16.json` | — |

---

## Enhanced Challenge Cases (`data/native_challenge/` — `TEST-10-V2` to `TEST-16-V2`)
*(Kept strictly separate from original `TEST-10`–`TEST-16` and frozen 16-case API benchmark.)*

| Test ID | Input PDF | Expected Result | Native v4 Support Note | Actual Result | Pass/Fail |
| --- | --- | --- | --- | --- | --- |
| `TEST-10-V2` | `data/native_challenge/TEST-10-V2/TEST-10-V2_bundle.pdf` | `RESOLVED` (`r2`) | Supported (verify conditional MSE exemption is not flagged as conflict) | *Pending* | — |
| `TEST-11-V2` | `data/native_challenge/TEST-11-V2/TEST-11-V2_bundle.pdf` | `REVIEW REQUIRED` (`r3`) | Partial (relies on `e2.has_conflict_or_ambiguity=1` for words vs numbers) | *Pending* | — |
| `TEST-12-V2` | `data/native_challenge/TEST-12-V2/TEST-12-V2_bundle.pdf` | `RESOLVED` (`r2`) | Supported (Corrigendum-2 cancels Corrigendum-1; Page 1 restored) | *Pending* | — |
| `TEST-13-V2` | `data/native_challenge/TEST-13-V2/TEST-13-V2_bundle.pdf` | `RESOLVED` (`r2`) | Supported (time-only revision on same date) | *Pending* | — |
| `TEST-14-V2` | `data/native_challenge/TEST-14-V2/TEST-14-V2_bundle.pdf` | `REVIEW REQUIRED` (`r3`) | **Unsupported as multi-lot scalar in v4** (must flag ambiguity rather than picking one lot) | *Pending* | — |
| `TEST-15-V2` | `data/native_challenge/TEST-15-V2/TEST-15-V2_bundle.pdf` | `REVIEW REQUIRED` (`r3`) | **Unsupported deterministically in v4 `c1`** (no date-order check; relies on `e2`) | *Pending* | — |
| `TEST-16-V2` | `data/native_challenge/TEST-16-V2/TEST-16-V2_bundle.pdf` | `RESOLVED` (`r2`) | Supported (v4 captures deadline & EMD; turnover/docs in summary) | *Pending* | — |
