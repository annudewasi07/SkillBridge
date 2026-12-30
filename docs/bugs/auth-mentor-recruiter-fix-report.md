# Authentication Fix & Verification Report — Mentor & Recruiter Roles

## 1. Exact Root Cause — Mentor
1. **Unreachable Account Creation / Zero Provisioned Records:** `server/data/pathfinder.sqlite` contained `0` `MENTOR` records (only `15` `STUDENT` rows). Public `POST /api/auth/signup` intentionally blocks non-`STUDENT` roles (`403`), but no Admin provisioning endpoint existed in `server/routes/admin.js`, no `ADMIN` account or provisioning script existed, and `LoginPage.tsx` hid role selection in Sign Up mode.
2. **Post-Login SQLite Crash (`AuthContext.tsx` → `server/routes/student.js`):** Whenever a user logged in, `AuthContext.tsx` (`useEffect([user])`) unconditionally called `GET /api/student/dashboard`. Because `server/routes/student.js` omitted `requireRoles('STUDENT')` and tried `createUserInDb(..., role: 'STUDENT')` when `student === null`, any authenticated `MENTOR` login triggered `500 SQLITE_CONSTRAINT: UNIQUE constraint failed: users.email`.
3. **Login Validation Gaps (`server/routes/auth.js`):** `POST /api/auth/login` ignored `req.body.role` (silently logging mismatched role attempts into `STUDENT` view) and allowed empty `password: ""` to skip `bcrypt.compareSync`.

## 2. Exact Root Cause — Recruiter
1. **Same Shared Provisioning, Post-Login Crash & Login Validation Bugs:** `0` `RECRUITER` records existed in SQLite, `GET /api/student/dashboard` crashed with `500 SQLITE_CONSTRAINT` upon `AuthContext` hydration, and `POST /api/auth/login` lacked password presence and requested-role verification.
2. **Recruiter Frontend Resilience & Session Persistence:**
   - `client/src/services/api.ts` (`getRecruiterCandidates`, `getRecruiterJobDrives`) previously returned `{ success: false, error }` payloads directly (`if (data) return data`), leaving `candidates` / `jobs` `undefined` on non-network API errors.
   - `AuthContext.tsx` reset `currentView` to `'recruiter'` on page reload even if a Recruiter was viewing `'recruiter-interviews'` or `'recruiter-analytics'`.

## 3. Files Responsible (Root Cause Locations)
- `server/routes/auth.js` (missing password presence check; ignored `req.body.role`)
- `server/routes/admin.js` (missing staff/user provisioning endpoints)
- `server/routes/student.js` (missing `requireRoles('STUDENT')` and unsafe `createUserInDb` inside `/dashboard`)
- `client/src/context/AuthContext.tsx` (unconditional `/student/dashboard` call on non-student logins, refresh route reset, incomplete state reset on logout)
- `client/src/services/api.ts` (`getRecruiterCandidates` and `getRecruiterJobDrives` missing array/success guards)
- `client/src/pages/LoginPage.tsx` (ambiguous Sign In/Sign Up role guidance)

## 4. Files Modified & Created
- **Modified:**
  - `server/routes/auth.js`
  - `server/routes/admin.js`
  - `server/routes/student.js`
  - `server/db/database.js`
  - `client/src/context/AuthContext.tsx`
  - `client/src/services/api.ts`
  - `client/src/pages/LoginPage.tsx`
- **Created:**
  - `server/scripts/provisionUser.js` (CLI / `.env` role provisioning utility with zero hardcoded credentials)
  - `server/test_auth_roles.js` (end-to-end & security test suite covering Student, Mentor, Recruiter, and Admin auth)
  - `docs/bugs/auth-mentor-recruiter-root-cause.md`
  - `docs/bugs/auth-mentor-recruiter-fix-report.md`

## 5. Fixes Implemented
1. **Strict Password & Role Validation (`server/routes/auth.js`):**
   - `POST /api/auth/login` now requires non-empty `password` (`400 Password is required.`), checks `!user.password_hash` (`401`), runs `bcrypt.compareSync`, validates `ALLOWED_ROLES`, and returns `403` when an explicit `req.body.role` does not match `user.role`. Public `POST /api/auth/signup` remains Student-only (`403` for non-students).
2. **Real Staff/Role Provisioning (`server/routes/admin.js`, `server/db/database.js`, `server/scripts/provisionUser.js`):**
   - Added `listUsersFromDb` (never selects `password_hash`) and `ensureStudentProfileForUserInDb`.
   - Added `GET /api/admin/users` and `POST /api/admin/users` protected by `authMiddleware, requireRoles('ADMIN')`, initializing `mentor_profiles` rows when provisioning `MENTOR` accounts.
   - Added `server/scripts/provisionUser.js` supporting CLI flags or optional `DEV_<ROLE>_EMAIL` / `DEV_<ROLE>_PASSWORD` env vars without any hardcoded credentials.
3. **Student Dashboard Isolation (`server/routes/student.js`, `client/src/context/AuthContext.tsx`):**
   - Applied `requireRoles('STUDENT')` to `/api/student/dashboard`, `/api/student/profile` (`GET`, `PUT`, `POST`), and `/api/student/projects*`; removed duplicate `createUserInDb` call from `GET /api/student/dashboard`.
   - Updated `AuthContext.tsx` so `/api/student/dashboard` is fetched only when `user.role === 'STUDENT'`, valid role views persist across page refresh, and `logout()` resets `role` (`'STUDENT'`), `student`, `user`, and `localStorage` keys.
