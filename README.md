# SkillBridge — AI-Powered Employability & Career Readiness Platform

SkillBridge is an end-to-end AI platform designed to transform student technical skills, interview performance, communication skills, resume ATS scores, and career readiness.

---

## 🌟 Key Modules & Features

### 1. Student Portal & Dashboard
- **Target Career Role Analytics**: Real-time employability readiness scoring, learning streaks, weekly study hours, and academic credentials.
- **Skill Gap Module**: Evidence-based skill gap scoring, industry readiness predictions, missing capability badges, and automated next-best learning actions.
- **Practice Lab**: Interactive problem solving, coding playgrounds, test suite evaluation, AI hint assistance, and solution explanations. Server-side code execution stays disabled until an isolated sandbox is configured.
- **Project Library**: Real-world portfolio project launcher, technology stack breakdowns, live demo sandbox, and architectural guides.
- **Communication Lab**: 2-Minute speech practice, Group Discussion (GD) simulator, daily technical vocabulary builder, and articulation analytics.
- **ATS Resume Builder & Optimizer**: Live document builder, PDF/DOCX upload & auto-parsing, impact bullet point rewriter, and real-time ATS match scoring.
- **AI Mock Interview Engine**: Adaptive HR, Technical, Behavioral, and Full Panel interview loops with real-time feedback, speech-to-text dictation, and interviewer challenge prompts.
- **Opportunity Forge**: Map a student-provided job description to profile and project evidence, generate proof missions, practice workplace scenarios, compare multiple role paths, and create a revocable proof passport.

Opportunity Forge labels profile claims and project records as unverified evidence. Role analysis uses only the text a student provides; it does not represent a live job-market feed or a hiring prediction. Public proof links omit the source job description, expire after 30 days, and can be revoked by the student.

---

## 📁 Repository Structure

```text
PathFinder_invictus/
├── client/                      # Vite + React + TypeScript + Tailwind CSS Frontend
│   ├── src/                     # Page components, design system, API services, contexts
│   │   ├── components/          # Reusable UI components & layouts
│   │   ├── pages/               # Student Portal modules & application routes
│   │   ├── services/            # API clients & backend integrations
│   │   ├── types/               # TypeScript interface definitions
│   │   └── utils/               # Resume parsing & document export utilities
│   ├── public/                  # Static assets & icons
│   ├── package.json             # Frontend dependencies
│   └── vite.config.ts           # Vite build configuration
│
├── server/                      # Node.js + Express + Gemini AI Backend
│   ├── routes/                  # API endpoints (interview, practice, resume, skillgap, etc.)
│   ├── services/                # Gemini AI evaluation engines & code runners
│   ├── middleware/              # Authentication & security guards
│   ├── data/                    # Fallback question banks & dataset stores
│   ├── .env.example             # Environment variable template
│   └── server.js                # Express app entry point
│
├── supabase_schema.sql          # Supabase Database Schema & tables
├── package.json                 # Workspace root scripts
├── package-lock.json            # Root dependency lockfile
├── .gitignore                   # Excluded files (.env, node_modules, build output)
└── README.md                    # Project documentation
```

---

## 🚀 Quick Start & Local Setup

### 1. Prerequisites
- **Node.js**: v18.x or higher
- **npm**: v9.x or higher

### 2. Environment Configuration
Copy `.env.example` in `server/` to `server/.env`:
```bash
cp server/.env.example server/.env
```

Set your configuration variables:
```env
PORT=5000
NODE_ENV=development
JWT_SECRET=replace_with_a_random_secret_of_at_least_32_characters
GEMINI_API_KEY=your_google_gemini_api_key
CORS_ORIGINS=http://localhost:5173
CORS_ORIGINS=http://localhost:5173
```

Use a random `JWT_SECRET` of at least 32 characters in production. Public registration creates student accounts; staff roles must be provisioned by an administrator. Production startup fails when the JWT secret is missing or too short.

Submitted code execution is disabled by default. The current direct host-process runner is not an isolation boundary; configure a dedicated container or external sandbox before enabling code execution in a deployed service.

### 3. Install Dependencies

**Server Dependencies:**
```bash
cd server
npm install
```

**Client Dependencies:**
```bash
cd ../client
npm install
```

### 4. Running the Application

**Start Backend Server (Port 5000):**
```bash
cd server
npm start
```

**Start Frontend Development Server (Port 5173):**
```bash
cd client
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 🛡️ License & Security

- Environment secrets (`.env`) are strictly excluded from source control. Refer to `server/.env.example` for required configuration variables.
