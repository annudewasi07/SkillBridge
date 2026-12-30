/**
 * Curated Certification Recommendation Engine (Enhancement A)
 * - Strictly grounded in the curated 10-provider allowlist:
 *   NPTEL, Oracle, Microsoft Learn, AWS, Google, Infosys Springboard,
 *   Cisco Networking Academy, MongoDB University, freeCodeCamp, HackerRank
 * - Deterministic logic: role/gap scoring, duplicate/overlap removal,
 *   free/paid filtering, readiness threshold estimation, exam prep topics,
 *   official domain verification, and tracker state management.
 */

const { db, getRoadmapFromDb, getQuizAttemptsFromDb } = require('../db/database');
const { ROLE_SKILL_MAP, resolveCanonicalIds, skillsMatch } = require('./skillOntology');
const { getStudentAdaptiveRoadmapSignals } = require('./skillDnaService');
const { callValidatedJson, sanitizeUntrustedText } = require('./aiClient');

const VALID_TRACKER_STATUSES = ['recommended', 'registered', 'in_progress', 'completed', 'verified'];

// Verified official allowlist catalog covering all 10 required providers
const CERTIFICATION_CATALOG = [
  // NPTEL
  {
    id: 'nptel-programming-java',
    title: 'NPTEL — Programming in Java',
    provider: 'NPTEL',
    officialDomains: ['nptel.ac.in', 'onlinecourses.nptel.ac.in'],
    officialUrl: 'https://onlinecourses.nptel.ac.in/',
    ctaLabel: 'Explore NPTEL',
    shortDescription: 'Academic and technical OOP, concurrency, and Java standard library knowledge.',
    learningAreas: ['Programming', 'Java', 'Core CSE'],
    skillsCovered: ['Java', 'OOP', 'DSA'],
    roles: ['Software Engineer', 'Backend Developer', 'Full Stack Developer'],
    difficulty: 'Intermediate',
    estimatedHours: '12 Weeks',
    pricingTier: 'free',
    priceLabel: 'Free course audit (exam fee optional)',
    prerequisites: 'Basic programming logic',
    prepTopics: ['Java OOP & Inheritance', 'Exception Handling & Collections', 'Multithreading & I/O Streams']
  },
  {
    id: 'nptel-dsa-python',
    title: 'NPTEL — Programming, Data Structures & Algorithms using Python',
    provider: 'NPTEL',
    officialDomains: ['nptel.ac.in', 'onlinecourses.nptel.ac.in'],
    officialUrl: 'https://nptel.ac.in/courses',
    ctaLabel: 'Explore NPTEL',
    shortDescription: 'University-grade algorithms, recursion, trees, graphs, and Python foundations.',
    learningAreas: ['Programming', 'DSA', 'Python'],
    skillsCovered: ['Python', 'DSA', 'OOP'],
    roles: ['Software Engineer', 'Data Scientist', 'AI / Machine Learning Engineer', 'Backend Developer'],
    difficulty: 'Intermediate',
    estimatedHours: '8 Weeks',
    pricingTier: 'free',
    priceLabel: 'Free course audit (exam fee optional)',
    prerequisites: 'Basic Python syntax',
    prepTopics: ['Asymptotic Complexity', 'Trees, Heaps & Graphs', 'Dynamic Programming & Hashing']
  },
  {
    id: 'nptel-dbms',
    title: 'NPTEL — Data Base Management Systems',
    provider: 'NPTEL',
    officialDomains: ['nptel.ac.in', 'onlinecourses.nptel.ac.in'],
    officialUrl: 'https://nptel.ac.in/courses',
    ctaLabel: 'Explore NPTEL',
    shortDescription: 'Relational algebra, SQL normalization, indexing, and transaction concurrency.',
    learningAreas: ['DBMS', 'SQL', 'Core CSE'],
    skillsCovered: ['PostgreSQL & SQL', 'System Design'],
    roles: ['Backend Developer', 'Full Stack Developer', 'Data Analyst', 'Software Engineer'],
    difficulty: 'Intermediate',
    estimatedHours: '8 Weeks',
    pricingTier: 'free',
    priceLabel: 'Free course audit (exam fee optional)',
    prerequisites: 'Basic discrete mathematics',
    prepTopics: ['ER Modeling & Normalization (1NF–BCNF)', 'SQL Joins & Indexing (B+ Trees)', 'ACID Transactions & Locking']
  },

  // ORACLE
  {
    id: 'oracle-java-se',
    title: 'Oracle Certified Professional — Java SE Developer',
    provider: 'Oracle',
    officialDomains: ['oracle.com', 'mylearn.oracle.com', 'education.oracle.com'],
    officialUrl: 'https://mylearn.oracle.com/ou/home',
    ctaLabel: 'Explore Oracle University',
    shortDescription: 'Professional Java certification pathway covering JVM internals, streams, and modularity.',
    learningAreas: ['Java', 'Enterprise Backend'],
    skillsCovered: ['Java', 'OOP', 'RESTful APIs'],
    roles: ['Software Engineer', 'Backend Developer', 'Full Stack Developer'],
    difficulty: 'Advanced',
    estimatedHours: '40–60 Hours',
    pricingTier: 'paid',
    priceLabel: 'Paid official exam voucher',
    prerequisites: 'Strong core Java experience',
    prepTopics: ['Functional Interfaces & Streams API', 'Java Module System & Generics', 'Concurrency & JDBC Error Handling']
  },
  {
    id: 'oracle-sql-assoc',
    title: 'Oracle Database SQL Certified Associate',
    provider: 'Oracle',
    officialDomains: ['oracle.com', 'mylearn.oracle.com', 'education.oracle.com'],
    officialUrl: 'https://mylearn.oracle.com/ou/home',
    ctaLabel: 'Explore Oracle University',
    shortDescription: 'Enterprise SQL querying, DDL/DML integrity, analytical window functions, and schema modeling.',
    learningAreas: ['SQL', 'Database Technologies'],
    skillsCovered: ['PostgreSQL & SQL', 'Data Analysis & Viz'],
    roles: ['Backend Developer', 'Data Analyst', 'Data Scientist', 'Software Engineer'],
    difficulty: 'Intermediate',
    estimatedHours: '25–35 Hours',
    pricingTier: 'paid',
    priceLabel: 'Paid official exam voucher',
    prerequisites: 'Basic relational database familiarity',
    prepTopics: ['Complex Joins & Subqueries', 'DDL Constraints & Views', 'Window Functions & Query Tuning']
  },

  // HACKERRANK
  {
    id: 'hackerrank-java',
    title: 'HackerRank — Java Skills Certification',
    provider: 'HackerRank',
    officialDomains: ['hackerrank.com'],
    officialUrl: 'https://www.hackerrank.com/skills-verification',
    ctaLabel: 'Explore HackerRank',
    shortDescription: 'Timed hands-on programming skill assessment verifying Java problem solving.',
    learningAreas: ['Programming Skill Assessments'],
    skillsCovered: ['Java', 'OOP', 'DSA'],
    roles: ['Software Engineer', 'Backend Developer', 'Full Stack Developer'],
    difficulty: 'Beginner',
    estimatedHours: '90 Mins Assessment',
    pricingTier: 'free',
    priceLabel: 'Free skills verification',
    prerequisites: 'Core Java syntax',
    prepTopics: ['Java Classes & Interfaces', 'Collections & Exceptions', 'Timed Problem Solving']
  },
  {
    id: 'hackerrank-problem-solving',
    title: 'HackerRank — Problem Solving & Algorithms Certification',
    provider: 'HackerRank',
    officialDomains: ['hackerrank.com'],
    officialUrl: 'https://www.hackerrank.com/skills-verification',
    ctaLabel: 'Explore HackerRank',
    shortDescription: 'Verifies timed algorithmic coding mastery across data structures and complexity.',
    learningAreas: ['Programming Skill Assessments', 'DSA'],
    skillsCovered: ['DSA', 'Python', 'C / C++'],
    roles: ['Software Engineer', 'Backend Developer', 'Full Stack Developer', 'AI / Machine Learning Engineer'],
    difficulty: 'Intermediate',
    estimatedHours: '90 Mins Assessment',
    pricingTier: 'free',
    priceLabel: 'Free skills verification',
    prerequisites: 'Data structures basics',
    prepTopics: ['Time & Space Complexity', 'Arrays, Trees & Graph Traversal', 'Greedy & Dynamic Programming']
  },
  {
    id: 'hackerrank-react-sql',
    title: 'HackerRank — React & Frontend Verification',
    provider: 'HackerRank',
    officialDomains: ['hackerrank.com'],
    officialUrl: 'https://www.hackerrank.com/skills-verification',
    ctaLabel: 'Explore HackerRank',
    shortDescription: 'Practical component architecture, state, and event-handling assessment in React.',
    learningAreas: ['Programming Skill Assessments', 'Web'],
    skillsCovered: ['React.js', 'JavaScript', 'HTML5 & CSS3'],
    roles: ['Frontend Developer', 'Full Stack Developer'],
    difficulty: 'Intermediate',
    estimatedHours: '90 Mins Assessment',
    pricingTier: 'free',
    priceLabel: 'Free skills verification',
    prerequisites: 'React hooks & JavaScript ES6+',
    prepTopics: ['React Component State & Props', 'Hooks Lifecycle', 'DOM Event & List Rendering']
  },
  {
    id: 'hackerrank-sql',
    title: 'HackerRank — SQL Skills Certification',
    provider: 'HackerRank',
    officialDomains: ['hackerrank.com'],
    officialUrl: 'https://www.hackerrank.com/skills-verification',
    ctaLabel: 'Explore HackerRank',
    shortDescription: 'Verified query writing using joins, aggregations, and window queries under timed evaluation.',
    learningAreas: ['Programming Skill Assessments', 'SQL'],
    skillsCovered: ['PostgreSQL & SQL', 'Data Analysis & Viz'],
    roles: ['Data Analyst', 'Data Scientist', 'Backend Developer', 'Full Stack Developer'],
    difficulty: 'Beginner',
    estimatedHours: '60 Mins Assessment',
    pricingTier: 'free',
    priceLabel: 'Free skills verification',
    prerequisites: 'Basic SQL queries',
    prepTopics: ['INNER/LEFT Joins & Subqueries', 'GROUP BY & HAVING', 'Window Ranking Functions']
  },

  // MICROSOFT LEARN
  {
    id: 'mslearn-az900',
    title: 'Microsoft Certified: Azure Fundamentals (AZ-900)',
    provider: 'Microsoft Learn',
    officialDomains: ['learn.microsoft.com'],
    officialUrl: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-fundamentals/',
    ctaLabel: 'Explore Microsoft Learn',
    shortDescription: 'Foundational cloud architecture, Azure compute, networking, identity, and governance.',
    learningAreas: ['Azure', 'Cloud Computing'],
    skillsCovered: ['Cloud (AWS / Azure / GCP)', 'System Design', 'CI/CD Pipelines'],
    roles: ['DevOps / Cloud Engineer', 'Software Engineer', 'Backend Developer', 'Cybersecurity Engineer'],
    difficulty: 'Beginner',
    estimatedHours: '12–16 Hours',
    pricingTier: 'paid',
    priceLabel: 'Free learning path · Paid official exam',
    prerequisites: 'General IT awareness',
    prepTopics: ['IaaS vs PaaS vs SaaS', 'Azure Networking & Virtual Machines', 'IAM, RBAC & Cost Governance']
  },
  {
    id: 'mslearn-ai900',
    title: 'Microsoft Certified: Azure AI Fundamentals (AI-900)',
    provider: 'Microsoft Learn',
    officialDomains: ['learn.microsoft.com'],
    officialUrl: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-ai-fundamentals/',
    ctaLabel: 'Explore Microsoft Learn',
    shortDescription: 'Applied generative AI, computer vision, NLP workloads, and responsible AI architecture.',
    learningAreas: ['AI', 'Azure', 'Cloud Computing'],
    skillsCovered: ['Machine Learning / Deep Learning', 'Transformers & LLMs / RAG', 'Cloud (AWS / Azure / GCP)'],
    roles: ['AI / Machine Learning Engineer', 'Data Scientist', 'Full Stack Developer'],
    difficulty: 'Beginner',
    estimatedHours: '10–14 Hours',
    pricingTier: 'paid',
    priceLabel: 'Free learning path · Paid official exam',
    prerequisites: 'Basic software or data concepts',
    prepTopics: ['Supervised ML & Evaluation Metrics', 'NLP, Computer Vision & GenAI Concepts', 'Responsible AI Principles']
  },
  {
    id: 'mslearn-az204',
    title: 'Microsoft Certified: Azure Developer Associate (AZ-204)',
    provider: 'Microsoft Learn',
    officialDomains: ['learn.microsoft.com'],
    officialUrl: 'https://learn.microsoft.com/en-us/credentials/certifications/azure-developer/',
    ctaLabel: 'Explore Microsoft Learn',
    shortDescription: 'Building containerized APIs, serverless functions, cloud storage, and secure auth solutions.',
    learningAreas: ['Azure', 'Cloud Computing'],
    skillsCovered: ['Cloud (AWS / Azure / GCP)', 'Docker & Containers', 'RESTful APIs'],
    roles: ['Backend Developer', 'Full Stack Developer', 'DevOps / Cloud Engineer'],
    difficulty: 'Advanced',
    estimatedHours: '35–45 Hours',
    pricingTier: 'paid',
    priceLabel: 'Free learning path · Paid official exam',
    prerequisites: '1+ year API & cloud development basics',
    prepTopics: ['Azure Functions & Containers', 'Cosmos DB / Storage Security', 'API Management & Monitoring']
  },

  // AWS
  {
    id: 'aws-cloud-practitioner',
    title: 'AWS Certified Cloud Practitioner (CLF-C02)',
    provider: 'AWS',
    officialDomains: ['aws.amazon.com'],
    officialUrl: 'https://aws.amazon.com/certification/certified-cloud-practitioner/',
    ctaLabel: 'Explore AWS',
    shortDescription: 'Industry-recognized AWS cloud fundamentals, IAM security, EC2/S3/RDS core services.',
    learningAreas: ['Cloud Computing'],
    skillsCovered: ['Cloud (AWS / Azure / GCP)', 'Docker & Containers', 'Linux Systems'],
    roles: ['DevOps / Cloud Engineer', 'Full Stack Developer', 'Backend Developer', 'Software Engineer'],
    difficulty: 'Beginner',
    estimatedHours: '20–25 Hours',
    pricingTier: 'paid',
    priceLabel: 'Paid official exam voucher',
    prerequisites: 'Basic web or networking concepts',
    prepTopics: ['Shared Responsibility Security Model', 'Core Compute, Storage & VPC Networking', 'AWS Pricing & Serverless Basics']
  },
  {
    id: 'aws-developer-assoc',
    title: 'AWS Certified Developer — Associate (DVA-C02)',
    provider: 'AWS',
    officialDomains: ['aws.amazon.com'],
    officialUrl: 'https://aws.amazon.com/certification/certified-developer-associate/',
    ctaLabel: 'Explore AWS',
    shortDescription: 'Deploying serverless APIs, CI/CD pipelines, DynamoDB schemas, and container workloads on AWS.',
    learningAreas: ['Cloud Computing', 'CI/CD'],
    skillsCovered: ['Cloud (AWS / Azure / GCP)', 'CI/CD Pipelines', 'RESTful APIs', 'Docker & Containers'],
    roles: ['DevOps / Cloud Engineer', 'Backend Developer', 'Full Stack Developer'],
    difficulty: 'Intermediate',
    estimatedHours: '40 Hours',
    pricingTier: 'paid',
    priceLabel: 'Paid official exam voucher',
    prerequisites: 'Programming & AWS fundamentals',
    prepTopics: ['Lambda, API Gateway & DynamoDB', 'CodePipeline & CloudFormation', 'IAM Roles, KMS & CloudWatch Tracing']
  },

  // GOOGLE
  {
    id: 'google-data-analytics',
    title: 'Google Data Analytics Professional Certificate',
    provider: 'Google',
    officialDomains: ['grow.google', 'cloud.google.com'],
    officialUrl: 'https://grow.google/certificates/data-analytics/',
    ctaLabel: 'Explore Google',
    shortDescription: 'Applied spreadsheet modeling, SQL cleaning, R/Python exploration, and Tableau visualization.',
    learningAreas: ['Data Analytics'],
    skillsCovered: ['Data Analysis & Viz', 'PostgreSQL & SQL', 'Python'],
    roles: ['Data Analyst', 'Data Scientist'],
    difficulty: 'Beginner',
    estimatedHours: '60+ Hours',
    pricingTier: 'paid',
    priceLabel: 'Paid subscription / financial aid available',
    prerequisites: 'None',
    prepTopics: ['Data Cleaning & Integrity Checks', 'SQL Joins & Aggregations', 'Dashboard Storytelling']
  },
  {
    id: 'google-cloud-digital-leader',
    title: 'Google Cloud Digital Leader Certification',
    provider: 'Google',
    officialDomains: ['cloud.google.com', 'grow.google'],
    officialUrl: 'https://cloud.google.com/learn/certification/cloud-digital-leader',
    ctaLabel: 'Explore Google',
    shortDescription: 'Cloud modernization, BigQuery/AI data pipelines, cloud security, and scalable operations.',
    learningAreas: ['AI', 'Cloud', 'Data Analytics'],
    skillsCovered: ['Cloud (AWS / Azure / GCP)', 'Machine Learning / Deep Learning', 'System Design'],
    roles: ['AI / Machine Learning Engineer', 'Data Scientist', 'DevOps / Cloud Engineer', 'Software Engineer'],
    difficulty: 'Beginner',
    estimatedHours: '15–20 Hours',
    pricingTier: 'paid',
    priceLabel: 'Paid official exam voucher',
    prerequisites: 'General tech familiarity',
    prepTopics: ['GCP Compute & Storage Tiers', 'Vertex AI & BigQuery Data Pipelines', 'Zero-Trust Security & SRE Reliability']
  },

  // INFOSYS SPRINGBOARD (Portal URL uses dynamic SPA routing blocked to bot checks; mark null so unverified CTA is hidden safely)
  {
    id: 'infosys-springboard-prog',
    title: 'Infosys Springboard — Software Engineering & Programming Path',
    provider: 'Infosys Springboard',
    officialDomains: ['infyspringboard.onwingspan.com', 'infosys.com'],
    officialUrl: null,
    ctaLabel: 'Explore Infosys Springboard',
    shortDescription: 'Structured Java/Python programming, Git agile workflows, and job-ready engineering fundamentals.',
    learningAreas: ['Programming', 'Professional Skills'],
    skillsCovered: ['Python', 'Java', 'Git & GitHub', 'Testing & QA'],
    roles: ['Software Engineer', 'QA / Automation Engineer', 'Backend Developer', 'Full Stack Developer'],
    difficulty: 'Beginner',
    estimatedHours: '20–30 Hours',
    pricingTier: 'free',
    priceLabel: 'Free student platform',
    prerequisites: 'None',
    prepTopics: ['Programming Constructs & OOP', 'Agile SDLC & Git Collaboration', 'Unit Testing & Defect Triage']
  },

  // CISCO NETWORKING ACADEMY
  {
    id: 'cisco-cybersecurity',
    title: 'Cisco Networking Academy — Cybersecurity Pathway',
    provider: 'Cisco Networking Academy',
    officialDomains: ['netacad.com'],
    officialUrl: 'https://www.netacad.com/courses/cybersecurity',
    ctaLabel: 'Explore Cisco NetAcad',
    shortDescription: 'Hands-on threat analysis, OWASP defenses, cryptography, SIEM monitoring, and Linux hardening.',
    learningAreas: ['Cybersecurity', 'Networking'],
    skillsCovered: ['Cybersecurity', 'Linux Systems', 'Python'],
    roles: ['Cybersecurity Engineer', 'DevOps / Cloud Engineer', 'Backend Developer'],
    difficulty: 'Intermediate',
    estimatedHours: '30–40 Hours',
    pricingTier: 'free',
    priceLabel: 'Free self-paced academy tracks',
    prerequisites: 'Basic computer networks familiarity',
    prepTopics: ['TCP/IP Protocols & Firewalls', 'Vulnerability Assessment & OWASP', 'Endpoint Hardening & SIEM Alerts']
  },
  {
    id: 'cisco-networking',
    title: 'Cisco Networking Academy — Networking Essentials',
    provider: 'Cisco Networking Academy',
    officialDomains: ['netacad.com'],
    officialUrl: 'https://www.netacad.com/courses/networking',
    ctaLabel: 'Explore Cisco NetAcad',
    shortDescription: 'Routing, subnetting, DNS/HTTP protocol internals, and cloud-network troubleshooting.',
    learningAreas: ['Networking', 'Cybersecurity'],
    skillsCovered: ['Linux Systems', 'Cybersecurity', 'Cloud (AWS / Azure / GCP)'],
    roles: ['Cybersecurity Engineer', 'DevOps / Cloud Engineer', 'Software Engineer'],
    difficulty: 'Beginner',
    estimatedHours: '20 Hours',
    pricingTier: 'free',
    priceLabel: 'Free self-paced academy tracks',
    prerequisites: 'None',
    prepTopics: ['IPv4/IPv6 Subnetting', 'HTTP/TLS Handshakes & DNS', 'Packet Inspection & Troubleshooting']
  },

  // MONGODB UNIVERSITY
  {
    id: 'mongodb-associate-dev',
    title: 'MongoDB Certified Associate Developer',
    provider: 'MongoDB University',
    officialDomains: ['learn.mongodb.com', 'mongodb.com'],
    officialUrl: 'https://learn.mongodb.com/pages/certification-program',
    ctaLabel: 'Explore MongoDB University',
    shortDescription: 'Document schema design, aggregation pipelines, indexing performance, and Node.js/Python drivers.',
    learningAreas: ['NoSQL Databases'],
    skillsCovered: ['NoSQL / MongoDB', 'Node.js & Express', 'Python'],
    roles: ['Full Stack Developer', 'Backend Developer', 'Software Engineer'],
    difficulty: 'Intermediate',
    estimatedHours: '20–30 Hours',
    pricingTier: 'paid',
    priceLabel: 'Free learning labs · Paid certification exam',
    prerequisites: 'Basic JSON & API development',
    prepTopics: ['Document Embedding vs Referencing', 'Aggregation Framework Stages', 'Compound Indexes & Query Explain Plans']
  },

  // FREECODECAMP
  {
    id: 'freecodecamp-responsive-web',
    title: 'freeCodeCamp — JavaScript Algorithms & Full Stack Web Certifications',
    provider: 'freeCodeCamp',
    officialDomains: ['freecodecamp.org'],
    officialUrl: 'https://www.freecodecamp.org/learn',
    ctaLabel: 'Explore freeCodeCamp',
    shortDescription: 'Project-verified HTML/CSS, JavaScript ES6+, React frontend, and Node.js API certifications.',
    learningAreas: ['Web Development'],
    skillsCovered: ['HTML5 & CSS3', 'JavaScript', 'React.js', 'Node.js & Express', 'Testing & QA'],
    roles: ['Frontend Developer', 'Full Stack Developer', 'Backend Developer', 'QA / Automation Engineer'],
    difficulty: 'Beginner',
    estimatedHours: 'Project-based',
    pricingTier: 'free',
    priceLabel: '100% Free verified projects',
    prerequisites: 'None',
    prepTopics: ['Semantic HTML & Responsive Grid', 'Modern ES6+ & Async Promises', 'REST APIs with Node/Express + Testing']
  }
];

