import React, { useEffect, useMemo, useState } from 'react';
import {
  getRecruiterCandidates,
  updateRecruiterCandidateStatus,
  scheduleRecruiterInterview
} from '../services/api';
import { Candidate } from '../types/recruiter';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Loader2,
  UserCheck,
  UserX,
  Video
} from 'lucide-react';

export const RecruiterInterviewPipeline: React.FC = () => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [interviewForm, setInterviewForm] = useState({
    date: '',
    time: '10:00 AM',
    round: 'Technical Interview'
  });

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

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3000);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const scheduled = useMemo(
    () =>
      candidates.filter(
        (c) => c.status === 'Interview Scheduled' || Boolean(c.scheduledInterview)
      ),
    [candidates]
  );

  const upcoming = useMemo(() => {
    return [...scheduled].sort((a, b) => {
      const da = a.scheduledInterview?.date || '';
      const db = b.scheduledInterview?.date || '';
      return da.localeCompare(db);
    });
  }, [scheduled]);

  const handleStatus = async (id: string, status: Candidate['status']) => {
    const result = await updateRecruiterCandidateStatus(id, status);
    if (!result.success || !result.candidate) {
      setToastMessage(result.message || 'Could not update status.');
      return;
    }
    setCandidates((prev) => prev.map((c) => (c.id === id ? result.candidate! : c)));
    setToastMessage(`Marked as ${status}`);
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rescheduleId || !interviewForm.date) return;
    const result = await scheduleRecruiterInterview(rescheduleId, interviewForm);
    if (!result.success || !result.candidate) {
      setToastMessage(result.message || 'Could not reschedule.');
      return;
    }
    setCandidates((prev) => prev.map((c) => (c.id === rescheduleId ? result.candidate! : c)));
    setToastMessage('Interview rescheduled');
    setRescheduleId(null);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24 gap-2 text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-xs font-bold uppercase tracking-wider">Loading interview pipeline…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12">
      {toastMessage && (
        <div className="fixed top-20 right-6 z-50 bg-[#0c1e3d] text-white text-xs font-bold px-4 py-3 rounded-2xl shadow-lg">
          {toastMessage}
        </div>
      )}

      <div>
        <p className="text-[10px] font-extrabold text-blue-600 uppercase tracking-widest mb-1">
          RECRUITER · INTERVIEW PIPELINE
        </p>
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Interview Pipeline</h1>
        <p className="text-sm text-slate-500 mt-1">
          Track scheduled interviews, reschedule rounds, and move candidates to Hired or Rejected.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-blue-100 p-4 shadow-sm">
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Scheduled</p>
          <p className="text-2xl font-black text-[#0c1e3d] mt-1">{upcoming.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-100 p-4 shadow-sm">
          <p className="text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider">Hired (all time)</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">
            {candidates.filter((c) => c.status === 'Hired').length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-indigo-100 p-4 shadow-sm">
          <p className="text-[10px] font-extrabold text-indigo-700 uppercase tracking-wider">Shortlisted waiting</p>
          <p className="text-2xl font-black text-indigo-700 mt-1">
            {candidates.filter((c) => c.status === 'Shortlisted').length}
          </p>
        </div>
      </div>

      {upcoming.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-200 p-10 text-center text-slate-500 text-sm font-semibold">
          No interviews scheduled yet. Use <span className="text-blue-600">Schedule</span> on the Recruiter Dashboard
          to add candidates here.
        </div>
      ) : (
        <div className="space-y-4">
          {upcoming.map((c) => (
            <div
              key={c.id}
              className="bg-white rounded-3xl border border-blue-100 shadow-sm p-5 flex flex-col md:flex-row md:items-center gap-4"
            >
              <img
                src={c.avatarUrl}
                alt={c.name}
                className="w-14 h-14 rounded-2xl object-cover ring-2 ring-indigo-200"
              />
              <div className="flex-1 min-w-0">
                <h3 className="font-extrabold text-[#0c1e3d] text-sm">{c.name}</h3>
                <p className="text-xs text-slate-500 font-medium">
                  {c.targetCareer} · {c.collegeName}
                </p>
                <div className="flex flex-wrap items-center gap-3 mt-2 text-xs font-bold text-slate-600">
                  <span className="inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200 px-2.5 py-1 rounded-full">
                    <Calendar className="w-3.5 h-3.5" />
                    {c.scheduledInterview?.date || 'TBD'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-slate-50 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-full">
                    <Clock className="w-3.5 h-3.5" />
                    {c.scheduledInterview?.time || '—'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-1 rounded-full">
                    <Video className="w-3.5 h-3.5" />
                    {c.scheduledInterview?.round || 'Technical Interview'}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRescheduleId(c.id);
                    setInterviewForm({
                      date: c.scheduledInterview?.date || '',
                      time: c.scheduledInterview?.time || '10:00 AM',
                      round: c.scheduledInterview?.round || 'Technical Interview'
                    });
                  }}
                  className="px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold"
                >
                  Reschedule
                </button>
                <button
                  type="button"
                  onClick={() => handleStatus(c.id, 'Hired')}
                  className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5"
                >
                  <UserCheck className="w-3.5 h-3.5" /> Hire
                </button>
                <button
                  type="button"
                  onClick={() => handleStatus(c.id, 'Rejected')}
                  className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold flex items-center gap-1.5"
                >
                  <UserX className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {rescheduleId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form
            onSubmit={handleReschedule}
            className="bg-white rounded-3xl border border-blue-100 shadow-xl p-6 w-full max-w-md space-y-4"
          >
            <h2 className="text-lg font-extrabold text-slate-900 flex items-center gap-2">
              <Calendar className="w-5 h-5 text-indigo-600" /> Reschedule Interview
            </h2>
            <label className="block text-xs font-bold text-slate-600">
              Date
              <input
                type="date"
                required
                value={interviewForm.date}
                onChange={(e) => setInterviewForm({ ...interviewForm, date: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
              />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Time
              <input
                type="text"
                value={interviewForm.time}
                onChange={(e) => setInterviewForm({ ...interviewForm, time: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
              />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Round
              <select
                value={interviewForm.round}
                onChange={(e) => setInterviewForm({ ...interviewForm, round: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium"
              >
                <option>Technical Interview</option>
                <option>HR Round</option>
                <option>Managerial Round</option>
                <option>Final Round</option>
              </select>
            </label>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRescheduleId(null)}
                className="flex-1 py-2.5 rounded-2xl border border-slate-200 text-xs font-bold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-2xl bg-[#0c1e3d] text-white text-xs font-extrabold flex items-center justify-center gap-1.5"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> Save
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
