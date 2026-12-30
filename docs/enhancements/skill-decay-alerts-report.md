# SkillBridge Final Report — Skill Decay Alerts (Student Dashboard Only)

## 1. Files Added & Modified

### Added
- `docs/enhancements/skill-decay-alerts-baseline.md` — Dashboard inspection, data source map, mount point, and strict will-not-touch list.
- `docs/enhancements/skill-decay-alerts-report.md` — Final implementation & verification report.
- `server/services/skillRevisionService.js` — Read-only deterministic revision-alert engine (`evaluateSkillRevisionAlertsFromRecords`, `getSkillRevisionAlertsForStudent`, `snoozeSkillRevisionAlert`).
- `server/routes/dashboard.js` — Thin Student-only Dashboard read/snooze routes (`GET /api/dashboard/skill-revision-alerts`, `POST /api/dashboard/skill-revision-alerts/snooze`).
- `client/src/components/dashboard/SkillRevisionAlerts.tsx` — Accessible responsive Skill Revision Reminders section (cards, checklists, loading/empty/error states, snooze control, reassessment CTA).
- `server/test_skill_revision_alerts.js` — Unit + SQLite/Express invariant test suite.

### Modified (Minimal, Dashboard-Scoped)
- `server/db/database.js` — Added additive `CREATE TABLE IF NOT EXISTS skill_revision_dismissals` only.
- `server/server.js` — Mounted `app.use('/api/dashboard', dashboardRoutes)`.
- `client/src/services/api.ts` — Appended `SkillRevisionAlert`, `SkillRevisionAlertsResponse`, `fetchSkillRevisionAlerts`, `snoozeSkillRevisionAlert`.
- `client/src/pages/StudentDashboard.tsx` — Appended `<SkillRevisionAlerts />` right below Section 7 (`ActivityHeatmap`).

No changes were made to Skill Gap Engine, Adaptive Roadmap, Practice Lab, Opportunity Forge, auth, or Mentor/Recruiter portals.

---

## 2. Data Sources Used for "Last Demonstrated"
`skillRevisionService.js` performs strictly **read-only** timestamp aggregation across existing SQLite evidence tables normalized with `skillOntology.resolveCanonicalIds` / `getOntologyEntryById` (word-boundary safe):
1. `quiz_attempts` (`created_at`, `topic`, `score`, `total_questions`, `correct_count`) — requires `score >= 50` to count as positive demonstration; retains prior quiz score/count to surface factual mistake-review prompts only when score `< 75` or answers were missed.
2. `user_projects` (`updated_at`, `title`, `description`, `technology`, `domain`) — completed projects only (`completed = 1` or `status = 'COMPLETED'`).
3. `interview_sessions` (`created_at`, `role`, `overall_score`, `summary`) — positive sessions only (`overall_score >= 60`).
4. `user_activities` (`completed_at`/`created_at`, `title`, `module`, `score`, `activity_type`) — completed activities with positive score or verified project/certification events.
5. `students.target_career` — used solely to highlight `Target Role Skill` relevance and break ties among equally stale skills via `ROLE_SKILL_MAP`.
6. `skill_revision_dismissals` — additive snooze table (`snoozed_until`) preventing dismissed reminders from reappearing until snooze expires.

---

## 3. Threshold Constants
All thresholds are named constants in `server/services/skillRevisionService.js` and configurable via environment variables:
- `REVISION_STALE_DAYS = 90` (`process.env.SKILL_REVISION_STALE_DAYS || '90'`)
- `RECENT_PRACTICE_WINDOW_DAYS = 21` (`process.env.SKILL_RECENT_PRACTICE_DAYS || '21'`)
- `MIN_POSITIVE_QUIZ_SCORE = 50`
- `MIN_POSITIVE_INTERVIEW_SCORE = 60`
- `DEFAULT_SNOOZE_DAYS = 14`
- `MAX_DASHBOARD_ALERTS = 5`

---