4. **Recruiter & Login UI Hardening (`client/src/services/api.ts`, `client/src/pages/LoginPage.tsx`):**
   - Guarded `getRecruiterCandidates` and `getRecruiterJobDrives` against non-array `{ success: false }` responses.
   - Added role-specific email placeholders, error clearing on role pill change, and a clear notice for provisioned roles on `LoginPage.tsx`.

## 6. Database / Migration Changes
- **No destructive changes or schema breaks.** All existing 15 student records in `server/data/pathfinder.sqlite` are preserved untouched.
- Added read/create helpers (`listUsersFromDb`, `ensureStudentProfileForUserInDb`) using existing `users`, `students`, and `mentor_profiles` tables.

## 7. Tests Added, Executed & Observed Results
- **`node server/test_auth_roles.js` — PASSED (exit code 0):**
  - Student signup, wrong password (`401`), empty password rejected (`400`), role mismatch (`403`), `/api/student/dashboard` (`200`), Mentor/Recruiter cross-role block (`403`), public signup denial (`403` for `MENTOR`, `RECRUITER`, `ADMIN`, `COLLEGE`).
  - Admin provisioning (`POST /api/admin/users` → `201`), non-admin denial (`403`), user list omitting `password_hash`.
  - Mentor & Recruiter valid login (`200`), wrong password (`401`), empty password (`400`), role mismatch (`403`), `/api/auth/me` (`200`), `/api/mentor/dashboard` (`200`), `/api/recruiter/candidates` & `/api/recruiter/jobs` (`200`), cross-role blocking (`403` on `/api/student/*`, `/api/college/*`, `/api/admin/*`, and each other's routes).
  - Security checks: missing token (`401`), expired JWT (`401`), tampered signature (`401`), and concurrent logins across Student, Mentor, and Recruiter (`200`).
- **Existing Regression Suites (`server/`):**
  - `node test_hackathon_suite.js` — **PASSED (exit code 0)**
  - `node test_certifications_and_hackathon_mode.js` — **PASSED (exit code 0)**
  - `node test_ai_resilience.js` — **PASSED (exit code 0)**
  - `node test_opportunities_ingestion.js` — **PASSED (exit code 0)**
- **Frontend Checks (`client/`):**
  - `npx tsc --noEmit` — **PASSED (0 errors)**
  - `npm run build` (`tsc -b && vite build`) — **PASSED (0 errors)**
  - `npm run lint` (`oxlint`) — **PASSED (0 errors, 134 pre-existing/non-blocking warnings across 79 files)**
- **Live End-to-End Proxy Verification (`http://localhost:5174/api/*`):**
  - Provisioned disposable Mentor and Recruiter via `server/scripts/provisionUser.js` (and cleaned up afterward), signed up disposable Student, and verified `studentDash=True`, `mentorDash=True` (`mentorHeadline=Industry Career Mentor`), and `recruiterCands=3` through Vite proxy port `5174` with zero backend errors.

## 8. Student Auth Regression Results
- **Passed:** Public student signup (`200`), valid login (`200`), `GET /api/auth/me` (`200`), `GET /api/student/dashboard` (`200`), `POST /api/auth/login` cross-role isolation (`403`), and full Student onboarding/gap/roadmap test suites passed without regression.

## 9. Remaining Issues (Honest)
- **Automated Chrome Browser Click-Through Blocked in This Environment:** `chrome_devtools` MCP reported Chrome remote debugging (`DevToolsActivePort`) was unavailable, so full visual browser DOM interaction could not be driven automatically in Chrome; frontend builds, TypeScript checks, lint, and full HTTP calls through the running Vite server (`http://localhost:5174/api/*`) passed cleanly.
- **No Pre-Seeded Default Staff Passwords:** By security rule, no plaintext Mentor or Recruiter credentials are stored in source control or auto-seeded in the repo; local developers must provision Mentor/Recruiter accounts using `server/scripts/provisionUser.js` (or `POST /api/admin/users`) as shown below.
- **`AdminPanel.tsx` UI:** Still uses client-side state for its user management table until wired to the new `/api/admin/users` endpoints.

## 10. How to Verify Locally in <5 Minutes
1. Start the backend and frontend:
   - Terminal 1: `cd server && npm start`
   - Terminal 2: `cd client && npm run dev`
2. Provision local Mentor & Recruiter accounts (choose your own >=8 character passwords):
   ```powershell
   cd server
   node scripts/provisionUser.js --role MENTOR --email mentor@skillbridge.edu --name "Dr. Priya Nair" --password "<your-password>"
   node scripts/provisionUser.js --role RECRUITER --email recruiter@skillbridge.edu --name "Rohan Mehta" --password "<your-password>"
   ```
3. Run the automated auth & regression suite:
   ```powershell
   cd server
   node test_auth_roles.js
   ```
4. Open `http://localhost:5173` (or `:5174` if configured):
   - Select **MENTOR** on Sign In → enter `mentor@skillbridge.edu` + password → verify landing on **Mentor Portal** → click profile menu → **Sign Out**.
   - Select **RECRUITER** on Sign In → enter `recruiter@skillbridge.edu` + password → verify landing on **Recruiter Dashboard**, navigate **Interview Pipeline** & **Talent Analytics**, refresh page, then **Sign Out**.
   - Switch to **Sign Up** → create a **STUDENT** account → verify landing on Student **Home Hub** → **Sign Out**.
