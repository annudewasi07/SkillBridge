const express = require('express');
const crypto = require('crypto');
const router = express.Router();
const {
  db,
  getStudentByUserIdInDb,
  getStudentByIdInDb,
  getUserProjectsFromDb,
  getQuizAttemptsFromDb
} = require('../db/database');
const { skillsMatch } = require('../services/skillOntology');
const { authMiddleware } = require('../middleware/authMiddleware');

const SKILLS = [
  { key: 'javascript', label: 'JavaScript / TypeScript', aliases: ['javascript', 'typescript', 'node.js', 'nodejs'], hours: 4, deliverable: 'Build a small typed feature and document its edge cases.', rubric: ['A working feature', 'Input and error handling', 'A short explanation of trade-offs'] },
  { key: 'java', label: 'Java', aliases: ['java', 'spring', 'spring boot'], hours: 4, deliverable: 'Build a small Java service or feature with a clear API and test cases.', rubric: ['Working feature', 'Input and failure handling', 'Tests and brief design notes'] },
  { key: 'cpp', label: 'C / C++', aliases: ['c++', 'cpp', 'c programming', 'c language'], hours: 4, deliverable: 'Implement a small systems or algorithms task and explain memory and boundary choices.', rubric: ['Correct behavior', 'Boundary cases', 'Reasoned complexity or memory trade-offs'] },
  { key: 'go', label: 'Go', aliases: ['golang', 'go language', 'go programming'], hours: 4, deliverable: 'Build a small Go API or CLI with cancellation, validation, and tests.', rubric: ['Clear interface', 'Error handling', 'Tests and documentation'] },
  { key: 'react', label: 'React', aliases: ['react', 'react.js', 'reactjs'], hours: 4, deliverable: 'Build an accessible, responsive component with loading and error states.', rubric: ['Component works at phone and desktop sizes', 'Keyboard and screen-reader considerations', 'State and error handling'] },
  { key: 'web_fundamentals', label: 'HTML / CSS / Web Fundamentals', aliases: ['html', 'css', 'responsive design', 'browser APIs'], hours: 3, deliverable: 'Create a responsive page and explain its semantic structure and layout decisions.', rubric: ['Semantic markup', 'Responsive behavior', 'Keyboard and browser validation'] },
  { key: 'backend', label: 'Backend / APIs', aliases: ['backend', 'rest api', 'restful', 'express', 'api design', 'microservice'], hours: 5, deliverable: 'Design and implement one documented API endpoint with validation.', rubric: ['Clear request and response contract', 'Input validation', 'Useful error responses and examples'] },
  { key: 'sql', label: 'SQL / Databases', aliases: ['sql', 'postgres', 'postgresql', 'mysql', 'sqlite', 'database design'], hours: 4, deliverable: 'Model a small dataset, query it, and explain one index choice.', rubric: ['Schema and sample data', 'Correct queries', 'Reasoning about integrity or performance'] },
  { key: 'testing', label: 'Testing', aliases: ['testing', 'unit test', 'integration test', 'test driven', 'jest', 'vitest', 'playwright'], hours: 3, deliverable: 'Add tests for normal, boundary, and failure cases in a small feature.', rubric: ['Relevant test cases', 'Boundary and failure coverage', 'Readable test names'] },
  { key: 'cloud', label: 'Cloud / Deployment', aliases: ['aws', 'azure', 'gcp', 'cloud', 'docker', 'kubernetes', 'deployment', 'ci/cd', 'cicd'], hours: 5, deliverable: 'Deploy a small service and document how to operate and recover it.', rubric: ['Repeatable deployment', 'Health check and logs', 'Documented limits or rollback'] },
  { key: 'security', label: 'Security', aliases: ['security', 'owasp', 'authentication', 'authorization', 'oauth', 'jwt'], hours: 4, deliverable: 'Threat-model a small feature and fix one realistic vulnerability.', rubric: ['Threat and affected data identified', 'Mitigation implemented', 'Regression check included'] },
  { key: 'data_structures', label: 'Data Structures & Algorithms', aliases: ['data structures', 'algorithms', 'complexity', 'leetcode', 'problem solving'], hours: 3, deliverable: 'Solve a role-relevant problem and explain correctness and complexity.', rubric: ['Working solution', 'At least two edge cases', 'Reasoned complexity analysis'] },
  { key: 'python', label: 'Python', aliases: ['python', 'django', 'fastapi', 'flask'], hours: 4, deliverable: 'Build a small Python tool with clear inputs, output, and tests.', rubric: ['Useful behavior', 'Input validation', 'Tests or repeatable examples'] },
  { key: 'communication', label: 'Technical Communication', aliases: ['communication', 'presentation', 'stakeholder', 'documentation', 'collaboration', 'written communication'], hours: 2, deliverable: 'Record a short design walkthrough for a real project decision.', rubric: ['Problem stated clearly', 'Decision and alternatives explained', 'Audience can identify the next action'] },
  { key: 'system_design', label: 'System Design', aliases: ['system design', 'scalability', 'distributed systems', 'architecture'], hours: 4, deliverable: 'Draw a service design and explain its bottlenecks and failure modes.', rubric: ['Requirements and data flow', 'Trade-offs explained', 'Failure and scaling path considered'] },
  { key: 'git', label: 'Git / Collaboration', aliases: ['git', 'github', 'code review', 'pull request', 'version control'], hours: 2, deliverable: 'Open a small, reviewable pull request with context and a testing note.', rubric: ['Focused change', 'Clear description', 'Evidence of validation'] },
  { key: 'accessibility', label: 'Accessibility', aliases: ['accessibility', 'wcag', 'aria', 'inclusive design'], hours: 3, deliverable: 'Audit a page with keyboard navigation and fix two accessibility issues.', rubric: ['Issues reproduced', 'Fixes verified by keyboard', 'Before and after evidence'] },
  { key: 'leadership', label: 'Ownership / Leadership', aliases: ['leadership', 'ownership', 'mentoring', 'project management', 'prioritization'], hours: 2, deliverable: 'Write a concise project plan with risks, milestones, and a decision log.', rubric: ['Outcome and scope', 'Risks and priorities', 'Clear ownership and communication'] },
  { key: 'analytics', label: 'Data / Analytics', aliases: ['analytics', 'data analysis', 'machine learning', 'statistics', 'pandas', 'model evaluation'], hours: 4, deliverable: 'Analyze a small dataset and communicate one evidence-backed finding.', rubric: ['Reproducible analysis', 'Appropriate metric or method', 'Limits and finding explained'] },
  { key: 'quality', label: 'Quality Assurance', aliases: ['quality assurance', 'qa', 'test automation', 'manual testing', 'selenium', 'cypress'], hours: 3, deliverable: 'Create a small test plan and automate the highest-risk user flow.', rubric: ['Risk-based cases', 'Repeatable automated check', 'Clear defect report'] },
  { key: 'product', label: 'Product Thinking', aliases: ['product thinking', 'user research', 'product discovery', 'experimentation', 'a/b testing'], hours: 3, deliverable: 'Turn a user problem into a tested, measurable product improvement proposal.', rubric: ['User problem and evidence', 'Small experiment', 'Success metric and trade-off'] }
];

