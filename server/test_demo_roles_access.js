/**
 * Verification Suite for Faculty Demo Roles (Mentor + Recruiter) & Seed Idempotency
 */

const assert = require('assert');
const http = require('http');
const express = require('express');

const { db } = require('./db/database');
const { seedDemoRoles, DEMO_ACCOUNTS } = require('./scripts/seedDemoRoles');
const authRoutes = require('./routes/auth');
const mentorRoutes = require('./routes/mentor');
const recruiterRoutes = require('./routes/recruiter');
const studentRoutes = require('./routes/student');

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

(async () => {
  const prevEnv = process.env.NODE_ENV;
  const prevAllow = process.env.ALLOW_DEMO_SEED;

  try {
    console.log('\n[1/4] Verifying production guard & idempotent demo seeding...');
    process.env.NODE_ENV = 'production';
    delete process.env.ALLOW_DEMO_SEED;
    await assert.rejects(() => seedDemoRoles(), /Refusing to seed demo accounts/i);

    process.env.NODE_ENV = prevEnv || 'development';
    const first = await seedDemoRoles();
    const second = await seedDemoRoles();
    assert.strictEqual(first.length, 2);
    assert.strictEqual(second.length, 2);
    assert(second.every((s) => s.status === 'already_exists'), 'Second seed run must be strictly idempotent');

    const mentorSpec = DEMO_ACCOUNTS.find((a) => a.role === 'MENTOR');
    const recruiterSpec = DEMO_ACCOUNTS.find((a) => a.role === 'RECRUITER');

    // Confirm passwords are stored hashed (bcrypt), never plaintext
    const rows = await new Promise((resolve, reject) => {
      db.all(
        'SELECT email, role, password_hash FROM users WHERE email IN (?, ?)',
        [mentorSpec.email, recruiterSpec.email],
        (err, r) => (err ? reject(err) : resolve(r || []))
      );
    });
    assert.strictEqual(rows.length, 2);
    for (const row of rows) {
      assert(row.password_hash.startsWith('$2'), 'Demo account passwords must be bcrypt hashed');
      assert.notStrictEqual(row.password_hash, mentorSpec.password);
      assert.notStrictEqual(row.password_hash, recruiterSpec.password);
    }

    const app = express();
    app.use(express.json());
    app.use('/api/auth', authRoutes);
    app.use('/api/mentor', mentorRoutes);
    app.use('/api/recruiter', recruiterRoutes);
    app.use('/api/student', studentRoutes);

    const server = await new Promise((resolve) => {
      const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const port = server.address().port;

    try {
      console.log('\n[2/4] Demo Mentor end-to-end login, portal routes & cross-role isolation...');
      assert.strictEqual(
        (await httpReq(port, '/api/auth/login', 'POST', { email: mentorSpec.email, password: 'WrongPassword!', role: 'MENTOR' })).status,
        401
      );
      assert.strictEqual(
        (await httpReq(port, '/api/auth/login', 'POST', { email: mentorSpec.email, password: mentorSpec.password, role: 'STUDENT' })).status,
        403
      );

      const mLogin = await httpReq(port, '/api/auth/login', 'POST', {
        email: mentorSpec.email,
        password: mentorSpec.password,
        role: 'MENTOR',
      });
      assert.strictEqual(mLogin.status, 200);
      assert.strictEqual(mLogin.body.user.role, 'MENTOR');
      const mHdr = { Authorization: `Bearer ${mLogin.body.token}` };

      const mDash = await httpReq(port, '/api/mentor/dashboard', 'GET', null, mHdr);
      assert.strictEqual(mDash.status, 200);
      assert(mDash.body.profile.headline.length > 0);
      assert.strictEqual((await httpReq(port, '/api/mentor/requests', 'GET', null, mHdr)).status, 200);
      assert.strictEqual((await httpReq(port, '/api/recruiter/candidates', 'GET', null, mHdr)).status, 403);
      assert.strictEqual((await httpReq(port, '/api/student/dashboard', 'GET', null, mHdr)).status, 403);

      console.log('\n[3/4] Demo Recruiter end-to-end login, portal routes & cross-role isolation...');
      assert.strictEqual(
        (await httpReq(port, '/api/auth/login', 'POST', { email: recruiterSpec.email, password: 'WrongPassword!', role: 'RECRUITER' })).status,
        401
      );
      assert.strictEqual(
        (await httpReq(port, '/api/auth/login', 'POST', { email: recruiterSpec.email, password: recruiterSpec.password, role: 'MENTOR' })).status,
        403
      );

      const rLogin = await httpReq(port, '/api/auth/login', 'POST', {
        email: recruiterSpec.email,
        password: recruiterSpec.password,
        role: 'RECRUITER',
      });
      assert.strictEqual(rLogin.status, 200);
      assert.strictEqual(rLogin.body.user.role, 'RECRUITER');
      const rHdr = { Authorization: `Bearer ${rLogin.body.token}` };

      const rCands = await httpReq(port, '/api/recruiter/candidates', 'GET', null, rHdr);
      assert.strictEqual(rCands.status, 200);
      assert(Array.isArray(rCands.body.candidates) && rCands.body.candidates.length > 0);
      assert.strictEqual((await httpReq(port, '/api/recruiter/jobs', 'GET', null, rHdr)).status, 200);
      assert.strictEqual((await httpReq(port, '/api/mentor/dashboard', 'GET', null, rHdr)).status, 403);
      assert.strictEqual((await httpReq(port, '/api/student/dashboard', 'GET', null, rHdr)).status, 403);

      console.log('\n[4/4] Student regression & public signup lock...');
      const sEmail = `faculty_ctrl_student_${Date.now()}@test.com`;
      try {
        const sUp = await httpReq(port, '/api/auth/signup', 'POST', {
          name: 'Control Student',
          email: sEmail,
          password: 'StudentPassword123!',
          role: 'STUDENT',
        });
        assert.strictEqual(sUp.status, 200);
        assert.strictEqual(sUp.body.user.role, 'STUDENT');
        assert.strictEqual((await httpReq(port, '/api/student/dashboard', 'GET', null, { Authorization: `Bearer ${sUp.body.token}` })).status, 200);
        assert.strictEqual((await httpReq(port, '/api/auth/signup', 'POST', { name: 'X', email: `x_${Date.now()}@test.com`, password: 'StudentPassword123!', role: 'MENTOR' })).status, 403);
        assert.strictEqual((await httpReq(port, '/api/auth/signup', 'POST', { name: 'Y', email: `y_${Date.now()}@test.com`, password: 'StudentPassword123!', role: 'RECRUITER' })).status, 403);
      } finally {
        await new Promise((resolve) => {
          db.run('DELETE FROM students WHERE email = ?', [sEmail], () => {
            db.run('DELETE FROM users WHERE email = ?', [sEmail], () => resolve());
          });
        });
      }
    } finally {
      server.close();
    }

    console.log('\nALL FACULTY DEMO ACCESS & IDEMPOTENCY TESTS PASSED.\n');
    process.exit(0);
  } catch (err) {
    console.error('\nTEST FAILURE:', err);
    process.exit(1);
  } finally {
    if (prevEnv !== undefined) process.env.NODE_ENV = prevEnv;
    if (prevAllow !== undefined) process.env.ALLOW_DEMO_SEED = prevAllow;
  }
})();
