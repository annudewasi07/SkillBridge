import React, { useCallback, useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Link2,
  LoaderCircle,
  PartyPopper,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CertificationRecommendation,
  CertificationTrackerStatus,
  fetchRoadmapCertifications,
  updateCertificationTracker,
} from '../../services/api';

function providerAccent(provider: string) {
  switch (provider) {
    case 'NPTEL':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'Oracle':
      return 'bg-rose-50 text-rose-700 border-rose-200';
    case 'HackerRank':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'Microsoft Learn':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'AWS':
      return 'bg-orange-50 text-orange-800 border-orange-200';
    case 'Google':
      return 'bg-cyan-50 text-cyan-800 border-cyan-200';
    case 'Cisco Networking Academy':
      return 'bg-indigo-50 text-indigo-800 border-indigo-200';
    case 'MongoDB University':
      return 'bg-green-50 text-green-800 border-green-200';
    case 'freeCodeCamp':
      return 'bg-slate-900 text-white border-slate-900';
    default:
      return 'bg-blue-50 text-blue-800 border-blue-200';
  }
}

export interface ModuleCompletionCelebration {
  moduleName: string;
  completionPct: number;
  assessmentScore: number | null;
}

interface CelebrationModalProps {
  celebration: ModuleCompletionCelebration | null;
  targetCareer: string;
  onClose: () => void;
}

/**
 * Approved Completion Celebration Card Pattern (Section 3.1):
 * Triggered strictly upon real module/stage completion with real completion % & assessment score.
 */