const OPEN_MISSIONS = [
  { id: 'open-accessibility', title: 'Make a service usable by everyone', area: 'Accessibility', brief: 'A community clinic has an appointment form that cannot be completed with a keyboard. Audit the flow and submit a focused fix.', output: 'A small demo, keyboard test notes, and a before/after explanation.', skills: ['Accessibility', 'React', 'Testing'], hours: 5, kind: 'Community-style practice brief' },
  { id: 'open-resilience', title: 'Keep a community API useful under failure', area: 'Backend / APIs', brief: 'A volunteer directory depends on a flaky downstream service. Design how the API should validate, time out, and recover.', output: 'An API contract, failure tests, and a short operations note.', skills: ['Backend / APIs', 'Testing', 'Security'], hours: 6, kind: 'Community-style practice brief' },
  { id: 'open-insight', title: 'Turn noisy data into a useful decision', area: 'Data / Analytics', brief: 'A local program has a small anonymized attendance dataset and needs one responsible, actionable finding.', output: 'Reproducible analysis, one chart, and a note on uncertainty.', skills: ['Data / Analytics', 'Communication'], hours: 4, kind: 'Community-style practice brief' },
  { id: 'open-onboarding', title: 'Improve a confusing first-run experience', area: 'Product Engineering', brief: 'New users abandon a sample app during setup. Find one point of friction and make the first successful action easier.', output: 'A demo, a short usability test, and the change rationale.', skills: ['React', 'Testing', 'Communication'], hours: 5, kind: 'Community-style practice brief' }
];

const SIMULATIONS = [
  { id: 'incident', title: 'The 2 a.m. incident', prompt: 'A release has doubled API latency for some users. You have 20 minutes before the team stand-up. What do you check first, how do you reduce user impact, and what do you communicate?', role: 'Engineering', focus: ['prioritization', 'debugging', 'communication'] },
  { id: 'review', title: 'The risky pull request', prompt: 'A teammate proposes a fast fix that handles the common case but has no tests and may expose private data in logs. How do you review it and help the team ship safely?', role: 'Engineering', focus: ['security', 'testing', 'collaboration'] },
  { id: 'scope', title: 'The deadline squeeze', prompt: 'A partner asks for three new features one day before launch. The current build has one known accessibility issue. How do you negotiate scope and make a responsible launch decision?', role: 'Product / Engineering', focus: ['trade-offs', 'accessibility', 'communication'] }
];

db.run(`CREATE TABLE IF NOT EXISTS opportunity_workspaces (
  student_id TEXT PRIMARY KEY,
  workspace_json TEXT NOT NULL,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
)`);
db.run(`CREATE TABLE IF NOT EXISTS shared_proof_passports (
  student_id TEXT PRIMARY KEY,
  share_token TEXT NOT NULL UNIQUE,
  passport_json TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  revoked_at DATETIME,
  expires_at DATETIME NOT NULL
)`);
db.run(`CREATE TABLE IF NOT EXISTS opportunity_review_invites (
  token TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  mission_id TEXT NOT NULL,
  attempt_id TEXT NOT NULL UNIQUE,
  snapshot_json TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME NOT NULL,
  submitted_at DATETIME,
  review_json TEXT
)`);
db.run(`CREATE TABLE IF NOT EXISTS opportunity_outcome_signals (
  student_id TEXT NOT NULL,
  role_family TEXT NOT NULL,
  signal TEXT NOT NULL,
  consent_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (student_id, role_family)
)`);

