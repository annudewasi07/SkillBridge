// API Service Client for SkillBridge AI
import { Student, Skill, RoadmapStage, Project, MCQQuestion, ResumeData, Job, CollegeAnalytics, Mentor, UserRole } from '../types';
import { Candidate, CandidateStatus, JobDrive, JobDriveForm } from '../types/recruiter';
import { fallbackCandidates, fallbackJobDrives } from '../data/recruiterFallback';

export const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api').trim().replace(/\/+$/, '');

export interface OpportunityRequirement {
  key: string;
  skill: string;
  mentions: number;
  state: 'project-evidence' | 'profile-claim' | 'gap';
  sources: Array<{ type: string; title?: string; status: string }>;
  note: string;
}

export interface ProofMission {
  id: string;
  title: string;
  skill: string;
  priority: string;
  estimatedHours: number;
  deliverable: string;
  rubric: string[];
  status: string;
  proofUrl: string;
  reflection: string;
  evidenceStatus: string;
  attempts?: Array<{ id: string; proofUrl: string; reflection: string; submittedAt: string; reviews: Array<{ id: string; scores: Array<{ label: string; score: number }>; feedback: string; submittedAt: string; reviewer: string }> }>;
  currentAttemptId?: string;
}

export interface OpportunityWorkspace {
  opportunity: { title: string; description: string; analyzedAt: string; source: string };
  requirements: OpportunityRequirement[];
  evidence: OpportunityRequirement[];
  missions: ProofMission[];
  simulations: Array<{ id: string; title: string; feedback: string[]; patternsToPractice: string[]; evaluationMethod: string }>;
  weeklyHours: number;
  timeMachine: { estimatedProofHours: number; estimatedWeeks: number; confidence: string };
  savedJobSignals?: Array<{ title: string; observedAt: string; skills: Array<{ key: string; skill: string; mentions: number }> }>;
  outcomeSignals?: Array<{ roleFamily: string; signal: string; updatedAt: string }>;
  updatedAt?: string;
}

export interface OpportunityForgeData {
  success: boolean;
  workspace: OpportunityWorkspace | null;
  openMissions: Array<{ id: string; title: string; area: string; brief: string; output: string; skills: string[]; hours: number; kind: string }>;
  simulations: Array<{ id: string; title: string; prompt: string; role: string; focus: string[] }>;
  outcomes?: { ownCount: number; aggregates: Array<{ roleFamily: string; signal: string; cohortSize: number }>; suppressed: boolean };
}

export async function getOpportunityForge() {
  return fetchJson<OpportunityForgeData>('/opportunity');
}

export async function deleteOpportunityWorkspace() {
  return fetchJson<{ success: boolean; error?: string }>('/opportunity', { method: 'DELETE' });
}

export async function analyzeOpportunity(payload: { title: string; description: string; weeklyHours: number }) {
  return fetchJson<{ success: boolean; workspace?: OpportunityWorkspace; error?: string }>('/opportunity/analyze', { method: 'POST', body: JSON.stringify(payload) });
}

export async function compareOpportunityPaths(roles: Array<{ title: string; description: string }>, weeklyHours = 5) {
  return fetchJson<{ success: boolean; comparisons: Array<{ title: string; requirements: OpportunityRequirement[]; sharedSkills: string[]; missingCount: number; evidenceCoverage: number; estimatedProofHours: number; estimatedWeeks: number }>; sharedSkills: string[]; source: string; error?: string }>('/opportunity/compare', { method: 'POST', body: JSON.stringify({ roles, weeklyHours }) });
}

export async function submitProofMission(missionId: string, payload: { proofUrl: string; reflection: string }) {
  return fetchJson<{ success: boolean; workspace: OpportunityWorkspace; message: string; error?: string }>(`/opportunity/missions/${encodeURIComponent(missionId)}/submit`, { method: 'POST', body: JSON.stringify(payload) });
}

export async function createMissionReviewLink(missionId: string) {
  return fetchJson<{ success: boolean; url: string; expiresAt: string; error?: string }>(`/opportunity/missions/${encodeURIComponent(missionId)}/review-link`, { method: 'POST', body: JSON.stringify({}) });
}

export async function getPublicMissionReview(token: string) {
  return fetchJson<{ success: boolean; snapshot: { title: string; skill: string; deliverable: string; rubric: string[]; proofUrl: string; attemptDate: string; privacyNote: string }; error?: string }>(`/opportunity/review/${encodeURIComponent(token)}`);
}

export async function submitPublicMissionReview(token: string, scores: number[], feedback: string) {
  return fetchJson<{ success: boolean; message?: string; error?: string }>(`/opportunity/review/${encodeURIComponent(token)}/submit`, { method: 'POST', body: JSON.stringify({ scores, feedback }) });
}

export async function submitOpportunityOutcome(payload: { roleFamily: string; signal: string; consent: boolean }) {
  return fetchJson<{ success: boolean; error?: string }>('/opportunity/outcomes', { method: 'POST', body: JSON.stringify(payload) });
}

export async function deleteOpportunityOutcomes() {
  return fetchJson<{ success: boolean; error?: string }>('/opportunity/outcomes', { method: 'DELETE' });
}

export async function submitRoleSimulation(simulationId: string, answer: string) {
  return fetchJson<{ success: boolean; result: { id: string; title: string; rubric: Array<{ key: string; label: string; demonstrated: boolean }>; feedback: string[]; patternsToPractice: string[]; evaluationMethod: string }; error?: string }>(`/opportunity/simulations/${encodeURIComponent(simulationId)}/submit`, { method: 'POST', body: JSON.stringify({ answer }) });
}

export async function startOpenMission(missionId: string) {
  return fetchJson<{ success: boolean; workspace: OpportunityWorkspace; message?: string; error?: string }>(`/opportunity/open-missions/${encodeURIComponent(missionId)}/start`, { method: 'POST', body: JSON.stringify({}) });
}

export async function shareProofPassport() {
  return fetchJson<{ success: boolean; token: string; url: string; expiresAt: string; passport: unknown; error?: string }>('/opportunity/passport/share', { method: 'POST', body: JSON.stringify({}) });
}

export async function getProofPassportLink() {
  return fetchJson<{ success: boolean; active: boolean; url?: string; expiresAt?: string; error?: string }>('/opportunity/passport/share');
}

export async function revokeProofPassport() {
  return fetchJson<{ success: boolean; revoked: boolean; error?: string }>('/opportunity/passport/share', { method: 'DELETE' });
}

export async function getPublicProofPassport(token: string) {
  return fetchJson<{ success: boolean; passport: { title: string; generatedAt: string; source: string; requirements: Array<{ skill: string; state: string; sources: Array<{ type: string; title?: string; status: string }>; note: string }>; submittedProofs: Array<{ title: string; skill: string; proofUrl: string; evidenceStatus: string; submittedAt: string }> }; error?: string }>(`/opportunity/shared/${encodeURIComponent(token)}`);
}

async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  const text = await res.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T | null> {
  try {
    const token = localStorage.getItem('pathfinder_token');
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
      ...(options?.headers as Record<string, string> || {}),
    };
    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (res.status === 401) {
      console.warn(`[API Client 401 Unauthorized] ${endpoint}. Clearing token & triggering logout.`);
      localStorage.removeItem('pathfinder_token');
      localStorage.removeItem('pathfinder_auth_session');
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('pathfinder_logout'));
      }
      return null;
    }

    const payload = await parseJsonSafe<T>(res);
    if (!res.ok) {
      return payload || ({ success: false, error: `Request failed with status ${res.status}.` } as unknown as T);
    }
    return payload;
  } catch (err) {
    console.error(`[API Client Network Error] ${endpoint}:`, err);
    return null;
  }
}

export interface MentorDirectoryProfile {
  id: string;
  name: string;
  avatarUrl: string | null;
  headline: string;
  organization: string;
  expertise: string[];
  bio: string;
  availability: string;
}

export interface MentorRequestRecord {
  id: string;
  mentorUserId?: string;
  mentorName?: string;
  mentorAvatarUrl?: string | null;
  mentorHeadline?: string;
  mentorOrganization?: string;
  studentName: string;
  sharedProfile: Record<string, string | string[]>;
  careerGoal: string;
  contextMessage: string;
  preferredTimes: string;
  preferredFormat: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN';
  mentorResponse: string;
  createdAt: string;
  updatedAt: string;
}

export interface MentorPortalProfile {
  headline: string;
  organization: string;
  expertise: string[];
  bio: string;
  availability: string;
}

