# SATYA — Local & Lightweight Deployment Guide

## 1. Prerequisites
- Python 3.11+ (`fastapi`, `uvicorn`, `requests`, `pypdfium2`, `pillow`, `reportlab`)
- Node.js 20+
- `.env` configured locally with `PATRAM_API_KEY=...` (never commit `.env` or expose it to `frontend/`).

## 2. Start Backend & Frontend Locally
```powershell
# Terminal 1: FastAPI Patram 1.5 Bridge (bound to localhost)
uvicorn scripts.api_server:app --host 127.0.0.1 --port 8000

# Terminal 2: Static / Vite Frontend
cd frontend
npm run dev
```

## 3. Production Static Build
```powershell
cd frontend
npm run build
```
Serve `frontend/dist/` via any static host (Vercel, Cloudflare Pages, Nginx), or run `uvicorn` behind a reverse proxy with authentication if deployed remotely. Do not expose an unauthenticated public inference endpoint.
