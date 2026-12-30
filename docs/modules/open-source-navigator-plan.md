# Add-Only Implementation Plan — Open-Source Contribution Navigator

## Strict Non-Edit Checklist
- [x] No edits to Student Dashboard
- [x] No edits to Authentication (`auth.js`, `LoginPage.tsx`, `SignupPage.tsx`)
- [x] No edits to Skill Gap Engine
- [x] No edits to Adaptive Learning Roadmap
- [x] No edits to Practice Lab or Learn Module
- [x] No edits to Opportunity Forge or Public Proof Passport
- [x] No edits to ATS Resume, AI Mock Interview, or Communication Lab
- [x] No edits to Internship Finder or Hackathon Finder
- [x] No edits to Mentor, Recruiter, College, or Admin modules
- [x] No edits to `server/db/database.js` or `client/src/services/api.ts`

## Execution Phases
1. **Isolated DB Layer (`server/services/openSourceDb.js`):** Create `open_source_github_connections`, `open_source_saved_repos`, and `open_source_contributions` tables safely with user-scoped queries.
2. **GitHub API, OAuth & AI Service (`server/services/openSourceService.js`):**
   - Official GitHub REST API client (`search/repositories`, `search/issues` strictly `is:open`, `community/profile`, `issues/{number}`, `contents`, `pulls/{number}`), rate-limit header handling, zero fabricated repos/issues/PRs.
   - OAuth flow (`/github/connect`, `/github/callback`, `/github/disconnect`) with HMAC-signed `state` and AES-256-GCM encrypted token storage.
   - Grounded AI suitability explanations and Contribution Preparation Assistant using `callValidatedJson` + `formatUntrustedBlock` + schema validation + deterministic fallbacks.
3. **API Router (`server/routes/openSource.js`) & Wiring (`server/server.js`):** Expose `/api/open-source/*` with `authMiddleware, requireRoles('STUDENT')`.
4. **Frontend Module (`client/src/services/openSourceApi.ts`, `OpenSourceNavigatorPage.tsx`) & Minimal Wiring (`App.tsx`, `Sidebar.tsx`, `AuthContext.tsx`):** Build all 6 sub-surfaces reusing existing SkillBridge Tailwind styles and Lucide icons.
5. **Test & Verify (`server/test_open_source_navigator.js` + existing suites + `tsc`/`vite build`/`oxlint`):** Verify discovery, closed-issue filtering, AI schema/injection guards, OAuth state/revoke/rate-limit, tracker & verification honesty, and zero regression across existing tests.
6. **Final Report (`docs/modules/open-source-navigator-report.md`).**
