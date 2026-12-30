export type UserRole = 'STUDENT' | 'RECRUITER' | 'COLLEGE' | 'MENTOR' | 'ADMIN';

export type ExperienceLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
}

export interface Student {
  id: string;
  name: string;
  email: string;
  targetCareer: string;
  experienceLevel: ExperienceLevel;
  studyTimeMinutes: number;
  employabilityScore: number;
  streakDays: number;
  weeklyHours: number;
  collegeName: string;
  branch: string;
  cgpa?: number;
  graduationYear?: number;
  avatarUrl?: string;

  // Breakdown scores (30% Skills, 20% Projects, 20% Resume, 20% Interview, 10% Comm)
  skillScore: number;
  projectScore: number;
  resumeScore: number;
  interviewScore: number;
  communicationScore: number;

  // Extended profile & resume fields
  skills?: string[];
  projects?: any[];
  experience?: any[];
  certifications?: string[];
  achievements?: string[];
  location?: string;
  linkedin?: string;
  github?: string;
  phone?: string;
  bio?: string;
}

export interface Skill {
  id: string;
  name: string;
  category: string;
  progress: number; // 0 - 100
  target: number;
}

export interface Resource {
  id: string;
  title: string;
  platform: string;
  type: 'Video' | 'Docs' | 'Course' | 'Article' | 'Playlist';
  url: string;
  duration: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
}

export interface RoadmapStage {
  id: string;
  order: number;
  title: string;
  duration: string;
  description: string;
  whyNext: string;
  isCompleted: boolean;
  resources: Resource[];
}

export interface ProjectScenario {
  name: string;
  actor: string;
  startingCondition: string;
  userAction: string;
  systemBehavior: string;
  dataInvolved: string;
  expectedResult: string;
  possibleError: string;
}

export interface ProjectUserRole {
  role: string;
  responsibilities: string;
  permissions: string[];
  actions: string[];
  dataAccess: string;
}

export interface ProjectUserStory {
  role: string;
  want: string;
  benefit: string;
  tasks: string[];
}

export interface ProjectEpic {
  title: string;
  description: string;
  userStories: ProjectUserStory[];
}

export interface Project {
  id: string;
  title: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  description: string;
  shortDescription?: string;
  summary?: string;
  skills: string[];
  techStack: string[];
  githubTree?: string;
  milestones: string[];
  domain?: string;
  technology?: string;
  language?: string;
  problemStatement?: string;
  primaryObjective?: string;
  whyRecommended?: string;
  keyFeatures?: string[];
  advancedFeatures?: string[];
  optionalFeatures?: string[];
  realWorldScenarios?: ProjectScenario[];
  userRolesList?: ProjectUserRole[];
  systemArchitecture?: string;
  technicalArchitecture?: string;
  databaseDesign?: string;
  apiRequirements?: string[];
  businessRequirements?: string[];
  functionalRequirements?: string[];
  nonFunctionalRequirements?: string[];
  epics?: ProjectEpic[];
  workflow?: string[];
  dataFlow?: string[];
  securityRequirements?: string[];
  testingStrategy?: string[];
  developmentPhases?: string[];
  implementationInstructions?: string[];
  completed?: boolean;
}

export interface MCQQuestion {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  /** Optional per-option reasons why that option is incorrect (Practice Module) */
  wrongReasons?: string[];
  /** Short concept explanation (Practice Module) */
  concept?: string;
  /** Concise key takeaway (Practice Module) */
  keyTakeaway?: string;
}

export interface ResumeData {
  personalInfo: {
    name: string;
    email: string;
    phone: string;
    location: string;
    linkedin: string;
    github: string;
    summary: string;
  };
  education: Array<{
    degree: string;
    institution: string;
    year: string;
    cgpa: string;
  }>;
  skills: string[];
  projects: Array<{
    title: string;
    description: string;
    techStack: string;
    link: string;
  }>;
  experience: Array<{
    title: string;
    company: string;
    duration: string;
    highlights: string;
  }>;
  certifications: string[];
  achievements: string[];
  atsScore: number;
}

export interface Job {
  id: string;
  title: string;
  company: string;
  location: string;
  type: string;
  salary: string;
  description: string;
  requiredSkills: string[];
  minCgpa: number;
  status: 'OPEN' | 'CLOSED';
  applicantsCount: number;
  companyLogo?: string;
}

export interface CollegeAnalytics {
  collegeName: string;
  placementReadyPercent: number;
  totalStudents: number;
  placedStudents: number;
  activeRecruiters: number;
  avgSalary: string;
  departmentData: Array<{
    name: string;
    total: number;
    ready: number;
    percent: number;
  }>;
  skillDistribution: Array<{
    name: string;
    count: number;
    fill: string;
  }>;
  monthlyPlacementTrend: Array<{
    month: string;
    offers: number;
  }>;
}

export interface Mentor {
  id: string;
  name: string;
  title: string;
  company: string;
  expertise: string[];
  rating: number;
  assignedStudentsCount: number;
  avatarUrl?: string;
}
