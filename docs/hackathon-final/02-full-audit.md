# Phase 2 — Full Stabilization Audit & Severity Classification

## Verified Issues

### P0 Critical

| ID | Defect | Location | Reproduction & Actual vs Expected | Root Cause |
|---|---|---|---|---|
| **P0-1** | **Missing `requireRoles('STUDENT')` + `x-student-id` / `query.studentId` IDOR Fallback in 6 Backend Routers** | `server/routes/communication.js`, `resume.js`, `interview.js`, `practice.js`, `roadmap.js`, `student.js` (`resolveStudentId`), `ai.js` | Sending a `MENTOR` or `RECRUITER` JWT (or a token lacking `studentId` with `x-student-id: <target_student_id>`) reaches student-only endpoints (`/api/resume`, `/api/interview/*`, `/api/communication/*`, `/api/practice/*`, `/api/roadmap/*`, `/api/ai/*`) instead of failing closed with `403 Forbidden`. | Legacy `authMiddleware`-only routers predate multi-role RBAC enforcement and kept insecure `x-student-id` header fallbacks inside `resolveStudentId`. |
| **P0-2** | **Practice Lab Legacy Endpoint Returns Fake Execution Success** | `server/routes/practice.js` (`POST /api/practice/submit`, lines 728–751) | Sending `{ code: "anything > 20 characters" }` returns `200 { passed: true, testsTotal: 3, output: "All 3 test cases passed successfully!" }` without running any code or test cases. | Legacy pre-stabilization mock endpoint left active in `practice.js`. |

### P1 High

| ID | Defect | Location | Reproduction & Actual vs Expected | Root Cause |
|---|---|---|---|---|
| **P1-1** | **Crash (`500`) on Malformed Payloads in `POST /api/practice/evaluate-mcq`** | `server/routes/practice.js` (`lines 646–685`) | Sending `{ topic: "SQL" }` (missing `questions`) throws `TypeError: questions.forEach is not a function` → `500` instead of `400 Bad Request`. | Missing array/element validation on `req.body.questions` and `selectedAnswers`. |
| **P1-2** | **Unbounded Whisper Audio Fetch Hang in `POST /api/interview/transcribe`** | `server/routes/interview.js` (`lines 53–68`) | `fetch('https://api.openai.com/v1/audio/transcriptions', ...)` lacks `AbortSignal.timeout(...)`, allowing hung upstream requests to tie up Express workers. | Missing request timeout configuration. |
| **P1-3** | **Simulated Forgot-Password Email Confirmation in `LoginPage.tsx`** | `client/src/pages/LoginPage.tsx` (`lines 66–74`) | Submitting the Forgot Password modal runs `setTimeout(..., 1000)` and tells the user `"Password Reset Email Sent!"` even though no email or backend token was sent. | UI stub left in LoginPage without a mail service. |
| **P1-4** | **Unbounded `message`/`history` Length & Missing Role Check on `/api/ai/*`** | `server/routes/ai.js` (`lines 1–55`) | Allows arbitrarily large `message` strings (prompt-bloat/DoS) and non-student role tokens into student assistant endpoints. | Missing role middleware and input length ceiling. |
| **P1-5** | **Recruiter, College & Admin Portals Backed by Mock/In-Memory Data** | `server/routes/recruiter.js`, `college.js`, `admin.js`, `AdminPanel.tsx` | Candidate mutations in Recruiter vanish on restart; College metrics are static; AdminPanel uses client-only user table despite real `/api/admin/users` SQLite routes. | Architectural separation from student SQLite cohort (kept non-destructive & explicitly labeled in demo). |

### P2 Medium

| ID | Defect | Location | Actual vs Expected / Impact |
|---|---|---|---|
| **P2-1** | **SQLite File Persistence on Ephemeral Cloud Hosts** | `server/db/database.js`, `server/data/pathfinder.sqlite` | PaaS deployments without persistent disk (`Render`, `Railway`, `Heroku`) wipe SQLite user accounts and roadmaps on redeploy. |
| **P2-2** | **Same-Origin Production `CORS` Risk + Missing `trust proxy`** | `server/server.js` (`lines 36–47`) | In single-service production hosting where `FRONTEND_URL`/`CORS_ORIGINS` is omitted, same-origin browser POSTs with an `Origin` header fail CORS silently; rate limiting/IPs behind reverse proxy need `trust proxy`. |
| **P2-3** | **`POST /api/skill-gap/courses` No-Op Stub** | `server/routes/skillGap.js` (`lines 142–145`) | Returns `{ success: true, count }` without persisting completed courses to SQLite. |
| **P2-4** | **GitHub Search API Unauthenticated Rate Limit (60 req/hr)** | `server/routes/skillGap.js`, `openSourceService.js` | Shared IP hosts can hit 429 quickly unless `open-source` GitHub OAuth credentials are configured. |

### P3 Low

| ID | Defect | Location | Notes |
|---|---|---|---|
| **P3-1** | `oxlint` reports `134` non-blocking warnings across older files (unused icon imports, `set-state-in-effect`, `exhaustive-deps`) | `client/src/**` | `0` lint errors; pre-existing warnings do not affect runtime stability. |
| **P3-2** | Vite bundle chunk warning (`ResumeBuilderPage`, `hls`) > 500 kB | `client/dist/` | `docx` + `hls.js` bundles; lazy-loaded cleanly per page. |
| **P3-3** | Transitive npm advisories noted in prior audit | `server/`, `client/` | Left pinned unless lockfile upgrade is scheduled separately. |
