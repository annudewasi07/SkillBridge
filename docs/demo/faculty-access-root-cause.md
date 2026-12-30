# Root-Cause Notes — Faculty Demo Access (Mentor & Recruiter)

## 1. Investigation Summary
- **Backend / Frontend Auth Code Status:** Previously resolved role-mismatch enforcement (`server/routes/auth.js`), non-student `/api/student/dashboard` 500 crash isolation (`server/routes/student.js`, `client/src/context/AuthContext.tsx`), and empty-password verification (`server/routes/auth.js`).
- **Observed Live Blocker for Faculty Demo:**
  - Inspected `server/data/pathfinder.sqlite` (`users` table): `role = 'STUDENT'` (`20` rows), **`0` `MENTOR` rows**, **`0` `RECRUITER` rows**, and **`0` `mentor_profiles` rows**.
  - Inspected `server/package.json` and root `package.json`: no `seed:demo-roles` script or idempotent demo-role seed existed.
  - Attempted live login against `POST http://localhost:5174/api/auth/login`:
    - `demo.mentor@skillbridge.local` (`role: 'MENTOR'`) → `401 {"success":false,"error":"No account found with this email address."}`
    - `demo.recruiter@skillbridge.local` (`role: 'RECRUITER'`) → `401 {"success":false,"error":"No account found with this email address."}`
  - Public `/api/auth/signup` intentionally rejects non-`STUDENT` roles (`403`), so without provisioned demo records and documented credentials in `docs/demo/FACULTY_DEMO_LOGINS.md`, faculty cannot access Mentor or Recruiter pages during a walkthrough.

## 2. Smallest Correct Fix Plan
1. Create an idempotent demo-role seeder (`server/scripts/seedDemoRoles.js`) exposed via `npm run seed:demo-roles` in `server/package.json`, guarded so it refuses `NODE_ENV=production` unless explicitly opted in, uses normal `bcrypt` hashing via `createUserInDb`, and never modifies existing student records.
2. Seed `demo.mentor@skillbridge.local` (`MENTOR`, plus a populated `mentor_profiles` entry) and `demo.recruiter@skillbridge.local` (`RECRUITER`) into local SQLite.
3. Add a dev-only doc pointer on `LoginPage.tsx` (`import.meta.env.DEV`) referencing `docs/demo/FACULTY_DEMO_LOGINS.md` without exposing passwords in UI or weakening auth.
4. Create `docs/demo/FACULTY_DEMO_LOGINS.md`, verify idempotency and end-to-end login/authorization/logout/regression tests, and write `docs/demo/faculty-access-report.md`.
