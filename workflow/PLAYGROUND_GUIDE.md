# BharatGen Playground — Import & Pilot Guide (`satya-workflow.json`)

## 1. Import the Workflow
1. Open `https://playground.bharatgen.com/vision` in your signed-in browser.
2. Click **Import workflow** (next to Download/Build) and select:
   `c:\Users\Neha Rao\Downloads\Satya-\Satya-\workflow\satya-workflow.json`
3. Verify the imported graph shows:
   - `d1`: Tender & corrigenda bundle (Document input)
   - `e1`: Original tender baseline (Extract, Page 1 — **5 credits**)
   - `e2`: Amendment resolution & current requirements (Extract, All pages — **5 credits**)
   - `c1`: Tender integrity & precedence checks (Check — **0 credits**)
   - `r1`: Procurement officer triage (Review — **0 credits**)
   - `r2` / `r3` / `r4`: Conditional outcome routing (`RESOLVED` / `REVIEW REQUIRED` / `INCOMPLETE` — **0 credits**)
   - **Estimated cost per run: 10 credits** (2 paid extract blocks).

## 2. Development Pilot (Max 50 Credits: `DEV-01` to `DEV-05`)
Run the 5 development PDF bundles one at a time (10 credits × 5 = **50 credits**):
1. `data/development/DEV-01/DEV-01_bundle.pdf` — Clean tender (expect `r2: RESOLVED`)
2. `data/development/DEV-02/DEV-02_bundle.pdf` — Explicit deadline extension (expect `r2: RESOLVED`)
3. `data/development/DEV-03/DEV-03_bundle.pdf` — Sequential partial amendments (expect `r2: RESOLVED`, deadline `31 Dec` preserved, EMD `Rs. 75,000`, `emd_delta_inr = 25000`)
4. `data/development/DEV-04/DEV-04_bundle.pdf` — Same-day conflicting EMDs (expect `r3: REVIEW REQUIRED`)
5. `data/development/DEV-05/DEV-05_bundle.pdf` — Mismatched tender reference `NIT-999` vs `NIT-110` (expect `r3: REVIEW REQUIRED`)

> **Pilot Verification Note:** In `c1`, the `route` expression uses string comparisons (`!= ""`, `== "true"`) alongside `if()`, `!=`, and `>` (verified in `Invoice-approval.json`). Confirm during `DEV-01` that `c1.route` evaluates cleanly to `"resolved"`.

## 3. Capture Genuine Results
1. After each run, export/copy the extracted fields (`e1`, `e2`), `c1` check outputs (`emd_delta_inr`, `route`), and final `r2`/`r3`/`r4` outcome into `results/satya/<CASE_ID>.json` following `results/RESULT_FORMAT.md` (`"provenance": "manual_playground_capture"`).
2. Score the captured runs:
   ```bash
   python scripts/evaluate.py --predictions results/ --ground-truth data/ground_truth/ --out results/evaluation_summary.json
   ```
3. Open the SATYA web app (`cd frontend; npm run dev`), go to the **Evaluation** tab, and click **Import Recorded Results (.json)** to load `results/evaluation_summary.json` or individual run JSONs.
