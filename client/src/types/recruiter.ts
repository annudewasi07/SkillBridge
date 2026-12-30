export type CandidateStatus = 'New' | 'Shortlisted' | 'Interview Scheduled' | 'Hired' | 'Rejected';

export interface CandidateNote {
  id: string;
  text: string;
  author: string;
  createdAt: string;
}

export interface Candidate {
  id: string;
  name: string;
  targetCareer: string;
  roleMatches: string[];
  collegeName: string;
  branch: string;
  cgpa: number;
  roleMatchScore: number;
  skills: string[];
  githubProjects: number;
  atsScore: number;
  codingScore: number;
  communicationScore: number;
  mockInterviewScore: number;
  hiringConfidence: number;
  status: CandidateStatus;
  avatarUrl: string;
  topProject: string;
  internshipExperience: string;
  codingProfileStats: {
    leetcode: string;
    codeQuality: string;
    contributionStreak: string;
  };
  aiRecommendation: {
    label: 'Strong Match' | 'Potential Match' | 'Not Recommended';
    reason: string;
    strengths: string[];
    missing: string[];
  };
  skillGaps: string[];
  resumePreview: string;
  projects: Array<{
    title: string;
    description: string;
    stack: string;
    link: string;
  }>;
  certifications: string[];
  communicationLabResults: {
    fluency: number;
    clarity: number;
    vocabulary: number;
    speakingPace: number;
  };
  mockInterviewResults: {
    technical: number;
    communication: number;
    problemSolving: number;
  };
  improvementTrend: number;
  scheduledInterview?: {
    date: string;
    time: string;
    round: string;
  } | null;
  notes?: CandidateNote[];
}

export interface JobDriveForm {
  jobTitle: string;
  companyName: string;
  department: string;
  hiringType: 'Internship' | 'Full Time';
  requiredSkills: string[];
  minimumCgpa: string;
  minimumAtsScore: string;
  minimumCommunicationScore: string;
  experienceLevel: string;
  location: string;
  salaryRange: string;
  openings: string;
  applicationDeadline: string;
  jobDescription: string;
}

export type JobDrive = JobDriveForm & {
  id: string;
  status: 'Draft' | 'Published';
  createdAt: string;
  aiRecommendedCandidates: string[];
};