function dbGet(sql, values = []) {
  return new Promise((resolve, reject) => db.get(sql, values, (err, row) => err ? reject(err) : resolve(row)));
}
function dbAll(sql, values = []) {
  return new Promise((resolve, reject) => db.all(sql, values, (err, rows) => err ? reject(err) : resolve(rows || [])));
}
function dbRun(sql, values = []) {
  return new Promise((resolve, reject) => db.run(sql, values, function (err) { err ? reject(err) : resolve(this); }));
}

router.get('/review/:token', async (req, res) => {
  try {
    const row = await dbGet('SELECT snapshot_json, submitted_at, expires_at FROM opportunity_review_invites WHERE token = ?', [req.params.token]);
    if (!row || new Date(row.expires_at).getTime() <= Date.now()) return res.status(404).json({ success: false, error: 'This review request is unavailable or expired.' });
    if (row.submitted_at) return res.status(409).json({ success: false, error: 'A review has already been submitted for this request.' });
    return res.json({ success: true, snapshot: JSON.parse(row.snapshot_json) });
  } catch (_) { return res.status(500).json({ success: false, error: 'Unable to load this review request.' }); }
});

router.post('/review/:token/submit', async (req, res) => {
  try {
    const row = await dbGet('SELECT * FROM opportunity_review_invites WHERE token = ?', [req.params.token]);
    if (!row || new Date(row.expires_at).getTime() <= Date.now()) return res.status(404).json({ success: false, error: 'This review request is unavailable or expired.' });
    if (row.submitted_at) return res.status(409).json({ success: false, error: 'A review has already been submitted for this request.' });
    const snapshot = JSON.parse(row.snapshot_json);
    const scores = req.body?.scores;
    const feedback = String(req.body?.feedback || '').trim();
    if (!Array.isArray(scores) || scores.length !== snapshot.rubric.length || scores.some((score) => !Number.isInteger(score) || score < 1 || score > 4)) return res.status(400).json({ success: false, error: 'Rate every rubric item from 1 to 4.' });
    if (feedback.length < 20 || feedback.length > 1200) return res.status(400).json({ success: false, error: 'Add actionable feedback between 20 and 1,200 characters.' });
    const submittedAt = new Date().toISOString();
    const review = { id: `review-${crypto.randomBytes(6).toString('hex')}`, attemptId: row.attempt_id, scores: scores.map((score, index) => ({ label: snapshot.rubric[index], score })), feedback, submittedAt, reviewer: 'Anonymous external reviewer' };
    const result = await dbRun('UPDATE opportunity_review_invites SET submitted_at = ?, review_json = ? WHERE token = ? AND submitted_at IS NULL', [submittedAt, JSON.stringify(review), req.params.token]);
    if (!result.changes) return res.status(409).json({ success: false, error: 'A review has already been submitted for this request.' });
    const workspace = await readWorkspace(row.student_id);
    const mission = workspace?.missions?.find((item) => item.id === row.mission_id);
    const attempt = mission?.attempts?.find((item) => item.id === row.attempt_id);
    if (attempt) {
      attempt.reviews = [...(attempt.reviews || []), review];
      mission.evidenceStatus = 'Anonymous reviewer feedback received; reviewer identity is not verified';
      await saveWorkspace(row.student_id, workspace);
    }
    return res.json({ success: true, message: 'Thank you. Your anonymous review was submitted.' });
  } catch (err) { console.error('[Opportunity Review Error]:', err.message || err); return res.status(500).json({ success: false, error: 'Unable to save this review.' }); }
});

router.get('/shared/:token', (req, res) => {
  db.get('SELECT passport_json FROM shared_proof_passports WHERE share_token = ? AND revoked_at IS NULL AND datetime(expires_at) > CURRENT_TIMESTAMP', [req.params.token], (err, row) => {
    if (err) return res.status(500).json({ success: false, error: 'Unable to open this proof passport.' });
    if (!row) return res.status(404).json({ success: false, error: 'This proof passport is unavailable or has been revoked.' });
    try { return res.json({ success: true, passport: JSON.parse(row.passport_json) }); }
    catch (_) { return res.status(500).json({ success: false, error: 'This proof passport could not be read.' }); }
  });
});

const requireStudent = (req, res, next) => {
  if (req.user?.role !== 'STUDENT') {
    return res.status(403).json({ success: false, error: 'The Opportunity Forge is available to student accounts.' });
  }
  next();
};

router.use(authMiddleware, requireStudent);

function studentIdFor(req) {
  return req.user?.studentId || req.user?.userId || req.user?.id;
}

function parseJson(value, fallback = []) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return fallback;
  try { return JSON.parse(value); } catch (_) { return [value]; }
}

function textFromProject(project) {
  return [project.title, project.name, project.description, project.technology, project.techStack, project.domain].filter(Boolean).join(' ');
}

function matchesSkill(text, skill) {
  const source = String(text || '').toLowerCase();
  return skill.aliases.some((alias) => {
    const escaped = alias.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i').test(source);
  });
}

function scanRequirements(description) {
  return SKILLS.map((skill) => {
    const frequency = skill.aliases.reduce((count, alias) => {
      const escaped = alias.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return count + (String(description).match(new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'gi')) || []).length;
    }, 0);
    return { skill: skill.label, key: skill.key, mentions: frequency };
  }).filter((item) => item.mentions > 0).sort((a, b) => b.mentions - a.mentions).slice(0, 10);
}

