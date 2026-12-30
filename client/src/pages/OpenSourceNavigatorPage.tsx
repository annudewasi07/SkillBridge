import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BarChart3,
  Bookmark,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Compass,
  ExternalLink,
  FileCode2,
  FolderGit2,
  GitBranch,
  GitFork,
  GitMerge,
  GitPullRequest,
  Info,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Unlink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  CONTRIBUTION_STATUSES,
  ContributionImpactData,
  ContributionStatus,
  deleteSavedOpenSourceRepo,
  deleteTrackedContribution,
  disconnectGitHubAccount,
  fetchGoodFirstIssues,
  fetchOpenSourceOverview,
  fetchRecommendedRepos,
  GoodFirstIssue,
  IssuePrepGuidance,
  OpenSourceGitHubStatus,
  prepareIssueWithAI,
  RecommendedRepo,
  requestGitHubConnectUrl,
  SavedRepo,
  saveOpenSourceRepo,
  syncContributionPrWithGitHub,
  TrackedContribution,
  trackOpenSourceIssue,
  updateTrackedContribution,
} from '../services/openSourceApi';

type SubView = 'dashboard' | 'repos' | 'issues' | 'prep' | 'tracker' | 'impact';

const LANGUAGE_OPTIONS = ['all', 'JavaScript', 'TypeScript', 'Python', 'Java', 'Go', 'C++', 'Rust'];

const STATUS_BADGE: Record<ContributionStatus, string> = {
  Saved: 'border-slate-200 bg-slate-100 text-slate-700',
  Planning: 'border-indigo-200 bg-indigo-50 text-indigo-700',
  'In Progress': 'border-amber-200 bg-amber-50 text-amber-800',
  'Pull Request Opened': 'border-blue-200 bg-blue-50 text-blue-800',
  'Changes Requested': 'border-rose-200 bg-rose-50 text-rose-700',
  Merged: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  Closed: 'border-slate-300 bg-slate-200 text-slate-700',
  Completed: 'border-teal-200 bg-teal-50 text-teal-800',
};

