const { db, getStudentByUserIdInDb, getStudentByIdInDb, getUserProjectsFromDb } = require('../db/database');

function dbGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => (err ? reject(err) : resolve(row || null)));
  });
}

function dbAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows || [])));
  });
}

function dbRun(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function stripHtml(input = '') {
  return String(input || '')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;/gi, "'")
    .replace(/&ndash;/gi, '–')
    .replace(/&mdash;/gi, '—')
    .replace(/\s+/g, ' ')
    .trim();
}

const SKILL_CATALOG = [
  { name: 'Python', patterns: ['python', 'django', 'fastapi', 'flask'], roadmapTopic: 'Python', learnTarget: 'Python' },
  { name: 'JavaScript', patterns: ['javascript', 'ecmascript', 'es6'], roadmapTopic: 'JavaScript', learnTarget: 'JavaScript' },
  { name: 'TypeScript', patterns: ['typescript'], roadmapTopic: 'TypeScript', learnTarget: 'TypeScript' },
  { name: 'React', patterns: ['react', 'react.js', 'reactjs', 'next.js', 'nextjs'], roadmapTopic: 'React', learnTarget: 'React' },
  { name: 'Node.js', patterns: ['node.js', 'nodejs', 'express.js', 'express'], roadmapTopic: 'Node.js & Express', learnTarget: 'Node.js' },
  { name: 'Java', patterns: ['java', 'spring boot', 'spring'], roadmapTopic: 'Java', learnTarget: 'Java' },
  { name: 'C++', patterns: ['c++', 'cpp'], roadmapTopic: 'Data Structures & Algorithms', learnTarget: 'C++' },
  { name: 'Go', patterns: ['golang', 'go language'], roadmapTopic: 'Backend Systems', learnTarget: 'Go' },
  { name: 'SQL', patterns: ['sql', 'postgresql', 'postgres', 'mysql', 'sqlite'], roadmapTopic: 'SQL & Databases', learnTarget: 'SQL' },
  { name: 'NoSQL / MongoDB', patterns: ['mongodb', 'nosql', 'redis', 'dynamodb'], roadmapTopic: 'Databases', learnTarget: 'SQL' },
  { name: 'HTML / CSS', patterns: ['html', 'html5', 'css', 'css3', 'tailwind'], roadmapTopic: 'Web Fundamentals', learnTarget: 'HTML & CSS' },
  { name: 'REST APIs', patterns: ['rest api', 'rest apis', 'restful', 'graphql', 'microservices', 'api design'], roadmapTopic: 'Backend / APIs', learnTarget: 'APIs' },
  { name: 'Machine Learning / AI', patterns: ['machine learning', 'deep learning', 'pytorch', 'tensorflow', 'scikit-learn', 'nlp', 'computer vision', 'artificial intelligence'], roadmapTopic: 'Machine Learning', learnTarget: 'Machine Learning' },
  { name: 'LLMs & GenAI', patterns: ['llm', 'llms', 'generative ai', 'genai', 'rag', 'langchain', 'agentic', 'openai', 'gemini'], roadmapTopic: 'LLMs & Generative AI', learnTarget: 'AI' },
  { name: 'Data Science & Analytics', patterns: ['data science', 'data analysis', 'pandas', 'numpy', 'tableau', 'power bi', 'statistics'], roadmapTopic: 'Data Analytics', learnTarget: 'Data Science' },
  { name: 'Cloud (AWS / GCP / Azure)', patterns: ['aws', 'amazon web services', 'gcp', 'google cloud', 'azure', 'cloud computing'], roadmapTopic: 'Cloud Computing', learnTarget: 'Cloud' },
  { name: 'Docker & Kubernetes', patterns: ['docker', 'kubernetes', 'k8s', 'containers', 'ci/cd', 'terraform'], roadmapTopic: 'DevOps & Containers', learnTarget: 'Docker' },
  { name: 'System Design', patterns: ['system design', 'distributed systems', 'scalability', 'kafka', 'caching'], roadmapTopic: 'System Design', learnTarget: 'System Design' },
  { name: 'Data Structures & Algorithms', patterns: ['data structures', 'algorithms', 'dsa', 'problem solving'], roadmapTopic: 'DSA', learnTarget: 'Data Structures' },
  { name: 'Testing & QA', patterns: ['unit test', 'integration test', 'jest', 'vitest', 'playwright', 'cypress', 'selenium'], roadmapTopic: 'Testing & Quality', learnTarget: 'Testing' },
  { name: 'Cybersecurity', patterns: ['security', 'cybersecurity', 'owasp', 'cryptography', 'oauth', 'authentication'], roadmapTopic: 'Security Fundamentals', learnTarget: 'Security' },
  { name: 'Mobile Development', patterns: ['android', 'ios', 'swift', 'kotlin', 'react native', 'flutter'], roadmapTopic: 'Mobile Development', learnTarget: 'Mobile' },
  { name: 'Git & Collaboration', patterns: ['git', 'github', 'version control'], roadmapTopic: 'Git & GitHub', learnTarget: 'Git' },
  { name: 'Blockchain / Web3', patterns: ['blockchain', 'solidity', 'web3', 'smart contract', 'ethereum'], roadmapTopic: 'Web3 & Distributed Ledgers', learnTarget: 'Blockchain' },
  { name: 'UI / UX Design', patterns: ['figma', 'ui/ux', 'product design', 'accessibility', 'wcag'], roadmapTopic: 'UI/UX & Accessibility', learnTarget: 'Design' },
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesPattern(text, pattern) {
  if (!text || !pattern) return false;
  const escaped = escapeRegex(pattern.toLowerCase());
  const prefix = /^[a-z0-9]/.test(pattern) ? '(?:^|[^a-z0-9])' : '';
  const suffix = /[a-z0-9]$/.test(pattern) ? '(?:$|[^a-z0-9])' : '';
  return new RegExp(`${prefix}${escaped}${suffix}`, 'i').test(text);
}

function extractSkillsFromText(text = '') {
  const clean = stripHtml(text).toLowerCase();
  if (!clean) return [];
  const found = [];
  for (const entry of SKILL_CATALOG) {
    if (entry.patterns.some((pat) => matchesPattern(clean, pat))) {
      found.push(entry.name);
    }
  }
  return found;
}

function parseJsonSafe(raw, fallback = []) {
  if (Array.isArray(raw)) return raw;
  if (!raw || typeof raw !== 'string') return fallback;
  try {
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch {
    return fallback;
  }
}

async function loadStudentProfileSignals(userId, studentIdHint) {
  let student = null;
  if (userId) student = await getStudentByUserIdInDb(userId);
  if (!student && studentIdHint) student = await getStudentByIdInDb(studentIdHint);
  if (!student && userId) student = await getStudentByIdInDb(userId);

  const resolvedStudentId = student?.id || studentIdHint || userId;
  const projects = resolvedStudentId ? await getUserProjectsFromDb(resolvedStudentId) : [];

  const rawSkills = parseJsonSafe(student?.skills, []);
  const explicitSkillNames = Array.isArray(rawSkills)
    ? rawSkills.map((item) => (typeof item === 'string' ? item : item?.name || item?.title || '')).filter(Boolean)
    : [];

  let resumeText = '';
  if (student?.resume_data) {
    resumeText = typeof student.resume_data === 'string'
      ? student.resume_data
      : JSON.stringify(student.resume_data);
  }

  // Also check latest Skill Gap analysis if stored
  let skillGapRow = null;
  try {
    if (resolvedStudentId) {
      skillGapRow = await dbGet(
        'SELECT resume_match_skills, explainable_recommendation FROM skill_gap_analyses WHERE student_id = ? ORDER BY updated_at DESC LIMIT 1',
        [resolvedStudentId]
      );
    }
  } catch {
    // Ignore optional enrichment failure
  }

  const verifiedFromSkillGap = [];
  if (skillGapRow?.explainable_recommendation) {
    try {
      const rec = JSON.parse(skillGapRow.explainable_recommendation);
      if (Array.isArray(rec?.strongestSkills)) {
        verifiedFromSkillGap.push(...rec.strongestSkills);
      }
    } catch {}
  }

  const projectCorpus = projects
    .map((p) => [p.title, p.description, p.technology, p.domain].filter(Boolean).join(' '))
    .join(' ');

  const combinedCorpus = [
    explicitSkillNames.join(' '),
    verifiedFromSkillGap.join(' '),
    resumeText,
    projectCorpus,
  ].join(' ');

  const canonicalSkills = Array.from(new Set([
    ...extractSkillsFromText(combinedCorpus),
    ...explicitSkillNames.filter((s) => s.length <= 40),
  ]));

  return {
    studentId: resolvedStudentId,
    targetCareer: String(student?.target_career || '').trim(),
    branch: String(student?.branch || '').trim(),
    experienceLevel: String(student?.experience_level || 'BEGINNER').trim(),
    graduationYear: student?.graduation_year || null,
    canonicalSkills,
    rawSkillTerms: explicitSkillNames.map((s) => s.toLowerCase()),
    hasProfileEvidence: canonicalSkills.length > 0 || Boolean(resumeText.trim()) || projects.length > 0,
    projectCount: projects.length,
  };
}

function buildSkillSuggestions(skills = [], mode = 'internship') {
  const unique = [...new Set(skills)].slice(0, 3);
  return unique.map((skillName) => {
    const meta = SKILL_CATALOG.find((s) => s.name === skillName);
    if (mode === 'hackathon') {
      return {
        skill: skillName,
        title: meta ? `Practice ${meta.roadmapTopic} for rapid prototyping` : `Build with ${skillName}`,
        targetView: skillName.includes('System Design') || skillName.includes('LLMs') ? 'projects' : 'practice',
        actionLabel: skillName.includes('LLMs') ? 'Open Project Library' : 'Practice in Lab',
      };
    }
    return {
      skill: skillName,
      topic: meta?.roadmapTopic || skillName,
      targetView: 'learn',
      secondaryView: 'roadmap',
      actionLabel: `Study ${meta?.learnTarget || skillName}`,
    };
  });
}

function computeInternshipMatch(internship, profile) {
  const requiredSkills = parseJsonSafe(internship.skills_json, []);
  const titleAndDept = `${internship.title || ''} ${internship.department || ''}`.toLowerCase();
  const targetLower = (profile.targetCareer || '').toLowerCase();

  if (!profile.hasProfileEvidence) {
    return {
      score: null,
      scoreBasis: 'Profile evidence required',
      matchingSkills: [],
      missingSkills: requiredSkills,
      roleMatch: false,
      explanation: 'Add skills, projects, or resume details to your SkillBridge profile to compute an explainable match score.',
      roadmapSuggestions: buildSkillSuggestions(requiredSkills, 'internship'),
    };
  }

  const profileLowerSet = new Set([
    ...profile.canonicalSkills.map((s) => s.toLowerCase()),
    ...profile.rawSkillTerms,
  ]);

  const matchingSkills = [];
  const missingSkills = [];

  for (const skill of requiredSkills) {
    const lower = skill.toLowerCase();
    const matched =
      profileLowerSet.has(lower) ||
      profile.canonicalSkills.some((ps) => ps.toLowerCase().includes(lower) || lower.includes(ps.toLowerCase()));
    if (matched) matchingSkills.push(skill);
    else missingSkills.push(skill);
  }

  const targetTokens = targetLower
    .split(/[\s/&,]+/)
    .filter((t) => t.length >= 3 && !['engineer', 'developer', 'intern', 'internship'].includes(t));
  const roleMatch = Boolean(targetLower) && (
    titleAndDept.includes(targetLower) ||
    targetTokens.some((tok) => titleAndDept.includes(tok))
  );

  if (requiredSkills.length === 0) {
    const baseScore = roleMatch ? 65 : 30;
    return {
      score: baseScore,
      scoreBasis: roleMatch ? 'Role title alignment (no explicit tech tags in posting)' : 'Baseline (posting lists general responsibilities)',
      matchingSkills: [],
      missingSkills: [],
      roleMatch,
      explanation: roleMatch
        ? `Matches your target career "${profile.targetCareer}", though the employer posting did not list specific technical tags.`
        : 'This posting did not list specific technical skill tags; review the official listing directly.',
      roadmapSuggestions: [],
    };
  }

  const skillRatio = matchingSkills.length / requiredSkills.length;
  const skillPoints = Math.round(skillRatio * 80);
  const rolePoints = roleMatch ? 15 : 0;
  const projectPoints = profile.projectCount > 0 && matchingSkills.length > 0 ? 5 : 0;
  const score = Math.min(100, skillPoints + rolePoints + projectPoints);

  const explanationParts = [
    `${matchingSkills.length} of ${requiredSkills.length} extracted posting skills match your profile`,
  ];
  if (roleMatch) explanationParts.push(`aligns with your "${profile.targetCareer}" goal`);
  if (missingSkills.length > 0) explanationParts.push(`gap areas: ${missingSkills.slice(0, 3).join(', ')}`);

  return {
    score,
    scoreBasis: `Skill overlap (${matchingSkills.length}/${requiredSkills.length})${roleMatch ? ' + target role alignment' : ''}`,
    matchingSkills,
    missingSkills,
    roleMatch,
    explanation: explanationParts.join(' · '),
    roadmapSuggestions: buildSkillSuggestions(missingSkills.length ? missingSkills : requiredSkills, 'internship'),
  };
}

function computeHackathonMatch(hackathon, profile, options = {}) {
  const hackSkills = parseJsonSafe(hackathon.skills_json, []);
  const themes = parseJsonSafe(hackathon.themes_json, []);
  const eligibility = parseJsonSafe(hackathon.eligibility_json, []);
  const allTopics = Array.from(new Set([...hackSkills, ...themes]));
  const preferredLocation = String(options.preferredLocation || '').trim().toLowerCase();
  const format = String(hackathon.format || 'Unspecified');
  const isPhysicalEvent = format === 'In-Person' || format === 'Hybrid';
  const locText = `${hackathon.location || ''} ${hackathon.region_scope || ''}`.toLowerCase();
  const locationMatch = Boolean(preferredLocation) && isPhysicalEvent && locText.includes(preferredLocation);

  const eligibilityText = eligibility.join(' ').toLowerCase();
  const isStudentEligible =
    eligibility.length === 0 ||
    /student|undergraduate|postgraduate|engineering|beginner|all|open|university|college/.test(eligibilityText);

  if (!profile.hasProfileEvidence && !profile.targetCareer) {
    return {
      score: locationMatch ? 55 : null,
      scoreBasis: locationMatch ? `Matches preferred location (${options.preferredLocation})` : 'Profile evidence required',
      matchingSkills: [],
      missingSkills: hackSkills,
      eligibilityMatch: isStudentEligible,
      locationMatch,
      explanation: locationMatch
        ? `Takes place in "${hackathon.location}" matching your location preference. Add skills to refine match %.`
        : 'Add skills or a target career in SkillBridge to unlock personalized hackathon match scores.',
      prepResources: buildSkillSuggestions(hackSkills.length ? hackSkills : ['Git & Collaboration', 'REST APIs'], 'hackathon'),
    };
  }

  const profileLowerSet = new Set([
    ...profile.canonicalSkills.map((s) => s.toLowerCase()),
    ...profile.rawSkillTerms,
  ]);
  const targetTokens = (profile.targetCareer || '')
    .toLowerCase()
    .split(/[\s/&,]+/)
    .filter((t) => t.length >= 3);

  const matchingSkills = [];
  const missingSkills = [];

  for (const topic of allTopics) {
    const lower = topic.toLowerCase();
    const matched =
      profileLowerSet.has(lower) ||
      profile.canonicalSkills.some((ps) => ps.toLowerCase().includes(lower) || lower.includes(ps.toLowerCase())) ||
      targetTokens.some((tok) => lower.includes(tok));
    if (matched) matchingSkills.push(topic);
    else if (hackSkills.includes(topic)) missingSkills.push(topic);
  }

  let score;
  let scoreBasis;
  if (allTopics.length === 0) {
    score = (isStudentEligible ? 60 : 40) + (locationMatch ? 12 : 0);
    score = Math.min(100, score);
    scoreBasis = isStudentEligible ? 'Student eligibility fit (open-theme hackathon)' : 'General hackathon';
  } else {
    const overlap = Math.min(1, matchingSkills.length / Math.max(1, Math.min(4, allTopics.length)));
    const skillPoints = Math.round(overlap * 70);
    const eligPoints = isStudentEligible ? 15 : 0;
    const projectPoints = profile.projectCount > 0 ? 10 : 0;
    const locPoints = locationMatch && (format === 'In-Person' || format === 'Hybrid') ? 10 : 0;
    score = Math.min(100, skillPoints + eligPoints + projectPoints + locPoints);
    scoreBasis = `Topic/skill overlap (${matchingSkills.length}/${allTopics.length})${isStudentEligible ? ' + student eligibility' : ''}${locPoints ? ' + location match' : ''}`;
  }

  const explanationParts = [];
  if (matchingSkills.length) explanationParts.push(`Matches your strengths in ${matchingSkills.slice(0, 3).join(', ')}`);
  else explanationParts.push('Great opportunity to stretch into new hackathon themes');
  if (locationMatch) explanationParts.push(`Location match: ${hackathon.location}`);
  if (isStudentEligible && eligibility.length) explanationParts.push(`Eligible: ${eligibility.slice(0, 2).join(', ')}`);
  if (missingSkills.length) explanationParts.push(`Prep areas: ${missingSkills.slice(0, 2).join(', ')}`);

  return {
    score,
    scoreBasis,
    matchingSkills,
    missingSkills,
    eligibilityMatch: isStudentEligible,
    locationMatch,
    explanation: explanationParts.join(' · '),
    prepResources: buildSkillSuggestions(
      missingSkills.length ? missingSkills : (hackSkills.length ? hackSkills : ['Git & Collaboration', 'REST APIs']),
      'hackathon'
    ),
  };
}

module.exports = {
  dbGet,
  dbAll,
  dbRun,
  stripHtml,
  extractSkillsFromText,
  parseJsonSafe,
  loadStudentProfileSignals,
  computeInternshipMatch,
  computeHackathonMatch,
};