function isValidOfficialUrl(urlString, allowedDomains = []) {
  try {
    const parsed = new URL(String(urlString || ''));
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!allowedDomains.length) return true;
    return allowedDomains.some((d) => host === d || host.endsWith(`.${d}`));
  } catch {
    return false;
  }
}

function getStudentCertificationsFromDb(studentId) {
  return new Promise((resolve, reject) => {
    if (!studentId) return resolve([]);
    db.all('SELECT * FROM student_certifications WHERE student_id = ?', [studentId], (err, rows) => {
      if (err) return reject(err);
      resolve(rows || []);
    });
  });
}

function upsertStudentCertificationInDb(studentId, certId, { status, credentialUrl, verified, notes }) {
  return new Promise((resolve, reject) => {
    const nowIso = new Date().toISOString();
    db.run(
      `INSERT INTO student_certifications (student_id, cert_id, status, credential_url, verified, notes, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(student_id, cert_id) DO UPDATE SET
         status = excluded.status,
         credential_url = excluded.credential_url,
         verified = excluded.verified,
         notes = excluded.notes,
         updated_at = excluded.updated_at`,
      [studentId, certId, status, credentialUrl || null, verified ? 1 : 0, notes || null, nowIso],
      function (err) {
        if (err) return reject(err);
        resolve({ studentId, certId, status, credentialUrl: credentialUrl || null, verified: Boolean(verified), notes: notes || null, updatedAt: nowIso });
      }
    );
  });
}

