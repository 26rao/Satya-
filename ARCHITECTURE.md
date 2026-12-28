# SATYA — System Architecture & Evaluation Design

## 1. Dual-Track Architecture
1. **Native BharatGen Playground Workflow (`workflow/satya-workflow-v6.json`):**
   - `d1` (`document`) → `e1` (`extract`, Page 1 original baseline) + `e2` (`extract`, all-page corrigenda scan) → `c1` (`check`, deterministic tender reference match, empty-corrigendum guard, conflict/missing checks) → `r1` (`review`, triage) → `r2` (`RESOLVED`) / `r3` (`REVIEW REQUIRED`) / `r4` (`INCOMPLETE`).
2. **Supplementary Hosted Patram 1.5 API + Consequence Workspace (`scripts/api_server.py`, `frontend/`):**
   - **Patram 1.5 (`patram1.5-7B`):** Reads PDF page images via `/chat/completions` (`image_url`), performing structured key-value extraction, table/clause parsing, abstention, and page-level quotation.
   - **Document Reliability Firewall (`scripts/satya_firewall.py`) & `TemporalEvidenceGraph` (`scripts/satya_schema.py`):** Models `SUPERSEDES`, `UNCHANGED`, `CONTRADICTS`, `DIFFERENT_FIELD`, `UNRESOLVED`, `SUPPORTS` deterministically without letting later partial corrigenda erase earlier revisions.
   - **Tender Consequence Engine (`frontend/src/utils/consequenceEngine.ts`):** Connects confirmed amendments → **My Business Profile** (EMD budget, turnover, experience, certificates) → **Amendment Shockwave** (reopening invalidated completed tasks with reasons).

## 2. Why CORD, FUNSD, and General OCR Benchmarks Are Insufficient
- **CORD / FUNSD** evaluate single-page key-value / form-linking accuracy on isolated receipts or forms.
- They do **not** test: (a) cross-document temporal precedence (`SUPERSEDES` vs `UNCHANGED` across 2–4 corrigenda), (b) tender-reference mismatch rejection, (c) same-day contradictory revisions, (d) missing referenced corrigenda, or (e) downstream bidder financial/operational impact. **SATYABENCH** (`21` cases), **SATYABENCH-X** (`40` cases), and **FINAL-01..04** directly measure these tender-specific failure modes.

## 3. Native Playground Failure Investigations (`FINAL-02` & `FINAL-04`)
- **`FINAL-02` Context Overflow (4 pages):** `e1` succeeded on Page 1, while `e2` (`pages.mode: "all"` on 4 pages) exceeded the Playground's context window (`"This chat has filled the model's context. Compact it to keep going."`). `c1` safely rejected (`satya6_e2_ran` failed) rather than silently approving. Safe `mode: "all"` ceiling in Playground is ≤3 pages; 4+ page tenders require chunked corrigenda blocks.
- **`FINAL-04` Dual Routing (`r3` + `r4`):** `FINAL-04` intentionally combined a missing referenced `Corrigendum-1` (`has_missing_evidence = 1` → `r4: INCOMPLETE`) with an obscured stamp on Page 3 (`has_conflict_or_ambiguity = 1` → `r3: REVIEW REQUIRED`), so both `r3` and `r4` conditions fired simultaneously — demonstrating conservative escalation of both defects.
