# Phase 2 — Architecture & Ecosystem Evaluation

## 1. Ecosystem Connectivity Audit

| Ecosystem Question | Current Reality in Code | Verdict |
|---|---|---|
| **Does Skill DNA feed Gap Intelligence with consistent skill IDs/names?** | **No.** Skill strings come from three disconnected formats: `students.skills` (JSON strings in SQLite), `localStorage` `pathfinder_skill_vault` (client-only), and ad-hoc role lists (`ROLE_SKILL_MAP` in `skillGap.js` vs `targetSkillMap` in `aiService.js` vs `SKILLS` in `opportunity.js` vs `SKILL_CATALOG` in `opportunityMatcher.js`). | **Gap (High Impact)** |
| **Does Career DNA use a stable skill ontology / normalization layer?** | **Partial / Fragmented.** `opportunityMatcher.js` and `opportunity.js` use word-boundary regexes on alias tables (`js`/`javascript`, `postgresql`/`sql`), whereas `skillGap.js` and `aiService.analyzeSkillGap` use naive `.includes()` (`"java"` matches `"javascript"`, `"c"` matches `"css"`). | **Defect (High Impact)** |
| **Does Gap Intelligence drive Adaptive Roadmap updates when evidence changes?** | **No.** `RoadmapPage.tsx` calls `/api/roadmap/generate` with hardcoded `currentSkills: ['HTML', 'CSS', 'JavaScript', 'SQL']` and static `targetFinishDate="Nov 28, 2026"`. Completing Practice Lab quizzes, projects, or Skill Gap re-analysis does **not** recompute or adapt roadmap priorities/stages on the server. | **Gap (High Impact)** |
| **Do Practice Lab / Projects / Resume / Interviews write evidence back into Skill DNA?** | **Partially.** `quiz_attempts`, `interview_sessions`, `user_projects`, and `user_activities` write to SQLite and aggregate into `students.*_score`, **except**: (1) Skill Gap `/reanalyze` ignores SQLite evidence tables and reads `req.body.userEvidence` sent from browser `localStorage`; (2) `SkillVault` is browser-only; (3) `ResumeBuilderPage` calculates ATS locally and never persists or calls `/api/resume/analyze`; (4) `CommunicationLabPage` saves sessions only to `localStorage` and never calls `/api/communication/save` or `/analyze`. | **Gap (High Impact)** |
| **Does Opportunity Forge consume real skill/gap context without inventing listings?** | **Yes.** `opportunity.js` queries SQLite `students` and `user_projects` deterministically and strictly separates student-pasted JD text from verified evidence. Adding Practice Lab quiz/interview proof awareness or canonical skill matching makes it even more accurate without changing its UX. | **Keep** |
| **Are Recruiter / College views derived from the same evidence model as Student views?** | **No.** `recruiter.js` serves `mockCandidates` from memory (`recruiterData.js`) and `college.js` serves `mockCollegeAnalytics` from `mockData.js`. | **Documented Limitation (Defer full multi-tenant rewrite; optionally surface honest sample badge)** |
| **Cross-client vs server data consistency** | **Conflicting.** Multiple duplicated systems compute different numbers: `database.js` computes readiness with 6 weights (`0.25/0.20/0.20/0.15/0.10/0.10`) while `updateStudentInDb` & `studentMetrics.ts` compute `employabilityScore` with 5 weights (`0.30/0.20/0.20/0.20/0.10`). `RoadmapPage.tsx` overrides readiness with `Math.max(60, overallProgressPercent + 30)`. `database.js` also contains duplicate overriding definitions for `getRoadmapFromDb`, `saveRoadmapToDb`, and `updateRoadmapSubtopicInDb`. | **Defect (Critical)** |

## 2. Security, AuthZ, & Privacy Surface Review

| Area | Finding | Severity |
|---|---|---|
| **Router Auth vs Rate Limiting** | `/api/skill-gap/*` already enforced `authMiddleware` + `requireRoles('STUDENT')` at router level; however, expensive AI routes lacked rate limiting and request timeouts (fixed in Phase 4). | **High** |
| **Weak Fallback Password** | `createUserInDb` (`database.js:403`) defaults `!password` to `'password123'`; `GET /api/student/dashboard` (`student.js:85`) auto-creates missing students with `'password123'`. | **Medium** |
| **IDOR / Tenant Isolation** | Most student routes derive `studentId` from `req.user` first; however `getSkillGapAnalysisFromDb` falls back to `ORDER BY updated_at DESC` for that student (not cross-student, but wrong role/company returned silently). | **Medium** |
| **Prompt Injection Surfaces** | `skillGap.js` (`/upload`, `/reanalyze`), `practice.js` (`customTopic`), `aiService.js` (`generateRoadmap`, `evaluateInterviewResponse`, `generateProjectRecommendationsAI`, `generateAssistantResponseAI`) interpolate untrusted user strings directly into prompt bodies without delimiter fencing or instruction-stripping/sanitization (except `searchLearningModulesAI` which already uses `JSON.stringify` + untrusted label). | **High** |
| **Rate Limiting & Timeouts** | No rate limiter on expensive Gemini endpoints (`/api/ai/*`, `/api/practice/*`, `/api/roadmap/*`, `/api/skill-gap/*`, `/api/interview/*`), and no timeout wrapper around `ai.models.generateContent`. | **High** |
| **PII / Secrets in Logs** | `server.js` / `database.js` log user activity payloads cleanly without API keys, though `test_ai_resilience.js` mutates `process.env`. Startup should validate env config safely. | **Low** |

