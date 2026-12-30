import { API_BASE } from './api';

export type ContributionStatus =
  | 'Saved'
  | 'Planning'
  | 'In Progress'
  | 'Pull Request Opened'
  | 'Changes Requested'
  | 'Merged'
  | 'Closed'
  | 'Completed';

export const CONTRIBUTION_STATUSES: ContributionStatus[] = [
  'Saved',
  'Planning',
  'In Progress',
  'Pull Request Opened',
  'Changes Requested',
  'Merged',
  'Closed',
  'Completed',
];

export interface OpenSourceGitHubStatus {
  connected: boolean;
  githubUsername?: string;
  avatarUrl?: string | null;
  profileUrl?: string | null;
  scopes?: string[];
  connectedAt?: string;
}

export interface RecommendedRepo {
  fullName: string;
  owner: string;
  name: string;
  description: string;
  primaryLanguage: string;
  languages: string[];
  stars: number;
  forks: number;
  openIssuesCount: number;
  topics: string[];
  pushedAt: string | null;
  repoUrl: string;
  contributingUrl: string | null;
  beginnerSuitability: string;
  matchedSignals: string[];
  whyMatches: string;
  whySource: 'deterministic' | 'ai_grounded';
}

export interface SavedRepo {
  id: string;
  fullName: string;
  repoUrl: string;
  description: string;
  primaryLanguage: string;
  stars: number;
  forks: number;
  topics: string[];
  contributingUrl: string | null;
  pushedAt: string | null;
  savedAt: string;
}

