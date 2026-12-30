const assert = require('assert');
const {
  extractSkillsFromText,
  computeInternshipMatch,
  computeHackathonMatch,
} = require('./services/opportunityMatcher');

console.log('Running Opportunity Matcher tests...');

// 1. Skill extraction from real text
const extracted = extractSkillsFromText(
  'Build scalable REST APIs in Python and TypeScript with React frontend, PostgreSQL, and Docker.'
);
assert(extracted.includes('Python'), 'Expected Python extracted');
assert(extracted.includes('TypeScript'), 'Expected TypeScript extracted');
assert(extracted.includes('React'), 'Expected React extracted');
assert(extracted.includes('SQL'), 'Expected SQL extracted from PostgreSQL');
assert(extracted.includes('Docker & Kubernetes'), 'Expected Docker extracted');
assert(extracted.includes('REST APIs'), 'Expected REST APIs extracted');

// 2. Empty student profile must NEVER invent match percentages
const sampleInternship = {
  title: 'Software Engineering Intern',
  department: 'Engineering',
  skills_json: JSON.stringify(['Python', 'React', 'SQL']),
};
const emptyProfile = {
  hasProfileEvidence: false,
  canonicalSkills: [],
  rawSkillTerms: [],
  targetCareer: '',
  projectCount: 0,
};
const emptyMatch = computeInternshipMatch(sampleInternship, emptyProfile);
assert.strictEqual(emptyMatch.score, null, 'Empty profile must return null score');
assert.deepStrictEqual(emptyMatch.matchingSkills, []);
assert.strictEqual(emptyMatch.missingSkills.length, 3);

// 3. Student with matching skills gets transparent score & breakdown
const richProfile = {
  hasProfileEvidence: true,
  canonicalSkills: ['Python', 'React'],
  rawSkillTerms: ['python', 'react'],
  targetCareer: 'Software Engineer',
  projectCount: 2,
};
const richMatch = computeInternshipMatch(sampleInternship, richProfile);
assert(typeof richMatch.score === 'number' && richMatch.score > 0 && richMatch.score <= 100);
assert.deepStrictEqual(richMatch.matchingSkills, ['Python', 'React']);
assert.deepStrictEqual(richMatch.missingSkills, ['SQL']);
assert.strictEqual(richMatch.roleMatch, true);
assert(richMatch.roadmapSuggestions.some((s) => s.skill === 'SQL'));

// 4. Hackathon matcher transparency
const sampleHackathon = {
  title: 'AI Agents Global Hackathon',
  skills_json: JSON.stringify(['Python', 'LLMs & GenAI']),
  themes_json: JSON.stringify(['Machine Learning/AI']),
  eligibility_json: JSON.stringify(['Undergraduate', 'Engineering Students']),
};
const hackMatch = computeHackathonMatch(sampleHackathon, richProfile);
assert(typeof hackMatch.score === 'number' && hackMatch.score > 0);
assert(hackMatch.matchingSkills.includes('Python'));
assert.strictEqual(hackMatch.eligibilityMatch, true);

console.log('ALL OPPORTUNITY MATCHER TESTS PASSED');