function skillOverlapJaccard(skillsA = [], skillsB = []) {
  const idsA = new Set(skillsA.flatMap((s) => resolveCanonicalIds(s)));
  const idsB = new Set(skillsB.flatMap((s) => resolveCanonicalIds(s)));
  if (!idsA.size || !idsB.size) return 0;
  let inter = 0;
  for (const id of idsA) if (idsB.has(id)) inter += 1;
  const union = idsA.size + idsB.size - inter;
  return union > 0 ? inter / union : 0;
}

/**
 * Compute deterministic exam readiness for a certification using roadmap progress & topic-matched quizzes.
 */
function computeCertReadiness(cert, quizAttempts = [], roadmapCompletionPct = null) {
  const matchingQuizzes = quizAttempts.filter((q) =>
    cert.skillsCovered.some((sk) => skillsMatch(q.topic || '', sk))
  );

  if (matchingQuizzes.length === 0 && (roadmapCompletionPct === null || roadmapCompletionPct === 0)) {
    return {
      readinessStatus: 'insufficient_data',
      readinessLabel: 'Add quiz or roadmap progress to gauge readiness',
      assessmentScoreUsed: null
    };
  }

  const avgQuiz = matchingQuizzes.length > 0
    ? Math.round(matchingQuizzes.reduce((acc, q) => acc + (Number(q.score) || 0), 0) / matchingQuizzes.length)
    : null;

  const effectiveSignal = avgQuiz !== null && roadmapCompletionPct !== null
    ? Math.round(avgQuiz * 0.65 + roadmapCompletionPct * 0.35)
    : (avgQuiz ?? roadmapCompletionPct ?? 0);

  if (effectiveSignal >= 75 && (avgQuiz === null || avgQuiz >= 70)) {
    return {
      readinessStatus: 'ready',
      readinessLabel: `Ready to attempt (${avgQuiz !== null ? `${avgQuiz}% avg quiz score` : `${roadmapCompletionPct}% module progress`})`,
      assessmentScoreUsed: avgQuiz
    };
  }
  if (effectiveSignal >= 45) {
    return {
      readinessStatus: 'almost',
      readinessLabel: `Almost ready (${avgQuiz !== null ? `${avgQuiz}% avg quiz score` : `${roadmapCompletionPct}% roadmap progress`})`,
      assessmentScoreUsed: avgQuiz
    };
  }
  return {
    readinessStatus: 'not_yet',
    readinessLabel: 'Build foundational practice before booking exam',
    assessmentScoreUsed: avgQuiz
  };
}

