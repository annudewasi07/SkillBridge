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
  console.log('=== STARTING CHANGE 4 VERIFICATION ===');
  const timestamp = Date.now();
  const testEmail = `change4_student_${timestamp}@test.com`;
  const testPassword = 'Password123!';
  const testName = 'Verified Student';

  // 1. Signup & Token generation
  console.log('\n1. Testing Signup & Token generation...');
  const signupRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/signup',
    method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { email: testEmail, password: testPassword, name: testName, role: 'STUDENT' });

  if (!signupRes.data || !signupRes.data.token) {
    console.error('FAILED SIGNUP:', signupRes);
    process.exit(1);
  }
  const validToken = signupRes.data.token;
  console.log('✓ Token obtained cleanly.');

  // 2. GET /api/auth/me with valid token
  console.log('\n2. Testing GET /api/auth/me with valid token...');
  const meValid = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/me',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${validToken}` }
  });

  if (meValid.statusCode !== 200 || !meValid.data.success || meValid.data.user.email !== testEmail) {
    console.error('FAILED GET /api/auth/me VALID TOKEN:', meValid);
    process.exit(1);
  }
  console.log('✓ GET /api/auth/me returned valid user:', meValid.data.user.email);

  // 3. GET /api/auth/me with invalid token
  console.log('\n3. Testing GET /api/auth/me with INVALID token...');
  const meInvalid = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/auth/me',
    method: 'GET',
    headers: { 'Authorization': 'Bearer invalid_expired_token_12345' }
  });

  if (meInvalid.statusCode !== 401) {
    console.error('FAILED INVALID TOKEN SECURITY CHECK (Expected 401):', meInvalid);
    process.exit(1);
  }
  console.log('✓ Invalid token rejected with HTTP 401 Unauthorized as expected!');

  // 4. Test Private Routes Protection (Without Token -> Must return 401)
  console.log('\n4. Testing Private Routes Security Protection (Unauthenticated -> 401)...');
  const protectedPaths = [
    { path: '/api/student/profile', method: 'GET' },
    { path: '/api/student/dashboard', method: 'GET' },
    { path: '/api/roadmap', method: 'GET' },
    { path: '/api/skill-gap', method: 'GET' },
    { path: '/api/practice/run-code', method: 'POST', body: { code: 'console.log(1)' } },
    { path: '/api/resume/analyze', method: 'POST', body: { skills: [] } },
    { path: '/api/interview/start', method: 'POST', body: { mode: 'Technical' } },
    { path: '/api/communication/analyze', method: 'POST', body: { transcript: 'test' } }
  ];

  for (const route of protectedPaths) {
    const res = await request({
      hostname: 'localhost',
      port: 5000,
      path: route.path,
      method: route.method,
      headers: { 'Content-Type': 'application/json' }
    }, route.body);

    if (res.statusCode !== 401) {
      console.error(`SECURITY VULNERABILITY: ${route.method} ${route.path} allowed request without JWT! Status:`, res.statusCode);
      process.exit(1);
    }
  }
  console.log(`✓ All ${protectedPaths.length} private routes correctly rejected unauthenticated requests with HTTP 401!`);

  // 5. Test Private Routes With Valid Token
  console.log('\n5. Testing Private Routes With Valid Token...');
  const profileValid = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/student/profile',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${validToken}` }
  });

  if (profileValid.statusCode !== 200 || !profileValid.data.success) {
    console.error('FAILED GET PROFILE WITH VALID TOKEN:', profileValid);
    process.exit(1);
  }
  console.log('✓ Private routes accessible with valid token.');

  // 6. Test Public Routes
  console.log('\n6. Testing Public Routes...');
  const healthRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/health',
    method: 'GET'
  });
  if (healthRes.statusCode !== 200 || healthRes.data.status !== 'online') {
    console.error('FAILED HEALTH CHECK:', healthRes);
    process.exit(1);
  }
  console.log('✓ Public /api/health accessible without token.');

  console.log('\n=============================================');
  console.log('ALL PHASE 1 - CHANGE 4 VERIFICATION TESTS PASSED!');
  console.log('=============================================\n');
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
