/**
 * Canonical Skill Ontology & Role/Company Competency Standards
 * Ensures consistent, boundary-safe skill normalization across Skill DNA,
 * Skill Gap Engine, Adaptive Roadmap, Opportunity Forge, ATS Resume, and Opportunity Finders.
 */

const SKILL_ONTOLOGY = [
  { id: 'javascript', label: 'JavaScript', aliases: ['javascript', 'es6', 'es6+', 'ecmascript', 'js'], category: 'Frontend', roadmapTopic: 'JavaScript' },
  { id: 'typescript', label: 'TypeScript', aliases: ['typescript', 'ts'], category: 'Frontend', roadmapTopic: 'TypeScript' },
  { id: 'html_css', label: 'HTML5 & CSS3', aliases: ['html5 & css3', 'html/css', 'html5', 'html', 'css3', 'css', 'tailwind css', 'tailwind', 'responsive design'], category: 'Frontend', roadmapTopic: 'HTML & CSS' },
  { id: 'react', label: 'React.js', aliases: ['react.js', 'reactjs', 'react 18', 'react', 'next.js', 'nextjs', 'state management', 'redux'], category: 'Frontend', roadmapTopic: 'React' },
  { id: 'nodejs', label: 'Node.js & Express', aliases: ['node.js & express', 'node.js', 'nodejs', 'express.js', 'express'], category: 'Backend', roadmapTopic: 'Node.js' },
  { id: 'python', label: 'Python', aliases: ['python', 'python scripting', 'django', 'fastapi', 'flask', 'javascript / python', 'javascript/python'], category: 'Language', roadmapTopic: 'Python' },
  { id: 'java', label: 'Java', aliases: ['java', 'spring boot', 'spring'], category: 'Language', roadmapTopic: 'Java' },
  { id: 'cpp', label: 'C / C++', aliases: ['c++', 'cpp', 'c/c++'], category: 'Language', roadmapTopic: 'C++' },
  { id: 'c_sharp', label: 'C#', aliases: ['c#', 'csharp', '.net'], category: 'Language', roadmapTopic: 'C#' },
  { id: 'go', label: 'Go', aliases: ['golang', 'go language', 'go programming'], category: 'Language', roadmapTopic: 'Go' },
  { id: 'sql', label: 'PostgreSQL & SQL', aliases: ['postgresql & sql', 'sql & dbms', 'postgresql', 'postgres', 'mysql', 'sqlite', 'sql', 'database schemas', 'databases', 'dbms'], category: 'Database', roadmapTopic: 'SQL' },
  { id: 'nosql', label: 'NoSQL / MongoDB', aliases: ['mongodb', 'nosql', 'redis', 'dynamodb'], category: 'Database', roadmapTopic: 'MongoDB' },
  { id: 'rest_api', label: 'RESTful APIs', aliases: ['restful apis', 'rest api', 'rest apis', 'restful', 'graphql', 'api design', 'microservices'], category: 'Backend', roadmapTopic: 'REST APIs' },
  { id: 'dsa', label: 'DSA', aliases: ['dsa', 'data structures', 'data structures & algorithms', 'algorithms', 'problem solving', 'leetcode'], category: 'Core CS', roadmapTopic: 'Data Structures & Algorithms' },
  { id: 'oop', label: 'OOP', aliases: ['oop', 'object oriented programming', 'object-oriented'], category: 'Core CS', roadmapTopic: 'OOP' },
  { id: 'system_design', label: 'System Design', aliases: ['system design', 'system design & caching', 'distributed systems', 'scalability', 'caching', 'architecture', 'core cs'], category: 'Architecture', roadmapTopic: 'System Design' },
  { id: 'git', label: 'Git & GitHub', aliases: ['git & github', 'git', 'github', 'version control', 'ci/cd workflows'], category: 'Tools', roadmapTopic: 'Git & GitHub' },
  { id: 'docker', label: 'Docker & Containers', aliases: ['docker', 'docker containers', 'docker & microservices', 'containers', 'kubernetes', 'kubernetes orchestration', 'k8s'], category: 'DevOps', roadmapTopic: 'Docker' },
  { id: 'cicd', label: 'CI/CD Pipelines', aliases: ['ci/cd pipelines', 'ci/cd', 'cicd', 'github actions', 'jenkins', 'terraform'], category: 'DevOps', roadmapTopic: 'CI/CD' },
  { id: 'cloud', label: 'Cloud (AWS / Azure / GCP)', aliases: ['aws cloud', 'aws', 'amazon web services', 'azure / cloud', 'cloud / aws', 'azure', 'gcp', 'google cloud', 'cloud'], category: 'Cloud', roadmapTopic: 'Cloud Computing' },
  { id: 'linux', label: 'Linux Systems', aliases: ['linux systems', 'linux hardening', 'linux', 'bash', 'shell scripting'], category: 'Systems', roadmapTopic: 'Linux' },
  { id: 'testing', label: 'Testing & QA', aliases: ['jest & integration testing', 'selenium & playwright', 'api testing', 'jest', 'vitest', 'selenium', 'playwright', 'cypress', 'unit testing', 'testing'], category: 'Quality', roadmapTopic: 'Testing' },
  { id: 'data_analytics', label: 'Data Analysis & Viz', aliases: ['pandas & numpy', 'pandas', 'numpy', 'data visualization', 'tableau & powerbi', 'tableau', 'power bi', 'statistics', 'statistics & probability', 'excel', 'data viz'], category: 'Data', roadmapTopic: 'Data Analytics' },
  { id: 'ml_ai', label: 'Machine Learning / Deep Learning', aliases: ['machine learning', 'scikit-learn', 'pytorch & tensorflow', 'pytorch', 'tensorflow', 'deep learning', 'nlp'], category: 'AI/ML', roadmapTopic: 'Machine Learning' },
  { id: 'llm_genai', label: 'Transformers & LLMs / RAG', aliases: ['transformers & llms', 'transformers', 'rag architecture', 'rag', 'vector databases', 'vector dbs', 'llm', 'llms', 'generative ai', 'langchain'], category: 'AI/ML', roadmapTopic: 'LLMs & GenAI' },
  { id: 'security', label: 'Cybersecurity', aliases: ['network security', 'ethical hacking & pentesting', 'owasp security', 'owasp top 10', 'owasp', 'cryptography', 'siem tools', 'siem', 'security', 'authentication', 'jwt'], category: 'Security', roadmapTopic: 'Cybersecurity' },
  { id: 'uiux', label: 'UI/UX Design', aliases: ['ui/ux', 'figma', 'accessibility', 'wcag', 'design systems'], category: 'Design', roadmapTopic: 'UI/UX' }
];

