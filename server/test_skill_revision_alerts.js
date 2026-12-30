/**
 * Verification Suite for Additive Student Dashboard Feature:
 * Skill Decay Alerts / Skill Revision Reminders
 */

const assert = require('assert');
const http = require('http');
const express = require('express');

const { db, getStudentByIdInDb } = require('./db/database');
const { buildSkillGapReport } = require('./services/skillDnaService');
const {
  evaluateSkillRevisionAlertsFromRecords,
  getSkillRevisionAlertsForStudent,
} = require('./services/skillRevisionService');
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/student');
const dashboardRoutes = require('./routes/dashboard');

function httpReq(port, path, method = 'GET', body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: { 'Content-Type': 'application/json', ...headers },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, body: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, raw });
          }
        });
      }
    );
    req.on('error', reject);
    if (body !== null) req.write(JSON.stringify(body));
    req.end();
  });
}

function daysAgoIso(days, nowMs = Date.now()) {
  return new Date(nowMs - days * 24 * 60 * 60 * 1000).toISOString();
}

async function runUnitTests() {
  console.log('\n[1/3] Deterministic Threshold, Suppression & Copy Invariant Unit Tests...');
  const nowMs = Date.UTC(2026, 11, 30, 12, 0, 0);

  // 1. Old positive SQL evidence (100 days ago) -> Revision recommended
  //    Recent React reassessment (10 days ago, plus older 120d quiz) -> suppressed
  //    Below-threshold failed Python attempt (score 30, 110 days ago) -> never demonstrated positively -> excluded
  //    Boundary check: Docker demonstrated 89 days ago -> excluded; Node.js 90 days ago -> included
  const res = evaluateSkillRevisionAlertsFromRecords({
    targetCareer: 'Full Stack Developer',
    nowMs,
    staleDays: 90,
    recentWindowDays: 21,
    quizzes: [
      { topic: 'SQL', score: 82, total_questions: 10, correct_count: 8, created_at: daysAgoIso(100, nowMs) },
      { topic: 'React', score: 78, total_questions: 10, correct_count: 8, created_at: daysAgoIso(120, nowMs) },
      { topic: 'React', score: 88, total_questions: 10, correct_count: 9, created_at: daysAgoIso(10, nowMs) },
      { topic: 'Python', score: 30, total_questions: 10, correct_count: 3, created_at: daysAgoIso(110, nowMs) },
      { topic: 'Docker', score: 85, total_questions: 10, correct_count: 8, created_at: daysAgoIso(89, nowMs) },
      { topic: 'Node.js', score: 70, total_questions: 10, correct_count: 7, created_at: daysAgoIso(90, nowMs) },
    ],
    projects: [],
    interviews: [],
    activities: [],
    dismissals: [],
  });

  const skillIds = res.alerts.map((a) => a.skillId);
  assert(skillIds.includes('sql'), 'Old positive SQL assessment (100d) must trigger revision reminder');
  assert(skillIds.includes('nodejs'), 'Boundary 90d Node.js assessment must trigger revision reminder');
  assert(!skillIds.includes('react'), 'Recently reassessed React (10d) must NOT trigger revision reminder');
  assert(!skillIds.includes('python'), 'Never-positively-demonstrated skill (score 30) must NOT trigger revision reminder');
  assert(!skillIds.includes('docker'), 'Boundary 89d skill must NOT trigger revision reminder under staleDays=90');

  // Verify copy rule: never "forgotten" / "expired" / "proficiency dropped"
  for (const alert of res.alerts) {
    assert.strictEqual(alert.status, 'Revision recommended');
    const combined = `${alert.status} ${alert.mistakeReviewAction} ${alert.recommendedActions.join(' ')}`.toLowerCase();
    assert(!/\b(forgotten|expired|proficiency dropped)\b/.test(combined), 'Alert copy must never mark skill forgotten');
  }

  // Oldest first sort check (sql 100d before nodejs 90d)
  assert.strictEqual(res.alerts[0].skillId, 'sql');

  // Completed recent project suppresses reminder even if quiz was old
  const suppressedByProj = evaluateSkillRevisionAlertsFromRecords({
    nowMs,
    staleDays: 90,
    recentWindowDays: 21,
    quizzes: [{ topic: 'SQL', score: 85, created_at: daysAgoIso(110, nowMs) }],
    projects: [{ title: 'PostgreSQL Inventory App', technology: 'PostgreSQL, SQL', completed: 1, updated_at: daysAgoIso(5, nowMs) }],
  });
  assert.strictEqual(suppressedByProj.alerts.length, 0, 'Recent completed SQL project must suppress SQL revision alert');

  // Empty student state
  const emptyRes = evaluateSkillRevisionAlertsFromRecords({ nowMs });
  assert.strictEqual(emptyRes.alerts.length, 0);

  console.log('   -> Passed deterministic unit & copy invariant tests.');
}

