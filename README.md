# SkillBridge — AI-Powered Employability & Career Readiness Platform

SkillBridge is an AI-assisted employability operating system designed to help college students evaluate skills from verifiable evidence, close skill gaps with adaptive roadmaps, practice technical and communication skills, and discover real opportunities.

---

## Key Modules & Implementation Status

### Implemented Student Workspace (SQLite-Backed)
- **Student Dashboard & Skill Revision Alerts**: Tracks employability readiness, learning streaks, weekly study activity, and deterministic **Skill Revision Alerts** (reminds students when older demonstrated skills may benefit from reassessment without silently reducing proficiency scores).
- **Skill Gap Engine**: Separates proficiency estimate, evidence confidence, and missing evidence across assessments, coding, resume data, and mock interviews using a canonical skill taxonomy (`skillOntology.js`).
- **Adaptive Learning Roadmap & Certification Recommendations**: Generates personalized learning stages tied to Skill DNA gaps, tracks subtopic completion, and recommends verified provider certifications (NPTEL, Oracle, Microsoft Learn, AWS, Google, Infosys Springboard, Cisco, MongoDB University, freeCodeCamp, HackerRank) with role relevance scoring and free/paid filters.
- **Practice Lab**: Topic MCQs and coding playgrounds with AI hints and MCQ error analysis. Server-side host code execution stays **disabled by default** (`ALLOW_UNSANDBOXED_CODE_EXECUTION=false`) until an isolated execution sandbox is configured.
- **Project Library & SkillVault**: Project recommendations and architectural breakdowns grounded in Gemini when configured, alongside client-side portfolio evidence vault management.
- **Communication Lab**: Speech prompt practice, Group Discussion (GD) simulator, technical vocabulary builder, and articulation feedback persisted per student.
- **ATS Resume Builder & Optimizer**: Multi-section builder, PDF/DOCX parsing, impact bullet guidance, and deterministic ATS scoring.
- **AI Mock Interview Engine**: Adaptive HR, Technical, Behavioral, and Full Panel interview loops with browser Web Speech API dictation (or optional OpenAI Whisper transcription when `OPENAI_API_KEY` is set) and built-in offline heuristic fallback.
- **Opportunity Forge & Proof Passport**: Maps a student-provided job description to profile and project evidence, tracks proof missions, compares role paths, and generates revocable, 30-day expiring public proof links (omitting the source job description). Role analysis uses only student-provided JD text and is not a hiring prediction.
- **Internship Finder**: Discovers live open internships ingested from public ATS feeds (Greenhouse, Lever, Ashby) with explainable skill-match breakdowns, filters, save/apply tracking, and direct links to official application pages.
- **Hackathon Finder (Online & Offline Mode)**: Discovers open/upcoming hackathons (Devpost, MLH, Unstop) with deterministic Online / Offline / Hybrid filtering, city/country matching, expired-event filtering, save/registration tracking, and direct official registration links.
- **Open-Source Contribution Navigator**: Searches live GitHub repositories and open `good first issue` / beginner issues, provides prompt-injection-hardened AI prep assistance, supports optional GitHub OAuth account linking, and tracks contribution milestones without auto-awarding skill proficiency.
- **Mentor Connect**: Student mentorship discovery, session requests, and goal tracking backed by SQLite.

### Staff Portals & Preview Modules
- **Mentor Portal**: Authenticated `MENTOR` portal backed by SQLite (`mentor_profiles`, student mentorship requests/sessions). Requires provisioned credentials (`seed:demo-roles` in dev or admin provisioning).
- **Recruiter Portal (Sample / Preview Cohort)**: Authenticated `RECRUITER` workspace (`RecruiterDashboard`, `RecruiterInterviewPipeline`, `RecruiterAnalytics`) backed by server sample/in-memory cohort datasets (`server/data/recruiterData.js`) for faculty/demo walkthroughs rather than live multi-tenant hiring persistence.
- **College Portal & Admin Panel (Sample / Preview Views)**: Authenticated `COLLEGE` analytics (`server/data/mockData.js`) and `ADMIN` view (`AdminPanel.tsx` displays local UI preview rows; backend `/api/admin/users` provides SQLite staff provisioning via [provisionUser.js](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/server/scripts/provisionUser.js)).

---

## Repository Structure

```text
SkillBridge/
├── client/                      # Vite + React 19 + TypeScript + Tailwind CSS v4 frontend
│   ├── src/
│   │   ├── components/          # Layout, opportunity forge, roadmap, skill gap, dashboard widgets
│   │   ├── context/             # Auth & navigation session state
│   │   ├── data/                # Curated learning modules & recruiter fallback data
│   │   ├── pages/               # Student modules, finders, open-source navigator, staff portals
│   │   ├── services/            # API clients (api.ts, openSourceApi.ts)
│   │   ├── types/               # Shared TypeScript definitions
│   │   └── utils/               # Document export and client utilities
│   ├── public/                  # Static icons & illustrations
│   ├── README.md                # Frontend setup & architecture guide
│   ├── package.json             # Frontend scripts & dependencies
│   └── vite.config.ts           # Vite dev server & /api proxy config
│
├── server/                      # Node.js + Express + SQLite + Gemini AI backend
│   ├── data/                    # Curated datasets & runtime SQLite database (pathfinder.sqlite ignored)
│   ├── db/                      # SQLite schema initialization & persistence helpers
│   ├── middleware/              # JWT auth & role-based access guards (authMiddleware.js)
│   ├── prisma/                  # Reference Postgres/Prisma schema (not wired to active SQLite runtime)
│   ├── routes/                  # Modular REST routers (/api/auth, /api/student, /api/open-source, etc.)
│   ├── scripts/                 # Admin provisioning & idempotent dev role seeding
│   ├── services/                # AI client, deterministic engines, feed ingestion, Skill DNA
│   ├── .env.example             # Environment variable template
│   ├── package.json             # Backend scripts & dependencies
│   └── server.js                # Express entrypoint
│
├── docs/                        # Architecture audits, demo login guide, stabilization reports
├── supabase_schema.sql          # Reference Postgres/Supabase schema
├── package.json                 # Workspace root dependency manifest
└── .gitignore                   # Excludes .env, node_modules, dist, logs, and SQLite DB files
```

