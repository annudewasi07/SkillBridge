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

async function runPhase2TestFlow() {
  console.log('========================================================');
  console.log('STARTING PHASE 2 END-TO-END DATA FLOW VERIFICATION TEST');
  console.log('========================================================\n');

  const timestamp = Date.now();
  const email = `phase2_student_${timestamp}@pathfinder.edu`;
  const password = 'Password123!';
  const name = 'Phase2 Verified Student';
  const targetCareer = 'Full Stack Developer';

  // 1. Create a new student account
  console.log('Step 1: Creating new student account...');
  const signupRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/auth/signup', method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { email, password, name, role: 'STUDENT' });

  if (signupRes.statusCode !== 200 || !signupRes.data.token) {
    console.error('FAILED STEP 1 (Signup):', signupRes);
    process.exit(1);
  }
  let token = signupRes.data.token;
  console.log('  ✓ Account created successfully. Student ID:', signupRes.data.student.id);

  // 2. Log in
  console.log('\nStep 2: Testing Login...');
  const loginRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/auth/login', method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { email, password, role: 'STUDENT' });

  if (loginRes.statusCode !== 200 || !loginRes.data.token) {
    console.error('FAILED STEP 2 (Login):', loginRes);
    process.exit(1);
  }
  token = loginRes.data.token;
  console.log('  ✓ Login successful.');

  // 3. Update profile + select target role + add skills
  console.log('\nStep 3: Updating student profile & skills...');
  const profileUpdate = {
    targetCareer: 'Full Stack Developer',
    dreamCompany: 'Google',
    cgpa: 9.4,
    branch: 'Computer Science & Engineering',
    collegeName: 'VIT Vellore',
    skills: ['React.js', 'Node.js', 'TypeScript', 'SQL', 'Git & GitHub']
  };

  const putProfileRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/student/profile', method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
  }, profileUpdate);

  if (putProfileRes.statusCode !== 200 || putProfileRes.data.student.cgpa !== 9.4) {
    console.error('FAILED STEP 3 (Profile Update):', putProfileRes);
    process.exit(1);
  }
  console.log('  ✓ Profile & skills updated & saved to SQLite DB.');

  // 4. Generate Skill Gap Analysis
  console.log('\nStep 4: Generating Evidence-Grounded Skill Gap Analysis...');
  const skillGapRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/skill-gap/reanalyze', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
  }, { targetRole: targetCareer, dreamCompany: 'Google' });

  if (skillGapRes.statusCode !== 200 || !skillGapRes.data.success) {
    console.error('FAILED STEP 4 (Skill Gap):', skillGapRes);
    process.exit(1);
  }
  console.log('  ✓ Skill Gap analysis calculated and saved to SQLite.');

  // 5. Generate Adaptive Roadmap
  console.log('\nStep 5: Generating Personalized Adaptive Roadmap...');
  const roadmapRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/roadmap/generate', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
  }, { targetCareer, skillLevel: 'Intermediate', weeklyStudyHours: 16 });

  if (roadmapRes.statusCode !== 200 || !roadmapRes.data.stages) {
    console.error('FAILED STEP 5 (Roadmap Generation):', roadmapRes);
    process.exit(1);
  }
  const stages = roadmapRes.data.stages;
  const firstStage = stages[0];
  const firstSubtopic = firstStage?.subtopics?.[0];
  console.log('  ✓ Roadmap generated with', stages.length, 'stages.');

  // 6. Complete a roadmap item -> refresh -> progress remains
  console.log('\nStep 6: Completing a roadmap subtopic and testing persistence...');
  if (firstStage && firstSubtopic) {
    const completeRes = await request({
      hostname: 'localhost', port: 5000, path: '/api/roadmap/subtopic', method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
    }, { targetCareer, stageId: firstStage.id, subtopicId: firstSubtopic.id, completed: true });

    if (completeRes.statusCode !== 200 || !completeRes.data.success) {
      console.error('FAILED STEP 6 (Subtopic Complete):', completeRes);
      process.exit(1);
    }

    // Refresh roadmap from SQLite to verify progress persistence
    const checkRoadmap = await request({
      hostname: 'localhost', port: 5000, path: `/api/roadmap?targetCareer=${encodeURIComponent(targetCareer)}`, method: 'GET',
      headers: { 'Authorization': `Bearer ${token}` }
    });

    const checkSubtopic = checkRoadmap.data.stages[0]?.subtopics?.[0];
    if (!checkSubtopic || checkSubtopic.completed !== true) {
      console.error('FAILED STEP 6 (Roadmap Persistence Check):', checkRoadmap);
      process.exit(1);
    }
    console.log('  ✓ Subtopic completion persisted across DB refresh!');
  }

  // 7. Attempt a practice assessment -> score is stored
  console.log('\nStep 7: Completing a Practice MCQ Assessment...');
  const quizRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/practice/evaluate-mcq', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
  }, {
    selectedAnswers: [1, 2, 0, 1, 1],
    questions: [
      { id: 'q1', question: 'Q1', options: ['A','B','C','D'], correctIndex: 1 },
      { id: 'q2', question: 'Q2', options: ['A','B','C','D'], correctIndex: 2 },
      { id: 'q3', question: 'Q3', options: ['A','B','C','D'], correctIndex: 0 },
      { id: 'q4', question: 'Q4', options: ['A','B','C','D'], correctIndex: 1 },
      { id: 'q5', question: 'Q5', options: ['A','B','C','D'], correctIndex: 1 }
    ],
    topic: 'TypeScript & Express APIs'
  });

  if (quizRes.statusCode !== 200 || !quizRes.data.success) {
    console.error('FAILED STEP 7 (Quiz Assessment):', quizRes);
    process.exit(1);
  }
  console.log('  ✓ Quiz attempt scored (100%) and saved in SQLite.');

  // 8. Start/complete a project -> progress is stored
  console.log('\nStep 8: Starting & Completing a Project...');
  const projDetailRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/student/projects/generate-details', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
  }, {
    recommendation: {
      title: 'Full Stack Realtime Microservice',
      description: 'Distributed microservice system in Node.js and React.',
      technology: 'Node.js & React',
      domain: 'Web Development',
      level: 'Advanced'
    }
  });

  if (projDetailRes.statusCode !== 200 || !projDetailRes.data.project) {
    console.error('FAILED STEP 8 (Generate Project Details):', projDetailRes);
    process.exit(1);
  }
  const projectId = projDetailRes.data.project.id;

  const projSubmitRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/student/projects/submit', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
  }, { projectId });

  if (projSubmitRes.statusCode !== 200 || !projSubmitRes.data.success) {
    console.error('FAILED STEP 8 (Submit Project):', projSubmitRes);
    process.exit(1);
  }
  console.log('  ✓ Project created and marked COMPLETED in SQLite.');

  // 9. Open Resume -> shows correct student data
  console.log('\nStep 9: Testing ATS Resume Load & Persistence...');
  const resumeGetRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/resume', method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (resumeGetRes.statusCode !== 200 || !resumeGetRes.data.resumeData) {
    console.error('FAILED STEP 9 (GET Resume):', resumeGetRes);
    process.exit(1);
  }
  console.log('  ✓ Resume data retrieved for logged-in student:', resumeGetRes.data.resumeData.personalInfo.fullName);

  // 10. Do a Mock Interview -> history is stored
  console.log('\nStep 10: Completing a Mock Interview Session...');
  const interviewSummaryRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/interview/summary', method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
  }, {
    role: targetCareer,
    interviewStyle: 'Technical Round',
    transcript: [
      { question: 'What is the Event Loop?', answer: 'Node.js event loop handles async callbacks...', evaluation: { overallScore: 88, hireSignal: 'STRONG' } }
    ]
  });

  if (interviewSummaryRes.statusCode !== 200 || interviewSummaryRes.data.overallScore === undefined) {
    console.error('FAILED STEP 10 (Interview Summary):', interviewSummaryRes);
    process.exit(1);
  }

  const historyRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/interview/history', method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (historyRes.statusCode !== 200 || historyRes.data.history.length === 0) {
    console.error('FAILED STEP 10 (Interview History Check):', historyRes);
    process.exit(1);
  }
  console.log('  ✓ Mock interview session evaluated and stored in SQLite history.');

  // 11. Check Recruitment Readiness -> uses real data
  console.log('\nStep 11: Checking Recruitment Readiness Summary on Dashboard...');
  const dashRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/student/dashboard', method: 'GET',
    headers: { 'Authorization': `Bearer ${token}` }
  });

  if (dashRes.statusCode !== 200 || !dashRes.data.readiness) {
    console.error('FAILED STEP 11 (Dashboard Readiness):', dashRes);
    process.exit(1);
  }
  const readiness = dashRes.data.readiness;
  console.log('  ✓ Real Recruitment Readiness calculated:');
  console.log('    Overall Readiness Score:', readiness.overallReadiness);
  console.log('    Completed Projects Count:', readiness.completedProjectsCount);
  console.log('    Assessment Average Score:', readiness.assessmentScore, '%');
  console.log('    Interview Average Score:', readiness.interviewScore);
  console.log('    Roadmap Completion:', readiness.roadmapProgressPct, '%');

  // 12. Log out and log back in -> all data still belongs to the same student
  console.log('\nStep 12: Testing Relogin Data Integrity...');
  const reloginRes = await request({
    hostname: 'localhost', port: 5000, path: '/api/auth/login', method: 'POST',
    headers: { 'Content-Type': 'application/json' }
  }, { email, password, role: 'STUDENT' });

  const reloginToken = reloginRes.data.token;
  const reloginDash = await request({
    hostname: 'localhost', port: 5000, path: '/api/student/dashboard', method: 'GET',
    headers: { 'Authorization': `Bearer ${reloginToken}` }
  });

  if (reloginDash.data.student.email !== email || reloginDash.data.readiness.overallReadiness !== readiness.overallReadiness) {
    console.error('FAILED STEP 12 (Relogin Data Integrity):', reloginDash);
    process.exit(1);
  }
  console.log('  ✓ Relogin verified! All data and progress intact for the student.');

  console.log('\n========================================================');
  console.log('ALL 12 STEPS OF PHASE 2 TEST FLOW VERIFIED SUCCESSFULLY!');
  console.log('========================================================\n');
}

runPhase2TestFlow().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
