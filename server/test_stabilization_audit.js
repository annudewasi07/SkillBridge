/**
 * Final Stabilization Security, Validation & Regression Suite
 * Covers P0/P1/P2 fixes:
 *  - Cross-role RBAC enforcement (MENTOR / RECRUITER blocked 403 on student-only routes)
 *  - IDOR prevention (x-student-id header / query spoofing ignored)
 *  - Retired fake mock POST /api/practice/submit returns 410
 *  - Malformed POST /api/practice/evaluate-mcq returns 400 (no 500 crash)
 *  - Oversized/empty POST /api/ai/assistant message returns 400
 *  - Student positive regression across communication, resume, roadmap, and interview history
 */

const assert = require('assert');
const http = require('http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { JWT_SECRET } = require('./middleware/authMiddleware');
const authRoutes = require('./routes/auth');
const studentRoutes = require('./routes/student');
const resumeRoutes = require('./routes/resume');
const communicationRoutes = require('./routes/communication');
const interviewRoutes = require('./routes/interview');
const practiceRoutes = require('./routes/practice');
const roadmapRoutes = require('./routes/roadmap');
const aiRoutes = require('./routes/ai');

function request(port, path, method = 'GET', body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port,
        path,
        method,
        headers: { 'Content-Type': 'application/json', ...headers }
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => { raw += chunk; });
        res.on('end', () => {
          try {
            resolve({ status: res.statusCode, headers: res.headers, body: JSON.parse(raw) });
          } catch {
            resolve({ status: res.statusCode, headers: res.headers, raw });
          }
        });
      }
    );
    req.on('error', reject);
    if (body !== null) req.write(JSON.stringify(body));
    req.end();
  });
}

