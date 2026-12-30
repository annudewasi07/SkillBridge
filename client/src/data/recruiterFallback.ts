import { Candidate, JobDrive } from '../types/recruiter';

export const fallbackCandidates: Candidate[] = [
  {
    id: 'std-001',
    name: 'Aarav Sharma',
    targetCareer: 'Full Stack Developer',
    roleMatches: ['Full Stack Match', 'Frontend Match', 'AI Product Match'],
    collegeName: 'Vellore Institute of Technology',
    branch: 'Computer Science & Engineering',
    cgpa: 8.9,
    roleMatchScore: 94,
    skills: ['React.js', 'TypeScript', 'Node.js', 'Express', 'PostgreSQL', 'Docker'],
    githubProjects: 3,
    atsScore: 90,
    codingScore: 88,
    communicationScore: 86,
    mockInterviewScore: 89,
    hiringConfidence: 91,
    status: 'New',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    topProject: 'SkillBridge AI Operating System',
    internshipExperience: 'Software Engineer Intern • Nexus Tech Labs',
    codingProfileStats: { leetcode: '500+ problems', codeQuality: '8.8/10', contributionStreak: '12-day streak' },
    aiRecommendation: {
      label: 'Strong Match',
      reason: 'Strong React & Node.js architecture skills with production project output.',
      strengths: ['Full Stack Ownership', 'High ATS & Coding Scores', 'AI Integration Experience'],
      missing: ['AWS Cloud Specialist Cert']
    },
    skillGaps: ['AWS Cloud Specialist Cert'],
    resumePreview:
      'Aarav is a highly capable Full Stack Engineer with expertise in React 18, TypeScript, RESTful APIs, PostgreSQL, and AI workflow integration. Demonstrated track record of building performant web products.',
    projects: [
      {
        title: 'SkillBridge AI Operating System',
        description: 'Built a full-stack AI employability platform combining adaptive roadmaps, mock interview engines, and recruiter dashboard workflows.',
        stack: 'React, Express, Prisma, Gemini API',
        link: 'github.com/aaravsharma/skillbridge-ai'
      },
      {
        title: 'Weather Intelligence App',
        description: 'Developed a real-time weather analytics dashboard with interactive charts and data-driven forecasting.',
        stack: 'React, TypeScript, Recharts',
        link: 'github.com/aaravsharma/weather-app'
      }
    ],
    certifications: ['AWS Certified Developer Associate', 'Meta Front-End Developer Specialization'],
    communicationLabResults: { fluency: 88, clarity: 88, vocabulary: 90, speakingPace: 84 },
    mockInterviewResults: { technical: 89, communication: 86, problemSolving: 88 },
    improvementTrend: 14,
    scheduledInterview: null,
    notes: []
  },
  {
    id: 'std-002',
    name: 'Priya Patel',
    targetCareer: 'AI Engineer',
    roleMatches: ['AI Engineer Match', 'Data Analyst Match', 'Research Match'],
    collegeName: 'IIT Bombay',
    branch: 'Data Science & AI',
    cgpa: 9.4,
    roleMatchScore: 96,
    skills: ['Python', 'PyTorch', 'FastAPI', 'RAG Architecture', 'Docker', 'Git'],
    githubProjects: 5,
    atsScore: 94,
    codingScore: 95,
    communicationScore: 88,
    mockInterviewScore: 92,
    hiringConfidence: 94,
    status: 'Shortlisted',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    topProject: 'RAG-Based Knowledge Assistant',
    internshipExperience: 'AI Research Intern • Bharat Labs',
    codingProfileStats: { leetcode: '700+ problems', codeQuality: '9.3/10', contributionStreak: '21-day streak' },
    aiRecommendation: {
      label: 'Strong Match',
      reason: 'Excellent AI and machine learning background with strong RAG experience.',
      strengths: ['Advanced ML/AI Knowledge', 'High Coding Score', 'Top Tier Academic CGPA'],
      missing: ['Enterprise CI/CD Pipelines']
    },
    skillGaps: ['Enterprise CI/CD Pipelines'],
    resumePreview:
      'Priya stands out for AI-first experience, advanced Python and RAG pipeline construction, and high-impact machine learning project output.',
    projects: [
      {
        title: 'RAG-Based Knowledge Assistant',
        description: 'Designed a vector-based knowledge discovery engine using enterprise documentation embeddings.',
        stack: 'Python, PyTorch, FastAPI, Pinecone',
        link: 'github.com/priya/rag-assistant'
      }
    ],
    certifications: ['Google Cloud Professional ML Engineer'],
    communicationLabResults: { fluency: 90, clarity: 92, vocabulary: 94, speakingPace: 88 },
    mockInterviewResults: { technical: 93, communication: 89, problemSolving: 94 },
    improvementTrend: 18,
    scheduledInterview: null,
    notes: []
  },
  {
    id: 'std-003',
    name: 'Rohan Verma',
    targetCareer: 'DevOps Engineer',
    roleMatches: ['DevOps Match', 'Cloud Engineer Match'],
    collegeName: 'SRM Institute of Science and Tech',
    branch: 'Information Technology',
    cgpa: 7.8,
    roleMatchScore: 78,
    skills: ['Linux', 'Docker', 'Kubernetes', 'AWS', 'CI/CD Pipelines'],
    githubProjects: 2,
    atsScore: 76,
    codingScore: 72,
    communicationScore: 74,
    mockInterviewScore: 75,
    hiringConfidence: 72,
    status: 'New',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    topProject: 'Infrastructure Automation Setup',
    internshipExperience: 'Cloud Support Intern • NexaCloud',
    codingProfileStats: { leetcode: '250 problems', codeQuality: '7.4/10', contributionStreak: '6-day streak' },
    aiRecommendation: {
      label: 'Potential Match',
      reason: 'Good infrastructure fundamentals; needs deeper system design practice.',
      strengths: ['Solid Linux & Cloud Basics', 'Practical CI/CD Setup'],
      missing: ['Kubernetes at Scale', 'System Design']
    },
    skillGaps: ['Kubernetes at Scale', 'System Design'],
    resumePreview: 'Rohan has solid foundations in Linux, Docker containerization, and AWS infrastructure deployment.',
    projects: [
      {
        title: 'Infrastructure Automation Setup',
        description: 'Automated server provisioning and deployment workflows with GitHub Actions.',
        stack: 'Linux, Docker, GitHub Actions, AWS',
        link: 'github.com/rohan/infra-automation'
      }
    ],
    certifications: ['AWS Cloud Practitioner'],
    communicationLabResults: { fluency: 74, clarity: 72, vocabulary: 76, speakingPace: 70 },
    mockInterviewResults: { technical: 75, communication: 72, problemSolving: 74 },
    improvementTrend: 10,
    scheduledInterview: null,
    notes: []
  }
];