async function runIntegrationAndMutationInvariantTests() {
  console.log('\n[2/3] Live DB Non-Mutation Invariant & Express API Integration Tests...');
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/dashboard', dashboardRoutes);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;

  const ts = Date.now();
  const email = `rev_alert_${ts}@test.com`;
  let studentId = null;

  try {
    const signup = await httpReq(port, '/api/auth/signup', 'POST', {
      name: 'Revision Alert Student',
      email,
      password: 'StrongPassword123!',
      role: 'STUDENT',
    });
    assert.strictEqual(signup.status, 200);
    studentId = signup.body.student.id;
    const hdr = { Authorization: `Bearer ${signup.body.token}` };

    // Fresh student empty state
    const emptyApi = await httpReq(port, '/api/dashboard/skill-revision-alerts', 'GET', null, hdr);
    assert.strictEqual(emptyApi.status, 200);
    assert.deepStrictEqual(emptyApi.body.alerts, []);

    // Unauthenticated rejected
    assert.strictEqual((await httpReq(port, '/api/dashboard/skill-revision-alerts', 'GET')).status, 401);

    // Seed old SQL quiz (105 days ago, 72%) in SQLite
    const oldTs = daysAgoIso(105);
    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO quiz_attempts (id, student_id, topic, score, accuracy, total_questions, correct_count, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [`qa-old-${ts}`, studentId, 'SQL', 72, 72, 10, 7, oldTs],
        (err) => (err ? reject(err) : resolve())
      );
    });

    // Capture baseline DB student metrics & Skill DNA proficiency BEFORE alert evaluation
    const beforeStudent = await getStudentByIdInDb(studentId);
    const beforeReport = await buildSkillGapReport(studentId, 'Full Stack Developer', 'Amazon', {});
    const beforeSqlGap = beforeReport.evidenceBasedGaps.find((g) => g.canonicalIds.includes('sql'));

    // Fetch alerts via service & HTTP multiple times
    await getSkillRevisionAlertsForStudent(studentId);
    const alertsRes = await httpReq(port, '/api/dashboard/skill-revision-alerts', 'GET', null, hdr);
    assert.strictEqual(alertsRes.status, 200);
    assert.strictEqual(alertsRes.body.alerts.length, 1);
    const sqlAlert = alertsRes.body.alerts[0];
    assert.strictEqual(sqlAlert.skillId, 'sql');
    assert.strictEqual(sqlAlert.practiceTopic, 'SQL');
    assert.strictEqual(sqlAlert.status, 'Revision recommended');
    assert(sqlAlert.mistakeReviewAction.includes('72%'));

    // Verify CRITICAL INVARIANT: proficiency/confidence/scores NOT mutated by time or alerts
    const afterStudent = await getStudentByIdInDb(studentId);
    const afterReport = await buildSkillGapReport(studentId, 'Full Stack Developer', 'Amazon', {});
    const afterSqlGap = afterReport.evidenceBasedGaps.find((g) => g.canonicalIds.includes('sql'));

    assert.strictEqual(afterStudent.skillScore, beforeStudent.skillScore, 'skillScore must NOT change from elapsed time or alerts');
    assert.strictEqual(afterStudent.employabilityScore, beforeStudent.employabilityScore, 'employabilityScore must NOT change from alerts');
    assert.strictEqual(afterSqlGap.proficiencyEstimate, beforeSqlGap.proficiencyEstimate, 'Skill DNA proficiencyEstimate must remain identical');
    assert.strictEqual(afterSqlGap.evidenceConfidence, beforeSqlGap.evidenceConfidence, 'Skill DNA confidence must remain identical');

    // Snooze 14 days persists and hides reminder on reload without mutating scores
    const badSnooze = await httpReq(port, '/api/dashboard/skill-revision-alerts/snooze', 'POST', { skillId: 'nonexistent_skill' }, hdr);
    assert.strictEqual(badSnooze.status, 400);

    const snoozeRes = await httpReq(port, '/api/dashboard/skill-revision-alerts/snooze', 'POST', { skillId: 'sql', days: 14 }, hdr);
    assert.strictEqual(snoozeRes.status, 200);

    const afterSnooze = await httpReq(port, '/api/dashboard/skill-revision-alerts', 'GET', null, hdr);
    assert.strictEqual(afterSnooze.status, 200);
    assert.strictEqual(afterSnooze.body.alerts.length, 0);

    // Clear snooze and simulate real reassessment completion in quiz_attempts -> skill naturally clears!
    await new Promise((resolve) => db.run('DELETE FROM skill_revision_dismissals WHERE student_id = ?', [studentId], () => resolve()));
    const beforeReassess = await httpReq(port, '/api/dashboard/skill-revision-alerts', 'GET', null, hdr);
    assert.strictEqual(beforeReassess.body.alerts.length, 1);

    await new Promise((resolve, reject) => {
      db.run(
        `INSERT INTO quiz_attempts (id, student_id, topic, score, accuracy, total_questions, correct_count, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [`qa-fresh-${ts}`, studentId, 'SQL', 90, 90, 10, 9, new Date().toISOString()],
        (err) => (err ? reject(err) : resolve())
      );
    });

    const afterReassess = await httpReq(port, '/api/dashboard/skill-revision-alerts', 'GET', null, hdr);
    assert.strictEqual(afterReassess.status, 200);
    assert.strictEqual(afterReassess.body.alerts.length, 0, 'Fresh SQL reassessment must clear revision reminder');

    // Regression: existing GET /api/student/dashboard still returns full dashboard summary
    const dashRes = await httpReq(port, '/api/student/dashboard', 'GET', null, hdr);
    assert.strictEqual(dashRes.status, 200);
    assert.strictEqual(dashRes.body.success, true);
    assert(dashRes.body.student && dashRes.body.student.email === email);

    console.log('   -> Passed non-mutation invariant, snooze, reassessment clear & dashboard regression tests.');
  } finally {
    if (studentId) {
      await new Promise((resolve) => {
        db.run('DELETE FROM skill_revision_dismissals WHERE student_id = ?', [studentId], () => {
          db.run('DELETE FROM quiz_attempts WHERE student_id = ?', [studentId], () => {
            db.run('DELETE FROM students WHERE id = ?', [studentId], () => {
              db.run('DELETE FROM users WHERE email = ?', [email], () => resolve());
            });
          });
        });
      });
    }
    server.close();
  }
}

(async () => {
  try {
    await runUnitTests();
    await runIntegrationAndMutationInvariantTests();
    console.log('\n[3/3] ALL SKILL REVISION ALERT TESTS PASSED.\n');
    process.exit(0);
  } catch (err) {
    console.error('\nTEST FAILURE:', err);
    process.exit(1);
  }
})();
