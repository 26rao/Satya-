# SATYA Architecture & Licences

```mermaid
flowchart LR
  PDF["Tender + Corrigenda PDF Bundle (<= 8 pages)"] --> PG["Track 1 Native Playground Workflow (satya-workflow-v4.json)"]
  PDF --> API["FastAPI Bridge (api_server.py)"]
  API --> PATRAM["Hosted Patram 1.5 API (patram1.5-7B)"]
  PATRAM --> FW["Deterministic Firewall (satya_firewall.py) + TemporalEvidenceGraph"]
  FW --> UI["SATYA Workspace (React + Vite + React Flow + Recharts)"]
  UI --> PDFR["Bid Readiness PDF & JSON Report"]
```

## Licences & Attribution
- **SATYA Code & SATYABENCH Synthetic Datasets:** MIT / Competition Demonstration Material (fictional Indian procurement entities, watermarked).
- **Patram 1.5 (`patram1.5-7B`):** Hosted inference via BharatGen Playground & Official API under BharatGen Patram Innovision Hackathon 2026 terms.
- **Frontend Libraries:** React (MIT), Vite (MIT), Tailwind CSS (MIT), Lucide (ISC), Recharts (MIT), React Flow / `@xyflow/react` (MIT).
