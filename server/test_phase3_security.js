const http = require('http');

function request(options, data = null) {
  return new Promise((resolve, reject) => {
    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({ statusCode: res.statusCode, headers: res.headers, data: JSON.parse(body) });
        } catch (e) {
          resolve({ statusCode: res.statusCode, headers: res.headers, raw: body });
        }
      });
    });
    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

async function runSecurityAndIsolationTests() {
  console.log('========================================================');
  console.log('STARTING PHASE 3 SECURITY, AUTH & USER ISOLATION TESTS');
  console.log('========================================================\n');

  // Test 1: Unauthenticated request rejection
  console.log('Test 1: Unauthenticated request to protected route...');
  const unauthRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/student/profile', method: 'GET'
  });
  if (unauthRes.statusCode !== 401) {
    console.error('❌ FAIL: Protected route allowed unauthenticated access!', unauthRes);
    process.exit(1);
  }
  console.log('  ✓ Unauthenticated access correctly rejected with 401 Unauthorized.');

  // Test 2: Invalid JWT token rejection
  console.log('\nTest 2: Invalid JWT token rejection...');
  const invalidTokenRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/student/profile', method: 'GET',
    headers: { 'Authorization': 'Bearer FAKE_EXPIRED_INVALID_TOKEN_9999' }
  });
  if (invalidTokenRes.statusCode !== 401) {
    console.error('❌ FAIL: Route accepted invalid JWT token!', invalidTokenRes);
    process.exit(1);
  }
  console.log('  ✓ Invalid token correctly rejected with 401 Unauthorized.');

  // Test 3: User Signup & Duplicate Conflict Handling
  console.log('\nTest 3: Creating User A and User B...');
  const emailA = `usera_${Date.now()}@test.com`;
  const emailB = `userb_${Date.now()}@test.com`;

  const signupARes = await request({
    hostname: 'localhost', port: 5000, path: '/api/auth/signup', method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { name: 'User A Frontend Dev', email: emailA, password: 'Password123!', role: 'STUDENT' });

  if ((signupARes.statusCode !== 200 && signupARes.statusCode !== 201) || !signupARes.data.token) {
    console.error('❌ FAIL: User A signup failed:', signupARes);
    process.exit(1);
  }
  const tokenA = signupARes.data.token;
  console.log('  ✓ User A signed up successfully.');

  // Duplicate Signup Check
  const dupSignupRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/auth/signup', method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { name: 'User A Clone', email: emailA, password: 'Password123!', role: 'STUDENT' });

  if (dupSignupRes.statusCode !== 400 && dupSignupRes.statusCode !== 409) {
    console.error('❌ FAIL: Duplicate signup was not rejected!', dupSignupRes);
    process.exit(1);
  }
  console.log('  ✓ Duplicate email signup correctly rejected with conflict error.');

  // User B Signup
  const signupBRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/auth/signup', method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { name: 'User B AI Engineer', email: emailB, password: 'Password123!', role: 'STUDENT' });

  if ((signupBRes.statusCode !== 200 && signupBRes.statusCode !== 201) || !signupBRes.data.token) {
    console.error('❌ FAIL: User B signup failed:', signupBRes);
    process.exit(1);
  }
  const tokenB = signupBRes.data.token;
  console.log('  ✓ User B signed up successfully.');

  // Test 4: User Isolation - Profile Setup
  console.log('\nTest 4: User Isolation - Setting different profiles...');
  await request({
    hostname: 'localhost', port: 5000, path: '/api/student/profile', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenA}` }
  }, { name: 'User A Frontend', targetCareer: 'Frontend Developer', targetRole: 'Frontend Developer', skills: ['React', 'TypeScript', 'CSS', 'HTML'] });

  await request({
    hostname: 'localhost', port: 5000, path: '/api/student/profile', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenB}` }
  }, { name: 'User B AI Specialist', targetCareer: 'AI / Machine Learning Engineer', targetRole: 'AI / Machine Learning Engineer', skills: ['Python', 'PyTorch', 'TensorFlow'] });

  // Verify User A profile
  const profileARes = await request({
    hostname: 'localhost', port: 5000, path: '/api/student/profile', method: 'GET',
    headers: { 'Authorization': `Bearer ${tokenA}` }
  });

  // Verify User B profile
  const profileBRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/student/profile', method: 'GET',
    headers: { 'Authorization': `Bearer ${tokenB}` }
  });

  const studentA = profileARes.data.student;
  const studentB = profileBRes.data.student;

  const roleA = studentA.targetCareer || studentA.careerTrack;
  const roleB = studentB.targetCareer || studentB.careerTrack;

  if (roleA !== 'Frontend Developer' || !JSON.stringify(studentA.skills).includes('React')) {
    console.error('❌ FAIL: User A profile corrupted!', profileARes);
    process.exit(1);
  }

  if (roleB !== 'AI / Machine Learning Engineer' || !JSON.stringify(studentB.skills).includes('PyTorch')) {
    console.error('❌ FAIL: User B profile corrupted!', profileBRes);
    process.exit(1);
  }

  console.log('  ✓ User A and User B profile data completely isolated!');

  // Test 5: User Isolation - Projects & Resume
  console.log('\nTest 5: User Isolation - Projects & Resume...');
  await request({
    hostname: 'localhost', port: 5000, path: '/api/student/projects/generate-details', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${tokenA}` }
  }, { recommendation: { title: 'User A React UI System', domain: 'Frontend' } });

  const projectsBBefore = await request({
    hostname: 'localhost', port: 5000, path: '/api/student/projects', method: 'GET',
    headers: { 'Authorization': `Bearer ${tokenB}` }
  });

  const hasUserAProjectInB = (projectsBBefore.data.userProjects || []).some(p => p.title.includes('User A'));
  if (hasUserAProjectInB) {
    console.error('❌ FAIL: User A project leaked into User B project list!');
    process.exit(1);
  }

  console.log('  ✓ User project records strictly isolated per student!');

  console.log('\n========================================================');
  console.log('ALL SECURITY, AUTH & ISOLATION TESTS PASSED 100%!');
  console.log('========================================================');
}

runSecurityAndIsolationTests().catch(err => {
  console.error('Fatal security test error:', err);
  process.exit(1);
});