async function getEvidence(studentId, requirements) {
  const student = await getStudentByUserIdInDb(studentId) || await getStudentByIdInDb(studentId);
  const resolvedId = student?.id || studentId;
  const [projects, quizzes] = await Promise.all([
    getUserProjectsFromDb(resolvedId),
    getQuizAttemptsFromDb(resolvedId)
  ]);
  const claimedSkills = parseJson(student?.skills, []);
  const skillsText = Array.isArray(claimedSkills) ? claimedSkills.map((skill) => typeof skill === 'string' ? skill : skill?.name || skill?.title || '').join(' ') : String(claimedSkills || '');
  const resumeText = typeof student?.resume_data === 'string' ? student.resume_data : JSON.stringify(student?.resume_data || student?.resumeData || '');
  const evidenceText = `${skillsText} ${resumeText}`;

  return requirements.map((requirement) => {
    const skill = SKILLS.find((item) => item.key === requirement.key);
    const project = projects.find((item) => matchesSkill(textFromProject(item), skill) || skillsMatch(textFromProject(item), requirement.skill));
    const quiz = quizzes.find((item) => matchesSkill(item.topic || '', skill) || skillsMatch(item.topic || '', requirement.skill));
    const profileMatch = matchesSkill(evidenceText, skill) || skillsMatch(evidenceText, requirement.skill);
    const sources = [];
    if (profileMatch) sources.push({ type: 'student profile or resume', status: 'student-provided' });
    if (quiz) sources.push({ type: 'practice assessment', title: `${quiz.topic} (${quiz.score}%)`, status: 'practice assessment record' });
    if (project) sources.push({ type: 'project', title: project.title || project.name || 'Untitled project', status: project.completed ? 'completed project record' : 'project record' });
    return {
      ...requirement,
      state: project || (quiz && Number(quiz.score) >= 60) ? 'project-evidence' : (profileMatch || quiz) ? 'profile-claim' : 'gap',
      sources,
      note: project ? 'Project record matches this skill; review the linked work before treating it as verified.' : quiz ? `Practice assessment recorded (${quiz.topic}: ${quiz.score}%); attach a project sample to deepen proof.` : profileMatch ? 'This appears in the profile or resume; add a work sample to strengthen the evidence.' : 'No matching profile, assessment, or project evidence was found.'
    };
  });
}

function buildMissions(evidence) {
  return evidence.filter((item) => item.state !== 'project-evidence').slice(0, 5).map((item, index) => {
    const skill = SKILLS.find((candidate) => candidate.key === item.key);
    return {
      id: `mission-${item.key}`,
      title: `Prove ${item.skill}`,
      skill: item.skill,
      priority: index < 2 ? 'High' : 'Focused',
      estimatedHours: skill.hours,
      deliverable: skill.deliverable,
      rubric: skill.rubric,
      status: 'planned',
      proofUrl: '',
      reflection: '',
      evidenceStatus: 'No evidence submitted'
    };
  });
}

function readWorkspace(studentId) {
  return new Promise((resolve, reject) => {
    db.get('SELECT workspace_json, updated_at FROM opportunity_workspaces WHERE student_id = ?', [studentId], (err, row) => {
      if (err) return reject(err);
      if (!row) return resolve(null);
      try {
        const workspace = JSON.parse(row.workspace_json);
        resolve({
          opportunity: workspace.opportunity || { title: 'Role practice', description: '', analyzedAt: row.updated_at, source: 'role simulation practice' },
          requirements: workspace.requirements || [],
          evidence: workspace.evidence || [],
          missions: workspace.missions || [],
          simulations: workspace.simulations || [],
          weeklyHours: workspace.weeklyHours || 5,
          timeMachine: workspace.timeMachine || { estimatedProofHours: 0, estimatedWeeks: 0, confidence: 'planning estimate; actual time varies' },
          ...workspace,
          updatedAt: row.updated_at
        });
      }
      catch (_) { resolve(null); }
    });
  });
}

function saveWorkspace(studentId, workspace) {
  return new Promise((resolve, reject) => {
    db.run(`INSERT INTO opportunity_workspaces (student_id, workspace_json, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
      ON CONFLICT(student_id) DO UPDATE SET workspace_json = excluded.workspace_json, updated_at = CURRENT_TIMESTAMP`,
    [studentId, JSON.stringify(workspace)], function (err) {
      if (err) return reject(err);
      resolve();
    });
  });
}

router.get('/', async (req, res) => {
  try {
    const workspace = await readWorkspace(studentIdFor(req));
    if (workspace) {
      const savedReviews = await dbAll('SELECT mission_id, attempt_id, review_json FROM opportunity_review_invites WHERE student_id = ? AND review_json IS NOT NULL', [studentIdFor(req)]);
      savedReviews.forEach((row) => {
        const mission = workspace.missions?.find((item) => item.id === row.mission_id);
        const attempt = mission?.attempts?.find((item) => item.id === row.attempt_id);
        if (!attempt) return;
        const review = JSON.parse(row.review_json);
        attempt.reviews = [...(attempt.reviews || []).filter((item) => item.id !== review.id), review];
      });
    }
    let outcomes = { ownCount: 0, aggregates: [], suppressed: true };
    try {
      const own = await dbGet('SELECT COUNT(*) AS count FROM opportunity_outcome_signals WHERE student_id = ?', [studentIdFor(req)]);
      const aggregates = await dbAll(`SELECT role_family AS roleFamily, signal, COUNT(DISTINCT student_id) AS cohortSize
        FROM opportunity_outcome_signals GROUP BY role_family, signal HAVING COUNT(DISTINCT student_id) >= 10`);
      outcomes = { ownCount: own?.count || 0, aggregates, suppressed: aggregates.length === 0 };
    } catch (_) {}
    return res.json({ success: true, workspace, openMissions: OPEN_MISSIONS, simulations: SIMULATIONS, outcomes });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Unable to load Opportunity Forge.' });
  }
});

