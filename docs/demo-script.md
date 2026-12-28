# SATYA — 3-Minute Demo Video Script & Navigation Guide

**Target Duration:** 2 minutes 50 seconds  
**Live URL:** https://satya-teal.vercel.app/ | **Playground:** https://playground.bharatgen.com/vision

---

### [0:00 – 0:30] Hook & Problem (Vercel Overview Screen)
- **Screen:** Open https://satya-teal.vercel.app/ (Overview hero).
- **Narration:** *"Indian MSMEs lose eligible government bids every week because a single corrigendum changes the EMD, deadline, or mandatory certificate—or a later corrigendum makes you forget an earlier deadline extension. SATYA turns tender amendments into evidence-backed business decisions using BharatGen Patram 1.5."*
- **Action:** Point to the interactive 4-stage visual (`Original tender → Amended requirement → Financial impact → Required action`) and click **Upload tender documents** (or **Guided Demo**).

### [0:30 – 1:05] Live Patram 1.5 Audit & Tender Summary
- **Screen:** Upload `FINAL-01_bundle.pdf` (or open **Tender Summary** via **Guided Demo** Step 1–2).
- **Narration:** *"Uploading a multi-corrigendum PDF runs live Patram 1.5 inference on our Render backend. SATYA displays unresolved issues and deterministic schedule consistency warnings first—for example, catching when a revised deadline falls after the bid opening date—and highlights amended fields with exact financial and deadline deltas while keeping unchanged terms collapsed."*
- **Action:** Show the `Live Patram 1.5 Inference` badge, `+₹35,000` / `+₹25,000` delta, and click **Page 3 →**.

### [1:05 – 1:40] Document Review & Business Impact
- **Screen:** **Document Review** → **Business Impact** (Steps 3–4).
- **Narration:** *"Every changed requirement links directly to its source PDF page and verbatim quotation. Next, in My Business Profile, a contractor enters their EMD budget and turnover. SATYA separates a tender requirement increase from an actual bidder shortfall—showing an exact ₹15,000 funding gap on a ₹60,000 budget."*
- **Action:** Show the side-by-side PDF & clause card, then switch to **Business Impact**.

### [1:40 – 2:15] Amendment Shockwave & Conflict Escalation
- **Screen:** **Action Checklist** → `DEV-04` Conflict Case (Steps 5–6).
- **Narration:** *"In Action Checklist, Amendment Shockwave automatically reopens previously completed financial tasks invalidated by the new EMD, while preserving unaffected turnover tasks. And when two same-day corrigenda contradict each other—₹80,000 versus ₹1,20,000—SATYA never guesses: it escalates to Human Review."*
- **Action:** Click **Export Bid Readiness PDF**, then switch to `DEV-04` to show escalation.

### [2:15 – 2:50] Native Track 1 Workflow & Evaluation Results
- **Screen:** **Accuracy & Testing** tab + `workflow/satya-workflow-v6.json` in BharatGen Playground (Step 7).
- **Narration:** *"Our Track 1 native Playground workflow (`satya-workflow-v6.json`) runs independently inside BharatGen Playground, scoring 3/4 on the consolidated challenge versus 2/4 for the native baseline with zero false approvals. Across 56 held-out and challenge API cases and 504 requirement assessments, SATYA achieves 95% extended requirement accuracy, a +50 percentage-point decision gain on SATYABENCH-X, 7/7 live metamorphic passes, and 45/45 automated engineering tests."*
