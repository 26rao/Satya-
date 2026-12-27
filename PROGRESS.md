# SATYA — Progress Log

## Completed
- [x] **Git Checkpoint & Evaluation Integrity:** Created git checkpoint; frozen SHA-256 manifest in `results/api_test_eval/frozen_eval_manifest.json` (`16/16` held-out SATYA decision accuracy, `140/144` requirement accuracy, `10/10` change precision, `10/13` change recall, `0/16` parse failures vs Baseline `11/16` decision accuracy, `2/16` parse failures).
- [x] **Document Reliability Firewall (`scripts/satya_firewall.py`) & Hardened Upload (`scripts/api_server.py`):** 10-point validation pipeline with prompt-injection guard, zero/exempt EMD handling, table-vs-paragraph conflict detection, structured reason codes, and strict PDF/size/page validation.
- [x] **SATYABENCH-X (`scripts/generate_satyabench_x.py`):** Generated **40** extended challenge cases (`data/satyabench_x/`, `data/satyabench_x_gt/`, `data/manifests/satyabench_x_manifest.json`) leaving original `DEV` and `TEST` sets untouched.
- [x] **Metamorphic Reliability Suite (`scripts/generate_metamorphic.py`):** **20/20** paired invariance/sensitivity experiments passing (`results/metamorphic_report.json`).
- [x] **Product & Judge Mode:** Amendment Shockwave (`shockwave.ts`), Bidder Digital Twin (`bidderTwin.ts`, `BidderTwinPanel.tsx`), Tender Time Machine + Visual Redlining (`TenderTimeMachine.tsx`), Bid Readiness Report JSON export (`ImpactMapScreen.tsx`), Reliability Observatory (`EvaluationScreen.tsx`), and 11-step Judge Mode (`JudgeModeBar.tsx`).
- [x] **Native Track 1 Workflow:** `workflow/satya-workflow-v4.json` preserved & validated (`DEV-01` passed all 9 automated checks in Playground).

## Remaining (User Manual Action Required)
- [ ] Run `DEV-02`–`DEV-05` and `TEST-01`–`TEST-16` in BharatGen Playground (`workflow/satya-workflow-v4.json`) per `workflow/PLAYGROUND_GUIDE.md` if full Playground-native captures are required alongside API results.
- [ ] Record ≤3-minute demo video using `docs/demo-script.md` and capture final submission screenshots.