export async function getMentorDirectory() {
  return fetchJson<{ success: boolean; mentors: MentorDirectoryProfile[]; error?: string }>('/mentor-connect/mentors');
}

export async function getStudentMentorRequests() {
  return fetchJson<{ success: boolean; requests: MentorRequestRecord[]; error?: string }>('/mentor-connect/requests');
}

export async function createStudentMentorRequest(payload: {
  mentorUserId: string;
  careerGoal: string;
  contextMessage: string;
  preferredTimes: string;
  preferredFormat: 'Video call' | 'Chat / async' | 'Either';
  sharedFields: string[];
  consent: boolean;
}) {
  return fetchJson<{ success: boolean; requestId?: string; message?: string; error?: string }>('/mentor-connect/requests', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function withdrawStudentMentorRequest(requestId: string) {
  return fetchJson<{ success: boolean; message?: string; error?: string }>(`/mentor-connect/requests/${encodeURIComponent(requestId)}`, {
    method: 'DELETE',
  });
}

export async function getMentorPortalProfile() {
  return fetchJson<{ success: boolean; profile: MentorPortalProfile; error?: string }>('/mentor/profile');
}

export async function saveMentorPortalProfile(profile: MentorPortalProfile) {
  return fetchJson<{ success: boolean; profile?: MentorPortalProfile; error?: string }>('/mentor/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  });
}

export async function getMentorRequests() {
  return fetchJson<{ success: boolean; requests: MentorRequestRecord[]; error?: string }>('/mentor/requests');
}

export async function decideMentorRequest(requestId: string, action: 'ACCEPT' | 'REJECT', response = '') {
  return fetchJson<{ success: boolean; requests: MentorRequestRecord[]; message?: string; error?: string }>(
    `/mentor/requests/${encodeURIComponent(requestId)}`,
    { method: 'PATCH', body: JSON.stringify({ action, response }) },
  );
}

// ---------------------------------------------------------------------------
// Recruiter Dashboard
// ---------------------------------------------------------------------------

export interface RecruiterCandidateFilters {
  search?: string;
  branch?: string;
  skill?: string;
  status?: string;
  minRoleMatch?: number;
  minAtsScore?: number;
  minCodingScore?: number;
  minCommunicationScore?: number;
}

export async function getRecruiterCandidates(filters: RecruiterCandidateFilters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  });
  const query = params.toString() ? `?${params.toString()}` : '';

  const data = await fetchJson<{ total: number; candidates: Candidate[]; success?: boolean }>(`/recruiter/candidates${query}`);
  if (data && Array.isArray(data.candidates)) return data;
  if (data && data.success === false) return { total: 0, candidates: [] };

  return { total: fallbackCandidates.length, candidates: fallbackCandidates };
}

export async function getRecruiterJobDrives() {
  const data = await fetchJson<{ jobs?: JobDrive[]; success?: boolean }>('/recruiter/jobs');
  if (data && Array.isArray(data.jobs)) return data.jobs;
  if (data && data.success === false) return [];
  return fallbackJobDrives;
}

export async function createRecruiterJobDrive(payload: JobDriveForm) {
  const data = await fetchJson<{ success: boolean; job: JobDrive }>('/recruiter/jobs', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (data) return data;

  // Offline fallback so the UI still works without a running backend
  const job: JobDrive = {
    ...payload,
    id: `job-drive-${Date.now()}`,
    status: 'Published',
    createdAt: new Date().toISOString(),
    aiRecommendedCandidates: fallbackCandidates.filter((c) => c.atsScore >= 80).map((c) => c.id)
  };
  return { success: true, job };
}

export async function updateRecruiterCandidateStatus(candidateId: string, status: CandidateStatus) {
  const data = await fetchJson<{ success: boolean; candidate: Candidate | null; message?: string }>(
    `/recruiter/candidates/${candidateId}/status`,
    { method: 'PATCH', body: JSON.stringify({ status }) }
  );

  if (data?.success && data.candidate) return data;

  // Offline / demo fallback — mutate local sample data so Shortlist & gallery still work
  const idx = fallbackCandidates.findIndex((c) => c.id === candidateId);
  if (idx === -1) {
    return { success: false, candidate: null, message: data?.message || 'Candidate not found.' };
  }
  const updated: Candidate = { ...fallbackCandidates[idx], status };
  fallbackCandidates[idx] = updated;
  return { success: true, candidate: updated, message: `Candidate status updated to "${status}"` };
}

export async function scheduleRecruiterInterview(
  candidateId: string,
  interview: { date: string; time: string; round: string }
) {
  const data = await fetchJson<{ success: boolean; candidate: Candidate | null; message?: string }>(
    `/recruiter/candidates/${candidateId}/schedule-interview`,
    { method: 'POST', body: JSON.stringify(interview) }
  );

  if (data?.success && data.candidate) return data;

  // Offline / demo fallback
  const idx = fallbackCandidates.findIndex((c) => c.id === candidateId);
  if (idx === -1) {
    return { success: false, candidate: null, message: data?.message || 'Candidate not found.' };
  }
  const updated: Candidate = {
    ...fallbackCandidates[idx],
    status: 'Interview Scheduled',
    scheduledInterview: {
      date: interview.date,
      time: interview.time,
      round: interview.round || 'Technical Interview'
    }
  };
  fallbackCandidates[idx] = updated;
  return { success: true, candidate: updated, message: 'Interview scheduled' };
}

export async function addRecruiterCandidateNote(candidateId: string, note: string) {
  const data = await fetchJson<{ success: boolean; candidate: Candidate | null; message?: string }>(
    `/recruiter/candidates/${candidateId}/notes`,
    { method: 'POST', body: JSON.stringify({ note }) }
  );

  if (data?.success && data.candidate) return data;

  // Offline / demo fallback
  const idx = fallbackCandidates.findIndex((c) => c.id === candidateId);
  if (idx === -1) {
    return { success: false, candidate: null, message: data?.message || 'Candidate not found.' };
  }
  const newNote = {
    id: `note-${Date.now()}`,
    text: note.trim(),
    author: 'Recruiter',
    createdAt: new Date().toISOString()
  };
  const updated: Candidate = {
    ...fallbackCandidates[idx],
    notes: [newNote, ...(fallbackCandidates[idx].notes || [])]
  };
  fallbackCandidates[idx] = updated;
  return { success: true, candidate: updated };
}

// Student Dashboard Data
export async function getStudentDashboardData() {
  const data = await fetchJson<any>('/student/dashboard');
  if (data && data.student) return data;
  return null;
}

// Student Projects Engine
export async function getStudentProjects() {
  const data = await fetchJson<{ projects: Project[] }>('/student/projects');
  if (data?.projects) return data.projects;
  return null;
}

export async function generateProjectRecommendations(payload: { tech: string; domain: string; difficulty: string; searchQuery?: string; previousProjects?: string[] }) {
  const data = await fetchJson<{ success: boolean; recommendations: Project[] | null; error?: string }>('/student/projects/generate-recommendations', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (data?.success && Array.isArray(data.recommendations) && data.recommendations.length >= 3) {
    return data;
  }
  return { success: false, recommendations: null, error: data?.error || 'Unable to generate recommendations. Please try again.' };
}

export async function generateProjectDetails(recommendation: Partial<Project>) {
  const data = await fetchJson<{ success: boolean; project: Project | null; error?: string }>('/student/projects/generate-details', {
    method: 'POST',
    body: JSON.stringify({ recommendation })
  });
  if (data?.success && data.project) {
    return data;
  }
  return { success: false, project: null, error: data?.error || 'Unable to generate project details. Please try again.' };
}

export async function submitStudentProject(projectId: string) {
  const data = await fetchJson<{ success: boolean; project: Project | null }>('/student/projects/submit', {
    method: 'POST',
    body: JSON.stringify({ projectId })
  });
  if (data?.success) return data;
  return null;
}

// Skill Gap Engine
export async function fetchSkillGapAnalysis(currentSkills: string[], targetRole: string) {
  const data = await fetchJson<any>('/student/skill-gap', {
    method: 'POST',
    body: JSON.stringify({ currentSkills, targetRole })
  });
  return data;
}

// Generate Adaptive Roadmap
export async function generateAIRoadmap(payload: {
  targetCareer: string;
  skillLevel?: string;
  weeklyStudyHours?: number;
  currentSkills?: string[];
  experienceLevel?: string;
  studyTimeMinutes?: number;
}) {
  const data = await fetchJson<{
    success: boolean;
    title?: string;
    targetRole?: string;
    skillLevel?: string;
    weeklyStudyHours?: number;
    stages?: any[];
    error?: string;
  }>('/roadmap/generate', {
    method: 'POST',
    body: JSON.stringify(payload)
  });

  return data;
}

export async function getSavedRoadmap(targetCareer?: string) {
  const query = targetCareer ? `?targetCareer=${encodeURIComponent(targetCareer)}` : '';
  const data = await fetchJson<{
    success: boolean;
    hasRoadmap: boolean;
    title?: string;
    targetRole?: string;
    skillLevel?: string;
    weeklyStudyHours?: number;
    stages?: any[];
    message?: string;
  }>(`/roadmap${query}`);

  return data;
}

export async function updateRoadmapSubtopic(payload: { targetCareer?: string; stageId: string; subtopicId: string; completed: boolean }) {
  const data = await fetchJson<{ success: boolean; stages?: any[] }>('/roadmap/subtopic', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return data;
}

export async function sendAssistantQuery(message: string, history?: any[], studentContext?: any) {
  const data = await fetchJson<{ success: boolean; text?: string; answer?: string; error?: string }>('/ai/assistant', {
    method: 'POST',
    body: JSON.stringify({ message, history, studentContext })
  });
  return data;
}

export async function searchLearningModulesAI(payload: {
  query: string;
  targetRole?: string;
  modules: Array<{
    id: string;
    title: string;
    platform: string;
    type: string;
    difficulty: string;
    targetRole: string;
    targetRoles?: string[];
    roadmapSkill?: string;
    skills?: string[];
    moduleLabel?: string;
    learningOutcome?: string;
  }>;
}) {
  return fetchJson<{ success: boolean; moduleIds?: string[]; mode?: 'ai' | 'catalog'; error?: string }>('/ai/learning-search', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function getLearningModuleProgress() {
  return fetchJson<{ success: boolean; progress?: Record<string, number>; error?: string }>('/student/learning-progress');
}

export async function saveLearningModuleProgress(moduleId: string, progress: number) {
  return fetchJson<{ success: boolean; progress?: { moduleId: string; progress: number; updatedAt: string }; error?: string }>(
    `/student/learning-progress/${encodeURIComponent(moduleId)}`,
    { method: 'PUT', body: JSON.stringify({ progress }) }
  );
}


// Practice Questions & Code Runner
export async function getMCQs() {
  const data = await fetchJson<any>('/practice/mcqs');
  if (data && data.mcqs) return data.mcqs;

  return [
    {
      id: "q1",
      topic: "React & Hooks",
      question: "What is the primary purpose of the useEffect hook in React?",
      options: [
        "To directly mutate the DOM elements",
        "To perform side effects like data fetching or subscriptions in function components",
        "To create global Redux state stores",
        "To replace class component constructors"
      ],
      correctIndex: 1,
      explanation: "useEffect lets you synchronize a component with external systems and perform side effects after rendering.",
      concept: "useEffect runs after render to synchronize with external systems (APIs, subscriptions, timers).",
      keyTakeaway: "Use useEffect for side effects; keep pure rendering logic outside of it."
    },
    {
      id: "q2",
      topic: "JavaScript Async",
      question: "What will `console.log(typeof null)` output in standard JavaScript?",
      options: ["'null'", "'undefined'", "'object'", "'boolean'"],
      correctIndex: 2,
      explanation: "This is a historic bug in JS dating back to the first implementation where null was tagged as an object pointer.",
      concept: "In JavaScript, typeof null returns \"object\" due to a legacy implementation detail from early engines.",
      keyTakeaway: "Remember typeof null === \"object\". Prefer explicit null checks when needed."
    },
    {
      id: "q3",
      topic: "Node & Express",
      question: "In Express.js, what parameter must be called to pass execution to the next middleware handler?",
      options: ["next()", "continue()", "pass()", "forward()"],
      correctIndex: 0,
      explanation: "Calling next() tells Express to move to the next matching route or middleware function in the stack.",
      concept: "Express middleware receives (req, res, next). Calling next() advances to the next handler.",
      keyTakeaway: "Always call next() (or end the response) in middleware so the request does not hang."
    },
    {
      id: "q4",
      topic: "TypeScript",
      question: "Which TypeScript utility type constructs a type with all properties of T set to optional?",
      options: ["Record<K, T>", "Partial<T>", "Omit<T, K>", "Pick<T, K>"],
      correctIndex: 1,
      explanation: "Partial<T> creates a type with all fields marked optional with '?'.",
      concept: "Partial<T> maps every property of T to optional (T[K]?). Useful for update payloads.",
      keyTakeaway: "Use Partial<T> for partial updates; use Required<T> when you need the opposite."
    },
    {
      id: "q5",
      topic: "SQL Databases",
      question: "Which SQL clause is used to filter records AFTER an aggregate GROUP BY operation?",
      options: ["WHERE", "HAVING", "FILTER", "SORT"],
      correctIndex: 1,
      explanation: "HAVING filters aggregated groups, whereas WHERE filters individual rows prior to aggregation.",
      concept: "WHERE filters rows; HAVING filters groups after aggregate functions (COUNT, SUM, etc.).",
      keyTakeaway: "Filter individuals with WHERE; filter aggregated groups with HAVING."
    }
  ];
}

export async function generateCodingChallengeSet(topic: string, language: string, difficulty: string, numberOfQuestions: number = 5, customTopic?: string) {
  const data = await fetchJson<any>('/practice/generate-coding-set', {
    method: 'POST',
    body: JSON.stringify({ topic, customTopic, language, difficulty, numberOfQuestions })
  });

  if (data?.success && Array.isArray(data.questions) && data.questions.length > 0) {
    return data.questions;
  }

  throw new Error(data?.error || 'Failed to generate coding challenges via Gemini AI.');
}

export async function generateCodingChallenge(topic: string, language: string, difficulty: string, customTopic?: string) {
  const data = await fetchJson<any>('/practice/generate-challenge', {
    method: 'POST',
    body: JSON.stringify({ topic, customTopic, language, difficulty })
  });
  if (data?.success && data.problem) return data.problem;

  const set = await generateCodingChallengeSet(topic, language, difficulty, 1, customTopic);
  return set[0];
}

export async function runCodingSolution(payload: {
  code: string;
  topic: string;
  language: string;
  difficulty: string;
  sampleInput?: string;
  sampleOutput?: string;
  starterCode?: string;
}) {
  const data = await fetchJson<any>('/practice/run-code', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (data) return data;

  return {
    success: false,
    status: 'not_evaluated',
    type: 'not_evaluated',
    passed: false,
    score: 0,
    output: 'Execution service currently unavailable. Please try again.'
  };
}

export async function evaluateCodingSolution(payload: {
  code: string;
  topic: string;
  language: string;
  difficulty: string;
  sampleInput?: string;
  sampleOutput?: string;
  starterCode?: string;
  testCases?: any[];
}) {
  const data = await fetchJson<any>('/practice/evaluate-solution', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (data?.evaluation) return data.evaluation;
  if (data && data.status) return data;

  return {
    status: 'not_evaluated',
    type: 'not_evaluated',
    score: 0,
    passed: false,
    testCasesPassed: 0,
    testCasesTotal: 5,
    mistakeExplanation: 'Evaluation service currently unavailable. Please try again.'
  };
}

export async function generateMCQAssessment(topic: string, language: string, difficulty: string, totalQuestions: number = 10, customTopic?: string) {
  const data = await fetchJson<any>('/practice/generate-mcq', {
    method: 'POST',
    body: JSON.stringify({ topic, customTopic, language, difficulty, totalQuestions })
  });

  if (data?.success && Array.isArray(data.questions) && data.questions.length > 0) {
    return data.questions;
  }

  throw new Error(data?.error || 'Failed to generate MCQ assessment via Gemini AI.');
}

export async function evaluateMCQAssessment(payload: { selectedAnswers: number[]; questions: any[]; topic: string }) {
  const data = await fetchJson<any>('/practice/evaluate-mcq', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (data?.success) return data;

  const total = payload.questions.length || 10;
  let correct = 0;
  payload.questions.forEach((q, idx) => {
    if (payload.selectedAnswers[idx] === q.correctIndex) correct++;
  });
  const scorePct = Math.round((correct / total) * 100);

  return {
    overallScore: `${correct}/${total} (${scorePct}%)`,
    scorePercentage: scorePct,
    accuracyByDifficulty: {
      easy: "100%",
      medium: `${Math.max(60, scorePct)}%`,
      hard: `${Math.max(40, scorePct - 15)}%`
    },
    topicPerformance: [
      { topic: payload.topic, percentage: `${scorePct}%` },
      { topic: "Syntax & Standard Library", percentage: "85%" }
    ],
    weakTopics: scorePct < 80 ? [payload.topic] : [],
    aiErrorExplanations: [],
    recommendations: {
      suggestedResources: [
        { title: `${payload.topic} Roadmap Module`, type: "Roadmap Lesson", link: "roadmap" },
        { title: `${payload.topic} Challenge`, type: "Practice Lab", link: "practice" }
      ]
    }
  };
}

export async function saveCommunicationSession(payload: any) {
  const data = await fetchJson<any>('/communication/save', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  return data;
}

export async function getCommunicationHistory() {
  const data = await fetchJson<any>('/communication/history');
  if (data?.success && Array.isArray(data.history)) return data.history;
  return [];
}

// Evaluate ATS Resume
export async function analyzeATSResume(resume: ResumeData) {
  const data = await fetchJson<any>('/resume/analyze', {
    method: 'POST',
    body: JSON.stringify(resume)
  });
  if (data) return data;

  let score = 75;
  return {
    atsScore: score,
    status: score >= 85 ? "Excellent" : "Good",
    completionPercentage: 88,
    tips: [
      "Add quantifiable metrics to project highlights (e.g. 'Improved performance by 35%').",
      "Include key framework keywords: Docker, PostgreSQL, CI/CD."
    ],
    missingKeywords: ["Docker", "CI/CD", "System Design", "Microservices"]
  };
}

export async function getSavedResume() {
  const data = await fetchJson<{ success: boolean; resumeData: ResumeData }>('/resume');
  if (data?.success && data.resumeData) return data.resumeData;
  return null;
}

export async function saveResumeData(resumeData: ResumeData) {
  const data = await fetchJson<{ success: boolean; resumeData: ResumeData }>('/resume/save', {
    method: 'POST',
    body: JSON.stringify({ resumeData })
  });
  return data;
}

export async function getInterviewHistory() {
  const data = await fetchJson<{ success: boolean; history: any[] }>('/interview/history');
  if (data?.success && data.history) return data.history;
  return [];
}

// AI Mock Interview Engine
export interface InterviewQuestion {
  id: string;
  question: string;
  mode: string;
  difficulty: string;
  questionType: 'standard';
  isFollowUp?: boolean;
  parentQuestion?: string;
}

export interface InterviewStartOptions {
  mode: string;
  difficulty: string;
  role?: string;
  count?: number;
  questionType?: 'standard';
  resumeContext?: any;
}

const localInterviewBank: Record<string, Record<string, string[]>> = {
  Technical: {
    Easy: [
      'Explain the difference between an array and an object in JavaScript.',
      'What is a REST API and why are HTTP status codes important?',
      'Explain what a primary key and a foreign key are in a relational database.',
      'What is the difference between GET and POST HTTP methods?',
      'Explain what version control is and why teams use Git.',
      'What is the difference between synchronous and asynchronous code?',
      'Explain what an API endpoint is with a simple example.',
      'What is JSON and why is it commonly used in web APIs?',
      'Explain the difference between client-side and server-side rendering at a high level.',
      'What is an environment variable and why would you use one instead of hardcoding a secret?',
      'Explain what a package manager like npm or pip does.',
      'What is the difference between a stack and a queue?',
      'Explain what HTTP cookies are used for.',
      'What is the purpose of a .gitignore file?',
      'Explain the difference between authentication and authorization.'
    ],
    Medium: [
      'How does the Node.js event loop work, and when would you use process.nextTick versus setImmediate?',
      'Walk me through how you would diagnose and fix unnecessary re-renders in a React application.',
      'How would you design database indexes for a read-heavy API, and what trade-offs would you accept?',
      'Explain how JWT authentication works end-to-end and what happens when a token is stolen.',
      'How would you handle pagination for an API that returns millions of rows efficiently?',
      'Describe how you would structure error handling in a production Node.js or Python API.',
      'Explain database transactions and when you would use isolation levels beyond the default.',
      'How does CORS work and how would you debug a CORS failure in production?',
      'Walk me through designing a REST API for a multi-tenant SaaS product. What constraints matter?',
      'How would you detect and prevent N+1 query problems in an ORM-based application?',
      'Explain how you would implement optimistic locking versus pessimistic locking and when each fits.',
      'How would you design a file upload flow that is safe, resumable, and production-ready?',
      'Explain the difference between horizontal and vertical scaling and when each is the better choice.',
      'How would you structure logging and metrics so you can debug a production incident quickly?',
      'Walk me through how browser caching, CDN caching, and application caching differ and interact.',
      'How would you design role-based access control for an admin dashboard with multiple permission levels?',
      'Explain how you would migrate a live database schema without downtime.',
      'How does WebSocket communication differ from HTTP long-polling, and when would you choose each?'
    ],
    Hard: [
      'Design a rate limiter for a public API handling 10,000 requests per second. Explain the algorithm, storage, failure modes, and trade-offs.',
      'A Node.js service has memory usage that grows continuously over 12 hours. How would you prove where the leak is and fix it?',
      'Design a backend for a high-traffic application with heavy reads and occasional writes. Discuss caching, database partitioning, consistency, and observability.',
      'Design a distributed job queue that guarantees at-least-once processing without drowning the database under load.',
      'An API p95 latency suddenly jumps from 80ms to 900ms with no deploy. How do you isolate the root cause?',
      'Design an idempotent payment capture endpoint. What failure modes exist and how do you make retries safe?',
      'How would you shard a multi-tenant database when one tenant can grow 100x larger than the average?',
      'Design a real-time collaborative document system. Discuss consistency, conflict resolution, and scaling.',
      'Your service depends on three downstream APIs. One is flaky. How do you design timeouts, retries, circuit breakers, and fallbacks?',
      'Design a search system that must stay under 100ms for most queries over 50 million documents.',
      'How would you migrate from a monolithic service to multiple services without breaking clients or data integrity?',
      'Design an audit log that is tamper-evident and queryable under high write volume.',
      'A production deploy introduces intermittent 500s for 2% of users. Walk through your incident response and diagnosis plan.',
      'Design a notification system that supports email, SMS, and push with retries, deduplication, and user preferences.',
      'How would you design feature flags so you can safely roll out risky changes and kill them instantly if needed?'
    ]
  },
  HR: {
    Easy: [
      'Tell me about yourself and why you are pursuing this role.',
      'What is one professional strength you can demonstrate with evidence?',
      'Why should we hire you instead of another candidate with similar technical skills?',
      'What do you know about our company and this team so far?',
      'Where do you see yourself in the next two to three years?',
      'What kind of work environment helps you do your best work?',
      'Tell me about a skill you learned recently and how you learned it.',
      'What motivates you to stay on a project when progress is slow?',
      'How do you prefer to receive feedback on your work?',
      'Describe a time you had to learn something quickly for a deadline.',
      'What is one weakness you are actively working on, and what are you doing about it?',
      'Why are you looking for a new opportunity right now?',
      'How do you prioritize when you have multiple tasks due at the same time?',
      'Tell me about a time you worked with someone very different from you.',
      'What questions do you have for us about the role or the team?'
    ],
    Medium: [
      'Tell me about a difficult project where your original plan failed. What did you change and what was the outcome?',
      'Why this role, and what evidence shows that your current skills actually match it?',
      'Tell me about a conflict with a teammate. What did you do, and what would that teammate say about your handling of it?',
      'Describe a time you received critical feedback. What did you change as a result?',
      'How do you handle situations where leadership changes direction mid-project?',
      'Tell me about a time you had to communicate a technical issue to a non-technical stakeholder.',
      'Describe a situation where you were behind schedule. How did you recover?',
      'What would your previous manager say is the area you most need to improve?',
      'Tell me about a time you took ownership of something outside your formal job description.',
      'How do you decide when to ask for help versus pushing through on your own?',
      'Describe a time you had to work under significant pressure. What did you protect and what did you drop?',
      'Why should we believe you will stay and grow with this team rather than leave quickly?',
      'Tell me about a time your values conflicted with a team decision. What did you do?',
      'How do you measure your own performance when formal metrics are unclear?',
      'Describe a time you mentored or coached someone. What changed for them?'
    ],
    Hard: [
      'Describe a time you made a decision that negatively affected a project. Take responsibility and explain what you would do differently now.',
      'Tell me about a time you disagreed with a manager or technical lead. What exactly was your position and how did you defend it?',
      'Why should a company invest in you if you currently have a significant skill gap for this role?',
      'Describe a time you failed publicly in front of stakeholders. How did you recover trust?',
      'Tell me about the hardest feedback you have ever received. Why was it hard and what did you do next?',
      'If we hired you and in six months your performance was below expectations, what would be the most likely reason?',
      'Describe a time you had to choose between speed and quality under executive pressure. What did you choose and why?',
      'Tell me about a time you had to deliver bad news to leadership. How did you structure the conversation?',
      'What is the biggest professional risk you have taken, and what evidence shows it was justified or not?',
      'Describe a situation where you were the least experienced person in the room. How did you still add value?',
      'If two strong candidates are equal on skills, why should the panel pick you?',
      'Tell me about a time you had to rebuild a relationship after a serious workplace conflict.',
      'Describe a time when company or team culture made it hard to do the right thing. What did you do?',
      'What would make you resign from this role within the first year, and how do we reduce that risk?',
      'Tell me about a time you had incomplete authority but still needed to drive a decision. How did you do it?'
    ]
  },
  Behavioral: {
    Easy: [
      'Describe a time you helped a teammate who was stuck. What exactly did you do?',
      'Tell me about a goal you set and how you measured whether you actually achieved it.',
      'Describe a mistake you made while working on a project and what changed afterward.',
      'Tell me about a time you had to adapt to a sudden change in requirements.',
      'Describe a time you collaborated with someone outside your immediate team.',
      'Tell me about a time you had to meet a tight deadline. How did you organize the work?',
      'Describe a time you taught yourself a new tool or technology for a project.',
      'Tell me about a time you received praise for your work. What specifically did you do well?',
      'Describe a time you had to follow a process you disagreed with. What did you do?',
      'Tell me about a time you improved a small process or habit that helped the team.',
      'Describe a situation where clear communication prevented a problem.',
      'Tell me about a time you asked for help. Why was it the right call?',
      'Describe a time you had to balance multiple priorities in one week.',
      'Tell me about a time you took initiative without being asked.',
      'Describe a time you had to work with incomplete documentation or unclear instructions.'
    ],
    Medium: [
      'Describe a technical disagreement with a teammate. What was the disagreement, what evidence did you use, and how was it resolved?',
      'Give an example of a deadline conflict. How did you prioritize, what did you sacrifice, and what happened?',
      'Tell me about a time requirements were ambiguous. How did you reduce the ambiguity before building?',
      'Describe a time you had to debug a production issue under time pressure. What was your process?',
      'Tell me about a project where the scope kept expanding. How did you manage it?',
      'Describe a time you had to influence a decision without formal authority.',
      'Tell me about a time you missed a commitment. How did you handle the fallout?',
      'Describe a situation where data or metrics changed your mind about an approach.',
      'Tell me about a time you had to onboard quickly into a messy codebase. How did you get productive?',
      'Describe a time you improved performance, reliability, or cost. What did you measure before and after?',
      'Tell me about a time you had to say no to a feature request. How did you communicate it?',
      'Describe a conflict between product goals and engineering constraints. How was it resolved?',
      'Tell me about a time you coordinated work across multiple people to hit a release.',
      'Describe a time you discovered a serious bug late. What did you do next?',
      'Tell me about a time you had to learn from a failed experiment or A/B test.'
    ],
    Hard: [
      'Describe a failure where your own decision materially contributed to the problem. What did you own, what did you change, and what evidence shows the change worked?',
      'Tell me about a time you had to push back on a stakeholder. What was at risk, what did you propose, and what was the result?',
      'Describe a situation where you had incomplete information but still had to make a high-impact decision. Explain the trade-off and the consequence.',
      'Tell me about a time you led a recovery after a major incident. What was your role from detection to postmortem?',
      'Describe a time you had to choose between two architectures with serious trade-offs. What did you pick and why?',
      'Tell me about a time you inherited a failing project. What was broken and how did you turn it around?',
      'Describe a situation where team morale was low and delivery was at risk. What did you do?',
      'Tell me about a time you had to deprioritize your own work to unblock the wider organization.',
      'Describe a time you challenged a widely accepted technical practice on your team. What happened?',
      'Tell me about a time you had to deliver under an unrealistic deadline. What commitments did you renegotiate?',
      'Describe a conflict with a high-performing teammate that threatened delivery. How did you handle it?',
      'Tell me about a time you built something that users did not adopt. What did you learn and change?',
      'Describe a time you had to balance security, speed, and product pressure. What did you protect?',
      'Tell me about a time you made a hiring or staffing recommendation that later proved wrong. What did you learn?',
      'Describe a multi-week initiative you owned end-to-end. What almost derailed it and how did you recover?'
    ]
  }
};

function roleStreamClient(role = ''): string {
  const r = String(role).toLowerCase();
  if (/front\s*end|react|angular|vue/.test(r)) return 'frontend';
  if (/back\s*end|node|api engineer/.test(r) && !/full\s*stack/.test(r)) return 'backend';
  if (/full\s*stack/.test(r)) return 'fullstack';
  if (/java/.test(r)) return 'java';
  if (/python/.test(r) && !/data/.test(r)) return 'python';
  if (/data\s*analyst|analytics|bi\b/.test(r)) return 'data-analyst';
  if (/data\s*scien|machine learning|ml engineer/.test(r)) return 'data-scientist';
  if (/devops|sre/.test(r)) return 'devops';
  if (/cyber|security/.test(r)) return 'security';
  if (/cloud|aws|azure|gcp/.test(r)) return 'cloud';
  if (/mobile|android|ios|flutter/.test(r)) return 'mobile';
  return 'software';
}

const roleTechnicalExtra: Record<string, string[]> = {
  frontend: [
    'Explain the difference between controlled and uncontrolled components in React.',
    'How would you diagnose and fix unnecessary re-renders in a React application?',
    'How would you optimize a slow page with a large JavaScript bundle?',
    'Design offline-first support for a field-ops web app including conflict resolution.'
  ],
  backend: [
    'How would you design database indexes for a read-heavy API, and what trade-offs would you accept?',
    'Explain how JWT authentication works end-to-end and what happens when a token is stolen.',
    'Design a rate limiter for a public API handling 10,000 requests per second.',
    'An API p95 latency jumps from 80ms to 900ms with no deploy. How do you isolate the cause?'
  ],
  fullstack: [
    'Explain how a typical full-stack request flows from browser to database and back.',
    'Walk me through shipping a feature end-to-end: API, DB, UI, and rollout safety.',
    'How would you design auth for a full-stack app that supports web and mobile clients?',
    'Design multi-tenant isolation across DB, API, and frontend for a SaaS product.'
  ],
  java: [
    'Explain the difference between JDK, JRE, and JVM.',
    'Walk through diagnosing a memory leak in a long-running Spring service.',
    'How would you design a REST service with Spring Boot including validation and error handling?',
    'A Java service shows rising old-gen memory over 12 hours. How do you prove the leak and fix it?'
  ],
  python: [
    'Explain the GIL at a high level and what it means for CPU-bound work.',
    'How would you structure a production FastAPI or Django service including settings and error handling?',
    'Explain async vs sync Python web handlers and when async actually helps.',
    'Design a Python-based pipeline that processes millions of events per hour with backpressure.'
  ],
  'data-analyst': [
    'Explain the difference between INNER JOIN and LEFT JOIN with a business example.',
    'Walk through how you would define and validate a new product metric end-to-end.',
    'How would you investigate a sudden drop in a weekly active users chart?',
    'A growth metric is up but revenue is flat. How do you structure the investigation?'
  ],
  'data-scientist': [
    'Explain train/validation/test splits and why they matter.',
    'Walk through how you would choose an evaluation metric for a fraud model.',
    'How do you detect and handle data leakage in a time-based problem?',
    'A model looks great offline but hurts a business KPI online. How do you diagnose?'
  ],
  devops: [
    'What is CI/CD and why do teams invest in it?',
    'Walk through designing a CI pipeline that is fast but still catches regressions.',
    'How would you design zero-downtime deployments for a stateful service?',
    'Design progressive delivery for a high-risk service with automatic rollback criteria.'
  ],
  security: [
    'Explain the difference between authentication and authorization.',
    'Walk through threat modeling a new external API.',
    'How would you prioritize a backlog of vulnerabilities for a product team?',
    'A production service may have been breached. Walk through the first 24 hours of response.'
  ],
  cloud: [
    'Explain the difference between IaaS, PaaS, and SaaS with examples.',
    'Walk through designing a highly available web tier on a major cloud provider.',
    'How would you structure IAM for a team that needs least privilege but still moves fast?',
    'Design a multi-region active-active architecture and explain consistency and failover trade-offs.'
  ],
  mobile: [
    'Explain the mobile app lifecycle at a high level (foreground, background, killed).',
    'Walk through designing offline sync for a mobile app that edits records in the field.',
    'How would you diagnose a performance issue that only appears on mid-range Android devices?',
    'Design a mobile architecture for real-time collaboration with flaky networks.'
  ],
  software: [
    'Explain the difference between an array and a hash map and when you would use each.',
    'Walk through how you would debug a production issue with limited reproduction steps.',
    'How do you design interfaces so modules stay loosely coupled?',
    'Design a system that must stay available during dependency outages.'
  ]
};

function getLocalInterviewQuestion(mode: string, difficulty: string, index = 0, role = 'Full Stack Developer'): InterviewQuestion {
  const bank = localInterviewBank[mode] || localInterviewBank.Technical;
  const tier = [...(bank[difficulty] || bank.Medium)];
  if (mode === 'Technical') {
    const extra = roleTechnicalExtra[roleStreamClient(role)] || roleTechnicalExtra.software;
    for (const q of extra) {
      if (!tier.includes(q)) tier.push(q);
    }
  } else {
    for (let i = 0; i < tier.length; i += 1) {
      tier[i] = tier[i]
        .replace(/\bthis role\b/gi, `the ${role} role`)
        .replace(/\bthis team\b/gi, `a ${role} team`);
    }
  }
  const offset = (Date.now() + index * 17) % tier.length;
  return {
    id: `local-q-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    question: tier[offset],
    mode,
    difficulty,
    questionType: 'standard',
    isFollowUp: false
  };
}

export async function startInterviewSession(payload: InterviewStartOptions) {
  const data = await fetchJson<any>('/interview/start', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (data && data.firstQuestion) return data;
  const role = payload.role || 'Full Stack Developer';
  const question = getLocalInterviewQuestion(payload.mode === 'Panel' ? 'Technical' : payload.mode, payload.difficulty || 'Medium', 0, role);
  return {
    sessionId: `local-${Date.now()}`,
    mode: payload.mode,
    role,
    difficulty: payload.difficulty || 'Medium',
    plannedQuestions: payload.count || 3,
    totalQuestions: 1,
    questions: [question],
    firstQuestion: question
  };
}

export async function getNextInterviewQuestion(payload: {
  mode: string;
  difficulty: string;
  role?: string;
  questionType?: 'standard';
  history?: any[];
  questionIndex?: number;
  resumeContext?: any;
}) {
  const data = await fetchJson<InterviewQuestion>('/interview/next', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (data && data.question) return data;
  const actualMode = payload.mode === 'Panel' ? ['Technical', 'Behavioral', 'HR'][(payload.questionIndex || 0) % 3] : payload.mode;
  return getLocalInterviewQuestion(actualMode, payload.difficulty || 'Medium', payload.questionIndex || 0, payload.role || 'Full Stack Developer');
}

export async function submitInterviewAnswer(payload: {
  question: string;
  answer: string;
  mode: string;
  difficulty: string;
  role?: string;
  questionType?: 'standard';
  resumeContext?: any;
  previousAnswer?: string;
  elapsedSeconds?: number;
  fillerCount?: number;
  isFollowUp?: boolean;
  parentQuestion?: string;
  followUpAlreadyAsked?: boolean;
}) {
  const data = await fetchJson<any>('/interview/evaluate', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (data) return data;

  const trimmed = payload.answer.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).length : 0;
  const fillerCount = (trimmed.match(/\b(um|uh|like|you know|basically|actually|sort of|kind of)\b/gi) || []).length;
  const questionKeywords = payload.question.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 3 && !['what','how','does','your','with','the','and','for','tell','about','explain'].includes(w));
  const lower = trimmed.toLowerCase();
  const relevance = questionKeywords.length ? questionKeywords.filter(w => lower.includes(w)).length / questionKeywords.length : 0;

  const isExplicitNonAnswer = /^(i\s+don'?t\s+know|no\s+idea|idk|pass|skip|n\/?a|not\s+sure|no\s+comment)[\s.!?]*$/i.test(trimmed)
    || /^(i\s+have\s+no\s+idea|i\s+cannot\s+answer|i\s+can'?t\s+answer)/i.test(trimmed);
  const isUnrelatedOrNonAnswer =
    isExplicitNonAnswer ||
    (wordCount > 0 && questionKeywords.length > 0 && relevance === 0 && wordCount < 25) ||
    (wordCount >= 8 && questionKeywords.length >= 2 && relevance === 0) ||
    (wordCount >= 15 && questionKeywords.length >= 3 && relevance < 0.12) ||
    (wordCount > 0 && fillerCount >= Math.max(3, Math.floor(wordCount * 0.4)));

  const tooWeak = wordCount <= 3 || (wordCount < 10 && relevance === 0) || isUnrelatedOrNonAnswer;
  if (tooWeak) {
    const hardZero = isUnrelatedOrNonAnswer || wordCount === 0;
    return {
      overallScore: hardZero ? 0 : Math.min(8, 2 + wordCount),
      techScore: 0,
      commScore: hardZero ? 0 : 5,
      confScore: 0,
      structScore: 0,
      strengths: [],
      improvements: hardZero
        ? [
            wordCount === 0
              ? 'No answer was submitted. In a real interview that is an automatic failure.'
              : 'This answer does not address the question. It is off-topic or a non-answer. Score is zero.',
            'Answer the exact question asked. Unrelated content, pure filler, or "I don\'t know" with no attempt scores 0 under MNC standards.'
          ]
        : ['This does not substantively answer the question.', 'Give a direct answer, then support it with specific reasoning or evidence.'],
      modelAnswerHint: payload.mode === 'Technical' ? 'State the mechanism or decision, explain why, and support it with a concrete example.' : 'Give one real example, state your role, what you did, and the result.',
      sampleAnswer: '',
      followUpQuestion: null,
      nextDifficulty: hardZero ? 'Easy' : payload.difficulty,
      fillerCount,
      hireSignal: 'FAIL',
      evidenceGap: hardZero ? 'Answer is absent or completely unrelated to the question.' : (wordCount === 0 ? 'No answer was provided.' : 'The answer contains too little usable evidence.'),
      probeType: null,
      evaluatedBy: 'offline-heuristic'
    };
  }
  const structure = /\b(first|second|then|finally|because|therefore|for example|situation|task|action|result|trade[- ]off|complexity)\b/i.test(trimmed);
  let base = 15 + relevance * 45 + Math.min(25, wordCount * 0.35) + (structure ? 10 : 0) - Math.min(12, fillerCount);
  // Cap rewards when relevance is still very weak
  if (relevance < 0.2) base = Math.min(base, 20);
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
  const overallScore = clamp(base);
  const index = ['Easy','Medium','Hard'].indexOf(payload.difficulty);
  const nextDifficulty = overallScore >= 80 && index < 2 ? ['Easy','Medium','Hard'][index + 1] : overallScore < 45 && index > 0 ? ['Easy','Medium','Hard'][index - 1] : payload.difficulty;
  return {
    overallScore,
    techScore: clamp(base + (payload.mode === 'Technical' ? relevance * 10 : 0)),
    commScore: clamp(base - fillerCount * 2),
    confScore: clamp(base - 5),
    structScore: clamp(base + (structure ? 10 : -8)),
    strengths: relevance >= 0.55 ? ['The answer engages with the actual question.'] : [],
    improvements: [
      relevance < 0.55 ? 'Address the exact requirement instead of staying at a generic level.' : '',
      wordCount < 35 ? 'The answer is too thin to prove depth under interview conditions.' : '',
      fillerCount >= 4 ? `Too many filler phrases were detected (${fillerCount}).` : ''
    ].filter(Boolean).slice(0, 3),
    modelAnswerHint: payload.mode === 'Technical' ? 'Cover mechanism, reasoning, trade-offs, edge cases, and a concrete example.' : 'Use a specific example with clear ownership, actions, and measurable outcome.',
    sampleAnswer: '',
    followUpQuestion: (() => {
      if (payload.isFollowUp || overallScore >= 88) return null;
      const techProbes = [
        'You described the approach. What alternative did you consider, and what specific trade-off made you reject it?',
        'You made that claim — how did you verify it, and what was the baseline versus the result?',
        'What would break first if load increased 10×, and how would you detect it?',
        'Which part of that solution did you personally own, versus the team?',
        'What is the main failure mode of the approach you described?'
      ];
      const behProbes = [
        'What did you personally do, and what measurable outcome followed?',
        'What would the other person in that story say you did well and poorly?',
        'If you faced the same situation again, what would you change first?',
        'Where was the hardest decision, and what information were you missing?'
      ];
      const hrProbes = [
        'Give one specific situation from your experience that proves that, including what went wrong.',
        'What feedback have you received that contradicts the strength you just described?',
        'Why this role specifically, beyond generic interest in the field?',
        'What would make you struggle in this role in the first six months?'
      ];
      const pool = payload.mode === 'Technical' ? techProbes : payload.mode === 'Behavioral' ? behProbes : hrProbes;
      return pool[Math.floor(Math.random() * pool.length)];
    })(),
    nextDifficulty,
    fillerCount,
    hireSignal: overallScore >= 80 ? 'STRONG' : overallScore >= 60 ? 'MIXED' : overallScore >= 35 ? 'WEAK' : 'FAIL',
    evidenceGap: overallScore < 88 ? 'The answer leaves a specific point that should be tested further.' : 'none',
    probeType: payload.isFollowUp ? null : (overallScore < 88 ? 'evidence' : null),
    evaluatedBy: 'offline-heuristic'
  };
}

export async function summarizeInterview(payload: {
  role?: string;
  interviewStyle?: string;
  transcript: any[];
  resumeContext?: any;
}) {
  const data = await fetchJson<any>('/interview/summary', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
  if (data) return data;
  const scores = payload.transcript.map(t => Number(t.evaluation?.overallScore || 0));
  const overallScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
  const hireSignals = payload.transcript.map(t => t.evaluation?.hireSignal).filter(Boolean);
  const failCount = hireSignals.filter((s: string) => s === 'FAIL' || s === 'WEAK').length;
  const strongCount = hireSignals.filter((s: string) => s === 'STRONG').length;
  let result: 'PASS' | 'CONDITIONAL' | 'FAIL' = 'FAIL';
  let readiness = 'NOT READY';
  if (overallScore >= 75 && failCount === 0) {
    result = 'PASS';
    readiness = 'READY';
  } else if (overallScore >= 60 && failCount <= 1) {
    result = 'CONDITIONAL';
    readiness = 'BORDERLINE';
  }
  return {
    overallScore,
    result,
    readiness,
    verdict: result === 'PASS'
      ? 'This performance clears a solid first-round bar for the target role. Remaining gaps can still be probed in onsite loops.'
      : result === 'CONDITIONAL'
        ? 'Borderline. Real interviews may still lean No Hire until consistency improves.'
        : 'Below the bar on this session. Depth, ownership, or evidence was missing on multiple answers.',
    strengths: payload.transcript.flatMap(t => t.evaluation?.strengths || []).slice(0, 4),
    criticalGaps: payload.transcript.flatMap(t => t.evaluation?.improvements || []).slice(0, 5),
    nextSteps: [
      'Re-run every question that scored under 70 under the exact same time limit.',
      'Replace every generic claim with a concrete example that includes your role, action, and measurable result.',
      'Practice varied follow-up probes: ownership, metrics, trade-offs, and failure modes.',
      'Do not treat yourself as interview-ready until average is consistently at or above 75 with zero FAIL signals.'
    ],
    recommendation: result === 'PASS'
      ? 'You may proceed to real interviews for this role while closing remaining gaps.'
      : result === 'CONDITIONAL'
        ? 'Close the critical gaps and re-take a full mock before real loops.'
        : 'Intensive deliberate practice is required before real interviews for this role.',
    companySuggestions: {
      note: overallScore >= 75
        ? 'Your score supports targeting stronger product companies for this role.'
        : overallScore >= 60
          ? 'Target solid mid-size product teams while you close gaps.'
          : 'Prioritize mid-size teams and keep practicing before high-bar loops.',
      companies: []
    }
  };
}

// ---------------------------------------------------------------------------
// Skill Gap & Practice Lab AI APIs
// ---------------------------------------------------------------------------

export async function fetchSkillGapEngineData(
  targetRole = "Full Stack Developer", 
  dreamCompany = "Amazon", 
  customTargetRole = "", 
  customDreamCompany = "",
  studentId = ""
) {
  const params = new URLSearchParams({ targetRole, dreamCompany });
  if (customTargetRole) params.append('customTargetRole', customTargetRole);
  if (customDreamCompany) params.append('customDreamCompany', customDreamCompany);
  if (studentId) params.append('studentId', studentId);
  const data = await fetchJson<any>(`/skill-gap?${params.toString()}`);
  return data;
}

export async function uploadResumeSkills(resumeText: string) {
  const data = await fetchJson<any>('/skill-gap/upload', {
    method: 'POST',
    body: JSON.stringify({ resumeText })
  });
  return data;
}

export async function saveCompletedCourses(courses: string[]) {
  const data = await fetchJson<any>('/skill-gap/courses', {
    method: 'POST',
    body: JSON.stringify({ courses })
  });
  return data || { success: true, count: courses.length };
}

export async function syncGithubProfile(username: string) {
  const data = await fetchJson<any>('/skill-gap/github/sync', {
    method: 'POST',
    body: JSON.stringify({ username })
  });
  return data;
}

export async function getSkillVaultItems() {
  return fetchJson<{ success: boolean; items?: any[]; error?: string }>('/student/skill-vault');
}

export async function saveSkillVaultItems(items: any[]) {
  return fetchJson<{ success: boolean; count?: number; error?: string }>('/student/skill-vault', {
    method: 'PUT',
    body: JSON.stringify({ items })
  });
}

export async function analyzeResumeWithServer(payload: any) {
  return fetchJson<any>('/resume/analyze', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function saveResumeToServer(resumeData: any) {
  return fetchJson<{ success: boolean; resumeData?: any; error?: string }>('/resume/save', {
    method: 'POST',
    body: JSON.stringify({ resumeData })
  });
}

export async function saveCommunicationSessionToServer(payload: {
  topic: string;
  overallScore: number;
  confidenceScore?: number;
  fluencyScore?: number;
  vocabularyScore?: number;
  clarityScore?: number;
  feedback?: string[];
}) {
  return fetchJson<{ success: boolean; session?: any; error?: string }>('/communication/save', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export async function analyzeCommunicationOnServer(payload: {
  topic: string;
  transcript: string;
  elapsedSeconds: number;
}) {
  return fetchJson<any>('/communication/analyze', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}


export async function reanalyzeSkillProfile(payload: {
  studentId?: string;
  targetRole?: string;
  customTargetRole?: string;
  dreamCompany?: string;
  customDreamCompany?: string;
  userEvidence?: any;
} | string, dreamCompany?: string) {
  const bodyPayload = typeof payload === 'string'
    ? { targetRole: payload, dreamCompany: dreamCompany || 'Amazon' }
    : payload;

  const data = await fetchJson<any>('/skill-gap/reanalyze', {
    method: 'POST',
    body: JSON.stringify(bodyPayload)
  });
  return data;
}

// ==========================================
// AI INTERNSHIP FINDER (Real Public ATS APIs)
// ==========================================

export interface InternshipMatchBreakdown {
  score: number | null;
  scoreBasis: string;
  matchingSkills: string[];
  missingSkills: string[];
  roleMatch: boolean;
  explanation: string;
  roadmapSuggestions: Array<{
    skill: string;
    topic: string;
    targetView: 'learn' | 'roadmap';
    secondaryView: 'learn' | 'roadmap';
    actionLabel: string;
  }>;
}

export interface LiveInternship {
  id: string;
  externalId: string;
  source: 'Greenhouse' | 'Lever' | 'Ashby' | string;
  sourceBoard: string;
  sourceUrl: string;
  applyUrl: string;
  company: string;
  title: string;
  department: string | null;
  location: string;
  countryScope: 'India' | 'Global' | 'Remote' | string;
  workMode: 'Remote' | 'Hybrid' | 'On-site' | string;
  descriptionExcerpt: string | null;
  skills: string[];
  stipend: string | null;
  deadline: string | null;
  postedAt: string | null;
  fetchedAt: string | null;
  match: InternshipMatchBreakdown;
  interaction: {
    saved: boolean;
    status: 'discovered' | 'saved' | 'applied' | 'interviewing' | 'offer';
    reminderAt: string | null;
    notes: string;
    appliedAt: string | null;
  };
}

export interface InternshipsResponse {
  success: boolean;
  items: LiveInternship[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  counts: { all: number; recommended: number; saved: number; applied: number };
  availableSkills: string[];
  profile: {
    hasProfileEvidence: boolean;
    skillsCount: number;
    skills: string[];
    targetCareer: string;
  };
  freshness: { lastSyncedAt: string | null; sources: string[] };
  error?: string;
}

export async function fetchInternships(params: {
  q?: string;
  locationScope?: string;
  workMode?: string;
  source?: string;
  skill?: string;
  tab?: string;
  sort?: string;
  page?: number;
  limit?: number;
} = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') sp.append(k, String(v));
  });
  return fetchJson<InternshipsResponse>(`/internships?${sp.toString()}`);
}

export async function refreshInternships() {
  return fetchJson<{ success: boolean; totalFetched?: number; error?: string }>('/internships/refresh', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function updateInternshipAction(
  id: string,
  payload: {
    saved?: boolean;
    status?: 'discovered' | 'saved' | 'applied' | 'interviewing' | 'offer';
    reminderAt?: string | null;
    notes?: string;
  }
) {
  return fetchJson<{ success: boolean; interaction?: LiveInternship['interaction']; error?: string }>(
    `/internships/${encodeURIComponent(id)}/action`,
    { method: 'PUT', body: JSON.stringify(payload) }
  );
}

// ==========================================
// GLOBAL HACKATHON FINDER (Devpost, MLH, Unstop)
// ==========================================

export interface HackathonMatchBreakdown {
  score: number | null;
  scoreBasis: string;
  matchingSkills: string[];
  missingSkills: string[];
  eligibilityMatch: boolean;
  locationMatch?: boolean;
  explanation: string;
  prepResources: Array<{
    skill: string;
    title: string;
    targetView: 'projects' | 'practice' | 'learn';
    actionLabel: string;
  }>;
}

export interface LiveHackathon {
  id: string;
  externalId: string;
  source: 'Devpost' | 'MLH' | 'Unstop' | string;
  sourceUrl: string;
  registerUrl: string;
  title: string;
  organizer: string | null;
  location: string;
  regionScope: 'India' | 'Global' | 'Online' | string;
  format: 'Online' | 'In-Person' | 'Hybrid' | 'Unspecified' | string;
  participationMode?: 'online' | 'offline' | 'hybrid' | 'unspecified';
  isExpired?: boolean;
  status: 'Open' | 'Upcoming' | 'Closed' | string;
  startsAt: string | null;
  endsAt: string | null;
  registrationDeadline: string | null;
  dateLabel: string | null;
  themes: string[];
  skills: string[];
  eligibility: string[];
  prizeText: string | null;
  teamSize: string | null;
  registrationsCount: number | null;
  bannerUrl: string | null;
  descriptionExcerpt: string | null;
  fetchedAt: string | null;
  match: HackathonMatchBreakdown;
  interaction: {
    saved: boolean;
    status: 'discovered' | 'saved' | 'registered' | 'submitted';
    reminderAt: string | null;
    teamNote: string;
    registeredAt: string | null;
  };
}

export interface HackathonsResponse {
  success: boolean;
  items: LiveHackathon[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  counts: {
    all: number;
    recommended: number;
    saved: number;
    registered: number;
    online?: number;
    offline?: number;
    unspecified?: number;
  };
  availableThemes: string[];
  profile: {
    hasProfileEvidence: boolean;
    skillsCount: number;
    skills: string[];
    targetCareer: string;
  };
  freshness: { lastSyncedAt: string | null; sources: string[] };
  error?: string;
}

export async function fetchHackathons(params: {
  q?: string;
  mode?: 'all' | 'online' | 'offline';
  preferredLocation?: string;
  region?: string;
  format?: string;
  status?: string;
  source?: string;
  theme?: string;
  tab?: string;
  sort?: string;
  page?: number;
  limit?: number;
} = {}) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') sp.append(k, String(v));
  });
  return fetchJson<HackathonsResponse>(`/hackathons?${sp.toString()}`);
}

export async function refreshHackathons() {
  return fetchJson<{ success: boolean; totalFetched?: number; error?: string }>('/hackathons/refresh', {
    method: 'POST',
    body: JSON.stringify({}),
  });
}

export async function updateHackathonAction(
  id: string,
  payload: {
    saved?: boolean;
    status?: 'discovered' | 'saved' | 'registered' | 'submitted';
    reminderAt?: string | null;
    teamNote?: string;
  }
) {
  return fetchJson<{ success: boolean; interaction?: LiveHackathon['interaction']; error?: string }>(
    `/hackathons/${encodeURIComponent(id)}/action`,
    { method: 'PUT', body: JSON.stringify(payload) }
  );
}

// ==========================================
// ROADMAP CERTIFICATION RECOMMENDATIONS
// ==========================================

export type CertificationTrackerStatus = 'recommended' | 'registered' | 'in_progress' | 'completed' | 'verified';

export interface CertificationRecommendation {
  id: string;
  title: string;
  provider: string;
  officialUrl: string | null;
  linkVerified: boolean;
  ctaLabel: string;
  shortDescription: string;
  skillsCovered: string[];
  whyRecommended: string;
  isRelevantToGoal: boolean;
  difficulty: string;
  estimatedDuration: string;
  pricingTier: 'free' | 'paid';
  priceLabel: string;
  prerequisites: string;
  careerRelevanceScore: number;
  readinessStatus: 'ready' | 'almost' | 'not_yet' | 'insufficient_data';
  readinessLabel: string;
  assessmentScoreUsed: number | null;
  prepTopics: string[];
  tracker: {
    status: CertificationTrackerStatus;
    credentialUrl: string | null;
    verified: boolean;
    notes: string;
  };
}

export interface CertificationsResponse {
  success: boolean;
  items: CertificationRecommendation[];
  totalMatchingCatalog: number;
  targetRole: string;
  moduleContext: string | null;
  priceFilter: 'all' | 'free' | 'paid';
  error?: string;
}

export async function fetchRoadmapCertifications(params: {
  targetCareer?: string;
  moduleTitle?: string;
  price?: 'all' | 'free' | 'paid';
  limit?: number;
  ai?: boolean;
} = {}) {
  const sp = new URLSearchParams();
  if (params.targetCareer) sp.set('targetCareer', params.targetCareer);
  if (params.moduleTitle) sp.set('moduleTitle', params.moduleTitle);
  if (params.price) sp.set('price', params.price);
  if (params.limit) sp.set('limit', String(params.limit));
  if (params.ai) sp.set('ai', 'true');
  return fetchJson<CertificationsResponse>(`/roadmap/certifications?${sp.toString()}`);
}

export async function updateCertificationTracker(
  certId: string,
  payload: { status: CertificationTrackerStatus; credentialUrl?: string; notes?: string }
) {
  return fetchJson<{
    success: boolean;
    tracker?: {
      certId: string;
      status: CertificationTrackerStatus;
      credentialUrl: string | null;
      verified: boolean;
      notes: string | null;
      updatedAt: string;
    };
    error?: string;
  }>(`/roadmap/certifications/${encodeURIComponent(certId)}/track`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

// ---------------------------------------------------------------------------
// Student Dashboard — Skill Revision Reminders (Skill Decay Alerts)
// ---------------------------------------------------------------------------

export interface SkillRevisionAlert {
  skillId: string;
  skill: string;
  practiceTopic: string;
  status: 'Revision recommended';
  lastDemonstratedAt: string;
  lastDemonstratedRelative: string;
  daysSinceLastDemonstrated: number;
  evidenceSource: string;
  priorScore: number | null;
  roleRelevant: boolean;
  evidenceCount: number;
  mistakeReviewAction: string;
  recommendedActions: string[];
}

export interface SkillRevisionAlertsResponse {
  success: boolean;
  alerts: SkillRevisionAlert[];
  totalEligible: number;
  thresholds: {
    staleDays: number;
    recentWindowDays: number;
  };
  error?: string;
}

export async function fetchSkillRevisionAlerts() {
  return fetchJson<SkillRevisionAlertsResponse>('/dashboard/skill-revision-alerts');
}

export async function snoozeSkillRevisionAlert(skillId: string, days = 14) {
  return fetchJson<{
    success: boolean;
    snooze?: { skillId: string; snoozedUntil: string; snoozeDays: number };
    error?: string;
  }>('/dashboard/skill-revision-alerts/snooze', {
    method: 'POST',
    body: JSON.stringify({ skillId, days }),
  });
}




