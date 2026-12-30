# Faculty Demo Access — Final Report

## 1. What Was Broken & Root Cause
- **Previously:** Mentor and Recruiter auth suffered from role-mismatch ignorance, an empty-password login bypass, post-login `500` crash on `GET /api/student/dashboard`, and zero seeded accounts.
- **Remaining Blocker Found in This Pass ([faculty-access-root-cause.md](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/docs/demo/faculty-access-root-cause.md)):** `server/data/pathfinder.sqlite` still had `0` `MENTOR` rows, `0` `RECRUITER` rows, and `0` `mentor_profiles` rows (only `20` `STUDENT` rows). Attempting to sign in with demo Mentor or Recruiter credentials returned `401 "No account found with this email address."`, and no `seed:demo-roles` npm script or faculty credential sheet existed.

## 2. Demo Mentor Credentials Location
- Documented in **[FACULTY_DEMO_LOGINS.md](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/docs/demo/FACULTY_DEMO_LOGINS.md)** (`demo.mentor@skillbridge.local` / `MentorDemo#2026`, stored bcrypt-hashed in SQLite `users`, with populated `mentor_profiles` record). Not placed in public `README.md`.

## 3. Demo Recruiter Credentials Location
- Documented in **[FACULTY_DEMO_LOGINS.md](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/docs/demo/FACULTY_DEMO_LOGINS.md)** (`demo.recruiter@skillbridge.local` / `RecruiterDemo#2026`, stored bcrypt-hashed in SQLite `users`).

## 4. Files Added & Modified
- **Created:**
  - `server/scripts/seedDemoRoles.js` (idempotent demo Mentor + Recruiter seeder, refuses `NODE_ENV=production` unless `ALLOW_DEMO_SEED=true`)
  - `server/test_demo_roles_access.js` (seed idempotency, bcrypt verification, production guard, Mentor/Recruiter end-to-end auth & cross-role isolation, Student regression)
  - `docs/demo/faculty-access-root-cause.md`
  - `docs/demo/FACULTY_DEMO_LOGINS.md`
  - `docs/demo/faculty-access-report.md`
- **Modified:**
  - `server/package.json` (added `"seed:demo-roles": "node scripts/seedDemoRoles.js"`)
  - `client/src/pages/LoginPage.tsx` (dev-only `import.meta.env.DEV` pointer to `docs/demo/FACULTY_DEMO_LOGINS.md` when selecting `MENTOR` or `RECRUITER`)

## 5. How to Re-Seed Demo Accounts Idempotently
```powershell
cd server
npm run seed:demo-roles
```
Running repeatedly preserves existing accounts (`already_exists`) and never deletes Student, Mentor, or Recruiter records.

## 6. Exact Faculty Click Path
1. Open **Sign In** (`http://localhost:5174` / `:5173`).
2. Select **`MENTOR`** → sign in with `demo.mentor@skillbridge.local` / `MentorDemo#2026` → inspect **Mentor Portal** dashboard, click **Edit mentor profile**, inspect **Incoming mentor requests** / **Accepted mentees** → open profile menu → **Sign Out**.
3. Select **`RECRUITER`** → sign in with `demo.recruiter@skillbridge.local` / `RecruiterDemo#2026` → inspect **Recruiter Dashboard**, **Interview Pipeline**, and **Talent Analytics** → open profile menu → **Sign Out**.

## 7. Test & Build Results (Observed After Final Edit)
- **`npm run seed:demo-roles` (executed twice):** Run 1 created `MENTOR` and `RECRUITER`; Run 2 returned `already_exists` for both; SQLite kept all `20` existing `STUDENT` accounts (`MENTOR: 1`, `RECRUITER: 1`, `STUDENT: 20`).
- **`node server/test_demo_roles_access.js`:** **PASSED (exit code 0)** — verified `NODE_ENV=production` refusal, double-run idempotency, bcrypt hashes (`$2...`), Mentor/Recruiter login, wrong password (`401`), wrong Operating Role (`403`), cross-role blocking (`403`), Student signup/login (`200`), and non-student signup block (`403`).
- **Full Server Regression (`server/`):** `test_auth_roles.js`, `test_skill_revision_alerts.js`, `test_hackathon_suite.js`, `test_certifications_and_hackathon_mode.js`, `test_ai_resilience.js`, `test_opportunities_ingestion.js` — all **PASSED (exit code 0)**.
- **Client (`client/`):** `npx tsc --noEmit` (`0` errors), `npm run build` (`tsc -b && vite build`, `0` errors), and `npm run lint` (`oxlint`, `0` errors, `134` warnings).
- **Live Walkthrough via Vite Proxy (`http://localhost:5174/api/*`):** Confirmed `mentorLogin=200`, `mentorDash=200` (`mentorHeadline="Staff Platform Engineer & Faculty Career Mentor"`), `recruiterLogin=200`, `recruiterCands=200` (`totalCands=3`).

## 8. Remaining Limitations
- Automated Chrome DevTools DOM click-through could not run in this environment (`DevToolsActivePort` missing), so browser navigation should be verified directly during faculty walkthrough using `FACULTY_DEMO_LOGINS.md`.
- The demo Mentor initially has `0` incoming student mentor requests until a Student sends one via **Find a Mentor**.
