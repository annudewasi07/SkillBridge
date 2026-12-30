# Phase 1 — Repository Inspection & Baseline Assessment

## 1. Repository & Stack Reality

| Layer | Technology (Observed in `package.json` & Source) | Runtime Status |
|---|---|---|
| **Frontend** | React `19.2.8`, TypeScript `6.0.2`, Vite `8.3.0`, Tailwind CSS `4.3.3`, Framer Motion `13.2.0`, Recharts `3.10.1`, Lucide React, `canvas-confetti`, `docx`, `jszip` | Active (`client/`) |
| **Backend** | Node.js, Express `4.19.2`, CORS, dotenv, `jsonwebtoken`, `bcryptjs` | Active (`server/`) |
| **AI SDK** | `@google/genai` `^1.9.0` (Gemini cascade + Interview Thinking models) | Active (`server/services/aiService.js`, `routes/skillGap.js`, `routes/practice.js`) |
| **Active Persistence** | **SQLite** via `sqlite3` `^6.0.1` (`server/data/pathfinder.sqlite` in `server/db/database.js`) | **Active Production/Local DB** |
| **Inactive DB Files** | `server/prisma/schema.prisma` (PostgreSQL), `supabase_schema.sql` (Supabase RLS) | Reference schemas only; neither Prisma Client nor Supabase SDK is installed or used at runtime |
| **Secrets & Env** | `server/.env` contains `GEMINI_API_KEY`, `JWT_SECRET`, Google & GitHub OAuth credentials, `PORT`, `FRONTEND_URL` (`ALLOW_UNSANDBOXED_CODE_EXECUTION` unset/false). Root `.gitignore` excludes `.env`. | Configured locally |

## 2. System Architecture Diagram

```mermaid
flowchart TB
  subgraph Client["React 19 + TypeScript + Vite (client/src)"]
    UI["Pages: Home, Dashboard, SkillGap, Roadmap, Learn, Practice, Projects, Resume, Interview, CommLab, OpportunityForge, Internships, Hackathons, MentorConnect"]
    Portals["Role Portals: RecruiterDashboard, CollegeDashboard, MentorPortal, AdminPanel, PublicProofPassport/Review"]
    Local["localStorage / sessionStorage (skill vault cache, target role pref, resume draft, comm history)"]
    UI --> Local
  end

  subgraph Server["Express API (server/server.js :5000)"]
    Auth["/api/auth (JWT + Google/GitHub OAuth)"]
    Core["/api/student, /api/skill-gap, /api/roadmap, /api/practice, /api/resume, /api/interview, /api/communication, /api/ai"]
    Opp["/api/opportunity (Forge + Public Review/Passport), /api/internships, /api/hackathons"]
    Mentor["/api/mentor-connect, /api/mentor"]
    MockPortals["/api/recruiter (in-memory), /api/college (static), /api/admin (static)"]
    AI["aiService.js + direct routes -> @google/genai"]
    Sched["opportunityScheduler.js (Greenhouse/Lever/Ashby + Devpost/MLH/Unstop)"]
  end

  DB[("SQLite: server/data/pathfinder.sqlite\nusers, students, skill_gap_analyses, roadmaps,\nquiz_attempts, user_projects, interview_sessions,\nuser_activities, learning_module_progress,\ncommunication_sessions, mentor_*, opportunity_*,\ninternships, hackathons")]

  UI -->|Bearer JWT| Server
  Portals -->|Bearer JWT / Public Token| Server
  Core --> AI
  Core --> DB
  Auth --> DB
  Opp --> DB
  Mentor --> DB
  Sched --> DB
```

## 3. Module Status Table (Verified from Codebase)

