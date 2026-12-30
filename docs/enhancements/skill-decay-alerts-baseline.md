# Baseline & Minimal Design — Skill Decay Alerts (Student Dashboard Only)

## 1. Existing Student Dashboard Inspection

### Frontend
- **[StudentDashboard.tsx](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/client/src/pages/StudentDashboard.tsx)**
  - Hydrates live student metrics via `getStudentDashboardData()` (`GET /api/student/dashboard`), combines with `useAuth()` (`user`, `student`, `updateStudentData`, `updateCodingProfileHandle`), and computes display fields through `calculateUnifiedStudentMetrics(user, activeStudent)`.
  - Renders top header/profile summary, KPI cards, `EmployabilityGauge`, readiness breakdown & charts (`AreaChart`, `PieChart`, `BarChart`), coding profiles grid, achievement badges, and Section 7 (`ActivityHeatmap` at line 708).
  - Edit Profile and Connect Handle modals follow Section 7.
- **Navigation to Practice Assessments (`PracticePage.tsx`)**
  - Inspected `client/src/pages/PracticePage.tsx` (`lines 124–136`): `PracticePage` already reads `localStorage.getItem('pathfinder_target_course')` on mount and prefills `selectedTopic` (if in `CS_TOPICS`) or `customTopic`.
  - Therefore, Student Dashboard can deep-link into Practice Lab (`setCurrentView('practice')` after storing the skill name in `pathfinder_target_course`) with **zero edits** to `PracticePage.tsx`.

### Backend Data Sources (Read-Only Assessment & Evidence Timestamps)
Inspected `server/db/database.js` and `server/services/skillDnaService.js` to identify timestamped skill evidence:
1. **`quiz_attempts` (`id`, `student_id`, `topic`, `score`, `accuracy`, `total_questions`, `correct_count`, `created_at`)** — Timestamped MCQ & coding assessments. Canonical skills resolved via `skillOntology.resolveCanonicalIds` / `skillsMatch`.
2. **`user_projects` (`id`, `student_id`, `title`, `description`, `technology`, `domain`, `status`, `completed`, `updated_at`)** — Timestamped completed project builds (`completed = 1` or `status = 'COMPLETED'`).
3. **`interview_sessions` (`id`, `student_id`, `role`, `mode`, `difficulty`, `overall_score`, `summary`, `created_at`)** — Timestamped mock interviews with positive outcomes (`overall_score >= 60`).
4. **`user_activities` (`id`, `student_id`, `activity_type`, `module`, `title`, `score`, `completed`, `created_at`, `completed_at`)** — Completed roadmap/practice/cert activities mentioning skills.
5. **Target Role (`students.target_career`)** — Used only to prioritize alerts among stale skills via `ROLE_SKILL_MAP` in `skillOntology.js`.

---

## 2. Proposed Mount Point & Architecture

- **Frontend Mount Point:** Append `<SkillRevisionAlerts />` (`client/src/components/dashboard/SkillRevisionAlerts.tsx`) inside `StudentDashboard.tsx` directly below Section 7 (`ActivityHeatmap`, before the modals). All existing sections `1..7` remain completely untouched in order, styling, and behavior.
- **Backend Read Layer:**
  - `server/services/skillRevisionService.js`: Pure deterministic, **read-only** computation over existing timestamped tables + `skillOntology.js`. Never mutates `students`, `skill_gap_analyses`, `quiz_attempts`, or any proficiency/confidence/readiness field.
  - `server/routes/dashboard.js`: Mounted at `/api/dashboard` (`authMiddleware, requireRoles('STUDENT')`):
    - `GET /api/dashboard/skill-revision-alerts`
    - `POST /api/dashboard/skill-revision-alerts/snooze` (stores optional dismissal/snooze in an additive `skill_revision_dismissals` table).
  - `server/db/database.js`: Additive `CREATE TABLE IF NOT EXISTS skill_revision_dismissals` only.

### Threshold Constants (Configurable via Env, Named Constants in Code)
- `REVISION_STALE_DAYS` (default `90`, configurable via `SKILL_REVISION_STALE_DAYS`) — A skill must have positive demonstrated evidence older than this window to be considered for revision.
- `RECENT_PRACTICE_WINDOW_DAYS` (default `21`, configurable via `SKILL_RECENT_PRACTICE_DAYS`) — Any successful assessment or completed practice/project evidence within this window suppresses the alert (`recently practised`).
- `MAX_DASHBOARD_ALERTS` (`5`, displayed `3–5` top priority alerts).
- `SNOOZE_DAYS_DEFAULT` (`14`).

### Non-Destructive Product Invariant
- Time elapsed since last demonstration **only** emits a `Revision recommended` status badge and reassessment suggestion.
- `proficiencyEstimate`, `evidenceConfidence`, `skillScore`, and `employabilityScore` are **never** reduced or rewritten by elapsed time.
- Only completing a new assessment via the existing Practice Lab flow updates `quiz_attempts` / Skill DNA, causing the skill to fall inside `RECENT_PRACTICE_WINDOW_DAYS` and drop off the dashboard alert list naturally on reload.

---

## 3. Will-Not-Touch List
- `client/src/pages/SkillGapPage.tsx`, `server/routes/skillGap.js`, `server/services/skillDnaService.js`
- `client/src/pages/RoadmapPage.tsx`, `server/routes/roadmap.js`
- `client/src/pages/PracticePage.tsx`, `server/routes/practice.js`
- `client/src/pages/OpportunityForgePage.tsx`, `HackathonFinderPage.tsx`, `InternshipFinderPage.tsx`
- `server/routes/auth.js`, `authMiddleware.js`, Mentor / Recruiter / College / Admin modules
- Existing Dashboard charts, KPI cards, `EmployabilityGauge`, coding handles, profile modal, and heatmap behavior
