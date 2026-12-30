# Root-Cause Analysis — Mentor & Recruiter Authentication Failures

## 1. Environment & Stack Verified
- **Frontend:** Vite dev server on `http://localhost:5174` (`client/vite.config.ts` proxies `/api/*` to `http://127.0.0.1:5000` and strips `origin` header).
- **Backend:** Express server on `http://127.0.0.1:5000` (`server/server.js`).
- **Database:** SQLite at `server/data/pathfinder.sqlite` (`server/db/database.js`).
- **Auth Env Vars (`server/.env`):** `JWT_SECRET`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_REDIRECT_URI`, `PORT`, `FRONTEND_URL` are present and loaded cleanly at startup (`jwtConfigured: true`).
- **Active Roles Defined:** `STUDENT`, `RECRUITER`, `COLLEGE`, `MENTOR`, `ADMIN` (`client/src/types/index.ts`, `client/src/components/layout/Navbar.tsx`, `Sidebar.tsx`, `LoginPage.tsx`).

---

## 2. Reproduction & Observed Evidence

### Attempt A — Student (Control)
- **Flow Tested:** `POST http://localhost:5174/api/auth/signup` (`role: 'STUDENT'`) → `POST http://localhost:5174/api/auth/login` → `GET /api/student/dashboard`.
- **Observed Results:**
  - `POST /api/auth/signup` → `200 OK`, returns `{ success: true, token, user: { role: 'STUDENT' }, student }`.
  - `POST /api/auth/login` (valid password) → `200 OK`, `GET /api/student/dashboard` → `200 OK`.
  - `POST /api/auth/login` (wrong password) → `401 {"success":false,"error":"Incorrect password. Please try again."}`.
  - **Defect Found on Control:** `POST /api/auth/login` with empty `password: ""` returned **`200 OK` + valid 7-day JWT token** (password verification skipped).
  - **Defect Found on Control:** `POST /api/auth/login` with `{ role: 'MENTOR' }` for a `STUDENT` account returned **`200 OK` with `user.role: "STUDENT"`** (requested role ignored).

### Attempt B — Mentor
- **SQLite State Check:** `SELECT COUNT(*) as cnt, role FROM users GROUP BY role` returned `[ { cnt: 15, role: 'STUDENT' } ]` and `mentor_profiles` returned `[]`. **Zero `MENTOR` accounts exist in SQLite.**
- **Sign-In Attempt:** `POST http://localhost:5174/api/auth/login` with `{ email: "mentor@skillbridge.edu", password: "[REDACTED]", role: "MENTOR" }`
  - **Status & Body:** `401 {"success":false,"error":"No account found with this email address."}`
  - **Token Stored:** None.
- **Sign-Up Attempt:** `POST http://localhost:5174/api/auth/signup` with `{ role: "MENTOR" }`
  - **Status & Body:** `403 {"success":false,"error":"Public registration is limited to student accounts. Staff access must be provisioned by an administrator."}`
  - **UI Behavior (`client/src/pages/LoginPage.tsx:58, 128`):** Clicking "Create Account" hides the role selector pills and hardcodes `'STUDENT'`.
- **Post-Login Crash Reproduction (Simulated Valid Mentor Account in Isolated Express Test):**
  - When a real `MENTOR` row was created in SQLite `users` (`createUserInDb(..., role: 'MENTOR')`):
    - `POST /api/auth/login` → `200 OK` (`roleClaim=MENTOR`)
    - `GET /api/auth/me` → `200 OK`
    - `GET /api/mentor/dashboard` → `200 OK`
    - **Immediate Crash Triggered by `AuthContext.tsx:192-212`:** Upon setting `user`, `AuthContext` automatically fired `GET /api/student/dashboard` with the Mentor token → **`500 {"success":false,"error":"SQLITE_CONSTRAINT: UNIQUE constraint failed: users.email"}`** in `server/routes/student.js:126` (`[Student Dashboard Error]`).

### Attempt C — Recruiter
- **SQLite State Check:** Zero `RECRUITER` accounts exist in `users`.
- **Sign-In Attempt:** `POST http://localhost:5174/api/auth/login` with `{ email: "recruiter@skillbridge.edu", password: "[REDACTED]", role: "RECRUITER" }`
  - **Status & Body:** `401 {"success":false,"error":"No account found with this email address."}`
- **Sign-Up Attempt:** `POST http://localhost:5174/api/auth/signup` with `{ role: "RECRUITER" }`
  - **Status & Body:** `403 {"success":false,"error":"Public registration is limited to student accounts. Staff access must be provisioned by an administrator."}`