export interface GoodFirstIssue {
  issueUrl: string;
  issueNumber: number;
  title: string;
  state: 'open';
  repoFullName: string;
  repoUrl: string;
  labels: string[];
  language: string;
  requiredSkillsEstimate: string[];
  difficultyEstimate: string;
  summaryExcerpt: string;
  commentsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface IssuePrepGuidance {
  problemSummary: string;
  whyItMatters: string;
  requiredKnowledge: string[];
  conceptsFirst: string[];
  relevantFiles: string[];
  stepByStepPlan: string[];
  preChecks: string[];
  contributionGuidelinesSummary: string;
  learningResources: Array<{ skill: string; suggestion: string }>;
  aiSource: 'ai_grounded' | 'deterministic_fallback';
  uncertaintyNote: string;
}

export interface TrackedContribution {
  id: string;
  issueUrl: string;
  issueNumber: number | null;
  issueTitle: string;
  issueState: string;
  repoFullName: string;
  repoUrl: string;
  labels: string[];
  language: string;
  difficultyEstimate: string;
  status: ContributionStatus;
  prUrl: string | null;
  prNumber: number | null;
  prState: string | null;
  prMerged: boolean;
  verificationSource: 'manual' | 'github_verified';
  notes: string;
  githubSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ContributionImpactData {
  success: boolean;
  githubConnected: boolean;
  githubUsername: string | null;
  summary: {
    totalTracked: number;
    savedReposCount: number;
    inProgressCount: number;
    prOpenedCount: number;
    mergedPrCount: number;
    completedCount: number;
    uniqueReposCount: number;
    verifiedCount: number;
    manualCount: number;
  };
  byStatus: Record<string, number>;
  languages: Array<{ language: string; count: number }>;
  repositories: string[];
  recentHistory: TrackedContribution[];
  honestyDisclaimer: string;
}

export interface OpenSourceOverviewResponse {
  success: boolean;
  github: OpenSourceGitHubStatus;
  impact: ContributionImpactData;
  savedRepos: SavedRepo[];
  contributions: TrackedContribution[];
  profileContext: {
    targetCareer: string;
    preferredLanguages: string[];
    skills: string[];
  };
  error?: string;
}

async function osFetch<T>(path: string, options?: RequestInit): Promise<T | null> {
  try {
    const token = localStorage.getItem('pathfinder_token');
    const res = await fetch(`${API_BASE}/open-source${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options?.headers as Record<string, string> || {}),
      },
    });
    if (res.status === 401) {
      localStorage.removeItem('pathfinder_token');
      localStorage.removeItem('pathfinder_auth_session');
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('pathfinder_logout'));
      return null;
    }
    const text = await res.text();
    if (!text) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export function fetchOpenSourceOverview() {
  return osFetch<OpenSourceOverviewResponse>('/overview');
}

export function requestGitHubConnectUrl() {
  return osFetch<{ success: boolean; configured?: boolean; authorizeUrl?: string; error?: string }>('/github/connect');
}

export function disconnectGitHubAccount() {
  return osFetch<{ success: boolean; disconnected?: boolean }>('/github/disconnect', { method: 'DELETE' });
}

export function fetchRecommendedRepos(params: { q?: string; language?: string; sort?: 'stars' | 'updated'; limit?: number } = {}) {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.language && params.language !== 'all') sp.set('language', params.language);
  if (params.sort) sp.set('sort', params.sort);
  if (params.limit) sp.set('limit', String(params.limit));
  return osFetch<{
    success: boolean;
    repos?: RecommendedRepo[];
    totalCount?: number;
    rateLimit?: { remaining: number | null; authenticated: boolean };
    error?: string;
  }>(`/repositories?${sp.toString()}`);
}

export function fetchGoodFirstIssues(params: {
  q?: string;
  language?: string;
  label?: string;
  repo?: string;
  difficulty?: string;
  issueType?: string;
  sort?: 'updated' | 'created';
  limit?: number;
} = {}) {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.language && params.language !== 'all') sp.set('language', params.language);
  if (params.label) sp.set('label', params.label);
  if (params.repo) sp.set('repo', params.repo);
  if (params.difficulty && params.difficulty !== 'all') sp.set('difficulty', params.difficulty);
  if (params.issueType && params.issueType !== 'all') sp.set('issueType', params.issueType);
  if (params.sort) sp.set('sort', params.sort);
  if (params.limit) sp.set('limit', String(params.limit));
  return osFetch<{
    success: boolean;
    issues?: GoodFirstIssue[];
    totalCount?: number;
    rateLimit?: { remaining: number | null; authenticated: boolean };
    error?: string;
  }>(`/issues?${sp.toString()}`);
}

export function prepareIssueWithAI(payload: { repoFullName?: string; issueNumber?: number; issueUrl?: string }) {
  return osFetch<{
    success: boolean;
    issue?: {
      issueUrl: string;
      issueNumber: number;
      title: string;
      state: string;
      repoFullName: string;
      repoUrl: string;
      language: string;
      labels: string[];
    };
    prep?: IssuePrepGuidance;
    error?: string;
  }>('/prepare', { method: 'POST', body: JSON.stringify(payload) });
}

export function saveOpenSourceRepo(repo: RecommendedRepo) {
  return osFetch<{ success: boolean; repos?: SavedRepo[]; error?: string }>('/saved-repos', {
    method: 'POST',
    body: JSON.stringify(repo),
  });
}

export function deleteSavedOpenSourceRepo(id: string) {
  return osFetch<{ success: boolean }>(`/saved-repos/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export function trackOpenSourceIssue(issue: {
  issueUrl: string;
  issueTitle: string;
  issueState?: string;
  labels?: string[];
  language?: string;
  difficultyEstimate?: string;
  status?: ContributionStatus;
  notes?: string;
}) {
  return osFetch<{ success: boolean; contribution?: TrackedContribution; error?: string }>('/contributions', {
    method: 'POST',
    body: JSON.stringify(issue),
  });
}

export function updateTrackedContribution(
  id: string,
  payload: { status?: ContributionStatus; notes?: string; prUrl?: string | null }
) {
  return osFetch<{ success: boolean; contribution?: TrackedContribution; error?: string }>(
    `/contributions/${encodeURIComponent(id)}`,
    { method: 'PATCH', body: JSON.stringify(payload) }
  );
}

export function syncContributionPrWithGitHub(id: string, prUrl?: string) {
  return osFetch<{ success: boolean; contribution?: TrackedContribution; error?: string }>(
    `/contributions/${encodeURIComponent(id)}/sync-pr`,
    { method: 'POST', body: JSON.stringify({ prUrl }) }
  );
}

export function deleteTrackedContribution(id: string) {
  return osFetch<{ success: boolean }>(`/contributions/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
