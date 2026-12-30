# Baseline & Minimal Change Plan — Certification Recommendations & Hackathon Modes

## 1. Existing Module Inspection Summary

### Module 1: Adaptive Learning Roadmap
- **Frontend:**
  - [RoadmapPage.tsx](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/client/src/pages/RoadmapPage.tsx): Orchestrates hero config (`RoadmapHero`), `RecruiterReadinessCard`, `AIMentorWidget`, `WeeklyPlanner`, `VerticalTimeline`, and `PlacementPipeline`. Tracks `careerGoal`, `skillLevel`, `dailyHours`, `stages: StageData[]`, `serverReadiness`, and `adaptiveSignals`.
  - [VerticalTimeline.tsx](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/client/src/components/roadmap/VerticalTimeline.tsx): Renders expandable stages, subtopic checkboxes (`onToggleSubtopic(stageId, subtopicId)`), confetti, and stage quiz (`onCompleteQuiz(stageId)`).
- **Backend:**
  - [roadmap.js](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/server/routes/roadmap.js): `GET /api/roadmap`, `POST /api/roadmap/generate`, `POST /api/roadmap/subtopic`. Uses `skillDnaService.getStudentAdaptiveRoadmapSignals` and `database.js`.
  - [skillDnaService.js](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/server/services/skillDnaService.js) & [skillOntology.js](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/server/services/skillOntology.js): Authoritative SQLite evidence, quiz scores, and boundary-safe skill matching.

### Module 2: Global Hackathon Finder
- **Frontend:**
  - [HackathonFinderPage.tsx](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/client/src/pages/HackathonFinderPage.tsx): Uses `fetchHackathons`, `refreshHackathons`, `updateHackathonAction` from `client/src/services/api.ts`. Features tabs (`all | recommended | saved | registered`), sort (`match | soonest`), search `q`, and dropdown filters (`region`, `format`, `status`, `source`, `theme`).
- **Backend:**
  - [hackathons.js](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/server/routes/hackathons.js): `GET /api/hackathons`, `GET /api/hackathons/sources`, `POST /api/hackathons/refresh`, `PUT /api/hackathons/:id/action`.
  - [hackathonIngestion.js](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/server/services/hackathonIngestion.js) & [opportunityMatcher.js](file:///c:/Users/Annu%20dewasi/Downloads/PathFinder_Invictus_10of10_Improved/server/services/opportunityMatcher.js): Ingests Devpost, MLH Season 2027, and Unstop public feeds into SQLite `hackathons` + `student_hackathon_actions`.

---

## 2. Will-Not-Touch List (Preservation Guarantees)
- Do **not** alter `RoadmapHero`, `WeeklyPlanner`, `VerticalTimeline` core stage structure/order, `PlacementPipeline`, or task-completion math.
- Do **not** create a duplicate Hackathon Finder page or modify `InternshipFinderPage`, `OpportunityForgePage`, `SkillGapPage`, `PracticePage`, `MockInterviewPage`, `LearnPage`, or unrelated portals.
- Do **not** modify existing SQLite tables incompatibly (all DB extensions are additive `CREATE TABLE IF NOT EXISTS`).

---

## 3. Minimal Additive Plan

### Enhancement A — Certification Recommendations
1. **DB (`server/db/database.js`):** Add `student_certifications` table `(student_id, cert_id, status, credential_url, verified, notes, updated_at)`.
2. **Service (`server/services/certificationEngine.js`):** Curated verified 10-provider allowlist catalog (NPTEL, Oracle, Microsoft Learn, AWS, Google, Infosys Springboard, Cisco Networking Academy, MongoDB University, freeCodeCamp, HackerRank); deterministic gap/role/module relevance ranking; free/paid filter; duplicate/overlap deduplication; deterministic readiness & exam prep topic mapping; official domain URL check for tracker verification; optional schema-validated AI blurb when available.
3. **Routes (`server/routes/roadmap.js`):** Additive `GET /api/roadmap/certifications` and `PUT /api/roadmap/certifications/:certId/track`.
4. **UI (`client/src/components/roadmap/CertificationRecommendations.tsx` + minimal hook in `RoadmapPage.tsx`):**
   - Celebration modal/card triggered on real stage/quiz completion showing real `moduleName`, actual `completionPct`, actual `assessmentScore` (omitted when none), and 2–3 curated certs matching the approved pattern.
   - Durable bottom section on `RoadmapPage.tsx` after `PlacementPipeline` showing 2–3 recommendations with free/paid filter, readiness, prep topics, tracker controls, and verified explore CTAs.

### Enhancement B — Hackathon Online / Offline Mode
1. **Ingestion & Matching (`server/services/hackathonIngestion.js`, `opportunityMatcher.js`, `routes/hackathons.js`):**
   - Handle ambiguous formats cleanly as `'Unspecified'` (do not guess `'In-Person'` when format is unclear).
   - Filter out expired registration deadlines deterministically so expired hackathons never appear as `Open`.
   - Support `mode` (`all | online | offline`) and `preferredLocation` filters + transparent location/mode matching explanation in `computeHackathonMatch`.
2. **UI (`client/src/pages/HackathonFinderPage.tsx`, `client/src/services/api.ts`):**
   - Add prominent `All Modes | Online Hackathons | Offline Hackathons` selector + optional preferred city/region input for Offline discovery.
   - Render clear Online / Offline (In-Person) / Hybrid / Unspecified mode badges and attendance notes without altering saved/registered flows.