| Module | Frontend Entry | Backend Route / Data Source | Status | Honest Assessment & Known Simulation/Gaps |
|---|---|---|---|---|
| **Auth & Onboarding** | `LoginPage.tsx`, `SignupPage.tsx`, `OnboardingPage.tsx` | `routes/auth.js`, `middleware/authMiddleware.js`, SQLite `users` + `students` | **Implemented (with minor auth hardenings needed)** | Real bcrypt/JWT & Google/GitHub OAuth. Student signup enforced. However, `createUserInDb` has `'password123'` fallback if password omitted; `GET /api/student/dashboard` auto-creates a user with `'password123'` if missing. |
| **Student Home & Dashboard** | `HomePage.tsx`, `StudentDashboard.tsx`, `studentMetrics.ts` | `routes/student.js`, `database.js` (`getStudentHomeSummaryFromDb`), `/api/ai/assistant` | **Implemented** | Real SQLite activity aggregation, 365-day heatmap, deterministic streak calculation, and weighted readiness formula (`hasEnoughData` returns `0` when empty). Contains unreachable dead fallback lines in `student.js` (`lines 104-116`). |
| **Skill Gap Engine** | `SkillGapPage.tsx`, `SkillGapVisuals.tsx` | `routes/skillGap.js`, SQLite `skill_gap_analyses` | **Partial / Mixed Real + Simulated** | Honest `null` on zero-evidence profiles, but: (1) `/github/sync` returns **hardcoded** mock repos/languages without calling GitHub; (2) `calculateSkillIndustryDemand` invents `"12,000+"` openings via index math; (3) `/reanalyze` trusts client `userEvidence` instead of querying DB; (4) naive `.includes()` skill matching (`C` in `CSS`) + blanket quiz/coding bonus (note: router-level `authMiddleware` + `requireRoles('STUDENT')` was already active). |
| **Adaptive Roadmap** | `RoadmapPage.tsx`, `VerticalTimeline.tsx`, `RecruiterReadinessCard.tsx`, `WeeklyPlanner.tsx`, `AIMentorWidget.tsx` | `routes/roadmap.js`, `aiService.js` (`generateRoadmap`), SQLite `roadmaps` | **Partial (Contains Broken DB Override & Hardcoded Floors)** | Real Gemini generation + structured fallback, persisted in `roadmaps`. **Broken/Simulated defects:** (1) `database.js` defines `updateRoadmapSubtopicInDb` & `saveRoadmapToDb` twice — the second definition overrides the first with incompatible arg signatures, breaking server subtopic toggle persistence! (2) `RoadmapPage.tsx` hardcodes `currentSkills: ['HTML','CSS','JavaScript','SQL']` and `targetFinishDate="Nov 28, 2026"`; (3) `<RecruiterReadinessCard score={Math.max(60, ...)} />` enforces a fake 60 floor even at 0%. |
| **Learning Resources** | `LearnPage.tsx`, `AILearningSearch.tsx`, `learningModules.ts` | `routes/ai.js` (`/learning-search`), `routes/student.js` (`/learning-progress`) | **Implemented** | Catalog-grounded AI search (`searchLearningModulesAI` restricts returned IDs to catalog whitelist + deterministic catalog fallback) and integer progress saved to SQLite `learning_module_progress`. |
| **Practice Lab** | `PracticePage.tsx` | `routes/practice.js`, `codeExecutionEngine.js` | **Partial (Code Execution Disabled)** | Real Gemini MCQ & coding problem generation and MCQ evaluation persisted to `quiz_attempts`. Server-side code execution is **intentionally disabled** (`ALLOW_UNSANDBOXED_CODE_EXECUTION !== 'true'`) for host security; submitting code correctly rejects empty code or reports sandbox unavailable rather than faking execution. Needs schema validation & rate limiting on AI generation. |
| **Project Library & SkillVault** | `ProjectsPage.tsx`, `SkillVault.tsx` | `routes/student.js` (`/projects/*`), `aiService.js`, SQLite `user_projects` | **Partial** | AI project recommendations/details expand via Gemini with explicit error UI (no fake projects). **Gap:** `SkillVault.tsx` evidence items are stored **only in `localStorage`** (`pathfinder_skill_vault`), invisible to backend DB/Skill DNA! |
| **ATS Resume Builder** | `ResumeBuilderPage.tsx`, `resumeParser.ts`, `docxExporter.ts` | `routes/resume.js`, `aiService.js` (`evaluateResume`) | **Partial / Split Client-Server Logic** | PDF/DOCX client parser + DOCX export + SQLite `resume_data` persistence work. **Defects:** Client computes its own ATS score and does not call `POST /api/resume/analyze`; server `evaluateResume()` ignores target role, enforces an artificial floor of `70`, and hardcodes the exact same 4 `missingKeywords` (`Docker, CI/CD, System Design, Unit Testing`). Also `resumeParser.ts` falls back to inventing synthetic experience/project entries when sections fail to parse! |
| **AI Mock Interview** | `MockInterviewPage.tsx` | `routes/interview.js`, `aiService.js`, SQLite `interview_sessions` | **Fully Implemented** | Strongest AI workflow: role-stream prompts, Gemini Pro Thinking cascade + heuristic fallback, zero-score gate for non-answers/off-topic text, single probe follow-up, optional Whisper STT, persisted session history. |
| **Communication Lab** | `CommunicationLabPage.tsx` | `routes/communication.js`, SQLite `communication_sessions` | **UI-Only / Simulated AI (Backend Unused)** | Client Web Speech API timer + client heuristic speech formula and keyword-triggered mocked GD replies (`Ananya`, `Rohan`, `Vikram`). `CommunicationLabPage` stores sessions in `localStorage` and **never calls `/api/communication/*` or Gemini**; `/api/communication/analyze` just echoes `req.body` scores back. |
| **Opportunity Forge** | `OpportunityForgePage.tsx`, `components/opportunity/*` | `routes/opportunity.js`, SQLite `opportunity_*` | **Fully Implemented** | Honest JD-text scanning (deterministic), evidence classification (`project-evidence` / `profile-claim` / `gap`), proof missions, workplace scenarios, multi-role comparison, revocable 30-day Public Proof Passport (`PublicProofPassport.tsx`), and 14-day anonymous reviewer links (`PublicProofReview.tsx`). |
| **AI Internship Finder** | `InternshipFinderPage.tsx` | `routes/internships.js`, `internshipIngestion.js`, `opportunityMatcher.js` | **Fully Implemented** | Ingests 113 live internships from Greenhouse, Lever, Ashby public boards; deterministic explainable match (`score: null` if no evidence); saves/applied/reminders in SQLite; direct official `apply_url`. |
| **Global Hackathon Finder** | `HackathonFinderPage.tsx` | `routes/hackathons.js`, `hackathonIngestion.js`, `opportunityMatcher.js` | **Fully Implemented** | Ingests 72 live open/upcoming hackathons from Devpost API, MLH Season 2027, Unstop public API; deterministic match + SkillBridge prep pointers; saved/registered/reminders in SQLite; direct official `register_url`. |
| **Mentor Connect & Mentor Portal** | `MentorConnectPage.tsx`, `MentorPortal.tsx` | `routes/mentorConnect.js`, `routes/mentor.js`, SQLite `mentor_*` | **Fully Implemented** | Real DB-backed mentor profiles, explicit student field-consent sharing, pending/accepted/rejected/withdrawn state machine. |
| **Recruiter Portal** | `RecruiterDashboard.tsx`, `RecruiterAnalytics.tsx`, `RecruiterInterviewPipeline.tsx` | `routes/recruiter.js`, `data/recruiterData.js` | **Simulated / In-Memory Mock** | Works across session via Express memory (`mockCandidates`, `mockJobDrives`) + client fallback, resets on restart, **disconnected** from SQLite `students` evidence. |
| **College Dashboard** | `CollegeDashboard.tsx` | `routes/college.js`, `data/mockData.js` | **Simulated / Static Mock** | Static VIT placement metrics (`mockCollegeAnalytics`). |
| **Admin Panel** | `AdminPanel.tsx` | `routes/admin.js`, `data/mockData.js` | **UI-Only / Static Mock** | Client-side state for users/announcements; `GET /api/admin/overview` returns hardcoded numbers (`totalUsers: 1485`). |

