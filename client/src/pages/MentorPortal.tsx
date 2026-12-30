import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BriefcaseBusiness,
  CalendarClock,
  CheckCircle2,
  CircleUserRound,
  Clock3,
  GraduationCap,
  LoaderCircle,
  MessageSquareText,
  Save,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  decideMentorRequest,
  getMentorPortalProfile,
  getMentorRequests,
  MentorPortalProfile as MentorProfile,
  MentorRequestRecord,
  saveMentorPortalProfile,
} from '../services/api';

const blankProfile: MentorProfile = { headline: '', organization: '', expertise: [], bio: '', availability: '' };

const requestStatusStyle: Record<MentorRequestRecord['status'], string> = {
  PENDING: 'border-amber-200 bg-amber-50 text-amber-800',
  ACCEPTED: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  REJECTED: 'border-rose-200 bg-rose-50 text-rose-700',
  WITHDRAWN: 'border-slate-200 bg-slate-100 text-slate-600',
};

function detailLabel(key: string) {
  const labels: Record<string, string> = { name: 'Name', careerGoal: 'Career goal', college: 'College', program: 'Program / branch', skills: 'Skills' };
  return labels[key] || key;
}

function detailValue(value: string | string[]) {
  return Array.isArray(value) ? value.join(', ') : value;
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Recently' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export const MentorPortal: React.FC = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState<MentorProfile>(blankProfile);
  const [headline, setHeadline] = useState('');
  const [organization, setOrganization] = useState('');
  const [expertise, setExpertise] = useState('');
  const [bio, setBio] = useState('');
  const [availability, setAvailability] = useState('');
  const [requests, setRequests] = useState<MentorRequestRecord[]>([]);
  const [responseNotes, setResponseNotes] = useState<Record<string, string>>({});
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [workingRequestId, setWorkingRequestId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = async () => {
    setIsLoading(true);
    setError('');
    const [profileResult, requestsResult] = await Promise.all([getMentorPortalProfile(), getMentorRequests()]);
    if (profileResult?.success) {
      const next = profileResult.profile || blankProfile;
      setProfile(next);
      setHeadline(next.headline);
      setOrganization(next.organization);
      setExpertise(next.expertise.join(', '));
      setBio(next.bio);
      setAvailability(next.availability);
      if (!next.headline || !next.expertise.length || !next.availability) setIsProfileOpen(true);
    } else {
      setError(profileResult?.error || 'Your mentor profile could not be loaded.');
    }
    if (requestsResult?.success) setRequests(requestsResult.requests || []);
    else setError(requestsResult?.error || 'Mentor requests could not be loaded.');
    setIsLoading(false);
  };

  useEffect(() => { void loadData(); }, []);

  const pendingRequests = useMemo(() => requests.filter((request) => request.status === 'PENDING'), [requests]);
  const acceptedRequests = useMemo(() => requests.filter((request) => request.status === 'ACCEPTED'), [requests]);
  const closedRequests = useMemo(() => requests.filter((request) => ['REJECTED', 'WITHDRAWN'].includes(request.status)), [requests]);

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSavingProfile(true);
    setError('');
    const result = await saveMentorPortalProfile({
      headline,
      organization,
      expertise: expertise.split(',').map((item) => item.trim()).filter(Boolean),
      bio,
      availability,
    });
    setIsSavingProfile(false);
    if (!result?.success || !result.profile) {
      setError(result?.error || 'Your profile could not be saved.');
      return;
    }
    setProfile(result.profile);
    setIsProfileOpen(false);
    setNotice('Mentor profile saved and added to the student directory.');
  };

  const decideRequest = async (request: MentorRequestRecord, action: 'ACCEPT' | 'REJECT') => {
    setWorkingRequestId(request.id);
    setError('');
    const result = await decideMentorRequest(request.id, action, responseNotes[request.id] || '');
    setWorkingRequestId(null);
    if (!result?.success) {
      setError(result?.error || 'The request could not be updated.');
      return;
    }
    if (result.requests) setRequests(result.requests);
    else await loadData();
    setNotice(action === 'ACCEPT' ? `You accepted ${request.studentName}'s request.` : `You declined ${request.studentName}'s request.`);
  };

  return (
    <div className="space-y-6 pb-12">
      <section className="relative overflow-hidden rounded-3xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/80 to-indigo-50/60 p-6 shadow-sm sm:p-8">
        <div className="absolute -right-10 -top-16 h-56 w-56 rounded-full bg-violet-300/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-blue-700"><GraduationCap className="h-3.5 w-3.5" /> Mentor Portal</span>
            <h1 className="mt-3 font-display text-3xl font-black tracking-tight text-[#10274b]">Welcome, {user?.name || 'Mentor'}.</h1>
            <p className="mt-1 max-w-xl text-sm text-slate-600">Review student requests, respond to the goals they share, and keep your mentor profile up to date.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setIsProfileOpen((open) => !open)} className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-xs font-extrabold text-blue-800 shadow-sm transition hover:bg-blue-50"><CircleUserRound className="h-4 w-4" />{profile.headline ? 'Edit mentor profile' : 'Create mentor profile'}</button>
          </div>
        </div>
      </section>

      {notice && <div role="status" className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800"><span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" />{notice}</span><button onClick={() => setNotice('')} className="rounded-lg px-2 py-1 text-xs hover:bg-emerald-100">Dismiss</button></div>}
      {error && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div>}

      {isProfileOpen && (
        <form onSubmit={(event) => void saveProfile(event)} className="rounded-3xl border border-blue-100 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div><h2 className="flex items-center gap-2 text-base font-black text-[#10274b]"><Sparkles className="h-4 w-4 text-violet-600" />Your public mentor profile</h2><p className="mt-1 text-xs text-slate-500">Students see these details when choosing a mentor. Add accurate information; it can be edited any time.</p></div>
            {profile.headline && <button type="button" onClick={() => setIsProfileOpen(false)} className="rounded-lg px-2 py-1 text-xs font-bold text-slate-500 hover:bg-slate-100">Close</button>}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="space-y-1.5"><span className="text-xs font-extrabold text-slate-700">Professional headline *</span><input required minLength={5} maxLength={120} value={headline} onChange={(event) => setHeadline(event.target.value)} placeholder="e.g. Staff Engineer focused on platform systems" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-blue-400" /></label>
            <label className="space-y-1.5"><span className="text-xs font-extrabold text-slate-700">Organization</span><input maxLength={120} value={organization} onChange={(event) => setOrganization(event.target.value)} placeholder="Company or organization" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-blue-400" /></label>
            <label className="space-y-1.5 md:col-span-2"><span className="text-xs font-extrabold text-slate-700">Expertise *</span><input required value={expertise} onChange={(event) => setExpertise(event.target.value)} placeholder="Separate specialties with commas, e.g. Backend, System Design, Interview Prep" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-blue-400" /></label>
            <label className="space-y-1.5"><span className="text-xs font-extrabold text-slate-700">Availability *</span><input required minLength={3} maxLength={180} value={availability} onChange={(event) => setAvailability(event.target.value)} placeholder="e.g. Weekday evenings, UTC+5:30" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-blue-400" /></label>
            <label className="space-y-1.5"><span className="text-xs font-extrabold text-slate-700">Short bio</span><input maxLength={600} value={bio} onChange={(event) => setBio(event.target.value)} placeholder="What kind of guidance do you offer?" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-blue-400" /></label>
          </div>
          <div className="mt-4 flex justify-end"><button disabled={isSavingProfile} type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#10274b] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-blue-900 disabled:opacity-50">{isSavingProfile ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}{isSavingProfile ? 'Saving...' : 'Save profile'}</button></div>
        </form>
      )}

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-3xl border border-amber-100 bg-gradient-to-br from-white to-amber-50/70 p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Needs your review</span><MessageSquareText className="h-5 w-5 text-amber-600" /></div><p className="mt-2 text-3xl font-black text-[#10274b]">{pendingRequests.length}</p><p className="mt-1 text-xs text-slate-500">Pending requests</p></div>
        <div className="rounded-3xl border border-emerald-100 bg-gradient-to-br from-white to-emerald-50/70 p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Your mentees</span><Users className="h-5 w-5 text-emerald-600" /></div><p className="mt-2 text-3xl font-black text-[#10274b]">{acceptedRequests.length}</p><p className="mt-1 text-xs text-slate-500">Accepted connections</p></div>
        <div className="rounded-3xl border border-violet-100 bg-gradient-to-br from-white to-violet-50/70 p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Your specialties</span><Award className="h-5 w-5 text-violet-600" /></div><p className="mt-2 truncate text-lg font-black text-[#10274b]">{profile.expertise.length || '—'}</p><p className="mt-1 text-xs text-slate-500">Listed on your profile</p></div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between"><div><h2 className="text-lg font-black text-[#10274b]">Incoming mentor requests</h2><p className="text-xs text-slate-500">Students choose exactly which profile details to share with you.</p></div><span className="text-[10px] font-bold text-slate-400">{requests.length} total</span></div>
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-3xl border border-blue-100 bg-white py-14 text-sm font-semibold text-slate-500"><LoaderCircle className="h-5 w-5 animate-spin text-blue-600" />Loading requests...</div>
        ) : pendingRequests.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-blue-200 bg-white/75 px-6 py-12 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Clock3 className="h-6 w-6" /></div><h3 className="mt-3 text-base font-black text-slate-800">No pending requests</h3><p className="mx-auto mt-1 max-w-md text-xs text-slate-500">New requests from students will appear here with only the details they approved for sharing.</p></div>
        ) : pendingRequests.map((request) => (
          <article key={request.id} className="rounded-3xl border border-blue-100 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2"><h3 className="text-base font-black text-[#10274b]">{request.studentName}</h3><span className={`rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-wider ${requestStatusStyle[request.status]}`}>{request.status.toLowerCase()}</span><span className="text-[10px] font-semibold text-slate-400">Received {formatDate(request.createdAt)}</span></div>
                <p className="mt-2 flex items-center gap-1.5 text-xs font-extrabold text-blue-700"><BriefcaseBusiness className="h-3.5 w-3.5" />{request.careerGoal}</p>
                <p className="mt-2 max-w-3xl whitespace-pre-wrap text-sm leading-relaxed text-slate-600">{request.contextMessage}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-semibold text-slate-500"><span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1"><CalendarClock className="h-3 w-3 text-cyan-600" />{request.preferredFormat}</span>{request.preferredTimes && <span className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1"><Clock3 className="h-3 w-3 text-cyan-600" />{request.preferredTimes}</span>}</div>
              </div>
              <div className="rounded-2xl border border-cyan-100 bg-cyan-50/50 p-4 lg:w-64 lg:shrink-0"><div className="mb-2 flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-cyan-800"><ShieldCheck className="h-3.5 w-3.5" />Student-approved details</div><dl className="space-y-2">{Object.entries(request.sharedProfile || {}).map(([key, value]) => <div key={key}><dt className="text-[9px] font-bold uppercase tracking-wide text-slate-400">{detailLabel(key)}</dt><dd className="break-words text-[11px] font-semibold text-slate-700">{detailValue(value)}</dd></div>)}</dl><p className="mt-3 border-t border-cyan-100 pt-2 text-[9px] leading-relaxed text-slate-500">Private contact details and unselected profile data are not included.</p></div>
            </div>
            <div className="mt-5 border-t border-slate-100 pt-4">
              <label className="mb-3 block"><span className="mb-1 block text-[10px] font-extrabold text-slate-600">Optional note to the student</span><input maxLength={500} value={responseNotes[request.id] || ''} onChange={(event) => setResponseNotes((current) => ({ ...current, [request.id]: event.target.value }))} placeholder="Share a short response or next step" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-blue-400" /></label>
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button disabled={workingRequestId === request.id} onClick={() => void decideRequest(request, 'REJECT')} className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-xs font-extrabold text-rose-700 transition hover:bg-rose-50 disabled:opacity-50"><XCircle className="h-4 w-4" />Reject request</button><button disabled={workingRequestId === request.id} onClick={() => void decideRequest(request, 'ACCEPT')} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:shadow-md disabled:opacity-50"><CheckCircle2 className="h-4 w-4" />{workingRequestId === request.id ? 'Updating...' : 'Accept request'}</button></div>
            </div>
          </article>
        ))}
      </section>

      <section className="space-y-4">
        <div><h2 className="text-lg font-black text-[#10274b]">Accepted mentees</h2><p className="text-xs text-slate-500">These students have an active connection with you.</p></div>
        {acceptedRequests.length === 0 ? <div className="rounded-3xl border border-slate-200 bg-slate-50/70 px-5 py-7 text-center text-xs font-medium text-slate-500">Accepted mentoring connections will appear here.</div> : <div className="grid gap-4 md:grid-cols-2">{acceptedRequests.map((request) => <article key={request.id} className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm"><div className="flex items-center justify-between gap-3"><h3 className="font-black text-[#10274b]">{request.studentName}</h3><span className={`rounded-full border px-2 py-1 text-[9px] font-black uppercase ${requestStatusStyle[request.status]}`}>Accepted</span></div><p className="mt-1 text-xs font-bold text-emerald-700">{request.careerGoal}</p><p className="mt-2 text-xs leading-relaxed text-slate-600">{request.contextMessage}</p><dl className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-3">{Object.entries(request.sharedProfile || {}).filter(([key]) => key !== 'name').map(([key, value]) => <div key={key}><dt className="text-[9px] font-bold uppercase tracking-wide text-slate-400">{detailLabel(key)}</dt><dd className="text-[10px] font-semibold text-slate-700">{detailValue(value)}</dd></div>)}</dl>{request.mentorResponse && <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-[10px] text-emerald-800">Your note: {request.mentorResponse}</p>}</article>)}</div>}
      </section>

      {closedRequests.length > 0 && <section className="space-y-3"><h2 className="text-sm font-black text-slate-600">Closed requests</h2>{closedRequests.map((request) => <div key={request.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3"><div><span className="text-xs font-bold text-slate-700">{request.studentName}</span><span className="mx-2 text-slate-300">·</span><span className="text-xs text-slate-500">{request.careerGoal}</span></div><span className={`rounded-full border px-2 py-1 text-[9px] font-black uppercase ${requestStatusStyle[request.status]}`}>{request.status.toLowerCase()}</span></div>)}</section>}
    </div>
  );
};