/**
 * Recommend 2-3 (or filtered) curated certifications cleanly tailored to target role,
 * Skill DNA gaps, and optional completed module title.
 */
async function getCertificationRecommendations({
  studentId,
  targetRole = 'Full Stack Developer',
  moduleTitle = '',
  priceFilter = 'all', // 'all' | 'free' | 'paid'
  limit = 3,
  includeAiBlurbs = false
}) {
  const safeRole = sanitizeUntrustedText(targetRole || 'Full Stack Developer', 100) || 'Full Stack Developer';
  const safeModule = sanitizeUntrustedText(moduleTitle || '', 120);
  const normalizedPriceFilter = ['all', 'free', 'paid'].includes(String(priceFilter).toLowerCase())
    ? String(priceFilter).toLowerCase()
    : 'all';

  const [adaptiveSignals, quizAttempts, roadmap, trackedRows] = await Promise.all([
    studentId ? getStudentAdaptiveRoadmapSignals(studentId, safeRole).catch(() => ({ verifiedSkills: [], gapSkills: [] })) : Promise.resolve({ verifiedSkills: [], gapSkills: [] }),
    studentId ? getQuizAttemptsFromDb(studentId).catch(() => []) : Promise.resolve([]),
    studentId ? getRoadmapFromDb(studentId, safeRole).catch(() => null) : Promise.resolve(null),
    studentId ? getStudentCertificationsFromDb(studentId).catch(() => []) : Promise.resolve([])
  ]);

  const trackerMap = new Map(trackedRows.map((r) => [r.cert_id, r]));
  const roleRequiredSkills = ROLE_SKILL_MAP[safeRole] || ROLE_SKILL_MAP['Full Stack Developer'];
  const gapSkillNames = Array.isArray(adaptiveSignals?.gapSkills) ? adaptiveSignals.gapSkills.map((g) => g.skill) : [];

  let roadmapCompletionPct = null;
  if (roadmap && Array.isArray(roadmap.stages) && roadmap.stages.length > 0) {
    let total = 0;
    let done = 0;
    roadmap.stages.forEach((st) => {
      (st.subtopics || []).forEach((sub) => {
        total += 1;
        if (sub.completed) done += 1;
      });
    });
    if (total > 0) roadmapCompletionPct = Math.round((done / total) * 100);
  }

  // Filter out completed/verified certs and apply free/paid filter
  const candidates = CERTIFICATION_CATALOG.filter((cert) => {
    const tracked = trackerMap.get(cert.id);
    if (tracked && (tracked.status === 'completed' || tracked.status === 'verified')) {
      return false;
    }
    if (normalizedPriceFilter === 'free' && cert.pricingTier !== 'free') return false;
    if (normalizedPriceFilter === 'paid' && cert.pricingTier !== 'paid') return false;
    return true;
  });

  // Deterministic career relevance scoring
  const safeRoleLower = safeRole.toLowerCase();
  const roleTokens = safeRoleLower.split(/[\s/&,]+/).filter((t) => t.length >= 3 && !['developer', 'engineer', 'senior', 'junior'].includes(t));
  const moduleTokens = safeModule.toLowerCase().split(/[\s/&,—-]+/).filter((t) => t.length >= 3 && !['programming', 'introduction', 'fundamentals', 'module', 'and', 'for', 'with'].includes(t));

  const scored = candidates.map((cert) => {
    const roleMatch = cert.roles.some((r) => {
      const rl = r.toLowerCase();
      return rl === safeRoleLower || (roleTokens.length > 0 && roleTokens.some((tok) => rl.includes(tok)));
    });
    const roleSkillHits = roleRequiredSkills.filter((req) =>
      cert.skillsCovered.some((cs) => skillsMatch(cs, req))
    );
    const gapHits = gapSkillNames.filter((gap) =>
      cert.skillsCovered.some((cs) => skillsMatch(cs, gap))
    );
    const moduleHits = safeModule
      ? cert.skillsCovered.filter((cs) => skillsMatch(safeModule, cs) || skillsMatch(cs, safeModule))
      : [];
    const moduleTokenTitleHit = Boolean(
      safeModule &&
        (cert.title.toLowerCase().includes(safeModule.toLowerCase()) ||
          moduleTokens.some((tok) => {
            const boundaryRx = new RegExp(`\\b${tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
            return (
              cert.skillsCovered.some((cs) => skillsMatch(tok, cs) || boundaryRx.test(cs)) ||
              boundaryRx.test(cert.title)
            );
          }))
    );
    const moduleAreaHit = Boolean(
      safeModule &&
        cert.learningAreas.some((a) => safeModule.toLowerCase().includes(a.toLowerCase()))
    );
    const exactModuleMatch = moduleHits.length > 0 || moduleTokenTitleHit;
    const anyModuleMatch = exactModuleMatch || moduleAreaHit;
    const linkVerified = isValidOfficialUrl(cert.officialUrl, cert.officialDomains);

    let score = 20;
    score += roleMatch ? 26 : 8;
    score += Math.min(22, roleSkillHits.length * 10);
    score += Math.min(18, gapHits.length * 9);
    if (exactModuleMatch) score += 26;
    else if (moduleAreaHit) score += 10;
    score = Math.min(99, Math.max(18, Math.round(score)));

    const isRelevantToGoal = roleMatch || roleSkillHits.length > 0;
    const relevanceCue = exactModuleMatch
      ? `Builds directly on ${safeModule} and strengthens your ${safeRole} path.`
      : gapHits.length > 0
      ? `Closes priority gap in ${gapHits.slice(0, 2).join(', ')} for ${safeRole}.`
      : isRelevantToGoal
      ? 'Relevant to your career goal.'
      : 'Broadens foundational technical credentials.';

    const readiness = computeCertReadiness(cert, quizAttempts, roadmapCompletionPct);
    const tracked = trackerMap.get(cert.id);

    return {
      id: cert.id,
      title: cert.title,
      provider: cert.provider,
      officialUrl: linkVerified ? cert.officialUrl : null,
      linkVerified,
      ctaLabel: cert.ctaLabel || `Explore ${cert.provider}`,
      shortDescription: cert.shortDescription,
      skillsCovered: cert.skillsCovered,
      whyRecommended: relevanceCue,
      isRelevantToGoal,
      difficulty: cert.difficulty,
      estimatedDuration: cert.estimatedHours,
      pricingTier: cert.pricingTier,
      priceLabel: cert.priceLabel || 'Price unavailable',
      prerequisites: cert.prerequisites,
      careerRelevanceScore: score,
      readinessStatus: readiness.readinessStatus,
      readinessLabel: readiness.readinessLabel,
      assessmentScoreUsed: readiness.assessmentScoreUsed,
      prepTopics: cert.prepTopics,
      tracker: {
        status: tracked?.status || 'recommended',
        credentialUrl: tracked?.credential_url || null,
        verified: Boolean(tracked?.verified),
        notes: tracked?.notes || ''
      },
      _scoreRaw: score,
      _exactModuleMatch: exactModuleMatch,
      _moduleHit: anyModuleMatch
    };
  });

  scored.sort((a, b) => {
    if (a._exactModuleMatch !== b._exactModuleMatch) return a._exactModuleMatch ? -1 : 1;
    if (b._scoreRaw !== a._scoreRaw) return b._scoreRaw - a._scoreRaw;
    if (a.linkVerified !== b.linkVerified) return a.linkVerified ? -1 : 1;
    if (a._moduleHit !== b._moduleHit) return a._moduleHit ? -1 : 1;
    return a.id.localeCompare(b.id);
  });

  // Duplicate / near-duplicate filtering: ensure diverse providers & non-redundant skill overlap in top picks
  const selected = [];
  const usedProviders = new Set();
  for (const item of scored) {
    if (selected.length >= limit) break;
    const nearDuplicate = selected.some((existing) => {
      const jaccard = skillOverlapJaccard(existing.skillsCovered, item.skillsCovered);
      const sameProviderSameFocus = existing.provider === item.provider && jaccard >= 0.5;
      const nearlyIdenticalSkills = jaccard >= 0.8 && usedProviders.has(item.provider);
      return sameProviderSameFocus || nearlyIdenticalSkills;
    });
    if (nearDuplicate) continue;
    selected.push(item);
    usedProviders.add(item.provider);
  }

  // Fallback fill only if strict dedupe left < min(2, scored.length)
  if (selected.length < Math.min(2, limit) && scored.length > selected.length) {
    for (const item of scored) {
      if (selected.length >= limit) break;
      if (!selected.some((s) => s.id === item.id)) selected.push(item);
    }
  }

  // Optional AI explanation phrasing (grounded ONLY in selected metadata; scores untouched)
  if (includeAiBlurbs && selected.length > 0) {
    const promptPayload = selected.map((s) => ({
      id: s.id,
      title: s.title,
      provider: s.provider,
      skillsCovered: s.skillsCovered
    }));
    const aiResp = await callValidatedJson({
      prompt: `Write short 1-sentence "whyRecommended" rationales (<= 110 chars each) for these verified certifications for a student targeting ${JSON.stringify(safeRole)}${safeModule ? ` who just completed "${safeModule}"` : ''}. Mention ONLY facts in the provided metadata. Return raw JSON: {"notes":{"cert-id":"short rationale"}}.\nCatalog items: ${JSON.stringify(promptPayload)}`,
      expectType: 'object',
      operationName: 'cert-why-notes',
      timeoutMs: 8000,
      validate: (obj) => (obj && obj.notes && typeof obj.notes === 'object' ? { valid: true, value: obj.notes } : { valid: false }),
      fallback: null
    });
    if (aiResp.ok && aiResp.data) {
      for (const item of selected) {
        const aiNote = aiResp.data[item.id];
        if (typeof aiNote === 'string' && aiNote.trim().length > 12) {
          item.whyRecommended = sanitizeUntrustedText(aiNote, 130);
        }
      }
    }
  }

  const sanitizedItems = selected.map(({ _scoreRaw, _exactModuleMatch, _moduleHit, ...rest }) => rest);

  return {
    items: sanitizedItems,
    totalMatchingCatalog: scored.length,
    targetRole: safeRole,
    moduleContext: safeModule || null,
    priceFilter: normalizedPriceFilter
  };
}

/**
 * Validate and persist student certification tracker updates.
 * Verified badge requires a valid HTTPS URL matching one of the official provider domains.
 */
async function updateCertificationTracker(studentId, certId, { status, credentialUrl, notes }) {
  const catalogCert = CERTIFICATION_CATALOG.find((c) => c.id === certId);
  if (!catalogCert) {
    return { ok: false, httpStatus: 404, error: 'Certification not found in curated provider catalog.' };
  }
  const cleanStatus = String(status || 'recommended').toLowerCase();
  if (!VALID_TRACKER_STATUSES.includes(cleanStatus)) {
    return { ok: false, httpStatus: 400, error: `Status must be one of: ${VALID_TRACKER_STATUSES.join(', ')}.` };
  }

  const cleanUrl = credentialUrl ? String(credentialUrl).trim().slice(0, 400) : '';
  let verified = false;
  if (cleanUrl) {
    verified = isValidOfficialUrl(cleanUrl, catalogCert.officialDomains);
  }

  if (cleanStatus === 'verified' && !verified) {
    return {
      ok: false,
      httpStatus: 400,
      error: `To mark "${catalogCert.title}" as Verified, provide a valid https:// credential URL from ${catalogCert.officialDomains.join(' or ')}.`
    };
  }

  const saved = await upsertStudentCertificationInDb(studentId, certId, {
    status: cleanStatus,
    credentialUrl: cleanUrl || null,
    verified,
    notes: notes ? sanitizeUntrustedText(notes, 300) : null
  });

  return { ok: true, tracker: saved };
}

module.exports = {
  CERTIFICATION_CATALOG,
  VALID_TRACKER_STATUSES,
  isValidOfficialUrl,
  skillOverlapJaccard,
  computeCertReadiness,
  getCertificationRecommendations,
  updateCertificationTracker,
  getStudentCertificationsFromDb
};
