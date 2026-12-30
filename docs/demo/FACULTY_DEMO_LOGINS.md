# Faculty Demo Login Guide — SkillBridge (Local / Demo Only)

> **Important:** These credentials are strictly for **local, demo, and staging faculty walkthroughs**. Do **not** enable `seed:demo-roles` in production environments. Student public **Create Account** remains student-only.

---

## 1. Provisioned Demo Credentials

| Role | Operating Role Pill | Email Address | Password | Landing View |
|---|---|---|---|---|
| **Mentor** | `MENTOR` | `demo.mentor@skillbridge.local` | `MentorDemo#2026` | **Mentor Portal** (`mentor`) |
| **Recruiter** | `RECRUITER` | `demo.recruiter@skillbridge.local` | `RecruiterDemo#2026` | **Recruiter Dashboard** (`recruiter`) |

*(Optional: If accounts are ever cleared locally, restore them idempotently without wiping existing student records by running `npm run seed:demo-roles` inside `server/`.)*

---

## 2. Step-by-Step UI Walkthrough (<2 Minutes)

### Part A — Mentor Portal Walkthrough
1. Open the SkillBridge Sign In page (default URL: `http://localhost:5174` or `http://localhost:5173`).
2. Ensure **Sign In** is selected (top-left toggle).
3. Under **Operating Role**, click **`MENTOR`**.
4. Enter Email: `demo.mentor@skillbridge.local`
5. Enter Password: `MentorDemo#2026`
6. Click **Sign In to SkillBridge**.
7. **Screens to demonstrate:**
   - **Mentor Portal Home** (`Mentor Portal` sidebar entry): Shows mentor welcome banner, **Needs your review** / **Your mentees** / **Your specialties** KPI cards.
   - **Public Mentor Profile Editor**: Click **Edit mentor profile** to view/update professional headline, organization, expertise tags, bio, and availability (backed by SQLite `mentor_profiles`, visible in Student *Find a Mentor*).
   - **Incoming Mentor Requests & Accepted Mentees**: Shows student consent-approved request cards and response workflow.
8. **Sign Out:** Click the top-right user profile menu → **Sign Out** (returns cleanly to Sign In).

### Part B — Recruiter Portal Walkthrough
1. Back on the Sign In page, under **Operating Role**, click **`RECRUITER`**.
2. Enter Email: `demo.recruiter@skillbridge.local`
3. Enter Password: `RecruiterDemo#2026`
4. Click **Sign In to SkillBridge**.
5. **Screens to demonstrate (Sidebar navigation):**
   - **Recruiter Dashboard** (`recruiter`): Candidate directory with search, branch/skill filters, ATS/Coding/Communication/Role Match score sliders, **Shortlist / Reject / Schedule Interview / Add Note** actions, **Publish Job Drive** modal, and CSV shortlist export.
   - **Interview Pipeline** (`recruiter-interviews`): Chronological list of upcoming scheduled candidate interviews with reschedule and hire/reject decisions.
   - **Talent Analytics** (`recruiter-analytics`): Hiring conversion funnel (`New`, `Shortlisted`, `Interview`, `Hired`, `Rejected`), average cohort readiness metrics, top skills, and partner college distribution.
6. **Sign Out:** Click top-right user profile menu → **Sign Out**.

### Part C — Student Sign-Up / Login (Unchanged)
- Clicking **Create Account** / **Sign Up** continues to register **Student** accounts only.
- Selecting an Operating Role that does not match an account's stored role (e.g., signing in with `demo.mentor@skillbridge.local` while **`STUDENT`** is selected) is blocked cleanly with `403` and an explicit mismatch error.
