# Baseline Inspection — Open-Source Contribution Navigator (Add-Only)

## 1. Architecture & Extension Point Inspection (Read-Only)
- **Backend Server (`server/server.js`):** Mounts Express API routers cleanly under `/api/<module>`. No global middleware blocks a new `/api/open-source` namespace.
- **Auth & Roles (`server/middleware/authMiddleware.js`):** Exports `authMiddleware` and `requireRoles('STUDENT')`. New routes can reuse them unchanged.
- **AI Client (`server/services/aiClient.js`):** Exports `callValidatedJson`, `createRateLimiter`, `formatUntrustedBlock`, `sanitizeUntrustedText`. Ready to reuse with strict schema validation, timeouts, and prompt-injection guards without modification.
- **Read-Only Student Signals:**
  - `server/db/database.js`: `getStudentByUserIdInDb`, `getStudentByIdInDb`, `db`
  - `server/services/skillDnaService.js`: `loadAuthoritativeEvidence`
  - `server/services/skillOntology.js`: `ROLE_SKILL_MAP`, `extractCanonicalSkillsFromText`, `resolveCanonicalIds`, `skillsMatch`
- **Public Proof Passport (`server/routes/opportunity.js`):** Proof Passport is coupled to Opportunity Forge JD workspaces (`opportunity_workspaces`) and has no standalone external-PR creation endpoint. Under the add-only policy, Open-Source Navigator will **skip automatic Proof Passport writes** (leaving `opportunity.js` untouched) and instead offer **Copy PR Link** and **Export Verified Summary** inside the new module.
- **Frontend Navigation & Routing:**
  - `client/src/components/layout/Sidebar.tsx`: `studentNav` array registers Student portal navigation buttons (`setCurrentView(item.id)`).
  - `client/src/App.tsx`: `React.lazy(...)`, `studentAllowed`, and `switch (currentView)` control page rendering.
  - `client/src/context/AuthContext.tsx`: `validViewsByRole.STUDENT` preserves allowed view IDs across page refresh (`verifyAuthSession`).

---

## 2. Files To Create (All New)
- **Backend:**
  - `server/services/openSourceDb.js` (isolated SQLite schema & CRUD helpers for GitHub tokens, saved repos, and tracked contributions)
  - `server/services/openSourceService.js` (official GitHub REST search/issues/PR verification, OAuth URL/callback/revoke, AES-256-GCM token encryption, read-only profile context, schema-validated & fallback AI prep/explanations)
  - `server/routes/openSource.js` (`/api/open-source/*` router)
  - `server/test_open_source_navigator.js` (discovery, filters, closed-issue exclusion, AI schema/injection fallbacks, OAuth state/revoke/rate-limit, tracker, verified vs. manual, user isolation tests)
- **Frontend:**
  - `client/src/services/openSourceApi.ts` (dedicated API client — zero edits to existing `services/api.ts`)
  - `client/src/components/opensource/types.ts`
  - `client/src/pages/OpenSourceNavigatorPage.tsx` (6 sub-views: Dashboard, Recommended Repos, Good First Issues, Contribution Prep Assistant, My Contributions, Impact Dashboard)
- **Docs:**
  - `docs/modules/open-source-navigator-baseline.md`
  - `docs/modules/open-source-navigator-plan.md`
  - `docs/modules/open-source-navigator-report.md`

---

## 3. Minimal Wiring Files (Line-Scoped Registration Only)
1. `server/server.js` — register `/api/open-source` router (`2` lines).
2. `client/src/App.tsx` — lazy import + `'opensource'` in `studentAllowed` + switch case (`3` lines).
3. `client/src/components/layout/Sidebar.tsx` — icon import + 1 nav entry in `studentNav` (`2` lines).
4. `client/src/context/AuthContext.tsx` — add `'opensource'` token to `validViewsByRole.STUDENT` (`1` token edit so refresh stays on page).

---

## 4. Modules That Will NOT Be Touched
- Student Dashboard (`StudentDashboard.tsx`, `dashboard.js`)
- Auth & Login/Signup (`auth.js`, `LoginPage.tsx`, `SignupPage.tsx`, `authMiddleware.js`)
- Skill Gap Engine (`SkillGapPage.tsx`, `skillGap.js`, `skillDnaService.js`)
- Adaptive Learning Roadmap (`RoadmapPage.tsx`, `roadmap.js`, `certificationEngine.js`)
- Learning Resources (`LearnPage.tsx`) & Practice Lab (`PracticePage.tsx`, `practice.js`)
- Opportunity Forge & Proof Passport (`OpportunityForgePage.tsx`, `opportunity.js`, `PublicProofPassport.tsx`)
- ATS Resume, AI Mock Interview, Communication Lab, Internship Finder, Hackathon Finder
- Mentor Connect, Mentor Portal, Recruiter Portal, College Dashboard, Admin Panel
- `server/db/database.js` and `client/src/services/api.ts` (left completely untouched!)
