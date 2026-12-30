import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  Bookmark,
  BookmarkCheck,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  ExternalLink,
  Globe2,
  Info,
  LoaderCircle,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  Target,
} from 'lucide-react';
import {
  fetchInternships,
  InternshipsResponse,
  LiveInternship,
  refreshInternships,
  updateInternshipAction,
} from '../services/api';
import { useAuth } from '../context/AuthContext';

type TabKey = 'all' | 'recommended' | 'saved' | 'applied';

export const InternshipFinderPage: React.FC = () => {
  const { setCurrentView } = useAuth();
  const [data, setData] = useState<InternshipsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [tab, setTab] = useState<TabKey>('all');
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [locationScope, setLocationScope] = useState('all');
  const [workMode, setWorkMode] = useState('all');
  const [source, setSource] = useState('all');
  const [skillFilter, setSkillFilter] = useState('');
  const [sort, setSort] = useState<'match' | 'recent'>('match');
  const [page, setPage] = useState(1);

  const [expandedMatchId, setExpandedMatchId] = useState<string | null>(null);
  const [reminderEditId, setReminderEditId] = useState<string | null>(null);
  const [reminderDateInput, setReminderDateInput] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQ(q);
      setPage(1);
    }, 280);
    return () => clearTimeout(t);
  }, [q]);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchInternships({
        q: debouncedQ,
        locationScope,
        workMode,
        source,
        skill: skillFilter,
        tab,
        sort,
        page,
        limit: 10,
      });
      if (res && res.success) {
        setData(res);
      } else {
        setError(res?.error || 'Could not load verified internship listings.');
      }
    } catch {
      setError('Unable to reach the internship service. Please retry.');
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, locationScope, workMode, source, skillFilter, tab, sort, page]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const handleRefreshFeeds = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setNotice(null);
    setError(null);
    const res = await refreshInternships();
    if (res?.success) {
      setNotice(`Synced ${res.totalFetched ?? 0} live internship postings from verified ATS feeds.`);
      await loadList();
    } else {
      setError(res?.error || 'Could not refresh live feeds right now.');
    }
    setRefreshing(false);
  };

  const patchItemInteraction = (id: string, interaction: LiveInternship['interaction']) => {
    setData((prev) => {
      if (!prev) return prev;
      const items = prev.items.map((item) => (item.id === id ? { ...item, interaction } : item));
      return { ...prev, items };
    });
  };

  const handleToggleSave = async (item: LiveInternship) => {
    setBusyId(item.id);
    const nextSaved = !item.interaction.saved;
    const nextStatus =
      item.interaction.status === 'discovered' && nextSaved
        ? 'saved'
        : item.interaction.status === 'saved' && !nextSaved
        ? 'discovered'
        : item.interaction.status;
    const res = await updateInternshipAction(item.id, { saved: nextSaved, status: nextStatus });
    if (res?.success && res.interaction) {
      patchItemInteraction(item.id, res.interaction);
      void loadList();
    }
    setBusyId(null);
  };

  const handleStatusChange = async (
    item: LiveInternship,
    status: LiveInternship['interaction']['status']
  ) => {
    setBusyId(item.id);
    const res = await updateInternshipAction(item.id, { status });
    if (res?.success && res.interaction) {
      patchItemInteraction(item.id, res.interaction);
      setNotice(`Updated "${item.title}" status to ${status}.`);
      void loadList();
    }
    setBusyId(null);
  };

  const handleSaveReminder = async (item: LiveInternship) => {
    setBusyId(item.id);
    const res = await updateInternshipAction(item.id, { reminderAt: reminderDateInput || null });
    if (res?.success && res.interaction) {
      patchItemInteraction(item.id, res.interaction);
      setReminderEditId(null);
      setNotice(reminderDateInput ? `Reminder set for ${reminderDateInput}.` : 'Reminder cleared.');
    }
    setBusyId(null);
  };

  const openSkillBridgeTopic = (topic: string, view: 'learn' | 'roadmap') => {
    try {
      localStorage.setItem('pathfinder_target_course', topic);
    } catch {}
    setCurrentView(view);
  };

  const items = data?.items || [];
  const counts = data?.counts || { all: 0, recommended: 0, saved: 0, applied: 0 };
  const pagination = data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 };
  const profile = data?.profile;

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-24">
      {/* Hero Banner */}
      <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#0b1b43] via-[#143b78] to-[#1769aa] p-7 text-white shadow-xl shadow-blue-950/15 md:p-9">
        <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full bg-cyan-300/15 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-cyan-100">
              <BriefcaseBusiness className="h-3.5 w-3.5" /> AI Internship Finder
            </div>
            <h1 className="mt-4 font-display text-3xl font-black tracking-tight md:text-4xl">
              Live verified internships matched to your skills.
            </h1>
            <p className="mt-2.5 text-sm leading-6 text-blue-100">
              Aggregated directly from official Greenhouse, Lever, and Ashby career boards. Every listing links straight to the employer’s application page with an explainable match breakdown.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2.5 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md lg:items-end">
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-100">
              <Clock3 className="h-3.5 w-3.5" />
              <span>
                {data?.freshness?.lastSyncedAt
                  ? `Last synced ${new Date(data.freshness.lastSyncedAt + 'Z').toLocaleString()}`
                  : 'Syncing live ATS feeds…'}
              </span>
            </div>
            <p className="text-[11px] text-blue-100/90">
              Sources: {(data?.freshness?.sources || ['Greenhouse', 'Lever', 'Ashby']).join(' · ')}
            </p>
            <button
              type="button"
              onClick={handleRefreshFeeds}
              disabled={refreshing}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-blue-950 shadow-sm transition hover:bg-blue-50 disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              {refreshing ? 'Refreshing feeds…' : 'Refresh live feeds'}
            </button>
          </div>
        </div>
      </header>

      {/* Profile Evidence Notice */}
      {profile && !profile.hasProfileEvidence && (
        <div className="flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50/75 p-4 text-xs text-slate-700 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <div>
              <p className="font-extrabold text-slate-900">
                Match percentages are paused until you add skills or resume details
              </p>
              <p className="mt-0.5 text-slate-600">
                SkillBridge never invents match scores. Add your skills in ATS Resume or Project Library to unlock explainable skill-overlap scores.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCurrentView('resume')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
          >
            Add resume skills <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Alerts */}
      {notice && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0" />{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-[11px] underline">Dismiss</button>
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          <span className="flex items-center gap-2"><AlertCircle className="h-4 w-4 shrink-0" />{error}</span>
          <button type="button" onClick={() => void loadList()} className="rounded-lg bg-rose-600 px-3 py-1 text-white">Retry</button>
        </div>
      )}

      {/* Tabs + Filters */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1">
            {([
              { id: 'all', label: `All (${counts.all})` },
              { id: 'recommended', label: `AI Recommended (${counts.recommended})` },
              { id: 'saved', label: `Saved (${counts.saved})` },
              { id: 'applied', label: `Applied (${counts.applied})` },
            ] as Array<{ id: TabKey; label: string }>).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setPage(1);
                }}
                className={`rounded-xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                  tab === t.id ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 text-xs font-bold text-slate-600">
            <span>Sort:</span>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as 'match' | 'recent')}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 outline-none"
            >
              <option value="match">Best Match</option>
              <option value="recent">Newest Posted</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-5">
          <label className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search role, company, location, or skill..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-xs font-medium outline-none focus:border-blue-400 focus:bg-white"
            />
          </label>

          <select
            value={locationScope}
            onChange={(e) => { setLocationScope(e.target.value); setPage(1); }}
            aria-label="Region filter"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="all">All Regions (Global + India)</option>
            <option value="India">India</option>
            <option value="Global">Global</option>
            <option value="Remote">Remote Worldwide</option>
          </select>

          <select
            value={workMode}
            onChange={(e) => { setWorkMode(e.target.value); setPage(1); }}
            aria-label="Work mode filter"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="all">All Work Modes</option>
            <option value="Remote">Remote</option>
            <option value="Hybrid">Hybrid</option>
            <option value="On-site">On-site</option>
          </select>

          <select
            value={source}
            onChange={(e) => { setSource(e.target.value); setPage(1); }}
            aria-label="ATS Source filter"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="all">All Sources</option>
            <option value="Greenhouse">Greenhouse</option>
            <option value="Lever">Lever</option>
            <option value="Ashby">Ashby</option>
          </select>
        </div>

        {(data?.availableSkills?.length || 0) > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mr-1">
              Skill filter:
            </span>
            <button
              type="button"
              onClick={() => { setSkillFilter(''); setPage(1); }}
              className={`rounded-full border px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                !skillFilter ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-600'
              }`}
            >
              All
            </button>
            {data?.availableSkills.slice(0, 12).map((sk) => (
              <button
                key={sk}
                type="button"
                onClick={() => { setSkillFilter(skillFilter === sk ? '' : sk); setPage(1); }}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                  skillFilter === sk ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-600 hover:border-blue-200'
                }`}
              >
                {sk}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Listings */}
      {loading ? (
        <div className="space-y-4">
          <div className="flex items-center gap-2.5 rounded-2xl border border-blue-100 bg-white px-5 py-4 text-xs font-bold text-slate-600">
            <LoaderCircle className="h-4 w-4 animate-spin text-blue-600" />
            <span>Loading verified internship postings…</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-60 animate-pulse rounded-3xl border border-slate-200 bg-white/80" />
            ))}
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <BriefcaseBusiness className="mx-auto h-9 w-9 text-blue-600" />
          <h2 className="mt-3 font-display text-lg font-black text-slate-900">
            No internships match these filters right now
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
            Try clearing your search or region filters, or refresh live ATS feeds to check for newly opened roles.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setTab('all');
                setQ('');
                setLocationScope('all');
                setWorkMode('all');
                setSource('all');
                setSkillFilter('');
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Reset all filters
            </button>
            <button
              type="button"
              onClick={handleRefreshFeeds}
              className="rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
            >
              Refresh live feeds
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {items.map((item) => {
            const matchScore = item.match.score;
            const isExpanded = expandedMatchId === item.id;
            const isApplied = ['applied', 'interviewing', 'offer'].includes(item.interaction.status);

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md md:p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-extrabold text-blue-800 border border-blue-200">
                          <Building2 className="h-3 w-3" /> {item.company}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                          {item.workMode}
                        </span>
                        <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-[10px] font-bold text-cyan-800 border border-cyan-200">
                          {item.countryScope}
                        </span>
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-500 hover:text-blue-700"
                        >
                          {item.source} <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      </div>

                      <h2 className="mt-2.5 font-display text-lg font-black leading-snug text-slate-900">
                        {item.title}
                      </h2>

                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[11px] font-medium text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" /> {item.location}
                        </span>
                        {item.stipend ? (
                          <span className="font-bold text-emerald-700">Pay: {item.stipend}</span>
                        ) : (
                          <span>Compensation: Not disclosed by employer</span>
                        )}
                      </div>
                    </div>

                    {/* Transparent Match Score Badge */}
                    <button
                      type="button"
                      onClick={() => setExpandedMatchId(isExpanded ? null : item.id)}
                      className={`shrink-0 rounded-2xl border px-3 py-2 text-center transition cursor-pointer ${
                        matchScore === null
                          ? 'border-slate-200 bg-slate-50 text-slate-600'
                          : matchScore >= 70
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : matchScore >= 45
                          ? 'border-blue-200 bg-blue-50 text-blue-800'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      <p className="text-base font-black leading-none">
                        {matchScore !== null ? `${matchScore}%` : '—'}
                      </p>
                      <p className="mt-1 text-[9px] font-extrabold uppercase tracking-wider">
                        {matchScore !== null ? 'Match' : 'No Profile'}
                      </p>
                    </button>
                  </div>

                  {item.descriptionExcerpt && (
                    <p className="mt-3 line-clamp-2 text-xs leading-5 text-slate-600">
                      {item.descriptionExcerpt}
                    </p>
                  )}

                  {/* Skills tags */}
                  {item.skills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.skills.slice(0, 6).map((sk) => {
                        const matched = item.match.matchingSkills.includes(sk);
                        return (
                          <span
                            key={sk}
                            className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                              matched
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                : 'border-slate-200 bg-slate-50 text-slate-600'
                            }`}
                          >
                            {matched ? '✓ ' : ''}
                            {sk}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Explainable Match Breakdown */}
                  <div className="mt-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-700">
                        <Sparkles className="mr-1 inline h-3.5 w-3.5 text-blue-600" />
                        {item.match.scoreBasis}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedMatchId(isExpanded ? null : item.id)}
                        className="font-extrabold text-blue-700 hover:underline cursor-pointer"
                      >
                        {isExpanded ? 'Hide breakdown' : 'Why this match?'}
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="mt-2.5 space-y-2 border-t border-slate-200/80 pt-2.5 text-[11px] text-slate-600">
                        <p>{item.match.explanation}</p>
                        {item.match.matchingSkills.length > 0 && (
                          <p>
                            <strong className="text-emerald-700">Matching skills:</strong>{' '}
                            {item.match.matchingSkills.join(', ')}
                          </p>
                        )}
                        {item.match.missingSkills.length > 0 && (
                          <p>
                            <strong className="text-amber-800">Skills to build:</strong>{' '}
                            {item.match.missingSkills.join(', ')}
                          </p>
                        )}
                        {item.match.roadmapSuggestions.length > 0 && (
                          <div className="pt-1">
                            <p className="font-bold text-slate-700 mb-1.5">
                              Suggested SkillBridge roadmap topics:
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {item.match.roadmapSuggestions.map((sug) => (
                                <button
                                  key={sug.skill}
                                  type="button"
                                  onClick={() => openSkillBridgeTopic(sug.topic, 'learn')}
                                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[10px] font-bold text-blue-800 hover:bg-blue-50 cursor-pointer"
                                >
                                  <Target className="h-3 w-3" /> {sug.actionLabel}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="mt-4 space-y-2.5 border-t border-slate-100 pt-3.5">
                  {reminderEditId === item.id && (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/50 p-2.5">
                      <input
                        type="date"
                        value={reminderDateInput}
                        onChange={(e) => setReminderDateInput(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveReminder(item)}
                        disabled={busyId === item.id}
                        className="rounded-lg bg-blue-700 px-3 py-1 text-xs font-bold text-white cursor-pointer"
                      >
                        Save reminder
                      </button>
                      <button
                        type="button"
                        onClick={() => setReminderEditId(null)}
                        className="text-xs font-bold text-slate-500 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleToggleSave(item)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                          item.interaction.saved
                            ? 'border-blue-300 bg-blue-50 text-blue-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200'
                        }`}
                      >
                        {item.interaction.saved ? (
                          <BookmarkCheck className="h-3.5 w-3.5" />
                        ) : (
                          <Bookmark className="h-3.5 w-3.5" />
                        )}
                        {item.interaction.saved ? 'Saved' : 'Save'}
                      </button>

                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() =>
                          void handleStatusChange(item, isApplied ? 'saved' : 'applied')
                        }
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                          isApplied
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isApplied ? 'Applied' : 'Mark Applied'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setReminderEditId(reminderEditId === item.id ? null : item.id);
                          setReminderDateInput(item.interaction.reminderAt || '');
                        }}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-bold transition cursor-pointer ${
                          item.interaction.reminderAt
                            ? 'border-amber-300 bg-amber-50 text-amber-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-amber-200'
                        }`}
                        title="Set application reminder"
                      >
                        <Bell className="h-3.5 w-3.5" />
                        {item.interaction.reminderAt ? item.interaction.reminderAt : 'Remind'}
                      </button>
                    </div>

                    <a
                      href={item.applyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:shadow-md"
                    >
                      Apply Now <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-bold text-slate-700">
          <span>
            Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} verified listings)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 disabled:opacity-40 cursor-pointer"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Globe2 className="h-3.5 w-3.5" />
          All listings come directly from official Greenhouse, Lever, and Ashby job boards.
        </span>
        <span>Apply links open the employer’s official application portal.</span>
      </footer>
    </div>
  );
};
