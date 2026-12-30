# Phase 5 — Authentication, Authorization & Security Audit (`04-security.md`)

## Verified Strengths
- **Password Verification & Hashing:** `bcryptjs` with salt rounds `10`; `POST /api/auth/login` enforces non-empty password, verifies `password_hash`, enforces requested Operating Role match (`403`), and rejects invalid passwords (`401`).
- **Public Registration Lock:** `POST /api/auth/signup` permits `STUDENT` only (`403` for `MENTOR`, `RECRUITER`, `COLLEGE`, `ADMIN`).
- **Provisioning & Demo Seed Guard:** `POST /api/admin/users` requires `ADMIN`; `scripts/seedDemoRoles.js` refuses `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true`.
- **Token Encryption & Validation:** `authMiddleware` enforces >=32-char `JWT_SECRET` in production; Open-Source Navigator encrypts GitHub OAuth tokens using AES-256-GCM and binds OAuth state with HMAC-SHA256.
- **No Unsandboxed Code Execution:** `ALLOW_UNSANDBOXED_CODE_EXECUTION` defaults disabled.

## Verified Security Defects To Fix Immediately (P0/P1)
1. **Cross-Role Endpoint Access (`P0-1`):** `routes/communication.js`, `resume.js`, `interview.js`, `practice.js`, `roadmap.js`, and `ai.js` apply `authMiddleware` without `requireRoles('STUDENT')`, allowing Mentor/Recruiter/College tokens to invoke Student AI/data endpoints.
2. **Untrusted Student ID Header/Query Fallback (`P0-1`):** `resolveStudentId(req)` in `student.js`, `communication.js`, `resume.js`, `interview.js`, `practice.js`, and `roadmap.js` falls back to `req.headers['x-student-id'] || req.query?.studentId || 'default_student'`. Authenticated student resolution must derive ONLY from `req.user` (`userId` / `studentId` verified in DB) and fail closed (`403`/`404`) rather than reading attacker-supplied `x-student-id` headers!

## Residual Risks (Documented Honestly)
- OAuth login callbacks (`routes/auth.js` `/google/callback`, `/github/callback`) pass the JWT in redirect query string `?token=...` per SPA architecture (history cleared on client mount via `window.history.replaceState`). Switching to short-lived one-time code exchange or `HttpOnly` cookie is recommended for long-term production hardening.
- Rate limiters (`createRateLimiter`) use in-memory `Map` state (effective for single-node deploy; requires Redis for multi-replica horizontal scaling).