router.delete('/', async (req, res) => {
  try {
    const studentId = studentIdFor(req);
    await new Promise((resolve, reject) => db.run('DELETE FROM opportunity_workspaces WHERE student_id = ?', [studentId], (err) => err ? reject(err) : resolve()));
    await new Promise((resolve, reject) => db.run('DELETE FROM shared_proof_passports WHERE student_id = ?', [studentId], (err) => err ? reject(err) : resolve()));
    await dbRun('DELETE FROM opportunity_review_invites WHERE student_id = ?', [studentId]);
    await dbRun('DELETE FROM opportunity_outcome_signals WHERE student_id = ?', [studentId]);
    return res.json({ success: true });
  } catch (err) {
    console.error('[Opportunity Delete Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Unable to delete the Opportunity Forge workspace.' });
  }
});

router.post('/passport/share', async (req, res) => {
  try {
    const studentId = studentIdFor(req);
    const workspace = await readWorkspace(studentId);
    if (!workspace) return res.status(404).json({ success: false, error: 'Analyze an opportunity before creating a proof passport.' });
    const token = crypto.randomBytes(24).toString('base64url');
    const passport = {
      title: workspace.opportunity?.title || 'SkillBridge Proof Passport',
      generatedAt: new Date().toISOString(),
      source: 'Student-provided job description and evidence submissions',
      requirements: (workspace.evidence || []).map(({ skill, state, sources, note }) => ({ skill, state, sources, note })),
      submittedProofs: (workspace.missions || []).filter((mission) => mission.status === 'submitted').map(({ title, skill, proofUrl, evidenceStatus, submittedAt }) => ({ title, skill, proofUrl, evidenceStatus, submittedAt }))
    };
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await new Promise((resolve, reject) => db.run(`INSERT INTO shared_proof_passports (student_id, share_token, passport_json, created_at, revoked_at, expires_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP, NULL, ?)
      ON CONFLICT(student_id) DO UPDATE SET share_token = excluded.share_token, passport_json = excluded.passport_json, created_at = CURRENT_TIMESTAMP, revoked_at = NULL, expires_at = excluded.expires_at`,
    [studentId, token, JSON.stringify(passport), expiresAt], (err) => err ? reject(err) : resolve()));
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    return res.json({ success: true, token, expiresAt, url: `${frontendUrl}/?proof=${encodeURIComponent(token)}`, passport });
  } catch (err) {
    console.error('[Proof Passport Share Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Unable to create a proof passport link.' });
  }
});

router.get('/passport/share', async (req, res) => {
  const studentId = studentIdFor(req);
  db.get('SELECT share_token, expires_at FROM shared_proof_passports WHERE student_id = ? AND revoked_at IS NULL AND datetime(expires_at) > CURRENT_TIMESTAMP', [studentId], (err, row) => {
    if (err) return res.status(500).json({ success: false, error: 'Unable to load the proof passport link.' });
    if (!row) return res.json({ success: true, active: false });
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    return res.json({ success: true, active: true, url: `${frontendUrl}/?proof=${encodeURIComponent(row.share_token)}`, expiresAt: row.expires_at });
  });
});

router.delete('/passport/share', async (req, res) => {
  db.run('UPDATE shared_proof_passports SET revoked_at = CURRENT_TIMESTAMP WHERE student_id = ?', [studentIdFor(req)], function (err) {
    if (err) return res.status(500).json({ success: false, error: 'Unable to revoke the proof passport.' });
    return res.json({ success: true, revoked: this.changes > 0 });
  });
});

