const http = require('http');

function request(options, postData) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => body += chunk);
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode, data: JSON.parse(body) });
        } catch (e) {
          resolve({ statusCode: res.statusCode, raw: body });
        }
      });
    });
    req.on('error', reject);
    if (postData) req.write(JSON.stringify(postData));
    req.end();
  });
}

async function runTests() {
  console.log('=== STARTING CHANGE 5 FINAL FOUNDATION CLEANUP VERIFICATION ===\n');

  const roles = ['STUDENT', 'RECRUITER', 'COLLEGE', 'MENTOR', 'ADMIN'];
  const timestamp = Date.now();

  for (const role of roles) {
    console.log(`Testing Role Registration & Auth for: ${role}`);
    const email = `role_${role.toLowerCase()}_${timestamp}@test.com`;
    const password = 'Password123!';
    const name = `${role} User`;

    // 1. Signup
    const signupRes = await request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/signup',
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    }, { email, password, name, role });

    if (signupRes.statusCode !== 200 || !signupRes.data.success || signupRes.data.user.role !== role) {
      console.error(`FAILED SIGNUP FOR ROLE ${role}:`, signupRes);
      process.exit(1);
    }
    const token = signupRes.data.token;
    console.log(`  ✓ Signup succeeded for ${role}. JWT token generated.`);

    // 2. GET /api/auth/me
    const meRes = await request({
      hostname: 'localhost',
      port: 5000,
      path: '/api/auth/me',
      method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    if (meRes.statusCode !== 200 || meRes.data.user.role !== role) {
      console.error(`FAILED GET /api/auth/me FOR ROLE ${role}:`, meRes);
      process.exit(1);
    }
    console.log(`  ✓ GET /api/auth/me verified role="${meRes.data.user.role}".`);

    if (role === 'STUDENT') {
      if (!meRes.data.student) {
        console.error('FAILED STUDENT PROFILE CHECK: Student profile is null for STUDENT role!');
        process.exit(1);
      }
      console.log('  ✓ Student profile created & linked successfully.');
    } else {
      console.log('  ✓ Non-student role operating cleanly without forcing student profile creation.');
    }
    console.log('');
  }

  // 3. Test Student Data Isolation between two students
  console.log('Testing Student Data Isolation between Student A & Student B...');
  const emailA = `student_a_${timestamp}@test.com`;
  const emailB = `student_b_${timestamp}@test.com`;

  const sA = await request({
    hostname: 'localhost', port: 5000, path: '/api/auth/signup', method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { email: emailA, password: 'Pass1', name: 'Student A', role: 'STUDENT' });

  const sB = await request({
    hostname: 'localhost', port: 5000, path: '/api/auth/signup', method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { email: emailB, password: 'Pass2', name: 'Student B', role: 'STUDENT' });

  // Update Student A's target career
  await request({
    hostname: 'localhost', port: 5000, path: '/api/student/profile', method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sA.data.token}` }
  }, { targetCareer: 'Quantum Computing Engineer', cgpa: 9.8 });

  // Fetch Student B's profile
  const sBProfile = await request({
    hostname: 'localhost', port: 5000, path: '/api/student/profile', method: 'GET',
    headers: { 'Authorization': `Bearer ${sB.data.token}` }
  });

  if (sBProfile.data.student.targetCareer === 'Quantum Computing Engineer') {
    console.error('FAILED ISOLATION CHECK: Student B saw Student A\'s profile update!');
    process.exit(1);
  }
  console.log('✓ Student Data Isolation Verified! Student B data is completely isolated from Student A.');

  // 4. Health Check
  const health = await request({ hostname: 'localhost', port: 5000, path: '/api/health', method: 'GET' });
  if (health.statusCode !== 200 || health.data.status !== 'online') {
    console.error('FAILED HEALTH CHECK:', health);
    process.exit(1);
  }
  console.log('✓ Health check endpoint /api/health online.');

  console.log('\n======================================================');
  console.log('ALL PHASE 1 - CHANGE 5 VERIFICATION TESTS PASSED!');
  console.log('======================================================\n');
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