## 4. Critical Path User Journeys Currently Working
1. Signup/Login as Student -> SQLite account creation -> JWT session.
2. Student Dashboard -> real streak, heatmap, and readiness score (`0` until real activity exists).
3. AI Mock Interview -> role-specific questions -> zero-score gate on nonsense -> structured evaluation -> saved session updates student `interviewScore`.
4. Opportunity Forge -> paste JD -> honest evidence/gap breakdown -> submit proof mission -> public Proof Passport & reviewer invite links.
5. Internship Finder & Hackathon Finder -> live public feeds -> deterministic explainable match -> direct official apply/register links.

## 5. Top Baseline Build / Lint / Test Status
- `client`: `npm run lint` (`oxlint`) -> **0 errors, 136 warnings**. `npm run build` (`tsc -b && vite build`) -> **PASS** (`2895 modules`).
- `server/test_opportunities_ingestion.js` -> **PASS**.
- `server/test_ai_resilience.js` -> **PASS (misleadingly)**: script prints `false` on 3 out of 4 contract assertions (`roadmapFallback.stages`, `gapFallback.matchPercentage`, `Array.isArray(projFallback)`) without failing exit code!
- `server/test_code_engine.js` -> Code execution blocked cleanly because `ALLOW_UNSANDBOXED_CODE_EXECUTION` is false.

## 6. Top Risks for AI Reliability & Hackathon Judging
1. **Simulated GitHub Sync & Formulaic Market Claims (`skillGap.js`):** Hardcoded 5 repos / TypeScript+Python+JavaScript return and synthetic `"12,000+"` openings look like fake AI under inspection.
2. **Broken Roadmap DB Updates (`database.js`):** Duplicate function names silently break `updateRoadmapSubtopicInDb` from `routes/roadmap.js`.
3. **Weak AI Output Validation & Missing Timeouts:** Raw `JSON.parse` without schema guards or timeouts in `skillGap.js` and `practice.js`, no rate limiting on Gemini endpoints, and raw prompt interpolation of user resumes/skills.
4. **Disconnected Skill DNA & Fake Floors:** Client-only `SkillVault` and `ResumeBuilder` vs. server `skill_gap_analyses` + artificial `Math.max(60, ...)` in `RoadmapPage` and `70` base ATS floor + hardcoded `missingKeywords` in `evaluateResume()`.
5. **Naive Substring Matching & Evidence Bleed:** `'c'.includes` / `'java'` matching unintended skills, and blanket quiz/coding bonus inflating unrelated skills in `skillGap.js`.

## 7. Explicit List of What We Will NOT Change
- Preserve the existing SkillBridge UI visual language, colors, typography, sidebar layout, and routes.
- Do **NOT** rewrite `MockInterviewPage`, `OpportunityForgePage`, `InternshipFinderPage`, `HackathonFinderPage`, `LearnPage`, or `MentorConnect` / `MentorPortal` from scratch (keep working flows intact; integrate shared ontology/events additively).
- Do **NOT** enable unsandboxed arbitrary server code execution (`ALLOW_UNSANDBOXED_CODE_EXECUTION` remains `false`).
- Do **NOT** install heavy Prisma/Supabase runtimes or change database engines away from SQLite.
- Do **NOT** invent live Recruiter/College cohorts unless backed cleanly or clearly labeled; prioritize student critical-path intelligence + honesty.