(async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/resume', resumeRoutes);
  app.use('/api/communication', communicationRoutes);
  app.use('/api/interview', interviewRoutes);
  app.use('/api/practice', practiceRoutes);
  app.use('/api/roadmap', roadmapRoutes);
  app.use('/api/ai', aiRoutes);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;

  try {
    console.log('=== Final Stabilization Audit Suite ===');

    const mentorToken = jwt.sign(
      { id: 'audit-mentor-1', userId: 'audit-mentor-1', role: 'MENTOR', email: 'audit.mentor@local' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );
    const recruiterToken = jwt.sign(
      { id: 'audit-recruiter-1', userId: 'audit-recruiter-1', role: 'RECRUITER', email: 'audit.recruiter@local' },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    // 1. Cross-role 403 blocking across newly hardened student routers
    const studentOnlyChecks = [
      { method: 'GET', path: '/api/communication/history' },
      { method: 'GET', path: '/api/resume' },
      { method: 'GET', path: '/api/interview/history' },
      { method: 'POST', path: '/api/practice/evaluate-mcq', body: { questions: [] } },
      { method: 'GET', path: '/api/roadmap' },
      { method: 'POST', path: '/api/ai/assistant', body: { message: 'hello' } }
    ];

    for (const check of studentOnlyChecks) {
      for (const [label, tok] of [['MENTOR', mentorToken], ['RECRUITER', recruiterToken]]) {
        const res = await request(port, check.path, check.method, check.body || null, {
          Authorization: `Bearer ${tok}`
        });
        assert.strictEqual(
          res.status,
          403,
          `Expected 403 for ${label} on ${check.method} ${check.path}, got ${res.status}`
        );
      }
    }
    console.log('✓ 1. Cross-role RBAC (MENTOR & RECRUITER) blocked with 403 across all student routes');

    // Public preview practice routes remain intact
    const pubMcq = await request(port, '/api/practice/mcqs');
    const pubCoding = await request(port, '/api/practice/coding');
    assert.strictEqual(pubMcq.status, 200);
    assert.strictEqual(pubCoding.status, 200);
    console.log('✓ 2. Public /api/practice/mcqs & /api/practice/coding endpoints preserved');

    // 2. Real Student A & Student B signup + IDOR spoof isolation check
    const ts = Date.now();
    const resA = await request(port, '/api/auth/signup', 'POST', {
      name: 'Audit Student A',
      email: `audit_a_${ts}@skillbridge.local`,
      password: 'AuditPass123!',
      role: 'STUDENT'
    });
    const resB = await request(port, '/api/auth/signup', 'POST', {
      name: 'Audit Student B',
      email: `audit_b_${ts}@skillbridge.local`,
      password: 'AuditPass123!',
      role: 'STUDENT'
    });
    assert.ok(resA.body?.token && resA.body?.student?.id, 'Student A signup must succeed');
    assert.ok(resB.body?.token && resB.body?.student?.id, 'Student B signup must succeed');

    const tokenA = resA.body.token;
    const studentAId = resA.body.student.id;
    const tokenB = resB.body.token;

    // Seed unique marker on Student A resume & communication
    const saveResumeA = await request(port, '/api/resume/save', 'POST', {
      resumeData: { fullName: 'SECRET_STUDENT_A_MARKER', summary: 'Isolated resume', skills: ['React'] }
    }, { Authorization: `Bearer ${tokenA}` });
    assert.strictEqual(saveResumeA.status, 200);

    const saveCommA = await request(port, '/api/communication/save', 'POST', {
      topic: 'SECRET_TOPIC_A',
      overallScore: 84,
      confidenceScore: 80,
      fluencyScore: 85,
      vocabularyScore: 82,
      clarityScore: 88
    }, { Authorization: `Bearer ${tokenA}` });
    assert.strictEqual(saveCommA.status, 200);

    // Student B spoofs Student A via headers and query params
    const spoofHeaders = {
      Authorization: `Bearer ${tokenB}`,
      'x-student-id': studentAId
    };
    const spoofResume = await request(port, `/api/resume?studentId=${encodeURIComponent(studentAId)}`, 'GET', null, spoofHeaders);
    assert.strictEqual(spoofResume.status, 200);
    assert.notStrictEqual(
      spoofResume.body?.resumeData?.fullName,
      'SECRET_STUDENT_A_MARKER',
      'IDOR leaked Student A resume to Student B via header/query spoofing!'
    );

    const spoofComm = await request(port, `/api/communication/history?studentId=${encodeURIComponent(studentAId)}`, 'GET', null, spoofHeaders);
    assert.strictEqual(spoofComm.status, 200);
    const leakedComm = (spoofComm.body?.history || []).some((s) => s.topic === 'SECRET_TOPIC_A');
    assert.strictEqual(leakedComm, false, 'IDOR leaked Student A communication history to Student B!');

    const spoofProfile = await request(port, `/api/student/profile?studentId=${encodeURIComponent(studentAId)}`, 'GET', null, spoofHeaders);
    assert.strictEqual(spoofProfile.status, 200);
    assert.notStrictEqual(spoofProfile.body?.student?.id, studentAId, 'IDOR resolved Student A profile for Student B!');
    console.log('✓ 3. Header/query IDOR spoofing (x-student-id & ?studentId=) blocked across resume, communication & profile');

    // 3. Retired fake submit route & MCQ input validation
    const retiredSubmit = await request(port, '/api/practice/submit', 'POST', { code: 'function fake() { return 1234567890; }' }, {
      Authorization: `Bearer ${tokenA}`
    });
    assert.strictEqual(retiredSubmit.status, 410, 'Legacy fake submit must return 410 Gone');

    const badMcqNonArray = await request(port, '/api/practice/evaluate-mcq', 'POST', { questions: 'not-an-array' }, {
      Authorization: `Bearer ${tokenA}`
    });
    assert.strictEqual(badMcqNonArray.status, 400, 'Non-array questions must return 400 instead of 500 TypeError');

    const emptyMcq = await request(port, '/api/practice/evaluate-mcq', 'POST', { questions: [] }, {
      Authorization: `Bearer ${tokenA}`
    });
    assert.strictEqual(emptyMcq.status, 400);
    console.log('✓ 4. Retired /api/practice/submit (410) & /api/practice/evaluate-mcq bounds validation (400)');

    // 4. AI Assistant length limit + Student baseline endpoint regression
    const oversizedMsg = 'a'.repeat(4005);
    const assistantLong = await request(port, '/api/ai/assistant', 'POST', { message: oversizedMsg }, {
      Authorization: `Bearer ${tokenA}`
    });
    assert.strictEqual(assistantLong.status, 400, 'Oversized AI assistant prompt must be rejected with 400');

    const assistantEmpty = await request(port, '/api/ai/assistant', 'POST', { message: '   ' }, {
      Authorization: `Bearer ${tokenA}`
    });
    assert.strictEqual(assistantEmpty.status, 400);

    const roadmapRes = await request(port, '/api/roadmap', 'GET', null, { Authorization: `Bearer ${tokenA}` });
    assert.strictEqual(roadmapRes.status, 200);
    const interviewHistRes = await request(port, '/api/interview/history', 'GET', null, { Authorization: `Bearer ${tokenA}` });
    assert.strictEqual(interviewHistRes.status, 200);
    console.log('✓ 5. AI Assistant max length validation & Student regression flows verified');

    console.log('\nALL STABILIZATION AUDIT CHECKS PASSED');
  } finally {
    server.close();
  }
})().catch((err) => {
  console.error('STABILIZATION SUITE FAILED:', err);
  process.exit(1);
});
