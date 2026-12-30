import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  RefreshCw,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  fetchSkillRevisionAlerts,
  SkillRevisionAlert,
  snoozeSkillRevisionAlert,
} from '../../services/api';

export const SkillRevisionAlerts: React.FC = () => {
  const { setCurrentView } = useAuth();
  const [alerts, setAlerts] = useState<SkillRevisionAlert[]>([]);
  const [thresholds, setThresholds] = useState<{ staleDays: number; recentWindowDays: number }>({
    staleDays: 90,
    recentWindowDays: 21,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [snoozingId, setSnoozingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAlerts = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetchSkillRevisionAlerts();
    if (res && res.success) {
      setAlerts(Array.isArray(res.alerts) ? res.alerts : []);
      if (res.thresholds) setThresholds(res.thresholds);
    } else {
      setError(res?.error || 'Could not load skill revision reminders right now.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => {
      void loadAlerts();
    }, 0);
    return () => window.clearTimeout(t);
  }, [loadAlerts]);

  const handleStartRevision = (alert: SkillRevisionAlert) => {
    try {
      localStorage.setItem('pathfinder_target_course', alert.practiceTopic || alert.skill);
    } catch {}
    setCurrentView('practice');
  };

  const handleSnooze = async (alert: SkillRevisionAlert) => {
    setSnoozingId(alert.skillId);
    setNotice(null);
    const res = await snoozeSkillRevisionAlert(alert.skillId, 14);
    if (res && res.success) {
      setAlerts((prev) => prev.filter((item) => item.skillId !== alert.skillId));
      setNotice(`Snoozed reminder for ${alert.skill} for 14 days. Your skill proficiency remains unchanged.`);
    } else {
      setError(res?.error || 'Could not snooze this reminder right now.');
    }
    setSnoozingId(null);
  };

  return (
    <section
      aria-labelledby="skill-revision-alerts-heading"
      className="bg-white/90 backdrop-blur-md p-6 lg:p-7 rounded-3xl border border-[#BFDBFE] shadow-sm space-y-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-blue-100/80 pb-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-amber-50 text-amber-700 border border-amber-200/80 shrink-0">
            <Bell className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="skill-revision-alerts-heading"
                className="text-lg font-black text-[#0F172A]"
              >
                Skill Revision Reminders
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                Assessment-verified
              </span>
            </div>
            <p className="text-xs font-medium text-slate-500 mt-1">
              Skills with prior evidence older than {thresholds.staleDays} days and no practice in the last {thresholds.recentWindowDays} days. Proficiency scores never change without a real reassessment.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadAlerts()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-[11px] font-bold underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center justify-center gap-2.5 rounded-2xl border border-blue-100 bg-blue-50/40 py-10 text-xs font-bold text-slate-500"
        >
          <LoaderCircle className="w-4 h-4 animate-spin text-blue-600" aria-hidden="true" />
          Checking assessment history for revision reminders…
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-4 text-xs text-rose-800"
        >
          <span className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" aria-hidden="true" />
            {error}
          </span>
          <button
            type="button"
            onClick={() => void loadAlerts()}
            className="self-start rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
          >
            Retry
          </button>
        </div>
      ) : alerts.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center rounded-2xl border border-dashed border-blue-200 bg-slate-50/80 px-6 py-8 space-y-2">
          <div className="p-2.5 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200">
            <Sparkles className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-extrabold text-[#0F172A]">
            No revision reminders right now — keep practising to maintain your skills.
          </p>
          <p className="text-xs text-slate-500 max-w-lg">
            When an assessed skill goes {thresholds.staleDays}+ days without practice, a gentle reassessment reminder will appear here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {alerts.map((alert) => {
            const absDate = new Date(alert.lastDemonstratedAt).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            });

            return (
              <article
                key={alert.skillId}
                className="flex flex-col justify-between rounded-2xl border border-amber-200/90 bg-gradient-to-br from-white via-amber-50/30 to-blue-50/20 p-5 shadow-2xs transition-all hover:shadow-md hover:border-amber-300"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-800">
                      <RotateCcw className="w-3 h-3" aria-hidden="true" />
                      {alert.status}
                    </span>
                    {alert.roleRelevant && (
                      <span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                        Target Role Skill
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="text-base font-black text-[#0F172A]">{alert.skill}</h3>
                    <p
                      title={`Last demonstrated on ${absDate}`}
                      className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600"
                    >
                      <Clock3 className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                      <span>
                        Last demonstrated: <strong className="text-[#0F172A]">{alert.lastDemonstratedRelative}</strong> ({absDate})
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Source: {alert.evidenceSource}
                      {alert.priorScore !== null ? ` · Last score ${alert.priorScore}%` : ''}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200/80 bg-white/90 p-3">
                    <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-2">
                      Recommended actions
                    </p>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {alert.recommendedActions.map((step) => (
                        <li key={step} className="flex items-start gap-2">
                          <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-amber-100/80 flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStartRevision(alert)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0c1e3d] px-3.5 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-blue-900 cursor-pointer"
                  >
                    <span>Start revision assessment</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={snoozingId === alert.skillId}
                    onClick={() => void handleSnooze(alert)}
                    aria-label={`Snooze revision reminder for ${alert.skill} for 14 days`}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[11px] font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                  >
                    {snoozingId === alert.skillId ? 'Snoozing…' : 'Snooze 14d'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
