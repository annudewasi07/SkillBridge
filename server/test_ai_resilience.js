const assert = require('assert');
const {
  generateRoadmap,
  analyzeSkillGap,
  evaluateResume,
  generateInterviewQuestions,
  generateProjectRecommendationsAI
} = require('./services/aiService');

async function testAiResilience() {
  console.log('========================================================');
  console.log('TESTING AI SERVICE STABILITY & RESILIENCE (ASSERTED)');
  console.log('========================================================\n');

  const origGemini = process.env.GEMINI_API_KEY;
  const origGoogle = process.env.GOOGLE_API_KEY;

  try {
    // Test 1: Missing API Key
    console.log('Test 1: Missing API key (GEMINI_API_KEY = "")');
    process.env.GEMINI_API_KEY = '';
    process.env.GOOGLE_API_KEY = '';

    const roadmapFallback = await generateRoadmap({ targetCareer: 'Full Stack Developer', skillLevel: 'Intermediate', weeklyStudyHours: 14 });
    assert(Array.isArray(roadmapFallback) && roadmapFallback.length > 0, 'Roadmap fallback must return non-empty array of stages');
    console.log('  PASS: Roadmap fallback returned array of stages:', roadmapFallback.length);

    const gapEmpty = await analyzeSkillGap({ currentSkills: [], targetRole: 'Full Stack Developer' });
    assert.strictEqual(gapEmpty.overallMatchPercentage, null, 'Empty skills must return null match percentage');
    assert.strictEqual(gapEmpty.hasEvidence, false, 'Empty skills must mark hasEvidence=false');

    const gapSkilled = await analyzeSkillGap({ currentSkills: ['React', 'Node.js'], targetRole: 'Full Stack Developer' });
    assert.strictEqual(gapSkilled.hasEvidence, true);
    assert(typeof gapSkilled.overallMatchPercentage === 'number' && gapSkilled.overallMatchPercentage > 0, 'Valid skills should produce deterministic match percentage');
    console.log('  PASS: Skill Gap deterministic scoring passed (empty=null, skilled=' + gapSkilled.overallMatchPercentage + '%)');

    const resumeEmpty = await evaluateResume({ personalInfo: {}, skills: [], projects: [], experience: [], targetRole: 'Data Analyst' });
    assert.strictEqual(resumeEmpty.atsScore, 0, 'Empty resume must return atsScore 0');
    console.log('  PASS: Empty resume returned atsScore=0');

    const projFallback = await generateProjectRecommendationsAI({ tech: 'React', domain: 'Web Development', difficulty: 'Intermediate' });
    assert.strictEqual(projFallback, null, 'Project recommendations must return null rather than fabricating projects when AI is unavailable');
    console.log('  PASS: Project recommendations returned null honestly without fabricating');

    const interviewQuestionsFallback = await generateInterviewQuestions({ role: 'Backend Developer', difficulty: 'Medium', mode: 'Technical' });
    assert(Array.isArray(interviewQuestionsFallback) && interviewQuestionsFallback.length > 0, 'Interview questions fallback must return curated static question array');
    console.log('  PASS: Interview questions fallback returned static question bank entries:', interviewQuestionsFallback.length);

    // Test 2: Invalid API Key
    console.log('\nTest 2: Invalid API key fallback behavior');
    process.env.GEMINI_API_KEY = 'INVALID_KEY_9999';
    process.env.GOOGLE_API_KEY = 'INVALID_KEY_9999';

    const roadmapInvalid = await generateRoadmap({ targetCareer: 'Backend Developer', skillLevel: 'Beginner', weeklyStudyHours: 10 });
    assert(Array.isArray(roadmapInvalid) && roadmapInvalid.length > 0, 'Roadmap invalid key must safely fall back to structured stages');
    console.log('  PASS: Invalid key roadmap fell back cleanly');

    console.log('\nALL AI RESILIENCE & STABILITY ASSERTIONS PASSED.');
  } finally {
    process.env.GEMINI_API_KEY = origGemini || '';
    process.env.GOOGLE_API_KEY = origGoogle || '';
  }
}

testAiResilience().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
