# Add-Only Module Report — Open-Source Contribution Navigator

## 1. Files Created
- `server/services/openSourceDb.js` — Additive SQLite tables (`open_source_github_connections`, `open_source_saved_repos`, `open_source_contributions`), AES-256-GCM OAuth token encryption, and user-scoped CRUD helpers.
- `server/services/openSourceService.js` — Official GitHub REST API client (`search/repositories`, `search/issues` strictly `is:open`, `community/profile`, `issues/{number}`, `contents`, `pulls/{number}`), HMAC-signed GitHub OAuth flow, rate-limit handling, read-only profile signals, prompt-injection defense (`formatUntrustedBlock`), schema-validated AI prep guidance (`callValidatedJson`), PR verification, and deterministic Impact aggregation.
- `server/routes/openSource.js` — Independent `/api/open-source/*` router (`overview`, `github/connect`, `github/callback`, `github/disconnect`, `repositories`, `issues`, `prepare`, `saved-repos`, `contributions`, `contributions/:id/sync-pr`, `impact`).
- `client/src/services/openSourceApi.ts` — Isolated frontend API client (reuses `API_BASE` only).
- `client/src/pages/OpenSourceNavigatorPage.tsx` — Standalone UI covering all 6 surfaces: Overview Dashboard, Recommended Repositories, Good First Issues, AI Contribution Preparation Assistant, My Contributions Tracker, and Contribution Impact Dashboard.
- `server/test_open_source_navigator.js` — Unit & Express+SQLite test suite.
- `docs/modules/open-source-navigator-baseline.md`, `docs/modules/open-source-navigator-plan.md`, `docs/modules/open-source-navigator-report.md`.

## 2. Files Modified (Minimal Wiring Only — Verified via `git diff --stat`)
Only 4 files received route/navigation registration (`10` insertions, `2` deletions total across the entire existing repository):
1. `server/server.js` (`+2` lines): imports `./routes/openSource` and mounts `/api/open-source`.
2. `client/src/App.tsx` (`+4` lines): lazy-loads `OpenSourceNavigatorPage`, adds `'opensource'` to `studentAllowed`, adds `case 'opensource'`.
3. `client/src/components/layout/Sidebar.tsx` (`+3/-1` lines): imports `GitBranch` icon and adds `{ id: 'opensource', label: 'Open Source' }` to `studentNav`.
4. `client/src/context/AuthContext.tsx` (`+1/-1` line): adds `'opensource'` to `validViewsByRole.STUDENT` so browser refresh preserves the Open-Source view.

## 3. Proof of Add-Only Approach
- `git diff --stat` confirms zero edits to `server/db/database.js`, `client/src/services/api.ts`, `StudentDashboard.tsx`, `SkillGapPage.tsx`, `RoadmapPage.tsx`, `PracticePage.tsx`, `OpportunityForgePage.tsx`, `auth.js`, `mentor.js`, or `recruiter.js`.
- New tables self-initialize in `openSourceDb.js`, and new API calls live in `openSourceApi.ts`.

## 4. Backend, GitHub, OAuth & AI Architecture Details
- **Official GitHub Data & Closed-Issue Guard:** Repository and issue search calls `https://api.github.com/search/repositories` and `/search/issues` enforcing `is:issue is:open` plus runtime filtering (`state === 'open' && !it.pull_request`). No repos, stars, issues, or PRs are ever fabricated.
- **GitHub OAuth Security:** `/api/open-source/github/connect` issues an HMAC-SHA256 signed `state` bound to `userId`/`studentId` with scopes `read:user public_repo`; `/api/open-source/github/callback` exchanges the code, fetches `api.github.com/user`, stores the access token AES-256-GCM encrypted in `open_source_github_connections`, never exposes tokens in API responses, and `/api/open-source/github/disconnect` revokes local connection cleanly.
- **AI Grounding & Prompt Injection:** External GitHub text (issue bodies, `CONTRIBUTING.md`, file names) passes through `sanitizeUntrustedText` / `formatUntrustedBlock` before `callValidatedJson`; `relevantFiles` are strictly filtered against verified root repository entries and issue-mentioned file paths; fallback guidance triggers automatically if Gemini is unavailable.
- **PR Verification:** Manual entries are labeled `Manual Tracking` (`verificationSource: 'manual'`); only PRs checked live via `POST /api/open-source/contributions/:id/sync-pr` receive `Verified (GitHub PR)` (`github_verified`) and real `Merged` / `Closed` / `Pull Request Opened` status.

