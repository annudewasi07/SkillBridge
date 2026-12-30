# Phase 10 — Deployment Readiness Assessment (`05-deployment-readiness.md`)

## Build & Runtime Inspection
- **Frontend (`client/`):** React 19 + TypeScript 6 + Vite 8 (`npm run build` outputs `client/dist/`). Relative `API_BASE = import.meta.env.VITE_API_BASE_URL || '/api'` works seamlessly for single-origin deployments and Vite local proxying (`client/vite.config.ts`).
- **Backend (`server/`):** Node.js + Express (`npm start` → `node server.js`), serves `../client/dist` SPA fallback cleanly, exposes `GET /api/health`.
- **Database (`server/db/database.js`):** File-based SQLite at `server/data/pathfinder.sqlite` (`sqlite3`).

## Deployment Blockers & Required Production Checklist
1. **Persistent Disk Required for SQLite (CRITICAL DEPLOY BLOCKER ON EPHEMERAL PAAS):** Deploying `server/data/pathfinder.sqlite` on stateless/ephemeral containers (free Render, Railway without Volume, Vercel serverless, Heroku) will **wipe all registered accounts, Skill DNA, roadmaps, and contributions on every restart/redeploy**. Requires either attaching a persistent disk (`DB_PATH` configurable or mount `/server/data`) or migrating runtime queries to Postgres (matching `server/prisma/schema.prisma`).
2. **Same-Origin CORS & Reverse Proxy Config (`P2-2` Fixable Now):** `server/server.js` lacks `app.set('trust proxy', 1)` and blocks browser requests whose `Origin` isn't listed in `CORS_ORIGINS`/`FRONTEND_URL` even when served from the same host. Allowing same-origin `Host` match when `Origin` equals request host prevents accidental production SPA lockouts when `FRONTEND_URL` isn't duplicated.
3. **Production Environment Variables Required:**
   - `NODE_ENV=production`
   - `JWT_SECRET` (>= 32 random bytes — server throws cleanly on startup if missing in prod!)
   - `GEMINI_API_KEY` (or interview/roadmap degrade cleanly to deterministic fallbacks)
   - `FRONTEND_URL` / `CORS_ORIGINS` (production HTTPS origin)
   - `GOOGLE_REDIRECT_URI` / `GITHUB_REDIRECT_URI` / `GITHUB_OPENSOURCE_REDIRECT_URI` (must match production HTTPS domain, not `http://localhost:5000`)
   - Keep `ALLOW_UNSANDBOXED_CODE_EXECUTION=false` in production.

## Honest Verdict Preview
- **Local / Hackathon Demo Ready:** **YES** (after fixing P0/P1 stabilization defects and passing full tests/build).
- **Public Production SaaS Ready:** **NO (Conditional on Persistent DB / Volume + OAuth Callback Redirects + Live Recruiter/College Persistence)**.