export const OpenSourceNavigatorPage: React.FC = () => {
  const { setCurrentView } = useAuth();
  const [subView, setSubView] = useState<SubView>('dashboard');

  // Overview / Persistent State
  const [github, setGithub] = useState<OpenSourceGitHubStatus>({ connected: false });
  const [impact, setImpact] = useState<ContributionImpactData | null>(null);
  const [savedRepos, setSavedRepos] = useState<SavedRepo[]>([]);
  const [contributions, setContributions] = useState<TrackedContribution[]>([]);
  const [profileCtx, setProfileCtx] = useState<{ targetCareer: string; preferredLanguages: string[]; skills: string[] }>({
    targetCareer: '',
    preferredLanguages: [],
    skills: [],
  });
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Repositories State
  const [repos, setRepos] = useState<RecommendedRepo[]>([]);
  const [reposLoading, setReposLoading] = useState(false);
  const [reposError, setReposError] = useState<string | null>(null);
  const [repoQ, setRepoQ] = useState('');
  const [repoLang, setRepoLang] = useState('all');
  const [repoSort, setRepoSort] = useState<'stars' | 'updated'>('stars');

  // Issues State
  const [issues, setIssues] = useState<GoodFirstIssue[]>([]);
  const [issuesLoading, setIssuesLoading] = useState(false);
  const [issuesError, setIssuesError] = useState<string | null>(null);
  const [issueQ, setIssueQ] = useState('');
  const [issueLang, setIssueLang] = useState('all');
  const [issueLabel, setIssueLabel] = useState('good first issue');
  const [issueRepo, setIssueRepo] = useState('');
  const [issueDifficulty, setIssueDifficulty] = useState('all');
  const [issueType, setIssueType] = useState('all');
  const [issueSort, setIssueSort] = useState<'updated' | 'created'>('updated');

  // Prep Assistant State
  const [prepLoading, setPrepLoading] = useState(false);
  const [prepError, setPrepError] = useState<string | null>(null);
  const [prepTarget, setPrepTarget] = useState<{
    issueUrl: string;
    issueNumber: number;
    title: string;
    state: string;
    repoFullName: string;
    repoUrl: string;
    language: string;
    labels: string[];
  } | null>(null);
  const [prepGuidance, setPrepGuidance] = useState<IssuePrepGuidance | null>(null);

  // Tracker edit buffers
  const [prDrafts, setPrDrafts] = useState<Record<string, string>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    const res = await fetchOpenSourceOverview();
    if (res && res.success) {
      setGithub(res.github || { connected: false });
      setImpact(res.impact);
      setSavedRepos(res.savedRepos || []);
      setContributions(res.contributions || []);
      if (res.profileContext) setProfileCtx(res.profileContext);
    } else {
      setError(res?.error || 'Could not load Open-Source Navigator overview.');
    }
    setOverviewLoading(false);
  }, []);

  const loadRepos = useCallback(async () => {
    setReposLoading(true);
    setReposError(null);
    const res = await fetchRecommendedRepos({ q: repoQ.trim(), language: repoLang, sort: repoSort, limit: 12 });
    if (res && res.success) {
      setRepos(res.repos || []);
    } else {
      setRepos([]);
      setReposError(res?.error || 'Failed to fetch repositories from GitHub.');
    }
    setReposLoading(false);
  }, [repoQ, repoLang, repoSort]);

  const loadIssues = useCallback(async () => {
    setIssuesLoading(true);
    setIssuesError(null);
    const res = await fetchGoodFirstIssues({
      q: issueQ.trim(),
      language: issueLang,
      label: issueLabel,
      repo: issueRepo.trim(),
      difficulty: issueDifficulty,
      issueType,
      sort: issueSort,
      limit: 15,
    });
    if (res && res.success) {
      setIssues(res.issues || []);
    } else {
      setIssues([]);
      setIssuesError(res?.error || 'Failed to fetch open issues from GitHub.');
    }
    setIssuesLoading(false);
  }, [issueQ, issueLang, issueLabel, issueRepo, issueDifficulty, issueType, issueSort]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadOverview();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadOverview]);

  useEffect(() => {
    if (subView === 'repos' && repos.length === 0 && !reposLoading && !reposError) {
      const t = window.setTimeout(() => void loadRepos(), 0);
      return () => window.clearTimeout(t);
    }
    if (subView === 'issues' && issues.length === 0 && !issuesLoading && !issuesError) {
      const t = window.setTimeout(() => void loadIssues(), 0);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [subView, repos.length, issues.length, reposLoading, issuesLoading, reposError, issuesError, loadRepos, loadIssues]);

  const handleConnectGitHub = async () => {
    setError(null);
    const res = await requestGitHubConnectUrl();
    if (res && res.success && res.authorizeUrl) {
      window.location.href = res.authorizeUrl;
    } else {
      setError(res?.error || 'GitHub OAuth is not available on this server.');
    }
  };

  const handleDisconnectGitHub = async () => {
    const res = await disconnectGitHubAccount();
    if (res?.success) {
      setGithub({ connected: false });
      setNotice('Disconnected GitHub account and cleared local OAuth token.');
      void loadOverview();
    }
  };

  const handleSaveRepo = async (repo: RecommendedRepo) => {
    setBusyId(repo.fullName);
    const res = await saveOpenSourceRepo(repo);
    if (res?.success && res.repos) {
      setSavedRepos(res.repos);
      setNotice(`Saved ${repo.fullName} to your repositories.`);
    } else {
      setError(res?.error || 'Could not save repository.');
    }
    setBusyId(null);
  };

  const handleRemoveSavedRepo = async (id: string) => {
    setBusyId(id);
    const res = await deleteSavedOpenSourceRepo(id);
    if (res?.success) {
      setSavedRepos((prev) => prev.filter((r) => r.id !== id));
    }
    setBusyId(null);
  };

  const handlePrepareIssue = async (issueUrl: string, repoFullName?: string, issueNumber?: number) => {
    setSubView('prep');
    setPrepLoading(true);
    setPrepError(null);
    const res = await prepareIssueWithAI({ issueUrl, repoFullName, issueNumber });
    if (res && res.success && res.issue && res.prep) {
      setPrepTarget(res.issue);
      setPrepGuidance(res.prep);
    } else {
      setPrepError(res?.error || 'Could not load issue details for preparation.');
    }
    setPrepLoading(false);
  };

  const handleTrackIssue = async (issue: {
    issueUrl: string;
    issueTitle: string;
    issueState?: string;
    labels?: string[];
    language?: string;
    difficultyEstimate?: string;
  }) => {
    setBusyId(issue.issueUrl);
    const res = await trackOpenSourceIssue({ ...issue, status: 'Saved' });
    if (res?.success && res.contribution) {
      setNotice(`Added "${issue.issueTitle}" to My Contributions.`);
      void loadOverview();
    } else {
      setError(res?.error || 'Could not save issue to tracker.');
    }
    setBusyId(null);
  };

  const handleUpdateStatus = async (id: string, status: ContributionStatus) => {
    setBusyId(id);
    const res = await updateTrackedContribution(id, { status });
    if (res?.success && res.contribution) {
      setContributions((prev) => prev.map((c) => (c.id === id ? res.contribution! : c)));
      void loadOverview();
    } else {
      setError(res?.error || 'Could not update contribution status.');
    }
    setBusyId(null);
  };

  const handleSaveNotes = async (id: string) => {
    setBusyId(id);
    const res = await updateTrackedContribution(id, { notes: noteDrafts[id] ?? '' });
    if (res?.success && res.contribution) {
      setContributions((prev) => prev.map((c) => (c.id === id ? res.contribution! : c)));
      setNotice('Saved contribution notes.');
    }
    setBusyId(null);
  };

  const handleVerifyPr = async (item: TrackedContribution) => {
    const prUrl = (prDrafts[item.id] ?? item.prUrl ?? '').trim();
    if (!prUrl) {
      setError('Paste a full GitHub Pull Request URL first (https://github.com/owner/repo/pull/123).');
      return;
    }
    setBusyId(item.id);
    setError(null);
    const res = await syncContributionPrWithGitHub(item.id, prUrl);
    if (res?.success && res.contribution) {
      setContributions((prev) => prev.map((c) => (c.id === item.id ? res.contribution! : c)));
      setNotice(`Verified PR #${res.contribution.prNumber} live on GitHub (${res.contribution.status}).`);
      void loadOverview();
    } else {
      setError(res?.error || 'GitHub PR verification failed.');
    }
    setBusyId(null);
  };

  const handleDeleteContribution = async (id: string) => {
    setBusyId(id);
    const res = await deleteTrackedContribution(id);
    if (res?.success) {
      setContributions((prev) => prev.filter((c) => c.id !== id));
      void loadOverview();
    }
    setBusyId(null);
  };

  const copySummaryToClipboard = async () => {
    const verified = contributions.filter((c) => c.verificationSource === 'github_verified');
    const sourceList = verified.length > 0 ? verified : contributions;
    const lines = sourceList.map(
      (c) =>
        `- [${c.status}] ${c.repoFullName} — ${c.issueTitle}${c.prUrl ? ` | PR: ${c.prUrl}` : ''} (${c.verificationSource === 'github_verified' ? 'GitHub Verified' : 'Student Tracked'})`
    );
    const summaryText = `SkillBridge Open-Source Contributions Summary\n${lines.join('\n') || 'No tracked contributions yet.'}`;
    try {
      await navigator.clipboard.writeText(summaryText);
      setCopiedKey('summary');
      window.setTimeout(() => setCopiedKey(null), 2500);
    } catch {
      setNotice('Clipboard unavailable; review tracked PR links directly below.');
    }
  };

  const jumpToSkillBridgeLearning = (skill: string, target: 'learn' | 'practice') => {
    try {
      localStorage.setItem('pathfinder_target_course', skill);
    } catch {}
    setCurrentView(target);
  };

  const navTabs: Array<{ id: SubView; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Overview', icon: Compass },
    { id: 'repos', label: 'Repositories', icon: FolderGit2 },
    { id: 'issues', label: 'Good First Issues', icon: Code2 },
    { id: 'prep', label: 'AI Prep Assistant', icon: Sparkles },
    { id: 'tracker', label: `My Contributions (${contributions.length})`, icon: GitPullRequest },
    { id: 'impact', label: 'Impact Dashboard', icon: BarChart3 },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-24">
      {/* Hero Banner */}
      <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#0f172a] via-[#173668] to-[#0369a1] p-7 text-white shadow-xl shadow-blue-950/15 md:p-9">
        <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full bg-cyan-300/15 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-cyan-100">
              <GitBranch className="h-3.5 w-3.5 text-cyan-300" /> Open-Source Contribution Navigator
            </div>
            <h1 className="mt-4 font-display text-3xl font-black tracking-tight md:text-4xl">
              Discover real issues, prepare cleanly, ship verified PRs.
            </h1>
            <p className="mt-2.5 text-sm leading-6 text-blue-100">
              Explore live repositories and open beginner-friendly issues from GitHub, prepare with grounded AI guidance, and verify real Pull Requests without inventing metrics.
            </p>
          </div>

          {/* GitHub Connection Box */}
          <div className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md lg:min-w-[290px]">
            {github.connected ? (
              <>
                <div className="flex items-center gap-2.5">
                  <GitBranch className="h-4 w-4 text-emerald-300" />
                  <span className="text-xs font-extrabold text-emerald-200">
                    Connected as @{github.githubUsername}
                  </span>
                </div>
                <p className="text-[11px] text-blue-100/90">
                  Authenticated GitHub quota active (5,000 req/hr)
                </p>
                <div className="flex items-center gap-2 pt-1">
                  {github.profileUrl && (
                    <a
                      href={github.profileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-white/25"
                    >
                      GitHub Profile <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleDisconnectGitHub()}
                    className="inline-flex items-center gap-1 rounded-xl border border-rose-300/40 bg-rose-500/20 px-3 py-1.5 text-[11px] font-bold text-rose-100 hover:bg-rose-500/35 cursor-pointer"
                  >
                    <Unlink className="h-3 w-3" /> Disconnect
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-2 text-xs font-bold text-cyan-100">
                  <GitBranch className="h-4 w-4" />
                  <span>GitHub Account (Optional OAuth)</span>
                </div>
                <p className="text-[11px] text-blue-100/85">
                  Public discovery works right away. Connect GitHub via OAuth for higher rate limits.
                </p>
                <button
                  type="button"
                  onClick={() => void handleConnectGitHub()}
                  className="mt-1 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-slate-900 shadow-sm hover:bg-blue-50 cursor-pointer"
                >
                  <GitBranch className="h-3.5 w-3.5" /> Connect GitHub via OAuth
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Sub-navigation Tabs */}
      <nav aria-label="Open Source Navigator sections" className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-2xs">
        {navTabs.map((t) => {
          const Icon = t.icon;
          const active = subView === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubView(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition cursor-pointer ${
                active
                  ? 'bg-[#0c1e3d] text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {t.label}
            </button>
          );
        })}
      </nav>

      {/* Alerts */}
      {notice && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0" />{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-[11px] underline cursor-pointer">Dismiss</button>
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" />{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-[11px] underline cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* ============================================================ */}
      {/* 1. OPEN-SOURCE DASHBOARD OVERVIEW */}
      {/* ============================================================ */}
      {subView === 'dashboard' && (
        <div className="space-y-6">
          {overviewLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-14 text-xs font-bold text-slate-500">
              <LoaderCircle className="h-4 w-4 animate-spin text-blue-600" /> Loading your open-source workspace…
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-3xl border border-blue-100 bg-white p-5 shadow-2xs">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Tracked Issues</p>
                  <p className="mt-2 text-3xl font-black text-[#0F172A]">{impact?.summary.totalTracked ?? 0}</p>
                  <p className="mt-1 text-xs text-slate-500">Across {impact?.summary.uniqueReposCount ?? 0} repos</p>
                </div>
                <div className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-2xs">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Merged PRs</p>
                  <p className="mt-2 text-3xl font-black text-emerald-700">{impact?.summary.mergedPrCount ?? 0}</p>
                  <p className="mt-1 text-xs text-slate-500">{impact?.summary.verifiedCount ?? 0} GitHub-verified</p>
                </div>
                <div className="rounded-3xl border border-amber-100 bg-white p-5 shadow-2xs">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Saved Repos</p>
                  <p className="mt-2 text-3xl font-black text-amber-700">{savedRepos.length}</p>
                  <p className="mt-1 text-xs text-slate-500">Bookmarked for exploration</p>
                </div>
                <div className="rounded-3xl border border-indigo-100 bg-white p-5 shadow-2xs">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Profile Stack</p>
                  <p className="mt-2 truncate text-lg font-black text-indigo-800">
                    {profileCtx.preferredLanguages[0] || profileCtx.targetCareer || 'Explore any stack'}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Read from SkillBridge profile</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-4">
                  <div>
                    <FolderGit2 className="h-6 w-6 text-blue-600" />
                    <h2 className="mt-3 text-base font-black text-[#0F172A]">1. Find Matched Repositories</h2>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Discover active GitHub projects tailored to {profileCtx.targetCareer || 'your skills'} with beginner suitability signals.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubView('repos')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0c1e3d] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-blue-900 cursor-pointer"
                  >
                    Browse Repositories <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-4">
                  <div>
                    <Code2 className="h-6 w-6 text-emerald-600" />
                    <h2 className="mt-3 text-base font-black text-[#0F172A]">2. Pick Open Good First Issues</h2>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Filter real open GitHub issues labeled <code className="bg-slate-100 px-1 rounded">good first issue</code> or <code className="bg-slate-100 px-1 rounded">help wanted</code>.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubView('issues')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    Discover Open Issues <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-4">
                  <div>
                    <GitPullRequest className="h-6 w-6 text-indigo-600" />
                    <h2 className="mt-3 text-base font-black text-[#0F172A]">3. Track & Verify PRs</h2>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Track your workflow from Planning to Merged, and verify Pull Request links directly against GitHub.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSubView('tracker')}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-800 hover:bg-slate-100 cursor-pointer"
                  >
                    Open My Contributions <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* 2. RECOMMENDED REPOSITORIES */}
      {/* ============================================================ */}
      {subView === 'repos' && (
        <div className="space-y-4">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center gap-3">
              <label className="relative flex-1 min-w-[220px]">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  value={repoQ}
                  onChange={(e) => setRepoQ(e.target.value)}
                  placeholder="Search topic, framework, or keyword (e.g. react, cli, fastapi)…"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-xs font-medium outline-none focus:border-blue-400 focus:bg-white"
                />
              </label>
              <select
                aria-label="Repository language"
                value={repoLang}
                onChange={(e) => setRepoLang(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700"
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang} value={lang}>{lang === 'all' ? 'All Languages' : lang}</option>
                ))}
              </select>
              <select
                aria-label="Repository sort"
                value={repoSort}
                onChange={(e) => setRepoSort(e.target.value as 'stars' | 'updated')}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700"
              >
                <option value="stars">Most Starred</option>
                <option value="updated">Recently Updated</option>
              </select>
              <button
                type="button"
                onClick={() => void loadRepos()}
                disabled={reposLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0c1e3d] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-blue-900 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${reposLoading ? 'animate-spin' : ''}`} />
                Search GitHub
              </button>
            </div>
          </section>

          {reposLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-14 text-xs font-bold text-slate-500">
              <LoaderCircle className="h-4 w-4 animate-spin text-blue-600" /> Querying official GitHub repository search…
            </div>
          ) : reposError ? (
            <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-xs font-semibold text-rose-800 space-y-2">
              <p className="font-extrabold">Could not load repositories from GitHub</p>
              <p>{reposError}</p>
            </div>
          ) : repos.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
              No matching active repositories found on GitHub for these filters. Try clearing the search term or choosing All Languages.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {repos.map((r) => {
                const isSaved = savedRepos.some((s) => s.fullName === r.fullName);
                return (
                  <article key={r.fullName} className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-800">
                            {r.beginnerSuitability}
                          </span>
                          <h3 className="mt-2 font-display text-base font-black text-[#0F172A]">{r.fullName}</h3>
                        </div>
                        <span className="rounded-xl bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700">
                          {r.primaryLanguage}
                        </span>
                      </div>

                      <p className="text-xs leading-5 text-slate-600">{r.description}</p>

                      <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold text-slate-600">
                        <span className="inline-flex items-center gap-1"><Star className="h-3.5 w-3.5 text-amber-500" /> {r.stars.toLocaleString()}</span>
                        <span className="inline-flex items-center gap-1"><GitFork className="h-3.5 w-3.5 text-slate-400" /> {r.forks.toLocaleString()}</span>
                        <span>{r.openIssuesCount.toLocaleString()} open issues</span>
                        {r.pushedAt && <span>Updated {new Date(r.pushedAt).toLocaleDateString()}</span>}
                      </div>

                      <div className="rounded-2xl border border-blue-100 bg-blue-50/60 p-3 text-xs text-slate-700">
                        <span className="font-extrabold text-blue-800">
                          {r.whySource === 'ai_grounded' ? 'AI Match Rationale: ' : 'Match Signal: '}
                        </span>
                        {r.whyMatches}
                      </div>

                      {r.topics.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {r.topics.slice(0, 5).map((t) => (
                            <span key={t} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">#{t}</span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIssueRepo(r.fullName);
                          setSubView('issues');
                        }}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0c1e3d] px-3 py-2 text-xs font-bold text-white hover:bg-blue-900 cursor-pointer"
                      >
                        Find Open Issues <ArrowRight className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        disabled={isSaved || busyId === r.fullName}
                        onClick={() => void handleSaveRepo(r)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                      >
                        <Bookmark className="h-3.5 w-3.5" /> {isSaved ? 'Saved' : 'Save Repo'}
                      </button>
                      <a
                        href={r.repoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                      >
                        GitHub <ExternalLink className="h-3 w-3" />
                      </a>
                      {r.contributingUrl && (
                        <a
                          href={r.contributingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
                        >
                          CONTRIBUTING <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* 3. GOOD FIRST ISSUES */}
      {/* ============================================================ */}
      {subView === 'issues' && (
        <div className="space-y-4">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
              <label className="relative lg:col-span-2">
                <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  value={issueQ}
                  onChange={(e) => setIssueQ(e.target.value)}
                  placeholder="Search open issues (e.g. docs, typescript, accessibility)…"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-xs font-medium outline-none focus:border-blue-400 focus:bg-white"
                />
              </label>

              <input
                value={issueRepo}
                onChange={(e) => setIssueRepo(e.target.value)}
                placeholder="Repo: owner/repo (optional)"
                aria-label="Repository slug filter"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-medium outline-none focus:border-blue-400 focus:bg-white"
              />

              <select
                aria-label="Issue language"
                value={issueLang}
                onChange={(e) => setIssueLang(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700"
              >
                {LANGUAGE_OPTIONS.map((lang) => (
                  <option key={lang} value={lang}>{lang === 'all' ? 'All Languages' : lang}</option>
                ))}
              </select>

              <select
                aria-label="Issue label"
                value={issueLabel}
                onChange={(e) => setIssueLabel(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700"
              >
                <option value="good first issue">good first issue</option>
                <option value="help wanted">help wanted</option>
                <option value="beginner">beginner</option>
                <option value="documentation">documentation</option>
              </select>

              <select
                aria-label="Estimated difficulty"
                value={issueDifficulty}
                onChange={(e) => setIssueDifficulty(e.target.value)}
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700"
              >
                <option value="all">All Difficulties</option>
                <option value="Beginner">Beginner (Est.)</option>
                <option value="Intermediate">Intermediate (Est.)</option>
                <option value="Challenging">Challenging (Est.)</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <select
                  aria-label="Issue type"
                  value={issueType}
                  onChange={(e) => setIssueType(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700"
                >
                  <option value="all">All Issue Types</option>
                  <option value="bug">Bug Fix</option>
                  <option value="docs">Documentation</option>
                  <option value="enhancement">Enhancement</option>
                </select>
                <select
                  aria-label="Issue sort"
                  value={issueSort}
                  onChange={(e) => setIssueSort(e.target.value as 'updated' | 'created')}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700"
                >
                  <option value="updated">Recently Updated</option>
                  <option value="created">Newest Created</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => void loadIssues()}
                disabled={issuesLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0c1e3d] px-4 py-2 text-xs font-extrabold text-white hover:bg-blue-900 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${issuesLoading ? 'animate-spin' : ''}`} />
                Find Open Issues
              </button>
            </div>
          </section>

          {issuesLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-14 text-xs font-bold text-slate-500">
              <LoaderCircle className="h-4 w-4 animate-spin text-blue-600" /> Fetching open GitHub issues…
            </div>
          ) : issuesError ? (
            <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-xs font-semibold text-rose-800 space-y-2">
              <p className="font-extrabold">Could not load issues from GitHub</p>
              <p>{issuesError}</p>
            </div>
          ) : issues.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
              No open issues matched these filters on GitHub. Try broadening the label or language filter.
            </div>
          ) : (
            <div className="space-y-3">
              {issues.map((issue) => (
                <article key={issue.issueUrl} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold">
                        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-emerald-700 uppercase">
                          Open Issue #{issue.issueNumber}
                        </span>
                        <span className="rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-blue-800">
                          {issue.repoFullName}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">
                          Difficulty Est: {issue.difficultyEstimate}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-black text-[#0F172A]">{issue.title}</h3>
                      <p className="text-xs leading-5 text-slate-600 line-clamp-2">{issue.summaryExcerpt}</p>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 shrink-0">
                      Updated {new Date(issue.updatedAt).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {issue.labels.map((lbl) => (
                      <span key={lbl} className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800">
                        {lbl}
                      </span>
                    ))}
                    {issue.requiredSkillsEstimate.map((sk) => (
                      <span key={sk} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold text-slate-700">
                        Est. Skill: {sk}
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => void handlePrepareIssue(issue.issueUrl, issue.repoFullName, issue.issueNumber)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0c1e3d] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-blue-900 cursor-pointer"
                    >
                      <Sparkles className="h-3.5 w-3.5 text-cyan-300" /> Prepare with AI Assistant
                    </button>
                    <button
                      type="button"
                      disabled={busyId === issue.issueUrl}
                      onClick={() => void handleTrackIssue({
                        issueUrl: issue.issueUrl,
                        issueTitle: issue.title,
                        issueState: issue.state,
                        labels: issue.labels,
                        language: issue.language,
                        difficultyEstimate: issue.difficultyEstimate,
                      })}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Bookmark className="h-3.5 w-3.5" /> Track Issue
                    </button>
                    <a
                      href={issue.issueUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                    >
                      Original GitHub Issue <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* 4. AI CONTRIBUTION PREPARATION ASSISTANT */}
      {/* ============================================================ */}
      {subView === 'prep' && (
        <div className="space-y-4">
          {prepLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-3xl border border-slate-200 bg-white py-16 text-xs font-bold text-slate-500">
              <LoaderCircle className="h-5 w-5 animate-spin text-blue-600" /> Reading live issue, root files, and CONTRIBUTING guide…
            </div>
          ) : prepError ? (
            <div role="alert" className="rounded-3xl border border-rose-200 bg-rose-50 p-6 text-xs font-semibold text-rose-800 space-y-2">
              <p className="font-extrabold">Preparation Assistant Error</p>
              <p>{prepError}</p>
            </div>
          ) : !prepTarget || !prepGuidance ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
              <Sparkles className="mx-auto h-8 w-8 text-blue-600" />
              <h2 className="text-base font-black text-[#0F172A]">Select an open issue to generate grounded prep guidance</h2>
              <p className="mx-auto max-w-md text-xs text-slate-500">
                Choose any open issue from Good First Issues and click <strong>Prepare with AI Assistant</strong> to inspect requirements, relevant repo files, and step-by-step approach.
              </p>
              <button
                type="button"
                onClick={() => setSubView('issues')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0c1e3d] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-blue-900 cursor-pointer"
              >
                Browse Good First Issues <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="rounded-3xl border border-blue-200 bg-white p-6 shadow-2xs space-y-6">
              <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 md:flex-row md:items-start md:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-[10px] font-black uppercase">
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
                      {prepTarget.state} issue #{prepTarget.issueNumber}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-blue-800">{prepTarget.repoFullName}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600">
                      {prepGuidance.aiSource === 'ai_grounded' ? 'AI Grounded Analysis' : 'Structured Fallback Guide'}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-black text-[#0F172A]">{prepTarget.title}</h2>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleTrackIssue({
                      issueUrl: prepTarget.issueUrl,
                      issueTitle: prepTarget.title,
                      issueState: prepTarget.state,
                      labels: prepTarget.labels,
                      language: prepTarget.language,
                    })}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-emerald-800 cursor-pointer"
                  >
                    <Bookmark className="h-3.5 w-3.5" /> Start Tracking
                  </button>
                  <a
                    href={prepTarget.issueUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100"
                  >
                    View on GitHub <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>

              <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 flex items-start gap-2">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
                <span>{prepGuidance.uncertaintyNote}</span>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">Problem & Why It Matters</h3>
                  <p className="text-xs leading-5 text-slate-800">{prepGuidance.problemSummary}</p>
                  <p className="text-xs leading-5 text-blue-800 font-semibold">{prepGuidance.whyItMatters}</p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">Required Knowledge & Concepts First</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {prepGuidance.requiredKnowledge.map((k) => (
                      <span key={k} className="rounded-full border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-bold text-blue-800">{k}</span>
                    ))}
                  </div>
                  <ul className="space-y-1 pt-1 text-xs text-slate-700">
                    {prepGuidance.conceptsFirst.map((c) => (
                      <li key={c} className="flex items-start gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 mt-0.5 shrink-0" /> {c}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <FileCode2 className="h-4 w-4 text-blue-600" /> Verified Relevant Files / Root Paths
                  </h3>
                  {prepGuidance.relevantFiles.length > 0 ? (
                    <ul className="space-y-1 text-xs font-mono text-slate-700">
                      {prepGuidance.relevantFiles.map((f) => (
                        <li key={f} className="rounded-lg bg-slate-50 px-2.5 py-1 border border-slate-200/80">{f}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500">No file paths surfaced from issue/root metadata — inspect the repository tree locally.</p>
                  )}
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">Contribution Guidelines & Pre-Checks</h3>
                  <p className="text-xs leading-5 text-slate-600">{prepGuidance.contributionGuidelinesSummary}</p>
                  <ul className="space-y-1 pt-1 text-xs text-slate-700">
                    {prepGuidance.preChecks.map((p) => (
                      <li key={p} className="flex items-start gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-indigo-600 mt-0.5 shrink-0" /> {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4 space-y-2">
                <h3 className="text-xs font-black uppercase tracking-wider text-blue-900">Step-by-Step Contribution Plan</h3>
                <ol className="list-decimal pl-5 space-y-1.5 text-xs leading-5 text-slate-800">
                  {prepGuidance.stepByStepPlan.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>

              {prepGuidance.learningResources.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2.5">
                  <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4 text-emerald-600" /> Prerequisite Learning Suggestions
                  </h3>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {prepGuidance.learningResources.map((lr) => (
                      <div key={lr.skill} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-800">{lr.skill}</p>
                          <p className="text-[11px] text-slate-600 truncate">{lr.suggestion}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => jumpToSkillBridgeLearning(lr.skill, 'practice')}
                          className="shrink-0 rounded-lg bg-[#0c1e3d] px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-blue-900 cursor-pointer"
                        >
                          Practice
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* 5. MY CONTRIBUTIONS TRACKER */}
      {/* ============================================================ */}
      {subView === 'tracker' && (
        <div className="space-y-6">
          <section className="space-y-3">
            <h2 className="text-lg font-black text-[#0F172A]">Tracked Issues & Pull Requests</h2>
            {contributions.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500 space-y-2">
                <p className="font-bold text-slate-700">No tracked contributions yet.</p>
                <p>Bookmark any open issue from Good First Issues to track Planning, PR verification, and Merges.</p>
              </div>
            ) : (
              contributions.map((item) => (
                <article key={item.id} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[10px] font-extrabold">
                        <span className={`rounded-full border px-2.5 py-0.5 uppercase ${STATUS_BADGE[item.status]}`}>
                          {item.status}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 ${
                            item.verificationSource === 'github_verified'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          {item.verificationSource === 'github_verified' ? 'Verified (GitHub PR)' : 'Manual Tracking'}
                        </span>
                        <span className="text-slate-500">{item.repoFullName}</span>
                      </div>
                      <h3 className="font-display text-base font-black text-[#0F172A]">{item.issueTitle}</h3>
                      <div className="flex flex-wrap items-center gap-3 text-[11px]">
                        <a href={item.issueUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-blue-700 hover:underline inline-flex items-center gap-1">
                          Issue Link <ExternalLink className="h-3 w-3" />
                        </a>
                        {item.prUrl && (
                          <a href={item.prUrl} target="_blank" rel="noopener noreferrer" className="font-bold text-emerald-700 hover:underline inline-flex items-center gap-1">
                            PR #{item.prNumber} ({item.prMerged ? 'Merged' : item.prState || 'Linked'}) <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label={`Status for ${item.issueTitle}`}
                        value={item.status}
                        disabled={busyId === item.id}
                        onChange={(e) => void handleUpdateStatus(item.id, e.target.value as ContributionStatus)}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800"
                      >
                        {CONTRIBUTION_STATUSES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => void handlePrepareIssue(item.issueUrl)}
                        className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
                      >
                        Prep
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleDeleteContribution(item.id)}
                        aria-label={`Remove ${item.issueTitle}`}
                        className="rounded-xl border border-rose-200 bg-white p-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* PR Live GitHub Sync + Notes */}
                  <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-3 md:grid-cols-2">
                    <div className="flex gap-2">
                      <input
                        value={prDrafts[item.id] ?? item.prUrl ?? ''}
                        onChange={(e) => setPrDrafts((p) => ({ ...p, [item.id]: e.target.value }))}
                        placeholder="https://github.com/owner/repo/pull/123"
                        aria-label="Pull Request URL"
                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-blue-400"
                      />
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleVerifyPr(item)}
                        className="inline-flex items-center gap-1 rounded-xl bg-[#0c1e3d] px-3 py-2 text-xs font-bold text-white hover:bg-blue-900 disabled:opacity-50 cursor-pointer"
                      >
                        <GitMerge className="h-3.5 w-3.5" /> Verify PR
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <input
                        value={noteDrafts[item.id] ?? item.notes ?? ''}
                        onChange={(e) => setNoteDrafts((p) => ({ ...p, [item.id]: e.target.value }))}
                        placeholder="Add implementation notes, blocker, or mentor link…"
                        aria-label="Contribution notes"
                        className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-blue-400"
                      />
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleSaveNotes(item.id)}
                        className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        Save Note
                      </button>
                    </div>
                  </div>
                </article>
              ))
            )}
          </section>

          {/* Saved Repositories List */}
          {savedRepos.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-base font-black text-[#0F172A]">Saved Repositories ({savedRepos.length})</h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {savedRepos.map((sr) => (
                  <div key={sr.id} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                    <div className="min-w-0">
                      <a href={sr.repoUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-extrabold text-blue-700 hover:underline">
                        {sr.fullName}
                      </a>
                      <p className="text-[11px] text-slate-500 truncate">{sr.description}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setIssueRepo(sr.fullName);
                          setSubView('issues');
                        }}
                        className="rounded-lg bg-blue-50 px-2.5 py-1.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
                      >
                        Issues
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleRemoveSavedRepo(sr.id)}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* ============================================================ */}
      {/* 6. CONTRIBUTION IMPACT DASHBOARD */}
      {/* ============================================================ */}
      {subView === 'impact' && impact && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-amber-200 bg-amber-50/75 px-4 py-3 text-xs font-semibold text-amber-900 flex items-start gap-2">
            <Info className="h-4 w-4 shrink-0 mt-0.5 text-amber-700" />
            <span>{impact.honestyDisclaimer}</span>
          </div>

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <p className="text-[10px] font-black uppercase text-slate-400">Total Tracked</p>
              <p className="mt-1 text-2xl font-black text-[#0F172A]">{impact.summary.totalTracked}</p>
            </div>
            <div className="rounded-3xl border border-emerald-200 bg-white p-5">
              <p className="text-[10px] font-black uppercase text-slate-400">Merged PRs</p>
              <p className="mt-1 text-2xl font-black text-emerald-700">{impact.summary.mergedPrCount}</p>
            </div>
            <div className="rounded-3xl border border-blue-200 bg-white p-5">
              <p className="text-[10px] font-black uppercase text-slate-400">GitHub Verified</p>
              <p className="mt-1 text-2xl font-black text-blue-700">{impact.summary.verifiedCount}</p>
            </div>
            <div className="rounded-3xl border border-slate-200 bg-white p-5">
              <p className="text-[10px] font-black uppercase text-slate-400">Manual Entries</p>
              <p className="mt-1 text-2xl font-black text-slate-700">{impact.summary.manualCount}</p>
            </div>
            <div className="rounded-3xl border border-indigo-200 bg-white p-5">
              <p className="text-[10px] font-black uppercase text-slate-400">Unique Repos</p>
              <p className="mt-1 text-2xl font-black text-indigo-700">{impact.summary.uniqueReposCount}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="text-sm font-black text-[#0F172A]">Languages & Technologies Touched</h3>
              {impact.languages.length === 0 ? (
                <p className="text-xs text-slate-500">Track issues or verify PRs to populate language impact breakdown.</p>
              ) : (
                <div className="space-y-2">
                  {impact.languages.map((item) => (
                    <div key={item.language} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                      <span className="font-bold text-slate-800">{item.language}</span>
                      <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-extrabold text-blue-800">
                        {item.count} {item.count === 1 ? 'contribution' : 'contributions'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="text-sm font-black text-[#0F172A] flex items-center gap-2">
                <Award className="h-4 w-4 text-blue-600" /> Export Verified Contribution Summary
              </h3>
              <p className="text-xs leading-5 text-slate-600">
                Copy your tracked & GitHub-verified PR links to share in your Public Proof Passport, resume, or mentor check-ins without auto-altering SkillBridge readiness scores.
              </p>
              <button
                type="button"
                onClick={() => void copySummaryToClipboard()}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0c1e3d] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-blue-900 cursor-pointer"
              >
                <ClipboardCheck className="h-4 w-4" />
                {copiedKey === 'summary' ? 'Copied summary to clipboard!' : 'Copy Verified PR Summary'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