router.post('/analyze', async (req, res) => {
  try {
    const { title = 'Target opportunity', description, weeklyHours = 5 } = req.body || {};
    if (typeof description !== 'string' || description.trim().length < 80 || description.length > 16000) {
      return res.status(400).json({ success: false, error: 'Paste a job description between 80 and 16,000 characters.' });
    }
    const requirements = scanRequirements(description);
    if (requirements.length < 2) {
      return res.status(422).json({ success: false, error: 'I could not identify enough skills. Include the role responsibilities and requirements, then try again.' });
    }
    const studentId = studentIdFor(req);
    const evidence = await getEvidence(studentId, requirements);
    const existingWorkspace = await readWorkspace(studentId);
    const existingMissions = existingWorkspace?.missions || [];
    const oldMissionsById = new Map(existingMissions.map((mission) => [mission.id, mission]));
    const generatedMissions = buildMissions(evidence).map((mission) => ({ ...mission, ...(oldMissionsById.get(mission.id) || {}) }));
    const generatedMissionIds = new Set(generatedMissions.map((mission) => mission.id));
    const previousSubmissions = existingMissions.filter((mission) => mission.status === 'submitted' && !generatedMissionIds.has(mission.id));
    const missions = [...generatedMissions, ...previousSubmissions].slice(0, 20);
    const safeWeeklyHours = Math.max(1, Math.min(20, Number(weeklyHours) || 5));
    const totalMissionHours = missions.filter((mission) => mission.status !== 'submitted').reduce((sum, mission) => sum + mission.estimatedHours, 0);
    const workspace = {
      opportunity: { title: String(title).trim().slice(0, 120) || 'Target opportunity', description: description.trim(), analyzedAt: new Date().toISOString(), source: 'student-pasted job description' },
      requirements,
      evidence,
      missions,
      simulations: existingWorkspace?.simulations || [],
      weeklyHours: safeWeeklyHours,
      timeMachine: { estimatedProofHours: totalMissionHours, estimatedWeeks: Math.ceil(totalMissionHours / safeWeeklyHours), confidence: 'planning estimate; actual time varies' },
      savedJobSignals: [...(existingWorkspace?.savedJobSignals || []), { title: String(title).trim().slice(0, 120) || 'Target opportunity', observedAt: new Date().toISOString(), skills: requirements.map(({ key, skill, mentions }) => ({ key, skill, mentions })) }].slice(-100),
      outcomeSignals: existingWorkspace?.outcomeSignals || []
    };
    await saveWorkspace(studentId, workspace);
    return res.json({ success: true, workspace });
  } catch (err) {
    console.error('[Opportunity Analyze Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Unable to analyze this opportunity right now.' });
  }
});

router.post('/compare', async (req, res) => {
  try {
    const roles = Array.isArray(req.body?.roles) ? req.body.roles.slice(0, 3) : [];
    const weeklyHours = Math.max(1, Math.min(20, Number(req.body?.weeklyHours) || 5));
    if (roles.length < 2 || roles.some((role) => typeof role.description !== 'string' || role.description.trim().length < 80 || role.description.length > 16000)) {
      return res.status(400).json({ success: false, error: 'Add at least two job descriptions, each between 80 and 16,000 characters.' });
    }
    const studentId = studentIdFor(req);
    const parsed = roles.map((role) => ({ title: String(role.title || 'Role').trim().slice(0, 100), requirements: scanRequirements(role.description) }));
    if (parsed.some((role) => role.requirements.length < 2)) {
      return res.status(422).json({ success: false, error: 'At least two recognizable skills are needed in each job description to compare paths.' });
    }
    const union = new Map();
    parsed.forEach((role) => role.requirements.forEach((skill) => union.set(skill.key, skill)));
    const evidence = await getEvidence(studentId, Array.from(union.values()));
    const evidenceByKey = new Map(evidence.map((item) => [item.key, item]));
    const comparisons = parsed.map((role) => {
      const missing = role.requirements.filter((skill) => evidenceByKey.get(skill.key)?.state === 'gap');
      const existing = role.requirements.length - missing.length;
      const hours = missing.reduce((sum, item) => sum + (SKILLS.find((skill) => skill.key === item.key)?.hours || 3), 0);
      return { title: role.title, requirements: role.requirements.map((skill) => ({ ...skill, state: evidenceByKey.get(skill.key)?.state || 'gap' })), sharedSkills: [], missingCount: missing.length, evidenceCoverage: role.requirements.length ? Math.round((existing / role.requirements.length) * 100) : 0, estimatedProofHours: hours, estimatedWeeks: Math.ceil(hours / weeklyHours) };
    });
    const counts = new Map();
    parsed.forEach((role) => role.requirements.forEach((item) => counts.set(item.key, (counts.get(item.key) || 0) + 1)));
    const sharedSkills = Array.from(counts.entries()).filter(([, count]) => count > 1).map(([key]) => SKILLS.find((skill) => skill.key === key)?.label).filter(Boolean);
    comparisons.forEach((role) => { role.sharedSkills = sharedSkills.filter((name) => role.requirements.some((item) => item.skill === name)); });
    return res.json({ success: true, comparisons, sharedSkills, source: 'Only the job descriptions you provided; not a live labor-market forecast.' });
  } catch (err) {
    console.error('[Opportunity Compare Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Unable to compare these roles.' });
  }
});