- **Post-Login Crash Reproduction (Simulated Valid Recruiter Account in Isolated Express Test):**
  - When a real `RECRUITER` row was created in SQLite `users` (`createUserInDb(..., role: 'RECRUITER')`):
    - `POST /api/auth/login` → `200 OK` (`roleClaim=RECRUITER`)
    - `GET /api/auth/me` → `200 OK`
    - `GET /api/recruiter/candidates` → `200 OK`
    - **Immediate Crash Triggered by `AuthContext.tsx:192-212`:** `AuthContext` fired `GET /api/student/dashboard` with the Recruiter token → **`500 {"success":false,"error":"SQLITE_CONSTRAINT: UNIQUE constraint failed: users.email"}`** in `server/routes/student.js:126`.

*(Note: Chrome DevTools remote debugging was unavailable in this session (`DevToolsActivePort` missing), so reproduction was executed end-to-end through the Vite HTTP proxy at `http://localhost:5174/api/*` plus isolated Express+SQLite instrumentation and full static inspection of `LoginPage.tsx`, `AuthContext.tsx`, `App.tsx`, `Sidebar.tsx`, `Navbar.tsx`, and `api.ts`.)*

---

## 3. Full-Flow Comparative Mapping (Student vs. Mentor vs. Recruiter)

| Flow Step | Student | Mentor | Recruiter | Exact Failure / Gap |
|---|---|---|---|---|
| 1. Account Creation / Provisioning | Works via `/api/auth/signup` (`LoginPage`, `SignupPage`) | Blocked (`403`) on `/api/auth/signup`; 0 DB rows; no Admin provisioning endpoint/CLI | Blocked (`403`) on `/api/auth/signup`; 0 DB rows; no Admin provisioning endpoint/CLI | **Failure Point 1 (Shared)** |
| 2. Password Verification (`/api/auth/login`) | Skips `bcrypt` if `password === ""` | Skips `bcrypt` if `password === ""` | Skips `bcrypt` if `password === ""` | **Security Defect (`auth.js:87`)** |
| 3. Role Validation on Login | Ignored (`auth.js:74`) | Selecting `MENTOR` with a Student account silently logs into Student view | Selecting `RECRUITER` with a Student account silently logs into Student view | **Role Mismatch Bug (`auth.js:74`)** |
| 4. JWT Claims & Middleware (`authMiddleware.js`) | `{ userId, studentId, email, role: 'STUDENT' }` | `{ userId, email, role: 'MENTOR' }` (`studentId` defaults to `userId`) | `{ userId, email, role: 'RECRUITER' }` (`studentId` defaults to `userId`) | OK once account exists |
| 5. Post-Login `AuthContext` Hydration | Calls `GET /api/student/dashboard` (`200`) | Unconditionally calls `GET /api/student/dashboard` → **500 SQLITE_CONSTRAINT** (`student.js:126`) | Unconditionally calls `GET /api/student/dashboard` → **500 SQLITE_CONSTRAINT** (`student.js:126`) | **Failure Point 2 (Shared)** |
| 6. Role Protected Backend Routes | Enforced on most routes (missing on `student.js` `/dashboard`, `/profile`) | `routes/mentor.js`: `requireRoles('MENTOR')` works | `routes/recruiter.js`: `requireRoles('RECRUITER')` works | `student.js` needs `requireRoles('STUDENT')` |
| 7. Frontend Guard & Refresh | Renders Student views | `App.tsx` renders `MentorPortal`; `Navbar`/`Sidebar` match | `App.tsx` renders `RecruiterDashboard` / `Pipeline` / `Analytics`; **refresh resets view to `recruiter`** (`AuthContext.tsx:169`) and `api.ts` returns raw error objects without `.candidates`/`.jobs` guards | **Minor UX & Error-Handling Bugs** |

---

## 4. Exact Root Causes Summary

### Shared Root Cause 1 — Unreachable Staff Provisioning & Zero DB Accounts
During prior security hardening (`test_hackathon_suite.js:209`), public `/api/auth/signup` was intentionally locked to `STUDENT` only (`403` for non-students) so visitors could not self-escalate to `ADMIN`. However:
1. No `ADMIN` provisioning endpoints were implemented in `server/routes/admin.js` (only static `GET /overview` exists).
2. Zero `MENTOR`, `RECRUITER`, `COLLEGE`, or `ADMIN` records exist in `server/data/pathfinder.sqlite` (`users` only contains 15 `STUDENT` rows).
3. No local provisioning script/mechanism exists, and `LoginPage.tsx` still displays `MENTOR` and `RECRUITER` Sign-In pills without provisioning or clear role-onboarding support.

### Shared Root Cause 2 — Post-Login Cross-Role Student Fetch & 500 SQLite Crash
Even for a provisioned `MENTOR` or `RECRUITER` record, `client/src/context/AuthContext.tsx` (`useEffect([user])` line 198 & `refreshStudentProfile` line 329) unconditionally calls `GET /api/student/dashboard`. Because `server/routes/student.js:113` lacks `requireRoles('STUDENT')` and attempts `createUserInDb(..., role: 'STUDENT')` whenever `student === null`, SQLite immediately fails with `500 SQLITE_CONSTRAINT: UNIQUE constraint failed: users.email`.

