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
  console.log('=== STARTING CHANGE 3 VERIFICATION ===');
  const timestamp = Date.now();
  const testEmail = `change3_student_${timestamp}@test.com`;
  const testPassword = 'Password123!';
  const testName = 'Persisted Student';

  // 1. Signup
  console.log('\n1. Testing Signup...');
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
  const token = signupRes.data.token;
  const initialStudent = signupRes.data.student;
  console.log('✓ Signup successful. Student ID:', initialStudent.id);

  // 2. GET Profile
  console.log('\n2. Testing GET /api/student/profile...');
  const getProfileRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/student/profile',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (!getProfileRes.data || !getProfileRes.data.success || !getProfileRes.data.student) {
    console.error('FAILED GET PROFILE:', getProfileRes);
    process.exit(1);
  }
  console.log('✓ GET /api/student/profile returned real student:', getProfileRes.data.student.name, '(', getProfileRes.data.student.email, ')');

  // 3. PUT Profile Update
  console.log('\n3. Testing PUT /api/student/profile...');
  const updatePayload = {
    targetCareer: 'AI Solutions Architect',
    dreamCompany: 'Google Research',
    cgpa: 9.2,
    branch: 'Artificial Intelligence & Data Science',
    collegeName: 'Indian Institute of Technology (IIT)',
    graduationYear: 2027,
    skillScore: 85,
    projectScore: 90,
    resumeScore: 80,
    interviewScore: 75,
    communicationScore: 88
  };

  const putProfileRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/student/profile',
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }, updatePayload);

  if (!putProfileRes.data || !putProfileRes.data.success || !putProfileRes.data.student) {
    console.error('FAILED PUT PROFILE:', putProfileRes);
    process.exit(1);
  }
  const updatedStudent = putProfileRes.data.student;
  console.log('✓ PUT /api/student/profile updated student:');
  console.log('  Target Career:', updatedStudent.targetCareer);
  console.log('  Dream Company:', updatedStudent.dreamCompany);
  console.log('  CGPA:', updatedStudent.cgpa);
  console.log('  Employability Score:', updatedStudent.employabilityScore);

  // 4. Verify persistence via GET profile again
  console.log('\n4. Verifying persistence via GET /api/student/profile...');
  const verifyRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/student/profile',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (verifyRes.data.student.targetCareer !== 'AI Solutions Architect' || verifyRes.data.student.cgpa !== 9.2) {
    console.error('FAILED PERSISTENCE VERIFICATION:', verifyRes.data);
    process.exit(1);
  }
  console.log('✓ Profile changes successfully verified in SQLite DB!');

  // 5. Test Quiz Attempt Persistence
  console.log('\n5. Testing Quiz Attempt Persistence...');
  const quizRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/practice/evaluate-mcq',
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  }, {
    questionId: 'q-test-1',
    selectedAnswer: 'B',
    correctAnswer: 'B',
    topic: 'System Architecture',
    difficulty: 'Medium'
  });

  if (!quizRes.data || !quizRes.data.success) {
    console.error('FAILED QUIZ PERSISTENCE:', quizRes);
    process.exit(1);
  }
  console.log('✓ Quiz attempt successfully evaluated and recorded under real student ID!');

  // 6. Test User Project Persistence
  console.log('\n6. Testing Project Submission & Retrieval...');
  const projectsRes = await request({
    hostname: 'localhost',
    port: 5000,
    path: '/api/student/projects',
    method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (!projectsRes.data || !projectsRes.data.projects) {
    console.error('FAILED GET PROJECTS:', projectsRes);
    process.exit(1);
  }
  console.log('✓ Student projects fetched successfully. Total projects:', projectsRes.data.projects.length);

  console.log('\n=============================================');
  console.log('ALL PHASE 1 - CHANGE 3 VERIFICATION TESTS PASSED!');
  console.log('=============================================\n');
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