export const CertificationCelebrationModal: React.FC<CelebrationModalProps> = ({
  celebration,
  targetCareer,
  onClose,
}) => {
  const [certs, setCerts] = useState<CertificationRecommendation[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!celebration) return;
    let active = true;
    setLoading(true);
    fetchRoadmapCertifications({
      targetCareer,
      moduleTitle: celebration.moduleName,
      limit: 3,
    })
      .then((res) => {
        if (!active) return;
        if (res?.success && Array.isArray(res.items)) {
          setCerts(res.items);
        } else {
          setCerts([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [celebration, targetCareer]);

  if (!celebration) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cert-celebration-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-xs"
    >
      <div className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl border border-blue-100 bg-white p-6 shadow-2xl sm:p-7 space-y-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close celebration modal"
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        {/* Celebration Header */}
        <div className="flex flex-col items-center text-center pt-1">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20">
            <PartyPopper className="h-7 w-7" />
          </div>
          <h2 id="cert-celebration-heading" className="mt-3 text-2xl font-black tracking-tight text-[#0c1e3d]">
            Congratulations!
          </h2>
          <p className="mt-1 text-xs font-medium text-slate-600">
            You have completed your <strong className="text-[#0c1e3d]">{celebration.moduleName}</strong> learning module.
          </p>
        </div>

        {/* Real Stats Row (never fabricated) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-center">
            <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">Course completion</p>
            <p className="mt-1 text-2xl font-black text-emerald-800">{celebration.completionPct}%</p>
          </div>
          <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4 text-center">
            <p className="text-[10px] font-black uppercase tracking-wider text-blue-700">Assessment score</p>
            <p className="mt-1 text-2xl font-black text-[#0c1e3d]">
              {typeof celebration.assessmentScore === 'number'
                ? `${celebration.assessmentScore}/100`
                : 'Not assessed yet'}
            </p>
          </div>
        </div>

        {/* Recommended Certifications List (2-3 curated cards) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#0c1e3d] flex items-center gap-1.5">
              <Award className="h-4 w-4 text-blue-600" />
              Recommended certifications
            </h3>
            <span className="text-[10px] font-bold text-slate-500">Role: {targetCareer}</span>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 p-6 text-xs font-bold text-slate-500">
              <LoaderCircle className="h-4 w-4 animate-spin text-blue-600" />
              Matching verified providers...
            </div>
          ) : certs.length === 0 ? (
            <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center text-xs text-slate-500">
              No additional uncompleted certifications matched right now.
            </p>
          ) : (
            <div className="space-y-2.5">
              {certs.map((cert) => (
                <div
                  key={cert.id}
                  className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 transition hover:border-blue-200 hover:bg-white space-y-2"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border text-[11px] font-black ${providerAccent(cert.provider)}`}
                      >
                        {cert.provider.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-sm font-extrabold text-[#0c1e3d]">{cert.title}</p>
                        <p className="mt-0.5 text-xs text-slate-600">{cert.shortDescription}</p>
                        {cert.isRelevantToGoal && (
                          <p className="mt-1 text-[11px] font-bold text-emerald-700">
                            Relevant to your career goal ({cert.careerRelevanceScore}% match).
                          </p>
                        )}
                      </div>
                    </div>

                    {cert.officialUrl && cert.linkVerified ? (
                      <a
                        href={cert.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-xl bg-[#0c1e3d] px-3.5 py-2 text-[11px] font-extrabold text-white hover:bg-blue-900"
                      >
                        <span>{cert.ctaLabel}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <span className="inline-flex shrink-0 items-center rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-500">
                        Link unavailable
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-200 bg-slate-100 px-5 py-2.5 text-xs font-extrabold text-slate-700 hover:bg-slate-200 cursor-pointer"
          >
            Continue Roadmap
          </button>
        </div>
      </div>
    </div>
  );
};

interface SectionProps {
  targetCareer: string;
  refreshSignal?: number;
}

/**
 * Durable Bottom Section on RoadmapPage.tsx:
 * Always visible at the bottom of the Roadmap (even outside celebration events)
 * with Free/Paid filter, relevance scores, readiness hint, prep topics & tracker.
 */
export const RecommendedCertificationsSection: React.FC<SectionProps> = ({
  targetCareer,
  refreshSignal = 0,
}) => {
  const [certs, setCerts] = useState<CertificationRecommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [priceFilter, setPriceFilter] = useState<'all' | 'free' | 'paid'>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [credInputs, setCredInputs] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [trackerFeedback, setTrackerFeedback] = useState<{ id: string; ok: boolean; msg: string } | null>(null);

  const loadCerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchRoadmapCertifications({
        targetCareer,
        price: priceFilter,
        limit: 3,
      });
      if (res?.success) {
        setCerts(Array.isArray(res.items) ? res.items : []);
      } else {
        setError(res?.error || 'Could not load certification recommendations.');
      }
    } catch {
      setError('Unable to reach certification recommendation service.');
    } finally {
      setLoading(false);
    }
  }, [targetCareer, priceFilter, refreshSignal]);

  useEffect(() => {
    void loadCerts();
  }, [loadCerts]);

  const handleTrackStatus = async (
    cert: CertificationRecommendation,
    status: CertificationTrackerStatus,
    credentialUrl?: string
  ) => {
    setSavingId(cert.id);
    setTrackerFeedback(null);
    try {
      const res = await updateCertificationTracker(cert.id, { status, credentialUrl });
      if (res?.success && res.tracker) {
        setCerts((prev) =>
          prev.map((c) =>
            c.id === cert.id
              ? {
                  ...c,
                  tracker: {
                    status: res.tracker!.status,
                    credentialUrl: res.tracker!.credentialUrl,
                    verified: res.tracker!.verified,
                    notes: res.tracker!.notes || '',
                  },
                }
              : c
          )
        );
        setTrackerFeedback({
          id: cert.id,
          ok: true,
          msg: res.tracker.verified
            ? 'Credential URL verified against official provider domain.'
            : `Updated status to "${status.replace('_', ' ')}".`,
        });
      } else {
        setTrackerFeedback({
          id: cert.id,
          ok: false,
          msg: res?.error || 'Could not update certification status.',
        });
      }
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section
      aria-labelledby="recommended-certifications-heading"
      className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs space-y-5"
    >
      {/* Header + Free/Paid Filter */}
      <div className="flex flex-col gap-4 border-b border-blue-100/80 pb-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 border border-blue-100">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="recommended-certifications-heading" className="text-lg font-extrabold text-[#0c1e3d]">
                Recommended Certifications
              </h2>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-black uppercase text-blue-700 border border-blue-200">
                Curated Providers · {targetCareer}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Official industry &amp; academic credentials ranked deterministically by your career role and Skill DNA gaps.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
            {([
              { key: 'all', label: 'All' },
              { key: 'free', label: 'Free' },
              { key: 'paid', label: 'Paid Exam' },
            ] as const).map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setPriceFilter(f.key)}
                className={`rounded-lg px-3 py-1.5 transition cursor-pointer ${
                  priceFilter === f.key ? 'bg-[#0c1e3d] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadCerts()}
            disabled={loading}
            aria-label="Refresh certification recommendations"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Loading / Error / Empty States */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800 sm:flex-row sm:items-center">
          <span className="font-bold">{error}</span>
          <button
            type="button"
            onClick={() => void loadCerts()}
            className="rounded-xl bg-rose-600 px-3.5 py-2 font-bold text-white hover:bg-rose-700 cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : certs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
          <Award className="mx-auto h-8 w-8 text-slate-400" />
          <p className="mt-2 text-sm font-extrabold text-slate-800">No matching certifications under this filter</p>
          <p className="mt-1 text-xs text-slate-500">
            Switch between Free and Paid filters or review completed certifications.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {certs.map((cert) => {
            const isExpanded = expandedId === cert.id;
            const feedback = trackerFeedback?.id === cert.id ? trackerFeedback : null;

            return (
              <article
                key={cert.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/40 p-5 transition hover:border-blue-300 hover:bg-white hover:shadow-sm"
              >
                <div className="space-y-3">
                  {/* Top Provider & Relevance Row */}
                  <div className="flex items-start justify-between gap-2">
                    <span className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${providerAccent(cert.provider)}`}>
                      {cert.provider}
                    </span>
                    <span
                      title="Deterministic career relevance score from role & gap coverage"
                      className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-black text-blue-800 border border-blue-200"
                    >
                      <Sparkles className="h-3 w-3 text-blue-600" />
                      {cert.careerRelevanceScore}% fit
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold leading-snug text-[#0c1e3d]">{cert.title}</h3>
                    <p className="mt-1 text-xs leading-5 text-slate-600">{cert.shortDescription}</p>
                    <p className={`mt-1.5 text-[11px] font-bold ${cert.isRelevantToGoal ? 'text-emerald-700' : 'text-blue-700'}`}>
                      {cert.whyRecommended}
                    </p>
                  </div>

                  {/* Metadata Chips */}
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
                    <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 text-slate-700">
                      {cert.difficulty}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-white border border-slate-200 px-2 py-0.5 text-slate-700">
                      <Clock className="h-2.5 w-2.5 text-slate-400" /> {cert.estimatedDuration}
                    </span>
                    <span
                      className={`rounded-md border px-2 py-0.5 ${
                        cert.pricingTier === 'free'
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border-amber-200 bg-amber-50 text-amber-800'
                      }`}
                    >
                      {cert.priceLabel}
                    </span>
                  </div>

                  {/* Skills Covered */}
                  <div className="flex flex-wrap gap-1">
                    {cert.skillsCovered.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-800"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>

                  {/* Exam Readiness Hint */}
                  <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-2 text-[11px] text-slate-700">
                    <span className="font-extrabold text-[#0c1e3d]">Readiness: </span>
                    <span
                      className={
                        cert.readinessStatus === 'ready'
                          ? 'font-bold text-emerald-700'
                          : cert.readinessStatus === 'almost'
                          ? 'font-bold text-blue-700'
                          : 'text-slate-600'
                      }
                    >
                      {cert.readinessLabel}
                    </span>
                  </div>

                  {/* Expandable Prep Roadmap + Verification Tracker */}
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? null : cert.id)}
                    className="inline-flex items-center gap-1 text-[11px] font-extrabold text-blue-700 hover:underline cursor-pointer"
                  >
                    {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    {isExpanded ? 'Hide exam prep & tracker' : 'Exam prep topics & track progress'}
                  </button>

                  {isExpanded && (
                    <div className="space-y-3 rounded-xl border border-blue-100 bg-white p-3.5 text-xs">
                      {cert.prerequisites && (
                        <p className="text-[11px] text-slate-600">
                          <strong className="text-slate-800">Prerequisites:</strong> {cert.prerequisites}
                        </p>
                      )}

                      <div>
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                          <BookOpen className="h-3 w-3 text-blue-600" /> Key Revision Topics
                        </p>
                        <ul className="mt-1 list-disc pl-4 text-[11px] text-slate-700 space-y-0.5">
                          {cert.prepTopics.map((topic) => (
                            <li key={topic}>{topic}</li>
                          ))}
                        </ul>
                      </div>

                      {/* Tracker Status */}
                      <div className="space-y-2 border-t border-slate-100 pt-2">
                        <p className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                          Progress Tracker ({cert.tracker.status.replace('_', ' ')})
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {(['registered', 'in_progress', 'completed'] as const).map((st) => (
                            <button
                              key={st}
                              type="button"
                              disabled={savingId === cert.id}
                              onClick={() => void handleTrackStatus(cert, st, credInputs[cert.id] ?? cert.tracker.credentialUrl ?? undefined)}
                              className={`rounded-lg border px-2 py-1 text-[10px] font-bold capitalize cursor-pointer ${
                                cert.tracker.status === st
                                  ? 'border-blue-600 bg-blue-600 text-white'
                                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-blue-50'
                              }`}
                            >
                              {st.replace('_', ' ')}
                            </button>
                          ))}
                        </div>

                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-600 flex items-center gap-1">
                            <Link2 className="h-3 w-3" /> Official credential URL (for verification badge)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              type="url"
                              placeholder="https://..."
                              value={credInputs[cert.id] ?? cert.tracker.credentialUrl ?? ''}
                              onChange={(e) => setCredInputs((prev) => ({ ...prev, [cert.id]: e.target.value }))}
                              className="min-w-0 flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] outline-none focus:border-blue-500"
                            />
                            <button
                              type="button"
                              disabled={savingId === cert.id}
                              onClick={() =>
                                void handleTrackStatus(
                                  cert,
                                  'verified',
                                  credInputs[cert.id] ?? cert.tracker.credentialUrl ?? ''
                                )
                              }
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[10px] font-extrabold text-white hover:bg-emerald-700 cursor-pointer disabled:opacity-50"
                            >
                              Verify
                            </button>
                          </div>
                        </div>

                        {feedback && (
                          <p className={`text-[10px] font-bold ${feedback.ok ? 'text-emerald-700' : 'text-rose-700'}`}>
                            {feedback.msg}
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Official Link Footer CTA */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-3">
                  {cert.tracker.verified ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" /> Verified Credential
                    </span>
                  ) : cert.tracker.status !== 'recommended' ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 capitalize">
                      <CheckCircle2 className="h-3.5 w-3.5" /> {cert.tracker.status.replace('_', ' ')}
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-slate-400">Curated Official Provider</span>
                  )}

                  {cert.officialUrl && cert.linkVerified ? (
                    <a
                      href={cert.officialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0c1e3d] px-3.5 py-2 text-xs font-extrabold text-white transition hover:bg-blue-900"
                    >
                      <span>{cert.ctaLabel}</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-[10px] font-bold text-slate-500">
                      Official link unavailable
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
