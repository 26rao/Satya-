# Track 1 Native BharatGen Playground Submission Package

## 1. Authoritative Native Workflow
- **File:** `workflow/satya-workflow-v4.json` (version 2 schema, independently executable in BharatGen Playground without the SATYA website or FastAPI server).
- **Verified Pilot:** `DEV-01` passed all 9 automated checks in the Playground (15 credits/run).

## 2. Native Playground vs API Capabilities (Honest Gap Disclosure)
| Capability | Native Playground (`satya-workflow-v4.json`) | Supplementary API App (`api_server.py` + `frontend/`) |
| --- | --- | --- |
| Document reading (`patram1.5-7B`) | Yes (`e1` page 1, `e2` all pages ≤8) | Yes (`/chat/completions` image_url) |
| Tender ref match & conflict/missing routing | Yes (`c1` checks + `r1`–`r4` routing) | Yes (`satya_firewall.py` 10-point checks) |
| Temporal Evidence Graph & Time Machine | Not native to Playground v2 schema | Yes (deterministic Python + React UI) |
| Amendment Shockwave & Bidder Digital Twin | Not native to Playground v2 schema | Yes (supplementary web workspace) |
| Bid Readiness PDF Report | Not native to Playground v2 schema | Yes (`POST /api/report/pdf`) |

> **Important:** API evaluation (`results/api_test_eval/`) is supplementary and **does not** replace mandatory Track 1 Playground execution captures.

## 3. Required 16 Held-Out Test Cases for Native Execution
Upload each bundle (`data/test/<CASE_ID>/<CASE_ID>_bundle.pdf`, all 1–4 pages) into `satya-workflow-v4.json` in BharatGen Playground and record the exported JSON in `results/satya/<CASE_ID>.json`:

| Case ID | Bundle Path | Expected Outcome | Category |
| --- | --- | --- | --- |
| `TEST-01` | `data/test/TEST-01/TEST-01_bundle.pdf` | `RESOLVED` (`r2`) | Clean tender |
| `TEST-02` | `data/test/TEST-02/TEST-02_bundle.pdf` | `RESOLVED` (`r2`) | Revised EMD |
| `TEST-03` | `data/test/TEST-03/TEST-03_bundle.pdf` | `RESOLVED` (`r2`) | Revised eligibility |
| `TEST-04` | `data/test/TEST-04/TEST-04_bundle.pdf` | `RESOLVED` (`r2`) | Additional document |
| `TEST-05` | `data/test/TEST-05/TEST-05_bundle.pdf` | `RESOLVED` (`r2`) | 3 sequential corrigenda |
| `TEST-06` | `data/test/TEST-06/TEST-06_bundle.pdf` | `RESOLVED` (`r2`) | Partial amendment |
| `TEST-07` | `data/test/TEST-07/TEST-07_bundle.pdf` | `RESOLVED` (`r2`) | Bid opening vs deadline |
| `TEST-08` | `data/test/TEST-08/TEST-08_bundle.pdf` | `REVIEW REQUIRED` (`r3`) | Conflicting deadlines |
| `TEST-09` | `data/test/TEST-09/TEST-09_bundle.pdf` | `REVIEW REQUIRED` (`r3`) | Ambiguous date |
| `TEST-10` | `data/test/TEST-10/TEST-10_bundle.pdf` | `REVIEW REQUIRED` (`r3`) | Wrong tender ref |
| `TEST-11` | `data/test/TEST-11/TEST-11_bundle.pdf` | `INCOMPLETE` (`r4`) | Missing referenced doc |
| `TEST-12` | `data/test/TEST-12/TEST-12_bundle.pdf` | `INCOMPLETE` (`r4`) | Missing EMD |
| `TEST-13` | `data/test/TEST-13/TEST-13_bundle.pdf` | `RESOLVED` (`r2`) | Revised submission method |
| `TEST-14` | `data/test/TEST-14/TEST-14_bundle.pdf` | `RESOLVED` (`r2`) | Degraded legible scan |
| `TEST-15` | `data/test/TEST-15/TEST-15_bundle.pdf` | `REVIEW REQUIRED` (`r3`) | Obscured EMD scan |
| `TEST-16` | `data/test/TEST-16/TEST-16_bundle.pdf` | `RESOLVED` (`r2`) | Dual security/eligibility |

## 4. Capture & Score Command
```bash
python scripts/evaluate.py --predictions results/ --ground-truth data/ground_truth/ --out results/evaluation_summary.json
```
