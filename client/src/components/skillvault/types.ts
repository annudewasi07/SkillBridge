export type EvidenceCategory =
  | 'Certifications'
  | 'Projects'
  | 'Achievements'
  | 'Experience'
  | 'Assessments'
  | 'Interviews'
  | 'Skills'
  | 'Coding Profiles'
  | 'Academic'
  | 'Workshops'
  | 'Publications'
  | 'Recommendations'
  | 'Portfolio Evidence';

export type EvidenceState =
  | 'Claimed'
  | 'Practiced'
  | 'Demonstrated'
  | 'Assessed'
  | 'Verified'
  | 'Interview-Proven';

export type DocumentStatus =
  | 'Verified'
  | 'Pending Verification'
  | 'Self-Added'
  | 'Expired'
  | 'Needs Review';

export interface LinkedProjectRef {
  projectId: string;
  title: string;
  level: string;
  description: string;
  skills: string[];
  techStack: string[];
  milestones: string[];
  githubTree?: string;
  role?: string;
  githubUrl?: string;
  liveDemoUrl?: string;
  documentation?: string;
}

export interface SkillEvidenceItem {
  id: string;
  category: EvidenceCategory;
  title: string;
  description: string;
  skills: string[];
  evidenceState: EvidenceState;
  documentStatus: DocumentStatus;
  createdAt: string;
  updatedAt: string;
  /** Linked Project Library project (reference only — never duplicates) */
  linkedProject?: LinkedProjectRef;
  /** Certificate / document metadata */
  issuer?: string;
  issuedDate?: string;
  expiryDate?: string;
  credentialId?: string;
  verificationUrl?: string;
  fileName?: string;
  /** AI-generated summaries (never invent facts) */
  aiSummary?: string;
  resumeBullets?: string[];
  interviewQuestions?: string[];
  demonstratedSkills?: string[];
  careerRelevance?: string;
  /** For skills category: supporting evidence IDs */
  supportingEvidenceIds?: string[];
  /** Optional tags */
  tags?: string[];
  organization?: string;
  role?: string;
  metrics?: string[];
}

export interface CareerEvidenceProfile {
  id: string;
  name: string;
  selectedEvidenceIds: string[];
  targetRole?: string;
  createdAt: string;
  updatedAt: string;
}

export const EVIDENCE_CATEGORIES: EvidenceCategory[] = [
  'Certifications',
  'Projects',
  'Achievements',
  'Experience',
  'Assessments',
  'Interviews',
  'Skills',
  'Coding Profiles',
  'Academic',
  'Workshops',
  'Publications',
  'Recommendations',
  'Portfolio Evidence',
];

export const EVIDENCE_STATES: EvidenceState[] = [
  'Claimed',
  'Practiced',
  'Demonstrated',
  'Assessed',
  'Verified',
  'Interview-Proven',
];

export const DOCUMENT_STATUSES: DocumentStatus[] = [
  'Self-Added',
  'Pending Verification',
  'Verified',
  'Expired',
  'Needs Review',
];

export const STORAGE_KEY = 'pathfinder_skill_vault';
export const PROFILES_STORAGE_KEY = 'pathfinder_skill_vault_profiles';
export const TAB_STORAGE_KEY = 'pathfinder_projects_tab';

/* ============================================================
 * Per-category form schema — each category asks only for the
 * few details that actually make sense for it (5-7 max).
 * ============================================================ */

export type EvidenceFieldKey =
  | 'role'
  | 'organization'
  | 'issuer'
  | 'credentialId'
  | 'issuedDate'
  | 'expiryDate'
  | 'verificationUrl';

export interface EvidenceFieldDef {
  key: EvidenceFieldKey;
  label: string;
  placeholder?: string;
  type?: 'text' | 'date' | 'url';
}

export interface CategoryFormSchema {
  titleLabel: string;
  titlePlaceholder: string;
  descLabel: string;
  descPlaceholder: string;
  skillsLabel: string;
  skillsPlaceholder: string;
  /** Extra fields unique to this category (kept to 2-4 so total stays 5-7) */
  fields: EvidenceFieldDef[];
  /** Whether linking a Project Library item is offered */
  allowProjectLink?: boolean;
}