---

## Quick Start & Local Setup

### 1. Prerequisites
- **Node.js**: v18.x or higher (v20+ LTS recommended)
- **npm**: v9.x or higher

### 2. Environment Configuration
Copy `server/.env.example` to `server/.env`:
```bash
cp server/.env.example server/.env
```

Reference variables defined in [server/.env.example](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/server/.env.example):

| Variable | Purpose | Default / Behavior if Unset |
|---|---|---|
| `PORT` | Backend HTTP port | `5000` |
| `NODE_ENV` | Runtime mode (`development` / `production`) | `development` |
| `JWT_SECRET` | Secret signing key (32+ random chars required in production) | Development fallback; production startup fails if short/missing |
| `JWT_EXPIRES_IN` | JWT session lifetime | `7d` |
| `CORS_ORIGINS` / `FRONTEND_URL` | Allowed browser origins & OAuth callback frontend URL | `http://localhost:5173` (same-host requests also allowed) |
| `ALLOW_UNSANDBOXED_CODE_EXECUTION` | Enables local host code execution in Practice Lab | `false` (**keep `false`** on any shared/deployed host) |
| `GEMINI_API_KEY` | Google Gemini API key for AI evaluation/roadmaps/prep | App runs end-to-end with deterministic fallbacks when unset |
| `GEMINI_INTERVIEW_MODEL` / `GEMINI_INTERVIEW_THINKING_LEVEL` / `GEMINI_INTERVIEW_FALLBACK_MODEL` | Optional interview model overrides | `gemini-3.1-pro-preview` / `high` / `gemini-2.5-pro` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` | Optional Google OAuth sign-in | OAuth sign-in disabled if unset |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_REDIRECT_URI` | Optional GitHub OAuth sign-in & Open-Source Navigator link | Open-source search falls back to unauthenticated GitHub API |
| `OPENAI_API_KEY` | Optional OpenAI Whisper audio transcription (`POST /api/interview/transcribe`) | Interview UI uses browser Web Speech API when unset |

> Public signup creates `STUDENT` accounts only. Staff roles (`MENTOR`, `RECRUITER`, `COLLEGE`, `ADMIN`) must be provisioned by an administrator or seeded locally in development.

### 3. Install Dependencies

**Backend (`server/`):**
```bash
cd server
npm install
```

**Frontend (`client/`):**
```bash
cd ../client
npm install
```

### 4. Seed Local Demo Staff Accounts (Optional, Development Only)
To populate idempotent local Mentor and Recruiter accounts for demos (`NODE_ENV !== 'production'`):
```bash
cd server
npm run seed:demo-roles
```
See [docs/demo/FACULTY_DEMO_LOGINS.md](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/docs/demo/FACULTY_DEMO_LOGINS.md) for demo walkthrough accounts and routes.

### 5. Run Locally

**Start Backend Server (Port 5000):**
```bash
cd server
npm start
```
*(Or `npm run dev` — both run `node server.js`.)*

**Start Frontend Dev Server (Port 5173):**
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser (Vite proxies `/api` requests to `http://127.0.0.1:5000` by default, configurable via `VITE_API_PROXY_TARGET`).

### 6. Verification & Build Commands

**Frontend (`client/`):**
```bash
npx tsc --noEmit
npm run lint
npm run build
```

**Backend Tests (`server/`):**
```bash
node test_stabilization_audit.js
node test_auth_roles.js
node test_demo_roles_access.js
node test_ai_resilience.js
node test_code_engine.js
node test_open_source_navigator.js
node test_certifications_and_hackathon_mode.js
node test_skill_revision_alerts.js
node test_opportunities_ingestion.js
node test_hackathon_suite.js
node test_phase3_security.js
```
*(Note: `test_phase3_security.js` and `test_hackathon_suite.js` expect a running local backend on port `5000`; `test_stabilization_audit.js` and `test_auth_roles.js` spin up isolated ephemeral servers.)*

---

## Security & Privacy Notes
- `.env` files, `node_modules/`, `client/dist/`, and `server/data/*.sqlite` are excluded via `.gitignore`.
- Never enable `ALLOW_UNSANDBOXED_CODE_EXECUTION=true` on a public server.
- Production PaaS hosting requires persistent storage or Postgres migration instead of ephemeral container disk for SQLite.