## 5. Integrations Done vs. Skipped
- **Done (Read-Only):** Reads student `targetCareer`, `skills`, and synced GitHub skills via existing `getStudentByIdInDb`, `loadAuthoritativeEvidence`, and `skillOntology.js` to recommend matching languages/topics; deep-links prerequisite skill practice via existing `pathfinder_target_course` + `setCurrentView('practice')` without touching Practice Lab.
- **Skipped to Avoid Modifying Other Modules:**
  - **Public Proof Passport (`opportunity.js`):** Has no standalone external PR ingestion API. Left `opportunity.js` untouched and implemented **Copy Verified PR Summary** inside Open-Source Impact Dashboard instead.
  - **Student Dashboard (`StudentDashboard.tsx`):** Untouched per add-only rules.

## 6. Test & Build Results (Observed After Final Edit)
- **`node server/test_open_source_navigator.js` — PASSED (exit code 0):** Verified repository/issue discovery, closed-issue and PR exclusion, `429` rate-limit handling, prompt-injection stripping + file grounding, OAuth HMAC state & AES-256-GCM encrypted token storage + disconnect, live PR sync (`github_verified` / `Merged`), and cross-user + cross-role isolation (`401`/`403`/`404`).
- **All 7 Existing Server Suites:** `test_demo_roles_access.js`, `test_auth_roles.js`, `test_skill_revision_alerts.js`, `test_hackathon_suite.js`, `test_certifications_and_hackathon_mode.js`, `test_ai_resilience.js`, `test_opportunities_ingestion.js` — **ALL PASSED (exit code 0)** unchanged.
- **Frontend (`client/`):** `npx tsc --noEmit` (`0` errors), `npm run build` (`tsc -b && vite build`, `0` errors), and `npm run lint` (`oxlint`, `0` errors across `82` files, `134` pre-existing warnings — `0` new warnings).
- **Live Vite Proxy Smoke Check (`http://localhost:5174/api/*`):** Confirmed `osOverviewSuccess=True` alongside existing `existingStudentDash=True`.

## 7. Honest Limitations
- Unauthenticated GitHub Search API shares GitHub's 60 req/hr / 10 search req/min public limit unless the student connects GitHub OAuth (which requires `GITHUB_OPENSOURCE_CLIENT_ID` / `GITHUB_CLIENT_ID` configured in `server/.env` matching callback URL `/api/open-source/github/callback`).
- AI Preparation Assistant reads the repository's root `/contents` and `CONTRIBUTING.md`, not deep recursive AST source trees, and discloses this scope honestly in UI.

## 8. Demo Path (Real GitHub Data Only)
1. Sign in as a Student → click **Open Source** in the left sidebar.
2. On **Overview**, optionally click **Connect GitHub via OAuth** (when configured) or proceed immediately with public discovery.
3. Open **Repositories** → filter by language (e.g., `TypeScript` or `Python`) → view live GitHub stars, forks, `CONTRIBUTING.md` link, and **Save Repo** / **Find Open Issues**.
4. Open **Good First Issues** → click **Prepare with AI Assistant** on any real open issue → inspect grounded problem summary, verified paths, and step-by-step plan.
5. Click **Start Tracking** → open **My Contributions**, update workflow status, paste a real GitHub PR URL (`https://github.com/owner/repo/pull/<num>`), click **Verify PR**, and review verified vs. manual metrics in **Impact Dashboard**.
