import React, { useEffect, useMemo, useState } from 'react';
import { getRecruiterCandidates } from '../services/api';
import { Candidate } from '../types/recruiter';
import {
  BarChart3,
  Building2,
  Loader2,
  Target,
  TrendingUp,
  Users
} from 'lucide-react';

export const RecruiterAnalytics: React.FC = () => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await getRecruiterCandidates();
      if (cancelled) return;
      setCandidates(res.candidates);
      setIsLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const metrics = useMemo(() => {
    const total = candidates.length || 1;
    const byStatus = {
      New: candidates.filter((c) => c.status === 'New').length,
      Shortlisted: candidates.filter((c) => c.status === 'Shortlisted').length,
      'Interview Scheduled': candidates.filter((c) => c.status === 'Interview Scheduled').length,
      Hired: candidates.filter((c) => c.status === 'Hired').length,
      Rejected: candidates.filter((c) => c.status === 'Rejected').length
    };

    const avg = (key: keyof Candidate) => {
      if (!candidates.length) return 0;
      const sum = candidates.reduce((acc, c) => acc + (Number(c[key]) || 0), 0);
      return Math.round(sum / candidates.length);
    };

    const skillCounts: Record<string, number> = {};
    candidates.forEach((c) => {
      c.skills.forEach((s) => {
        skillCounts[s] = (skillCounts[s] || 0) + 1;
      });
    });
    const topSkills = Object.entries(skillCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    const collegeCounts: Record<string, number> = {};
    candidates.forEach((c) => {
      collegeCounts[c.collegeName] = (collegeCounts[c.collegeName] || 0) + 1;
    });
    const topColleges = Object.entries(collegeCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    const strongMatches = candidates.filter((c) => c.aiRecommendation?.label === 'Strong Match').length;

    return {
      total: candidates.length,
      byStatus,
      avgAts: avg('atsScore'),
      avgCoding: avg('codingScore'),
      avgComm: avg('communicationScore'),
      avgRole: avg('roleMatchScore'),
      avgHiring: avg('hiringConfidence'),
      topSkills,
      topColleges,
      strongMatches,
      conversion:
        candidates.length > 0
          ? Math.round((byStatus.Hired / total) * 100)
          : 0
    };
  }, [candidates]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24 gap-2 text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-xs font-bold uppercase tracking-wider">Loading talent analytics…</span>
      </div>
    );
  }

  const funnelSteps: Array<{ label: string; count: number; color: string }> = [
    { label: 'New', count: metrics.byStatus.New, color: 'bg-slate-400' },
    { label: 'Shortlisted', count: metrics.byStatus.Shortlisted, color: 'bg-emerald-500' },
    { label: 'Interview', count: metrics.byStatus['Interview Scheduled'], color: 'bg-indigo-500' },
    { label: 'Hired', count: metrics.byStatus.Hired, color: 'bg-blue-600' },
    { label: 'Rejected', count: metrics.byStatus.Rejected, color: 'bg-rose-400' }
  ];
  const maxFunnel = Math.max(...funnelSteps.map((s) => s.count), 1);

  return (
    <div className="space-y-6 pb-12">
      <div>
        <p className="text-[10px] font-extrabold text-blue-600 uppercase tracking-widest mb-1">
          RECRUITER · TALENT ANALYTICS
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Talent Analytics</h1>
        <p className="text-sm text-slate-500 mt-1">
          Hiring funnel, score averages, skill demand, and campus distribution from your candidate pool.
        </p>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-sm">
          <div className="flex items-center gap-2 text-slate-400">
            <Users className="w-4 h-4" />
            <p className="text-[10px] font-extrabold uppercase tracking-wider">Total Talent</p>
          </div>
          <p className="text-2xl font-black text-[#0c1e3d] mt-1">{metrics.total}</p>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm">
          <div className="flex items-center gap-2 text-emerald-600">
            <Target className="w-4 h-4" />
            <p className="text-[10px] font-extrabold uppercase tracking-wider">Strong Matches</p>
          </div>
          <p className="text-2xl font-black text-emerald-700 mt-1">{metrics.strongMatches}</p>
        </div>
        <div className="bg-white rounded-2xl border border-indigo-100 p-4 shadow-sm">
          <div className="flex items-center gap-2 text-indigo-600">
            <TrendingUp className="w-4 h-4" />
            <p className="text-[10px] font-extrabold uppercase tracking-wider">Hire Rate</p>
          </div>
          <p className="text-2xl font-black text-indigo-700 mt-1">{metrics.conversion}%</p>
        </div>
        <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-sm">
          <div className="flex items-center gap-2 text-blue-600">
            <BarChart3 className="w-4 h-4" />
            <p className="text-[10px] font-extrabold uppercase tracking-wider">Avg Role Match</p>
          </div>
          <p className="text-2xl font-black text-blue-700 mt-1">{metrics.avgRole}</p>
        </div>
      </div>

      {/* Score averages */}
      <div className="bg-white rounded-3xl border border-blue-100 shadow-sm p-5">
        <h2 className="text-base font-extrabold text-slate-900 mb-4">Average Candidate Scores</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'ATS', value: metrics.avgAts, color: 'bg-blue-600' },
            { label: 'Coding', value: metrics.avgCoding, color: 'bg-indigo-600' },
            { label: 'Communication', value: metrics.avgComm, color: 'bg-emerald-600' },
            { label: 'Hiring Confidence', value: metrics.avgHiring, color: 'bg-violet-600' }
          ].map((s) => (
            <div key={s.label} className="space-y-2">
              <div className="flex justify-between text-xs font-bold text-slate-600">
                <span>{s.label}</span>
                <span className="text-[#0c1e3d]">{s.value}</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div className={`h-full ${s.color} rounded-full`} style={{ width: `${s.value}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Funnel */}
      <div className="bg-white rounded-3xl border border-blue-100 shadow-sm p-5">
        <h2 className="text-base font-extrabold text-slate-900 mb-4">Hiring Funnel</h2>
        <div className="space-y-3">
          {funnelSteps.map((step) => (
            <div key={step.label} className="flex items-center gap-3">
              <span className="w-28 text-xs font-bold text-slate-600 shrink-0">{step.label}</span>
              <div className="flex-1 h-8 bg-slate-50 rounded-xl overflow-hidden border border-slate-100">
                <div
                  className={`h-full ${step.color} flex items-center px-3 text-white text-[11px] font-extrabold transition-all`}
                  style={{ width: `${Math.max((step.count / maxFunnel) * 100, step.count ? 8 : 0)}%` }}
                >
                  {step.count > 0 ? step.count : ''}
                </div>
              </div>
              <span className="w-8 text-right text-xs font-black text-slate-700">{step.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top skills */}
        <div className="bg-white rounded-3xl border border-blue-100 shadow-sm p-5">
          <h2 className="text-base font-extrabold text-slate-900 mb-4">Most Common Skills</h2>
          {metrics.topSkills.length === 0 ? (
            <p className="text-xs text-slate-500 font-medium">No skill data yet.</p>
          ) : (
            <div className="space-y-2.5">
              {metrics.topSkills.map(([skill, count]) => (
                <div key={skill} className="flex items-center gap-3">
                  <span className="flex-1 text-xs font-bold text-slate-700 truncate">{skill}</span>
                  <div className="w-32 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{
                        width: `${(count / (metrics.topSkills[0]?.[1] || 1)) * 100}%`
                      }}
                    />
                  </div>
                  <span className="w-6 text-right text-[11px] font-black text-slate-600">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top colleges */}
        <div className="bg-white rounded-3xl border border-blue-100 shadow-sm p-5">
          <h2 className="text-base font-extrabold text-slate-900 mb-4 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-600" /> Campus Distribution
          </h2>
          {metrics.topColleges.length === 0 ? (
            <p className="text-xs text-slate-500 font-medium">No college data yet.</p>
          ) : (
            <ul className="space-y-3">
              {metrics.topColleges.map(([college, count]) => (
                <li
                  key={college}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-3 py-2.5"
                >
                  <span className="text-xs font-bold text-slate-800 truncate">{college}</span>
                  <span className="shrink-0 text-[11px] font-extrabold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full">
                    {count} candidate{count === 1 ? '' : 's'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