### Shared Root Cause 3 — Login Validation Gaps (`server/routes/auth.js`)
1. `POST /api/auth/login` (`auth.js:87`) uses `if (password && user.password_hash)`, allowing an empty/missing `password` to bypass `bcrypt.compareSync` and issue a valid JWT (`200 OK`).
2. `POST /api/auth/login` (`auth.js:74`) destructures `role` from `req.body` (sent by `LoginPage.tsx`) and never validates it against `user.role`, causing cross-role login confusion instead of rejecting role mismatch with `403`.

### Recruiter-Specific Secondary Issue (`client/src/services/api.ts` & `AuthContext.tsx`)
- `getRecruiterCandidates` and `getRecruiterJobDrives` return truthy error responses (`if (data) return data`) even when `data.candidates` / `data.jobs` is absent (e.g., on `403`/`500`), risking runtime UI crashes (`undefined.length`).
- `AuthContext.tsx` overwrites `recruiter-interviews` and `recruiter-analytics` back to `recruiter` on page refresh.

---

## 5. Proposed Minimal Fix Plan
1. **Harden `server/routes/auth.js`:**
   - Reject missing/empty `password` on `POST /api/auth/login` (`400 Password is required`).
   - Reject explicit `req.body.role` mismatch against `user.role` on `POST /api/auth/login` (`403`), keeping backward compatibility when `req.body.role` is omitted AND allowing `ADMIN` to sign in only under `ADMIN`.
   - Keep `POST /api/auth/signup` Student-only (`403` for non-`STUDENT`, preserving `test_hackathon_suite.js` security invariant).
2. **Implement Real Admin User Provisioning (`server/routes/admin.js`) + Local CLI Provisioner (`server/scripts/provisionUser.js`):**
   - Add `GET /api/admin/users` and `POST /api/admin/users` (protected by `authMiddleware, requireRoles('ADMIN')`) to list users (without `password_hash`) and provision verified `MENTOR`, `RECRUITER`, `COLLEGE`, `STUDENT`, or `ADMIN` accounts in SQLite (automatically creating `mentor_profiles` row for `MENTOR` or `students` row for `STUDENT`).
   - Add `server/scripts/provisionUser.js` (reads `--role`, `--email`, `--name`, `--password` CLI flags or env vars — zero hardcoded credentials in source) and optional startup/env bootstrap ONLY when `INITIAL_ADMIN_EMAIL` / `INITIAL_ADMIN_PASSWORD` (or `DEV_MENTOR_*` / `DEV_RECRUITER_*`) are explicitly provided in `server/.env`.
3. **Protect & Isolate Student Dashboard Calls (`server/routes/student.js` & `client/src/context/AuthContext.tsx`):**
   - Enforce `requireRoles('STUDENT')` on `/api/student/dashboard` and `/api/student/profile` (`PUT`/`POST`/`GET`) and remove `createUserInDb` from `GET /api/student/dashboard` (if a `STUDENT` user lacks a `students` row, create ONLY the missing `students` row).
   - Guard `AuthContext.tsx` (`useEffect([user])` & `refreshStudentProfile`) so `/api/student/dashboard` is only fetched when `user.role === 'STUDENT'`.
   - Preserve valid multi-view routes on page refresh (`verifyAuthSession`) and reset `role` + `student` cleanly on `logout()`.
4. **Fix Recruiter API Error Guards (`client/src/services/api.ts`) & Login UX Polish (`client/src/pages/LoginPage.tsx`):**
   - Guard `getRecruiterCandidates` and `getRecruiterJobDrives` against non-success `{ success: false }` payloads so `RecruiterDashboard` never receives `undefined` arrays.
   - Update `LoginPage.tsx` placeholders and non-student helper notice clearly without altering UI layout/theme; wire real user provisioning into `AdminPanel.tsx` if helpful cleanly (or keep focused strictly on auth reliability).
5. **Prove with Automated Behavior Tests + Live Verification:**
   - Extend/create `server/test_auth_roles.js` testing Student, Mentor, and Recruiter full lifecycles (valid login, invalid password, empty password rejection, role mismatch rejection, `/api/auth/me`, protected dashboard routes, cross-role `403`, missing/invalid/expired/tampered JWT `401/403`, concurrent logins, Admin provisioning of Mentor/Recruiter, Student signup still working and rejecting public staff signup with `403`).

---

## 6. Explicit Non-Goals
- Do **not** disable password verification or bypass `requireRoles(...)`.
- Do **not** wipe `server/data/pathfinder.sqlite` or delete existing student accounts/data.
- Do **not** hardcode plaintext demo credentials into tracked source files.
- Do **not** convert Recruiter/College mock candidate stores unless needed for auth; focus strictly on restoring Mentor & Recruiter authentication + authorization integrity.
