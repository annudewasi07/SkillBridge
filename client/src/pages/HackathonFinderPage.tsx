import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  BookmarkCheck,
  Calendar,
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
  Rocket,
  Search,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import {
  fetchHackathons,
  HackathonsResponse,
  LiveHackathon,
  refreshHackathons,
  updateHackathonAction,
} from '../services/api';
import { useAuth } from '../context/AuthContext';

type TabKey = 'all' | 'recommended' | 'saved' | 'registered';

export const HackathonFinderPage: React.FC = () => {
  const { setCurrentView } = useAuth();
  const [data, setData] = useState<HackathonsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [tab, setTab] = useState<TabKey>('all');
  const [mode, setMode] = useState<'all' | 'online' | 'offline'>('all');
  const [preferredLocation, setPreferredLocation] = useState('');
  const [debouncedLocation, setDebouncedLocation] = useState('');
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [region, setRegion] = useState('all');
  const [format, setFormat] = useState('all');
  const [status, setStatus] = useState('all');
  const [source, setSource] = useState('all');
  const [themeFilter, setThemeFilter] = useState('');
  const [sort, setSort] = useState<'match' | 'soonest'>('match');
  const [page, setPage] = useState(1);

  const [expandedId, setExpandedId] = useState<string | null>(null);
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

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedLocation(preferredLocation.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(t);
  }, [preferredLocation]);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchHackathons({
        q: debouncedQ,
        region,
        format,
        mode,
        preferredLocation: debouncedLocation,
        status,
        source,
        theme: themeFilter,
        tab,
        sort,
        page,
        limit: 10,
      });
      if (res && res.success) {
        setData(res);
      } else {
        setError(res?.error || 'Could not load global hackathons.');
      }
    } catch {
      setError('Unable to reach the hackathon service. Please retry.');
    } finally {
      setLoading(false);
    }
  }, [debouncedQ, debouncedLocation, region, format, mode, status, source, themeFilter, tab, sort, page]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const handleRefreshFeeds = async () => {
    if (refreshing) return;
    setRefreshing(true);
    setNotice(null);
    setError(null);
    const res = await refreshHackathons();
    if (res?.success) {
      setNotice(`Synced ${res.totalFetched ?? 0} live hackathons from Devpost, MLH, and Unstop.`);
      await loadList();
    } else {
      setError(res?.error || 'Could not refresh hackathon feeds right now.');
    }
    setRefreshing(false);
  };

  const patchInteraction = (id: string, interaction: LiveHackathon['interaction']) => {
    setData((prev) => {
      if (!prev) return prev;
      const items = prev.items.map((item) => (item.id === id ? { ...item, interaction } : item));
      return { ...prev, items };
    });
  };

  const handleToggleSave = async (item: LiveHackathon) => {
    setBusyId(item.id);
    const nextSaved = !item.interaction.saved;
    const nextStatus =
      item.interaction.status === 'discovered' && nextSaved
        ? 'saved'
        : item.interaction.status === 'saved' && !nextSaved
        ? 'discovered'
        : item.interaction.status;
    const res = await updateHackathonAction(item.id, { saved: nextSaved, status: nextStatus });
    if (res?.success && res.interaction) {
      patchInteraction(item.id, res.interaction);
      void loadList();
    }
    setBusyId(null);
  };

  const handleToggleRegistered = async (item: LiveHackathon) => {
    setBusyId(item.id);
    const isRegistered = ['registered', 'submitted'].includes(item.interaction.status);
    const nextStatus = isRegistered ? 'saved' : 'registered';
    const res = await updateHackathonAction(item.id, { status: nextStatus });
    if (res?.success && res.interaction) {
      patchInteraction(item.id, res.interaction);
      setNotice(
        nextStatus === 'registered'
          ? `Tracking registration for "${item.title}".`
          : `Moved "${item.title}" back to Saved.`
      );
      void loadList();
    }
    setBusyId(null);
  };

  const handleSaveReminder = async (item: LiveHackathon) => {
    setBusyId(item.id);
    const res = await updateHackathonAction(item.id, { reminderAt: reminderDateInput || null });
    if (res?.success && res.interaction) {
      patchInteraction(item.id, res.interaction);
      setReminderEditId(null);
      setNotice(reminderDateInput ? `Reminder set for ${reminderDateInput}.` : 'Reminder cleared.');
    }
    setBusyId(null);
  };

  const openPrepResource = (skill: string, targetView: 'projects' | 'practice' | 'learn') => {
    try {
      localStorage.setItem('pathfinder_target_course', skill);
    } catch {}
    setCurrentView(targetView);
  };

  const items = data?.items || [];
  const counts = data?.counts || {
    all: 0,
    recommended: 0,
    saved: 0,
    registered: 0,
    online: 0,
    offline: 0,
    unspecified: 0,
  };
  const pagination = data?.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 };
  const profile = data?.profile;

  return (
    <div className="mx-auto max-w-7xl space-y-6 pb-24">
      {/* Hero Banner */}
      <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#0b1b43] via-[#143b78] to-[#1769aa] p-7 text-white shadow-xl shadow-blue-950/15 md:p-9">
        <div className="pointer-events-none absolute -right-12 -top-20 h-72 w-72 rounded-full bg-amber-300/15 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-cyan-100">
              <Trophy className="h-3.5 w-3.5 text-amber-300" /> Global Hackathon Finder
            </div>
            <h1 className="mt-4 font-display text-3xl font-black tracking-tight md:text-4xl">
              Discover real global & India hackathons.
            </h1>
            <p className="mt-2.5 text-sm leading-6 text-blue-100">
              Live open and upcoming hackathons from Devpost, Major League Hacking (MLH), and Unstop — matched transparently to your skills with direct official registration links.
            </p>
          </div>

          <div className="flex flex-col items-start gap-2.5 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md lg:items-end">
            <div className="flex items-center gap-2 text-xs font-bold text-cyan-100">
              <Clock3 className="h-3.5 w-3.5" />
              <span>
                {data?.freshness?.lastSyncedAt
                  ? `Last synced ${new Date(data.freshness.lastSyncedAt + 'Z').toLocaleString()}`
                  : 'Syncing live hackathon feeds…'}
              </span>
            </div>
            <p className="text-[11px] text-blue-100/90">
              Sources: {(data?.freshness?.sources || ['Devpost', 'MLH', 'Unstop']).join(' · ')}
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
      {profile && !profile.hasProfileEvidence && !profile.targetCareer && (
        <div className="flex flex-col gap-3 rounded-2xl border border-blue-200 bg-blue-50/75 p-4 text-xs text-slate-700 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
            <div>
              <p className="font-extrabold text-slate-900">
                Add skills or a target career to personalize hackathon recommendations
              </p>
              <p className="mt-0.5 text-slate-600">
                SkillBridge calculates match scores transparently from your verified skills and project stack—never guessed.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setCurrentView('projects')}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
          >
            Add skills / projects <ArrowRight className="h-3.5 w-3.5" />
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
        {/* Participation Mode Selector (Additive Enhancement B) */}
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mr-1">
              Participation Mode
            </span>
            {([
              { id: 'all', label: `All Modes (${counts.all})`, icon: Sparkles },
              { id: 'online', label: `Online Hackathons (${counts.online ?? 0})`, icon: Globe2 },
              { id: 'offline', label: `Offline Hackathons (${counts.offline ?? 0})`, icon: MapPin },
            ] as Array<{ id: 'all' | 'online' | 'offline'; label: string; icon: React.ComponentType<{ className?: string }> }>).map((m) => {
              const Icon = m.icon;
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setMode(m.id);
                    setFormat('all');
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-extrabold transition cursor-pointer ${
                    active
                      ? m.id === 'online'
                        ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                        : m.id === 'offline'
                        ? 'border-amber-600 bg-amber-600 text-white shadow-xs'
                        : 'border-blue-700 bg-blue-700 text-white shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {m.label}
                </button>
              );
            })}
            {(counts.unspecified ?? 0) > 0 && mode === 'all' && (
              <span className="text-[10px] font-semibold text-slate-500">
                Includes {counts.unspecified} with unspecified mode
              </span>
            )}
          </div>

          {/* Non-blocking city/region preference for Offline or All modes */}
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative flex-1 min-w-[200px] sm:flex-initial">
              <MapPin className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                value={preferredLocation}
                onChange={(e) => setPreferredLocation(e.target.value)}
                placeholder={mode === 'offline' ? 'Preferred city or region (optional)' : 'Boost city/region (optional)'}
                aria-label="Preferred city or region"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs font-medium text-slate-800 outline-none focus:border-blue-400"
              />
            </label>
            {mode === 'offline' && !preferredLocation && (
              <div className="flex flex-wrap items-center gap-1">
                {['India', 'Bengaluru', 'Delhi', 'USA'].map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setPreferredLocation(city)}
                    className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
                  >
                    {city}
                  </button>
                ))}
              </div>
            )}
            {preferredLocation && (
              <button
                type="button"
                onClick={() => {
                  setPreferredLocation('');
                  setDebouncedLocation('');
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Clear city
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1">
            {([
              { id: 'all', label: `All (${counts.all})` },
              { id: 'recommended', label: `AI Recommended (${counts.recommended})` },
              { id: 'saved', label: `Saved (${counts.saved})` },
              { id: 'registered', label: `Registered (${counts.registered})` },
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
              onChange={(e) => setSort(e.target.value as 'match' | 'soonest')}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 outline-none"
            >
              <option value="match">Best Match</option>
              <option value="soonest">Soonest Event</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-6">
          <label className="relative lg:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search hackathon, organizer, or theme..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-xs font-medium outline-none focus:border-blue-400 focus:bg-white"
            />
          </label>

          <select
            value={region}
            onChange={(e) => { setRegion(e.target.value); setPage(1); }}
            aria-label="Region filter"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="all">All Regions</option>
            <option value="India">India</option>
            <option value="Global">Global</option>
            <option value="Online">Online Worldwide</option>
          </select>

          <select
            value={format}
            onChange={(e) => { setFormat(e.target.value); setPage(1); }}
            aria-label="Format filter"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="all">All Formats</option>
            <option value="Online">Online</option>
            <option value="In-Person">In-Person</option>
            <option value="Hybrid">Hybrid</option>
            <option value="Unspecified">Unspecified</option>
          </select>

          <select
            value={status}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            aria-label="Status filter"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="all">Open & Upcoming</option>
            <option value="Open">Open Now</option>
            <option value="Upcoming">Upcoming</option>
          </select>

          <select
            value={source}
            onChange={(e) => { setSource(e.target.value); setPage(1); }}
            aria-label="Source filter"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-700 outline-none"
          >
            <option value="all">All Platforms</option>
            <option value="Devpost">Devpost</option>
            <option value="MLH">MLH</option>
            <option value="Unstop">Unstop</option>
          </select>
        </div>

        {(data?.availableThemes?.length || 0) > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mr-1">
              Theme / Skill:
            </span>
            <button
              type="button"
              onClick={() => { setThemeFilter(''); setPage(1); }}
              className={`rounded-full border px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                !themeFilter ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-600'
              }`}
            >
              All
            </button>
            {data?.availableThemes.slice(0, 12).map((th) => (
              <button
                key={th}
                type="button"
                onClick={() => { setThemeFilter(themeFilter === th ? '' : th); setPage(1); }}
                className={`rounded-full border px-2.5 py-1 text-[10px] font-bold cursor-pointer ${
                  themeFilter === th ? 'border-blue-300 bg-blue-50 text-blue-800' : 'border-slate-200 text-slate-600 hover:border-blue-200'
                }`}
              >
                {th}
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
            <span>Loading verified global & India hackathons…</span>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-64 animate-pulse rounded-3xl border border-slate-200 bg-white/80" />
            ))}
          </div>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Trophy className="mx-auto h-9 w-9 text-amber-500" />
          <h2 className="mt-3 font-display text-lg font-black text-slate-900">
            No hackathons match these filters right now
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
            Adjust your filters or refresh live feeds to fetch newly announced events from Devpost, MLH, and Unstop.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setTab('all');
                setMode('all');
                setPreferredLocation('');
                setDebouncedLocation('');
                setQ('');
                setRegion('all');
                setFormat('all');
                setStatus('all');
                setSource('all');
                setThemeFilter('');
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
            const isExpanded = expandedId === item.id;
            const isRegistered = ['registered', 'submitted'].includes(item.interaction.status);

            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md md:p-6"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                            item.isExpired
                              ? 'border-rose-200 bg-rose-50 text-rose-700'
                              : item.status === 'Open'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-indigo-200 bg-indigo-50 text-indigo-700'
                          }`}
                        >
                          {item.isExpired ? 'Registration Closed' : item.status}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${
                            item.format === 'Online'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : item.format === 'In-Person'
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : item.format === 'Hybrid'
                              ? 'border-blue-200 bg-blue-50 text-blue-800'
                              : 'border-slate-200 bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.format === 'Online' ? (
                            <Globe2 className="h-2.5 w-2.5" />
                          ) : item.format === 'In-Person' ? (
                            <MapPin className="h-2.5 w-2.5" />
                          ) : null}
                          {item.format === 'In-Person' ? 'Offline · In-Person' : item.format}
                        </span>
                        {item.match?.locationMatch && (
                          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                            Near {debouncedLocation || 'preferred location'}
                          </span>
                        )}
                        <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-[10px] font-bold text-cyan-800 border border-cyan-200">
                          {item.regionScope}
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

                      {item.organizer && (
                        <p className="mt-0.5 text-xs font-semibold text-blue-700">
                          Hosted by {item.organizer}
                        </p>
                      )}
                    </div>

                    {/* Transparent Match Score Badge */}
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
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

                  {/* Metadata Grid */}
                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" /> {item.location}
                    </span>
                    {(item.format === 'In-Person' || item.format === 'Hybrid') && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                        In-person attendance · check official page for venue & travel details
                      </span>
                    )}
                    {(item.dateLabel || item.registrationDeadline) && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-blue-500" />
                        {item.dateLabel || new Date(item.registrationDeadline as string).toLocaleDateString()}
                      </span>
                    )}
                    {item.prizeText && (
                      <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                        <Award className="h-3.5 w-3.5" /> Prize: {item.prizeText}
                      </span>
                    )}
                    {item.teamSize && (
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-slate-400" /> {item.teamSize}
                      </span>
                    )}
                    {typeof item.registrationsCount === 'number' && item.registrationsCount > 0 && (
                      <span>{item.registrationsCount.toLocaleString()} registered</span>
                    )}
                  </div>

                  {item.descriptionExcerpt && (
                    <p className="mt-2.5 line-clamp-2 text-xs leading-5 text-slate-600">
                      {item.descriptionExcerpt}
                    </p>
                  )}

                  {/* Themes & Eligibility */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {item.eligibility.slice(0, 2).map((el) => (
                      <span
                        key={el}
                        className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-800"
                      >
                        {el}
                      </span>
                    ))}
                    {[...new Set([...item.themes, ...item.skills])].slice(0, 5).map((tag) => {
                      const matched = item.match.matchingSkills.includes(tag);
                      return (
                        <span
                          key={tag}
                          className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${
                            matched
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-slate-200 bg-slate-50 text-slate-600'
                          }`}
                        >
                          {matched ? '✓ ' : ''}
                          {tag}
                        </span>
                      );
                    })}
                  </div>

                  {/* Explainable Match & Prep Resources */}
                  <div className="mt-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-700">
                        <Sparkles className="mr-1 inline h-3.5 w-3.5 text-blue-600" />
                        {item.match.scoreBasis}
                      </span>
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        className="font-extrabold text-blue-700 hover:underline cursor-pointer"
                      >
                        {isExpanded ? 'Hide prep & details' : 'Match & prep guide'}
                      </button>
                    </div>
                    {isExpanded && (
                      <div className="mt-2.5 space-y-2 border-t border-slate-200/80 pt-2.5 text-[11px] text-slate-600">
                        <p>{item.match.explanation}</p>
                        {item.match.matchingSkills.length > 0 && (
                          <p>
                            <strong className="text-emerald-700">Matching strengths:</strong>{' '}
                            {item.match.matchingSkills.join(', ')}
                          </p>
                        )}
                        {item.match.missingSkills.length > 0 && (
                          <p>
                            <strong className="text-amber-800">Helpful to prep:</strong>{' '}
                            {item.match.missingSkills.join(', ')}
                          </p>
                        )}
                        {item.match.prepResources.length > 0 && (
                          <div className="pt-1">
                            <p className="font-bold text-slate-700 mb-1.5">
                              Prepare with SkillBridge:
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {item.match.prepResources.map((prep) => (
                                <button
                                  key={prep.skill}
                                  type="button"
                                  onClick={() => openPrepResource(prep.skill, prep.targetView)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1 text-[10px] font-bold text-blue-800 hover:bg-blue-50 cursor-pointer"
                                >
                                  <Rocket className="h-3 w-3" /> {prep.title}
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
                        onClick={() => void handleToggleRegistered(item)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                          isRegistered
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300'
                        }`}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {isRegistered ? 'Registered' : 'Track Registration'}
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
                        title="Set hackathon deadline reminder"
                      >
                        <Bell className="h-3.5 w-3.5" />
                        {item.interaction.reminderAt ? item.interaction.reminderAt : 'Remind'}
                      </button>
                    </div>

                    <a
                      href={item.registerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:shadow-md"
                    >
                      Register Now <ExternalLink className="h-3.5 w-3.5" />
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
            Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} live hackathons)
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
          All hackathons are fetched directly from Devpost, MLH, and Unstop public feeds.
        </span>
        <span>Registration links open each organizer’s official event page.</span>
      </footer>
    </div>
  );
};