const COMPANY_WEIGHTS = {
  Amazon: { 'System Design': 2.3, DSA: 1.9, React: 0.8, Java: 1.7, SQL: 1.4, Git: 1.2 },
  Google: { DSA: 2.5, 'System Design': 2.1, Python: 1.8, 'C++': 1.7, React: 0.9, Git: 1.3 },
  Microsoft: { 'C#': 2.2, 'System Design': 2.0, DSA: 1.8, 'Azure / Cloud': 1.6, TypeScript: 1.5, React: 1.2 },
  Adobe: { 'C++': 2.4, JavaScript: 1.9, DSA: 2.0, 'System Design': 1.7, 'UI/UX': 1.5 },
  TCS: { Java: 1.8, SQL: 1.9, Python: 1.5, 'Web Basics': 1.6, Git: 1.2 },
  Infosys: { Java: 1.7, SQL: 1.8, Python: 1.6, DSA: 1.5, Git: 1.3 },
  Accenture: { Java: 1.8, 'Cloud / AWS': 1.9, SQL: 1.7, React: 1.4, Git: 1.3 }
};

const ROLE_SKILL_MAP = {
  'Software Engineer': ['DSA', 'System Design', 'OOP', 'Git & GitHub', 'SQL', 'Problem Solving'],
  'Frontend Developer': ['JavaScript', 'HTML5 & CSS3', 'React 18', 'TypeScript', 'State Management', 'Tailwind CSS', 'Git & GitHub'],
  'Backend Developer': ['Node.js & Express', 'PostgreSQL & SQL', 'System Design & Caching', 'RESTful APIs', 'Docker & Microservices', 'Git & GitHub'],
  'Full Stack Developer': ['React.js', 'Node.js & Express', 'PostgreSQL & SQL', 'TypeScript', 'HTML5 & CSS3', 'System Design', 'Git & GitHub'],
  'Data Analyst': ['Python', 'SQL & DBMS', 'Pandas & NumPy', 'Data Visualization', 'Tableau & PowerBI', 'Statistics'],
  'Data Scientist': ['Python', 'SQL', 'Pandas & NumPy', 'Scikit-Learn', 'Machine Learning', 'Statistics & Probability', 'Deep Learning'],
  'AI / Machine Learning Engineer': ['Python', 'PyTorch & TensorFlow', 'FastAPI', 'Transformers & LLMs', 'RAG Architecture', 'Vector Databases', 'Docker'],
  'DevOps / Cloud Engineer': ['Linux Systems', 'Docker Containers', 'Kubernetes Orchestration', 'CI/CD Pipelines', 'AWS Cloud', 'Terraform', 'Git & GitHub'],
  'QA / Automation Engineer': ['Selenium & Playwright', 'Jest & Integration Testing', 'API Testing', 'JavaScript / Python', 'CI/CD Workflows', 'Git'],
  'Cybersecurity Engineer': ['Network Security', 'Linux Hardening', 'Ethical Hacking & PenTesting', 'OWASP Security', 'Python Scripting', 'Cryptography', 'SIEM Tools']
};