router.post('/missions/:missionId/submit', async (req, res) => {
  try {
    const proofUrl = String(req.body?.proofUrl || '').trim();
    const reflection = String(req.body?.reflection || '').trim();
    if (proofUrl && !/^https?:\/\//i.test(proofUrl)) return res.status(400).json({ success: false, error: 'Use a full https:// or http:// link.' });
    if (!proofUrl && reflection.length < 30) return res.status(400).json({ success: false, error: 'Add a work link or a reflection of at least 30 characters.' });
    const studentId = studentIdFor(req);
    const workspace = await readWorkspace(studentId);
    if (!workspace) return res.status(404).json({ success: false, error: 'Analyze a job description before submitting mission evidence.' });
    const mission = workspace.missions.find((item) => item.id === req.params.missionId);
    if (!mission) return res.status(404).json({ success: false, error: 'Mission not found in this student workspace.' });
    if (mission.status !== 'submitted' && workspace.timeMachine) {
      workspace.timeMachine.estimatedProofHours = Math.max(0, (workspace.timeMachine.estimatedProofHours || 0) - (mission.estimatedHours || 0));
      workspace.timeMachine.estimatedWeeks = Math.ceil(workspace.timeMachine.estimatedProofHours / (workspace.weeklyHours || 5));
    }
    const previousAttempts = mission.attempts || (mission.status === 'submitted' ? [{ id: `attempt-legacy-${Date.now()}`, proofUrl: mission.proofUrl || '', reflection: mission.reflection || '', submittedAt: mission.submittedAt || new Date().toISOString(), reviews: [] }] : []);
    const attempt = { id: `attempt-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`, proofUrl, reflection, submittedAt: new Date().toISOString(), reviews: [] };
    Object.assign(mission, { status: 'submitted', proofUrl, reflection, submittedAt: attempt.submittedAt, attempts: [...previousAttempts, attempt].slice(-20), currentAttemptId: attempt.id, evidenceStatus: 'Student-submitted; awaiting review' });
    await saveWorkspace(studentId, workspace);
    return res.json({ success: true, workspace, message: 'Evidence saved. It is marked as student-submitted until a reviewer verifies it.' });
  } catch (err) {
    console.error('[Opportunity Mission Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Unable to save mission evidence.' });
  }
});

router.post('/missions/:missionId/review-link', async (req, res) => {
  try {
    const workspace = await readWorkspace(studentIdFor(req));
    const mission = workspace?.missions?.find((item) => item.id === req.params.missionId);
    if (!mission || mission.status !== 'submitted') return res.status(404).json({ success: false, error: 'Submit a work sample before requesting review.' });
    let attempt = (mission.attempts || []).find((item) => item.id === mission.currentAttemptId) || mission.attempts?.[mission.attempts.length - 1];
    if (!attempt && mission.status === 'submitted') {
      attempt = { id: `attempt-legacy-${crypto.randomBytes(6).toString('hex')}`, proofUrl: mission.proofUrl || '', reflection: mission.reflection || '', submittedAt: mission.submittedAt || new Date().toISOString(), reviews: [] };
      mission.attempts = [attempt]; mission.currentAttemptId = attempt.id;
      await saveWorkspace(studentIdFor(req), workspace);
    }
    if (!attempt) return res.status(400).json({ success: false, error: 'Submit a work sample before requesting review.' });
    const existing = await dbGet('SELECT token, expires_at, submitted_at FROM opportunity_review_invites WHERE attempt_id = ?', [attempt.id]);
    if (existing && !existing.submitted_at && new Date(existing.expires_at).getTime() > Date.now()) {
      return res.json({ success: true, url: `/?review=${encodeURIComponent(existing.token)}`, expiresAt: existing.expires_at });
    }
    const token = crypto.randomBytes(32).toString('base64url');
    if (!attempt.proofUrl) return res.status(400).json({ success: false, error: 'Add a public work sample URL before inviting an anonymous reviewer.' });
    const snapshot = { title: mission.title, skill: mission.skill, deliverable: mission.deliverable, rubric: mission.rubric.slice(0, 8), proofUrl: attempt.proofUrl, attemptDate: attempt.submittedAt, privacyNote: 'This link shows only the work URL and rubric for this attempt. Your name, email, and private reflection are not shared. Reviewer identity is not verified by SkillBridge.' };
    const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    if (existing) await dbRun('UPDATE opportunity_review_invites SET token = ?, snapshot_json = ?, created_at = CURRENT_TIMESTAMP, expires_at = ?, submitted_at = NULL, review_json = NULL WHERE attempt_id = ?', [token, JSON.stringify(snapshot), expiresAt, attempt.id]);
    else await dbRun('INSERT INTO opportunity_review_invites (token, student_id, mission_id, attempt_id, snapshot_json, expires_at) VALUES (?, ?, ?, ?, ?, ?)', [token, studentIdFor(req), mission.id, attempt.id, JSON.stringify(snapshot), expiresAt]);
    return res.json({ success: true, url: `/?review=${encodeURIComponent(token)}`, expiresAt });
  } catch (err) { console.error('[Opportunity Review Link Error]:', err.message || err); return res.status(500).json({ success: false, error: 'Unable to create a review link.' }); }
});

const OUTCOME_FAMILIES = ['Software engineering', 'Data and analytics', 'Product and design', 'IT and security', 'Other technology'];
const OUTCOME_VALUES = ['applied', 'screening', 'interview', 'offer', 'no_response'];
router.post('/outcomes', async (req, res) => {
  try {
    const roleFamily = String(req.body?.roleFamily || '');
    const signal = String(req.body?.signal || '');
    if (!OUTCOME_FAMILIES.includes(roleFamily) || !OUTCOME_VALUES.includes(signal) || req.body?.consent !== true) return res.status(400).json({ success: false, error: 'Choose a role family and outcome, then opt in to share this anonymous signal.' });
    const studentId = studentIdFor(req);
    await dbRun(`INSERT INTO opportunity_outcome_signals (student_id, role_family, signal, consent_at, updated_at) VALUES (?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      ON CONFLICT(student_id, role_family) DO UPDATE SET signal = excluded.signal, consent_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP`, [studentId, roleFamily, signal]);
    const workspace = await readWorkspace(studentId);
    if (workspace) { workspace.outcomeSignals = await dbAll('SELECT role_family AS roleFamily, signal, updated_at AS updatedAt FROM opportunity_outcome_signals WHERE student_id = ?', [studentId]); await saveWorkspace(studentId, workspace); }
    return res.json({ success: true });
  } catch (err) { console.error('[Opportunity Outcome Error]:', err.message || err); return res.status(500).json({ success: false, error: 'Unable to save this outcome signal.' }); }
});
router.delete('/outcomes', async (req, res) => {
  try {
    await dbRun('DELETE FROM opportunity_outcome_signals WHERE student_id = ?', [studentIdFor(req)]);
    const workspace = await readWorkspace(studentIdFor(req));
    if (workspace) { workspace.outcomeSignals = []; await saveWorkspace(studentIdFor(req), workspace); }
    return res.json({ success: true });
  } catch (_) { return res.status(500).json({ success: false, error: 'Unable to remove outcome signals.' }); }
});