## 4. Proof That Proficiency Is Never Time-Decayed
- `skillRevisionService.js` executes `SELECT`-only queries across evidence tables (and writes only `skill_revision_dismissals` when the user explicitly clicks Snooze). It never touches `students.skill_score`, `students.employability_score`, `skill_gap_analyses`, or `quiz_attempts`.
- Alert status is strictly `"Revision recommended"` — copy never states `"forgotten"`, `"expired"`, or `"proficiency dropped"`.
- In `server/test_skill_revision_alerts.js`, a student with a 105-day-old `SQL` quiz (`72%`) is evaluated multiple times via both `getSkillRevisionAlertsForStudent` and `GET /api/dashboard/skill-revision-alerts`, and before/after assertions confirm identical `student.skillScore`, `student.employabilityScore`, Skill DNA `proficiencyEstimate`, and `evidenceConfidence`.
- Only after inserting a real reassessment record into `quiz_attempts` (simulating the existing Practice Lab completion flow) does the `sql` revision reminder clear on the next load.

---

## 5. CTA Integration Without Touching Other Modules
- `client/src/pages/PracticePage.tsx` (lines 124–136) already reads `localStorage.getItem('pathfinder_target_course')` on mount to preselect `selectedTopic` or `customTopic`.
- Clicking **Start revision assessment** in `SkillRevisionAlerts.tsx` writes `alert.practiceTopic || alert.skill` (e.g., `'SQL'`) to `pathfinder_target_course` and switches view via `setCurrentView('practice')` — requiring **zero modifications** to `PracticePage.tsx`.

---

## 6. Test & Build Results (Observed After Final Edit)
- **`node server/test_skill_revision_alerts.js` — PASSED (exit code 0):**
  - Positive 100d SQL & boundary 90d Node.js evidence emit `Revision recommended`; boundary 89d Docker & recently reassessed 10d React are suppressed; failed 30% Python (never positively demonstrated) is excluded; completed SQL project within 5d suppresses alert; copy invariant passes; DB `skillScore` / `employabilityScore` and Skill DNA `proficiencyEstimate` / `evidenceConfidence` remain unchanged; snooze (`14d`) & real reassessment clearing pass; existing `GET /api/student/dashboard` returns `200`.
- **Full Backend Regression (`server/`):** `test_auth_roles.js`, `test_hackathon_suite.js`, `test_certifications_and_hackathon_mode.js`, `test_ai_resilience.js`, `test_opportunities_ingestion.js` — all **PASSED (exit code 0)**.
- **Frontend (`client/`):**
  - `npx tsc --noEmit` — **PASSED (0 errors)**
  - `npm run build` (`tsc -b && vite build`) — **PASSED (0 errors)**
  - `npm run lint` (`oxlint`) — **PASSED (0 errors, 134 warnings unchanged — 0 new warnings)**
- **Live Vite Proxy Smoke Check (`http://localhost:5174/api/dashboard/skill-revision-alerts`):** Confirmed `emptyAlerts=0`, `staleDays=90`, `recentWindowDays=21`, and `dashSuccess=True`.

---

## 7. Honest Limitations
- Self-reported skills listed only in `students.skills` or `resume_data` lack per-skill assessment timestamps and therefore do not invent `lastDemonstratedAt` dates or trigger false revision alerts; only timestamped demonstrations (`quiz_attempts`, completed `user_projects`, `interview_sessions`, `user_activities`) qualify.
- Existing legacy rows without valid timestamps are ignored safely rather than guessing dates.

---

## 8. 60-Second Demo Script for Judges
1. **Show Existing Dashboard Integrity (0:00–0:15):** Open **Student Dashboard** and point out that all existing KPI cards, `EmployabilityGauge`, charts, coding profiles, and the 365-day contribution heatmap remain unchanged.
2. **Inspect Skill Revision Reminders (0:15–0:35):** Scroll directly below the heatmap to **Skill Revision Reminders**. Highlight a card such as **PostgreSQL & SQL** showing **Revision recommended**, factual **Last demonstrated** age (e.g. `3 months ago`), checklist actions (referencing real prior quiz score when available), and note that Skill Gap proficiency is untouched (`Assessment-verified`).
3. **Trigger Non-Destructive Reassessment (0:35–1:00):** Click **Start revision assessment** to open **Practice Lab** prefilled with **SQL** (or demonstrate **Snooze 14d**). Explain that completing the reassessment updates `quiz_attempts` via the existing pipeline and automatically clears the reminder on Dashboard reload.