## 3. Ranked Keep / Fix / Defer Plan

### MUST FIX (Priority A — Reliability & Honesty)
1. **Unify Canonical Skill Ontology & Evidence Matching:** Shared `skillOntology.js` using exact word-boundary aliases (`C`, `C++`, `Java`, `JavaScript`, `TypeScript`, `React`, etc.) so Skill DNA, Skill Gap, Roadmap, Opportunity Forge, and Opportunity Matcher share one bug-free normalization layer.
2. **Fix Authoritative Evidence Pipeline in `skillGap.js` & `database.js`:**
   - Remove duplicate overriding functions (`getRoadmapFromDb`, `saveRoadmapToDb`, `updateRoadmapSubtopicInDb`) in `database.js`.
   - Protect all AI routes with rate limiting and replace hardcoded `/api/skill-gap/github/sync` with real unauthenticated public GitHub REST API lookups (`https://api.github.com/users/:username/repos`), extracting actual repo languages/topics/count and returning explicit errors on 404/rate-limit/offline rather than faking `5` repos!
   - Build candidate evidence in `/reanalyze` **authoritatively from SQLite** (`students`, `quiz_attempts`, `user_projects`, `interview_sessions`, `communication_sessions`, verified SkillVault sync) rather than blindly trusting `req.body.userEvidence`, and compute skill proficiency & topic-matched quiz/project/interview confidence deterministically (stop giving `+10` to SQL just because a CSS quiz was taken!).
   - Explicitly label benchmark demand weights as role/company benchmark priority indicators rather than live job board counts.
3. **Centralize AI Wrapper + Strict Schema Validation + Timeouts + Prompt Hardening:**
   - Add `callGeminiJson` / `callGeminiText` with `Promise.race` timeouts (e.g., 20s default), sanitized/JSON-fenced untrusted inputs, retry/model cascade, structured latency/error logging (zero secrets), and deterministic fallback/error propagation.
   - Apply strict validators across Roadmap, Skill Gap (AI explanations only, deterministic scores!), Practice Coding/MCQ generation, Resume Evaluation, and AI Assistant.
4. **Fix `evaluateResume()` & Resume Builder Wiring (`aiService.js` + `ResumeBuilderPage.tsx`):**
   - Remove artificial `70` floor and hardcoded `missingKeywords: ["Docker", "CI/CD", "System Design", "Unit Testing"]`. Evaluate against `targetRole` using canonical ontology + actual resume text; wire `ResumeBuilderPage.tsx` to persist and sync real score to backend DB cleanly.
   - Stop `resumeParser.ts` from inventing synthetic `Full-Stack Web Platform` / `Tech Solutions Inc.` / `B.Tech` fallback entries when resume text lacks them! (Honesty guarantee: empty stays empty with clear UI notice.)
5. **Fix `RoadmapPage.tsx` Fake Score Floor & Hardcoded Inputs:**
   - Remove `Math.max(60, ...)` from `<RecruiterReadinessCard />`; pass real `readiness` breakdown or real progress.
   - Replace hardcoded `currentSkills` and `targetFinishDate` with real student skills + computed target estimate from weekly study hours.
6. **Connect `CommunicationLabPage.tsx` to SQLite & Fix Secret/Account Defaults:**
   - Persist speaking/GD practice to `/api/communication/save` so Dashboard scores reflect Communication Lab sessions; eliminate silent synthetic speech fallback when user hasn't typed or spoken.
   - Remove `'password123'` hardcoded fallback in `database.js` & `student.js`, and remove unreachable code in `student.js`.

### HIGH-IMPACT DIFFERENTIATORS (Priority B — Implemented in Phase 6)
1. **Skill DNA Evidence Confidence Engine (`server/services/skillDnaService.js` + UI integration):**
   - Separates `proficiencyEstimate` (0–100 or `null` when insufficient evidence), `evidenceConfidence` (`NONE | LOW | MEDIUM | HIGH`), and `evidenceSources` (`skill_vault`, `quiz_attempt`, `coding_attempt`, `project_record`, `resume_match`, `mock_interview`, `github_repo`), plus actionable "what raises confidence next."
2. **Evidence-Triggered Adaptive Roadmap Synchronization (`roadmap.js` + `skillGap.js` + UI):**
   - Completing Practice Lab / Projects / Skill Gap analysis recomputes candidate evidence server-side and highlights/re-orders gap-aligned roadmap focus without losing user subtopic completion state.
3. **Sync SkillVault items to SQLite (`student` skills / verified evidence) & surface Provenance Badges cleanly** across Skill Gap, Roadmap, and Dashboard.

### DEFER (Priority C — Avoid Risky Rewrites)
- Rewriting `RecruiterDashboard` or `CollegeDashboard` into full multi-tenant placement ERPs (instead clearly mark mock sample data honesty where shown, while keeping all existing routes working).
- Enabling host-process arbitrary code compilation (`ALLOW_UNSANDBOXED_CODE_EXECUTION` remains `false`).
- Adding new finder pages or chatbots (Internship Finder & Hackathon Finder already exist cleanly and remain independent).
