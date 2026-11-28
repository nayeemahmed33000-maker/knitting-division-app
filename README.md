# Knitting Division App — Chaity Composite Ltd (standalone)

Live: https://knitting.vercel.app (Vercel project "knitting", connected to this repo)
API: https://knitting-division-api.nayeemahmed33000.workers.dev (Cloudflare Worker + D1 `knitting-division-db`)

Full Bangla UI, lime green + white. Dashboard, Booking (Production/Bulk + Sample tabs),
Programme (full ~20-field sheet), Yarn Demand (Daily Yarn Demand sheet format),
Team + PIN Register (Sample Supervisor only), copy-paste Excel entry, file/photo auto-entry.

Stack: static SPA (no build step) on Vercel + Cloudflare Worker/D1 backend.
Source of truth for the frontend: `~/workspace/knitting-vercel/frontend/`
Backend source: `~/workspace/knitting-vercel/src/worker.js` (+ `migrations/`, `bin/deploy.py`).

Deploy backend: `python3 bin/deploy.py` (from `~/workspace/knitting-vercel/`).
Frontend deploys automatically on push to `main` (Vercel Git integration).
PWA: manifest.json + sw.js + icons — installable from the phone browser (Add to Home Screen).