router.post('/open-missions/:missionId/start', async (req, res) => {
  try {
    const brief = OPEN_MISSIONS.find((item) => item.id === req.params.missionId);
    if (!brief) return res.status(404).json({ success: false, error: 'Practice brief not found.' });
    const studentId = studentIdFor(req);
    const workspace = await readWorkspace(studentId) || {
      missions: [], simulations: [], requirements: [], evidence: [], weeklyHours: 5,
      opportunity: { title: 'Community practice missions', description: '', analyzedAt: new Date().toISOString(), source: 'curated community-style practice briefs' },
      timeMachine: { estimatedProofHours: 0, estimatedWeeks: 0, confidence: 'planning estimate; actual time varies' }
    };
    if (workspace.missions.some((mission) => mission.id === `mission-${brief.id}`)) return res.json({ success: true, workspace, message: 'This brief is already in your mission list.' });
    workspace.missions = [...workspace.missions, {
      id: `mission-${brief.id}`,
      title: brief.title,
      skill: brief.skills.join(' · '),
      priority: 'Open brief',
      estimatedHours: brief.hours,
      deliverable: `${brief.brief} Output: ${brief.output}`,
      rubric: ['Show the work and how someone can reproduce it', 'Explain one important trade-off', 'Include evidence or a simple test'],
      status: 'planned',
      proofUrl: '',
      reflection: '',
      evidenceStatus: 'No evidence submitted',
      kind: brief.kind
    }];
    workspace.timeMachine = workspace.timeMachine || { estimatedProofHours: 0, estimatedWeeks: 0, confidence: 'planning estimate; actual time varies' };
    workspace.timeMachine.estimatedProofHours = (workspace.timeMachine.estimatedProofHours || 0) + brief.hours;
    workspace.timeMachine.estimatedWeeks = Math.ceil(workspace.timeMachine.estimatedProofHours / (workspace.weeklyHours || 5));
    await saveWorkspace(studentId, workspace);
    return res.json({ success: true, workspace });
  } catch (err) {
    console.error('[Open Mission Start Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Unable to add this practice brief.' });
  }
});

router.post('/simulations/:simulationId/submit', async (req, res) => {
  try {
    const scenario = SIMULATIONS.find((item) => item.id === req.params.simulationId);
    const answer = String(req.body?.answer || '').trim();
    if (!scenario) return res.status(404).json({ success: false, error: 'Simulation not found.' });
    if (answer.length < 50 || answer.length > 6000) return res.status(400).json({ success: false, error: 'Write between 50 and 6,000 characters so the rubric can give useful feedback.' });
    const rubric = [
      { key: 'testing', label: 'Validation and evidence', pattern: /test|metric|log|reproduc|verify|monitor|measure/i },
      { key: 'tradeoffs', label: 'Trade-offs and risk', pattern: /risk|trade.?off|impact|cost|constraint|rollback|alternative/i },
      { key: 'communication', label: 'Communication', pattern: /communicat|tell|stakeholder|team|customer|document|update/i },
      { key: 'action', label: 'Concrete next action', pattern: /first|then|prioriti|step|mitigat|contain|revert|decide/i }
    ].map((item) => ({ key: item.key, label: item.label, demonstrated: item.pattern.test(answer) }));
    const missedPatterns = rubric.filter((item) => !item.demonstrated).map((item) => item.key);
    const feedback = rubric.map((item) => item.demonstrated ? `${item.label}: present in your response.` : `${item.label}: make this more explicit next time.`);
    const result = { id: `sim-${Date.now()}`, scenarioId: scenario.id, title: scenario.title, answer, rubric, feedback, patternsToPractice: missedPatterns, evaluationMethod: 'Transparent checklist over your written response; use it as practice feedback, not a hiring score.', completedAt: new Date().toISOString() };
    const studentId = studentIdFor(req);
    const workspace = await readWorkspace(studentId) || {
      opportunity: { title: 'Role practice', description: '', analyzedAt: new Date().toISOString(), source: 'role simulation practice' },
      simulations: [], missions: [], requirements: [], evidence: [], weeklyHours: 5,
      timeMachine: { estimatedProofHours: 0, estimatedWeeks: 0, confidence: 'planning estimate; actual time varies' }
    };
    workspace.simulations = [result, ...(workspace.simulations || [])].slice(0, 20);
    await saveWorkspace(studentId, workspace);
    return res.json({ success: true, result });
  } catch (err) {
    console.error('[Opportunity Simulation Error]:', err.message || err);
    return res.status(500).json({ success: false, error: 'Unable to review this simulation response.' });
  }
});

module.exports = router;