export const fallbackJobDrives: JobDrive[] = [
  {
    id: 'job-drive-1',
    jobTitle: 'Full Stack Engineer',
    companyName: 'Nexus AI Technologies',
    department: 'Engineering',
    hiringType: 'Full Time',
    requiredSkills: ['React.js', 'TypeScript', 'Node.js'],
    minimumCgpa: '7.5',
    minimumAtsScore: '80',
    minimumCommunicationScore: '75',
    experienceLevel: '0-2 years (Junior)',
    location: 'Vellore / Remote',
    salaryRange: '₹12 - ₹18 LPA',
    openings: '3',
    applicationDeadline: '2026-10-15',
    jobDescription: 'Build polished web applications, REST APIs, and collaborate on adaptive AI learning tools.',
    status: 'Published',
    createdAt: '2026-09-12T10:00:00.000Z',
    aiRecommendedCandidates: ['std-001', 'std-002']
  }
];

export const defaultJobForm = {
  jobTitle: '',
  companyName: 'Nexus AI Technologies',
  department: 'Engineering',
  hiringType: 'Full Time' as const,
  requiredSkills: ['React.js', 'TypeScript', 'Node.js'],
  minimumCgpa: '7.5',
  minimumAtsScore: '80',
  minimumCommunicationScore: '75',
  experienceLevel: '0-2 years (Junior)',
  location: 'Vellore / Remote',
  salaryRange: '₹12 - ₹18 LPA',
  openings: '3',
  applicationDeadline: '2026-10-15',
  jobDescription: ''
};

export const availableSkills = [
  'React.js',
  'TypeScript',
  'Node.js',
  'Python',
  'AWS',
  'Docker',
  'System Design',
  'SQL',
  'AI/ML',
  'Data Analytics',
  'Communication',
  'Leadership'
];
