# Official Track 1 Rules & Submission Checklist

Source: [BharatGen Patram Innovision Hackathon 2026](https://bharatgen.hackerearth.com/)  
Track: **Track 1 — Paperwork on Autopilot**  
Event Window: **18–28 December 2026**  
Prize Pool: ₹2,00,000 total (₹1,00,000 grand prize, ₹10,000 innovation award, ₹10,000 best-executed award)

## Core Platform Constraints
- Built around **Patram 1.5** (7B vision-language model) hosted on **BharatGen Playground** (`https://playground.bharatgen.com/vision`).
- No-code workflow builder using Patram blocks (Classify, Split, Extract, Parse, Chat, Section) plus Check/Review steps.
- Hosted inference: 1,000 initial credits; 5 credits per model step; Check/Review steps are free; workflow drafting costs 5 credits.
- Max file size: 20 MB; each step reads up to 8 pages.

## Official Track 1 Submission Checklist
1. **Exported Workflow File:** Downloaded/exported JSON workflow from BharatGen Playground (`workflow/satya-workflow.json`).
2. **Test Cases:** At least **15 test cases** (synthetic or public documents) blending clean cases with edge/problem cases, with expected outcomes documented beforehand (`data/test/`, `data/ground_truth/`).
3. **Results Table:** Clear, reproducible performance outputs from running the workflow test cases (`results/`). Organizers import the workflow and re-run test cases to verify—non-reproducible results receive 0 points in Results.
4. **Video Demonstration:** Up to **3 minutes** showing the real user task and how the automated workflow functions (`docs/demo-script.md`).
5. **Project Write-up:** Concise report of **up to 2 pages** covering problem statement, technical approach, results, identified failures/limitations, and future steps (`docs/submission-writeup.md`).

## Judging Criteria (100 Points)
- **Evaluation Quality (25 pts):** Rigorous test case structure, edge-case coverage, reliability validation.
- **Results (25 pts):** Proven, reproducible accuracy and consistency on test cases.
- **Use of Patram 1.5 (20 pts):** Effective use of Patram blocks and Playground features for the core document-reading pipeline.
- **Problem & Impact (15 pts):** Relevance, significance, and real-world viability in India.
- **Demo & Documentation (15 pts):** Clarity and quality of the 3-minute video, workflow layout, and 2-page write-up.