export const CATEGORY_FORM_SCHEMA: Record<EvidenceCategory, CategoryFormSchema> = {
  Certifications: {
    titleLabel: 'Certification name *',
    titlePlaceholder: 'e.g. AWS Certified Cloud Practitioner',
    descLabel: 'What it covered',
    descPlaceholder: 'Topics or scope of the certification',
    skillsLabel: 'Skills certified (comma-separated)',
    skillsPlaceholder: 'Cloud, Networking, IAM',
    fields: [
      { key: 'issuer', label: 'Issuing body', placeholder: 'e.g. Amazon Web Services' },
      { key: 'credentialId', label: 'Credential ID', placeholder: 'Certificate / licence number' },
      { key: 'issuedDate', label: 'Issued on', type: 'date' },
      { key: 'expiryDate', label: 'Valid until', type: 'date' },
    ],
  },
  Projects: {
    titleLabel: 'Project name *',
    titlePlaceholder: 'e.g. Campus placement tracker',
    descLabel: 'What you built',
    descPlaceholder: 'Problem it solves and what you shipped',
    skillsLabel: 'Tech / skills used (comma-separated)',
    skillsPlaceholder: 'React, Node.js, PostgreSQL',
    fields: [
      { key: 'role', label: 'Your role', placeholder: 'e.g. Full-stack developer' },
      { key: 'issuedDate', label: 'Completed on', type: 'date' },
      { key: 'verificationUrl', label: 'Repo or live demo link', placeholder: 'https://github.com/…', type: 'url' },
    ],
    allowProjectLink: true,
  },
  Achievements: {
    titleLabel: 'Achievement *',
    titlePlaceholder: 'e.g. Winner — National Hackathon',
    descLabel: 'What you achieved',
    descPlaceholder: 'Scale, competition, and result',
    skillsLabel: 'Skills it proves (comma-separated)',
    skillsPlaceholder: 'Problem solving, Teamwork',
    fields: [
      { key: 'organization', label: 'Awarded by', placeholder: 'Organiser / institution' },
      { key: 'issuedDate', label: 'Date won', type: 'date' },
      { key: 'verificationUrl', label: 'Proof link', placeholder: 'https://…', type: 'url' },
    ],
  },
  Experience: {
    titleLabel: 'Position title *',
    titlePlaceholder: 'e.g. Software Engineering Intern',
    descLabel: 'What you worked on',
    descPlaceholder: 'Main responsibilities and outcomes',
    skillsLabel: 'Skills applied (comma-separated)',
    skillsPlaceholder: 'Python, REST APIs, Testing',
    fields: [
      { key: 'organization', label: 'Company', placeholder: 'Where you worked' },
      { key: 'role', label: 'Team / function', placeholder: 'e.g. Platform team' },
      { key: 'issuedDate', label: 'Start date', type: 'date' },
      { key: 'expiryDate', label: 'End date', type: 'date' },
    ],
  },
  Assessments: {
    titleLabel: 'Assessment name *',
    titlePlaceholder: 'e.g. Advanced SQL Assessment',
    descLabel: 'What was tested',
    descPlaceholder: 'Format and topics covered',
    skillsLabel: 'Skills assessed (comma-separated)',
    skillsPlaceholder: 'SQL, Data modelling',
    fields: [
      { key: 'issuer', label: 'Assessment platform', placeholder: 'e.g. HackerRank' },
      { key: 'credentialId', label: 'Score / percentile', placeholder: 'e.g. 92%' },
      { key: 'issuedDate', label: 'Taken on', type: 'date' },
      { key: 'verificationUrl', label: 'Result link', placeholder: 'https://…', type: 'url' },
    ],
  },
  Interviews: {
    titleLabel: 'Interview *',
    titlePlaceholder: 'e.g. Backend Engineer — Round 2',
    descLabel: 'How it went',
    descPlaceholder: 'Topics discussed and feedback received',
    skillsLabel: 'Skills probed (comma-separated)',
    skillsPlaceholder: 'DSA, System design',
    fields: [
      { key: 'organization', label: 'Company', placeholder: 'Who interviewed you' },
      { key: 'role', label: 'Role interviewed for', placeholder: 'e.g. Backend Engineer' },
      { key: 'credentialId', label: 'Outcome / round reached', placeholder: 'e.g. Cleared round 2' },
      { key: 'issuedDate', label: 'Interview date', type: 'date' },
    ],
  },
  Skills: {
    titleLabel: 'Skill *',
    titlePlaceholder: 'e.g. React state management',
    descLabel: 'How you use it',
    descPlaceholder: 'Where you have applied this skill',
    skillsLabel: 'Related skills (comma-separated)',
    skillsPlaceholder: 'Redux, React Query',
    fields: [
      { key: 'credentialId', label: 'Self-rated level (1-5)', placeholder: 'e.g. 4' },
      { key: 'issuedDate', label: 'Practising since', type: 'date' },
      { key: 'verificationUrl', label: 'Strongest proof link', placeholder: 'https://…', type: 'url' },
    ],
  },
  'Coding Profiles': {
    titleLabel: 'Profile name *',
    titlePlaceholder: 'e.g. LeetCode — 450 problems solved',
    descLabel: 'Highlights',
    descPlaceholder: 'Rating, streak, contests, or badges',
    skillsLabel: 'Topics practised (comma-separated)',
    skillsPlaceholder: 'Graphs, DP, Greedy',
    fields: [
      { key: 'issuer', label: 'Platform', placeholder: 'e.g. LeetCode, Codeforces' },
      { key: 'credentialId', label: 'Username / handle', placeholder: 'Your handle' },
      { key: 'verificationUrl', label: 'Profile link', placeholder: 'https://…', type: 'url' },
    ],
  },
  Academic: {
    titleLabel: 'Qualification *',
    titlePlaceholder: 'e.g. B.Tech Computer Science',
    descLabel: 'Focus areas',
    descPlaceholder: 'Specialisation, key coursework',
    skillsLabel: 'Core subjects (comma-separated)',
    skillsPlaceholder: 'DBMS, Operating Systems',
    fields: [
      { key: 'organization', label: 'Institution', placeholder: 'College / university' },
      { key: 'credentialId', label: 'Grade / CGPA', placeholder: 'e.g. 8.7 CGPA' },
      { key: 'issuedDate', label: 'Started', type: 'date' },
      { key: 'expiryDate', label: 'Completed on', type: 'date' },
    ],
  },
  Workshops: {
    titleLabel: 'Workshop / training *',
    titlePlaceholder: 'e.g. Cloud DevOps Bootcamp',
    descLabel: 'What you learned',
    descPlaceholder: 'Sessions attended and takeaways',
    skillsLabel: 'Skills gained (comma-separated)',
    skillsPlaceholder: 'Docker, CI/CD',
    fields: [
      { key: 'organization', label: 'Conducted by', placeholder: 'Host organisation' },
      { key: 'role', label: 'Your participation', placeholder: 'e.g. Attendee, Speaker' },
      { key: 'issuedDate', label: 'Attended on', type: 'date' },
      { key: 'verificationUrl', label: 'Certificate link', placeholder: 'https://…', type: 'url' },
    ],
  },
  Publications: {
    titleLabel: 'Publication title *',
    titlePlaceholder: 'e.g. A survey of edge ML inference',
    descLabel: 'Abstract / summary',
    descPlaceholder: 'What the work contributes',
    skillsLabel: 'Research areas (comma-separated)',
    skillsPlaceholder: 'Machine learning, Edge computing',
    fields: [
      { key: 'issuer', label: 'Journal / publisher', placeholder: 'e.g. IEEE Access' },
      { key: 'role', label: 'Your authorship', placeholder: 'e.g. First author' },
      { key: 'issuedDate', label: 'Published on', type: 'date' },
      { key: 'verificationUrl', label: 'DOI / paper link', placeholder: 'https://doi.org/…', type: 'url' },
    ],
  },
  Recommendations: {
    titleLabel: 'Recommendation headline *',
    titlePlaceholder: 'e.g. Mentor recommendation — internship',
    descLabel: 'What they said',
    descPlaceholder: 'Key points from the recommendation',
    skillsLabel: 'Strengths highlighted (comma-separated)',
    skillsPlaceholder: 'Ownership, Communication',
    fields: [
      { key: 'issuer', label: 'Recommended by', placeholder: "Person's name" },
      { key: 'role', label: 'Their role', placeholder: 'e.g. Engineering Manager' },
      { key: 'organization', label: 'Their organization', placeholder: 'Company / college' },
      { key: 'issuedDate', label: 'Received on', type: 'date' },
    ],
  },
  'Portfolio Evidence': {
    titleLabel: 'Portfolio piece *',
    titlePlaceholder: 'e.g. Redesigned onboarding flow',
    descLabel: 'What it shows',
    descPlaceholder: 'Context and the work you did',
    skillsLabel: 'Skills demonstrated (comma-separated)',
    skillsPlaceholder: 'UI design, Prototyping',
    fields: [
      { key: 'role', label: 'Your contribution', placeholder: 'e.g. Sole designer' },
      { key: 'organization', label: 'Made for', placeholder: 'Client / personal' },
      { key: 'issuedDate', label: 'Created on', type: 'date' },
      { key: 'verificationUrl', label: 'Live link', placeholder: 'https://…', type: 'url' },
    ],
  },
};
