/**
 * End-to-End & Security Behavior Suite for Student, Mentor, Recruiter & Admin Auth
 */

const assert = require('assert');
const http = require('http');
const express = require('express');
const jwt = require('jsonwebtoken');

const { db, createUserInDb } = require('./db/database');
const { JWT_SECRET } = require('./middleware/authMiddleware');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const studentRoutes = require('./routes/student');
const mentorRoutes = require('./routes/mentor');
const recruiterRoutes = require('./routes/recruiter');
const collegeRoutes = require('./routes/college');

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
  const app = express();
  app.use(express.json());
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/student', studentRoutes);
  app.use('/api/mentor', mentorRoutes);
  app.use('/api/recruiter', recruiterRoutes);
  app.use('/api/college', collegeRoutes);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;

  const ts = Date.now();
  const studentEmail = `auth_student_${ts}@test.com`;
  const mentorEmail = `auth_mentor_${ts}@test.com`;
  const recruiterEmail = `auth_recruiter_${ts}@test.com`;
  const adminEmail = `auth_admin_${ts}@test.com`;
  const createdEmails = [studentEmail, mentorEmail, recruiterEmail, adminEmail];

  try {
    console.log('\n[1/5] Student Signup, Login, Password Guards & Dashboard Regression...');
    const sSignup = await httpReq(port, '/api/auth/signup', 'POST', {
      name: 'Auth Student',
      email: studentEmail,
      password: 'StrongPassword123!',
      role: 'STUDENT',
    });
    assert.strictEqual(sSignup.status, 200);
    assert.strictEqual(sSignup.body.user.role, 'STUDENT');
    assert(sSignup.body.student?.id);

    // Public signup must still block non-student roles
    for (const r of ['MENTOR', 'RECRUITER', 'ADMIN', 'COLLEGE']) {
      const deny = await httpReq(port, '/api/auth/signup', 'POST', {
        name: 'Blocked User',
        email: `blocked_${r}_${ts}@test.com`,
        password: 'StrongPassword123!',
        role: r,
      });
      assert.strictEqual(deny.status, 403, `Public signup must deny role=${r}`);
    }

    // Wrong password and empty password must fail (no empty-password bypass)
    const sWrong = await httpReq(port, '/api/auth/login', 'POST', {
      email: studentEmail,
      password: 'WrongPassword!',
      role: 'STUDENT',
    });
    assert.strictEqual(sWrong.status, 401);

    const sEmptyPass = await httpReq(port, '/api/auth/login', 'POST', {
      email: studentEmail,
      password: '',
      role: 'STUDENT',
    });
    assert.strictEqual(sEmptyPass.status, 400);

    // Role mismatch login must fail with 403
    const sMismatch = await httpReq(port, '/api/auth/login', 'POST', {
      email: studentEmail,
      password: 'StrongPassword123!',
      role: 'MENTOR',
    });
    assert.strictEqual(sMismatch.status, 403);

    // Valid student login + /auth/me + /student/dashboard
    const sLogin = await httpReq(port, '/api/auth/login', 'POST', {
      email: studentEmail,
      password: 'StrongPassword123!',
      role: 'STUDENT',
    });
    assert.strictEqual(sLogin.status, 200);
    const sHdr = { Authorization: `Bearer ${sLogin.body.token}` };
    const sDash = await httpReq(port, '/api/student/dashboard', 'GET', null, sHdr);
    assert.strictEqual(sDash.status, 200);
    assert.strictEqual((await httpReq(port, '/api/mentor/dashboard', 'GET', null, sHdr)).status, 403);
    assert.strictEqual((await httpReq(port, '/api/recruiter/candidates', 'GET', null, sHdr)).status, 403);
    console.log('   -> Passed Student auth + cross-role blocks.');

    console.log('\n[2/5] Admin Provisioning of Mentor & Recruiter in SQLite...');
    await createUserInDb({ email: adminEmail, password: 'AdminPassword123!', name: 'Test Admin', role: 'ADMIN' });
    const adminLogin = await httpReq(port, '/api/auth/login', 'POST', {
      email: adminEmail,
      password: 'AdminPassword123!',
      role: 'ADMIN',
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminHdr = { Authorization: `Bearer ${adminLogin.body.token}` };

    // Student token cannot provision users
    const nonAdminProv = await httpReq(port, '/api/admin/users', 'POST', {
      name: 'Hack Mentor',
      email: mentorEmail,
      password: 'MentorPassword123!',
      role: 'MENTOR',
    }, sHdr);
    assert.strictEqual(nonAdminProv.status, 403);

    // Provision Mentor
    const mProv = await httpReq(port, '/api/admin/users', 'POST', {
      name: 'Dr. Priya Nair',
      email: mentorEmail,
      password: 'MentorPassword123!',
      role: 'MENTOR',
      headline: 'Staff Backend Engineer',
      organization: 'Acme Systems',
      expertise: ['Node.js', 'System Design'],
      availability: 'Weekday evenings',
    }, adminHdr);
    assert.strictEqual(mProv.status, 201);
    assert.strictEqual(mProv.body.user.role, 'MENTOR');

    // Provision Recruiter
    const rProv = await httpReq(port, '/api/admin/users', 'POST', {
      name: 'Rohan Mehta',
      email: recruiterEmail,
      password: 'RecruiterPassword123!',
      role: 'RECRUITER',
    }, adminHdr);
    assert.strictEqual(rProv.status, 201);
    assert.strictEqual(rProv.body.user.role, 'RECRUITER');

    // Admin user listing must omit password hashes
    const listUsers = await httpReq(port, '/api/admin/users', 'GET', null, adminHdr);
    assert.strictEqual(listUsers.status, 200);
    assert(listUsers.body.users.every((u) => u.password_hash === undefined));
    console.log('   -> Passed Admin provisioning.');

    console.log('\n[3/5] Mentor Login, Protected Routes, Profile & Cross-Role Rejection...');
    assert.strictEqual(
      (await httpReq(port, '/api/auth/login', 'POST', { email: mentorEmail, password: 'Wrong!', role: 'MENTOR' })).status,
      401
    );
    assert.strictEqual(
      (await httpReq(port, '/api/auth/login', 'POST', { email: mentorEmail, password: '', role: 'MENTOR' })).status,
      400
    );
    assert.strictEqual(
      (await httpReq(port, '/api/auth/login', 'POST', { email: mentorEmail, password: 'MentorPassword123!', role: 'RECRUITER' })).status,
      403
    );

    const mLogin = await httpReq(port, '/api/auth/login', 'POST', {
      email: mentorEmail,
      password: 'MentorPassword123!',
      role: 'MENTOR',
    });
    assert.strictEqual(mLogin.status, 200);
    assert.strictEqual(mLogin.body.user.role, 'MENTOR');
    assert.strictEqual(mLogin.body.student, null);
    const mHdr = { Authorization: `Bearer ${mLogin.body.token}` };

    const mMe = await httpReq(port, '/api/auth/me', 'GET', null, mHdr);
    assert.strictEqual(mMe.status, 200);
    assert.strictEqual(mMe.body.user.role, 'MENTOR');

    const mDash = await httpReq(port, '/api/mentor/dashboard', 'GET', null, mHdr);
    assert.strictEqual(mDash.status, 200);
    assert.strictEqual(mDash.body.profile.headline, 'Staff Backend Engineer');

    // Cross-role blocked for Mentor
    for (const blockedPath of ['/api/student/dashboard', '/api/student/profile', '/api/recruiter/candidates', '/api/college/analytics', '/api/admin/users']) {
      const r = await httpReq(port, blockedPath, 'GET', null, mHdr);
      assert.strictEqual(r.status, 403, `Mentor must receive 403 on ${blockedPath}`);
    }
    console.log('   -> Passed Mentor end-to-end auth & authorization.');

    console.log('\n[4/5] Recruiter Login, Protected Routes & Cross-Role Rejection...');
    assert.strictEqual(
      (await httpReq(port, '/api/auth/login', 'POST', { email: recruiterEmail, password: 'Wrong!', role: 'RECRUITER' })).status,
      401
    );
    assert.strictEqual(
      (await httpReq(port, '/api/auth/login', 'POST', { email: recruiterEmail, password: '', role: 'RECRUITER' })).status,
      400
    );
    assert.strictEqual(
      (await httpReq(port, '/api/auth/login', 'POST', { email: recruiterEmail, password: 'RecruiterPassword123!', role: 'MENTOR' })).status,
      403
    );

    const rLogin = await httpReq(port, '/api/auth/login', 'POST', {
      email: recruiterEmail,
      password: 'RecruiterPassword123!',
      role: 'RECRUITER',
    });
    assert.strictEqual(rLogin.status, 200);
    assert.strictEqual(rLogin.body.user.role, 'RECRUITER');
    assert.strictEqual(rLogin.body.student, null);
    const rHdr = { Authorization: `Bearer ${rLogin.body.token}` };

    const rMe = await httpReq(port, '/api/auth/me', 'GET', null, rHdr);
    assert.strictEqual(rMe.status, 200);
    assert.strictEqual(rMe.body.user.role, 'RECRUITER');

    const rCands = await httpReq(port, '/api/recruiter/candidates', 'GET', null, rHdr);
    assert.strictEqual(rCands.status, 200);
    assert(Array.isArray(rCands.body.candidates) && rCands.body.candidates.length > 0);

    const rJobs = await httpReq(port, '/api/recruiter/jobs', 'GET', null, rHdr);
    assert.strictEqual(rJobs.status, 200);
    assert(Array.isArray(rJobs.body.jobs));

    // Cross-role blocked for Recruiter
    for (const blockedPath of ['/api/student/dashboard', '/api/student/profile', '/api/mentor/dashboard', '/api/college/analytics', '/api/admin/users']) {
      const r = await httpReq(port, blockedPath, 'GET', null, rHdr);
      assert.strictEqual(r.status, 403, `Recruiter must receive 403 on ${blockedPath}`);
    }
    console.log('   -> Passed Recruiter end-to-end auth & authorization.');

    console.log('\n[5/5] Security Edge Cases: Expired/Tampered/Missing Tokens & Concurrent Logins...');
    assert.strictEqual((await httpReq(port, '/api/mentor/dashboard', 'GET')).status, 401);
    assert.strictEqual((await httpReq(port, '/api/recruiter/candidates', 'GET')).status, 401);

    const expiredToken = jwt.sign(
      { userId: 'usr-expired', email: mentorEmail, role: 'MENTOR' },
      JWT_SECRET,
      { expiresIn: -10 }
    );
    assert.strictEqual((await httpReq(port, '/api/mentor/dashboard', 'GET', null, { Authorization: `Bearer ${expiredToken}` })).status, 401);

    const tamperedToken = jwt.sign(
      { userId: 'usr-tamper', email: studentEmail, role: 'RECRUITER' },
      'wrong-secret-tamper-key'
    );
    assert.strictEqual((await httpReq(port, '/api/recruiter/candidates', 'GET', null, { Authorization: `Bearer ${tamperedToken}` })).status, 401);

    // Concurrent multi-role login stress check
    const [cS, cM, cR] = await Promise.all([
      httpReq(port, '/api/auth/login', 'POST', { email: studentEmail, password: 'StrongPassword123!', role: 'STUDENT' }),
      httpReq(port, '/api/auth/login', 'POST', { email: mentorEmail, password: 'MentorPassword123!', role: 'MENTOR' }),
      httpReq(port, '/api/auth/login', 'POST', { email: recruiterEmail, password: 'RecruiterPassword123!', role: 'RECRUITER' }),
    ]);
    assert.strictEqual(cS.body.user.role, 'STUDENT');
    assert.strictEqual(cM.body.user.role, 'MENTOR');
    assert.strictEqual(cR.body.user.role, 'RECRUITER');
    console.log('   -> Passed token security & concurrent login tests.');

    console.log('\nALL AUTHENTICATION & ROLE SECURITY TESTS PASSED.\n');
  } finally {
    await new Promise((resolve) => {
      db.run('DELETE FROM students WHERE email = ?', [studentEmail], () => {
        db.run(
          `DELETE FROM mentor_profiles WHERE mentor_user_id IN (SELECT id FROM users WHERE email = ?)`,
          [mentorEmail],
          () => {
            db.run(
              'DELETE FROM users WHERE email IN (?, ?, ?, ?)',
              createdEmails,
              () => resolve()
            );
          }
        );
      });
    });
    server.close();
  }
})();