function escapeRegex(value) {
  return String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function boundaryMatch(text, alias) {
  if (!text || !alias) return false;
  const source = String(text);
  const cleanAlias = String(alias).trim();
  if (!cleanAlias) return false;

  // Special guard: standalone "C" or "C++" or "C#"
  if (cleanAlias.toLowerCase() === 'c') {
    return /(?:^|[^a-z0-9+#])c(?=$|[^a-z0-9+#])/i.test(source);
  }
  if (cleanAlias.toLowerCase() === 'c++') {
    return /(?:^|[^a-z0-9])c\+\+(?=$|[^a-z0-9])/i.test(source);
  }
  if (cleanAlias.toLowerCase() === 'c#') {
    return /(?:^|[^a-z0-9])c#(?=$|[^a-z0-9])/i.test(source);
  }

  const escaped = escapeRegex(cleanAlias);
  const prefix = /^[a-z0-9]/i.test(cleanAlias) ? '(?:^|[^a-z0-9_])' : '';
  const suffix = /[a-z0-9]$/i.test(cleanAlias) ? '(?:$|[^a-z0-9+#_])' : '';
  return new RegExp(`${prefix}${escaped}${suffix}`, 'i').test(source);
}

/**
 * Resolve an arbitrary skill or topic string into canonical skill ontology entry IDs.
 * Note: compound strings like "Node.js & Express" resolve deterministically without partial false positives
 * (e.g., "Java" will NOT match "JavaScript"; "C" will NOT match "CSS").
 */
function resolveCanonicalIds(rawText) {
  const input = String(rawText || '').trim();
  if (!input) return [];

  const matchedIds = new Set();
  for (const entry of SKILL_ONTOLOGY) {
    if (boundaryMatch(input, entry.label) || entry.aliases.some((alias) => boundaryMatch(input, alias))) {
      matchedIds.add(entry.id);
    }
  }
  return Array.from(matchedIds);
}

function getOntologyEntryById(id) {
  return SKILL_ONTOLOGY.find((item) => item.id === id) || null;
}

/**
 * Extract canonical skill entries present in free-form text (resume, project description, repo topics).
 */
function extractCanonicalSkillsFromText(text) {
  const ids = resolveCanonicalIds(text);
  return ids.map((id) => getOntologyEntryById(id)).filter(Boolean);
}

/**
 * Match a candidate skill/topic string against a target required skill string accurately.
 * Uses canonical ontology first, and falls back to exact boundary token matching only for non-catalog skills.
 */
function skillsMatch(candidateText, targetSkill) {
  if (!candidateText || !targetSkill) return false;
  const candidateIds = resolveCanonicalIds(candidateText);
  const targetIds = resolveCanonicalIds(targetSkill);

  if (candidateIds.length > 0 && targetIds.length > 0) {
    return targetIds.some((id) => candidateIds.includes(id));
  }

  // Fallback for bespoke/custom role skills not yet in SKILL_ONTOLOGY (still boundary-safe)
  const cleanCandidate = String(candidateText).trim();
  const cleanTarget = String(targetSkill).trim();
  if (cleanCandidate.length < 2 || cleanTarget.length < 2) return false;
  return boundaryMatch(cleanCandidate, cleanTarget) || boundaryMatch(cleanTarget, cleanCandidate);
}

module.exports = {
  SKILL_ONTOLOGY,
  COMPANY_WEIGHTS,
  ROLE_SKILL_MAP,
  boundaryMatch,
  resolveCanonicalIds,
  getOntologyEntryById,
  extractCanonicalSkillsFromText,
  skillsMatch
};
