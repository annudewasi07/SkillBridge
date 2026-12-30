import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Handshake,
  LoaderCircle,
  MessageSquareText,
  Search,
  Send,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  createStudentMentorRequest,
  getMentorDirectory,
  getStudentMentorRequests,
  MentorDirectoryProfile,
  MentorRequestRecord,
  withdrawStudentMentorRequest,
} from '../services/api';

type ViewTab = 'mentors' | 'requests';
type SharedField = 'name' | 'careerGoal' | 'college' | 'program' | 'skills';

const shareOptions: Array<{ id: SharedField; label: string; description: string }> = [
  { id: 'name', label: 'Your name', description: 'Required so the mentor knows who sent the request.' },
  { id: 'careerGoal', label: 'Career goal', description: 'Your target role, if you have set one.' },
  { id: 'college', label: 'College', description: 'Your college name.' },
  { id: 'program', label: 'Program / branch', description: 'Your course or area of study.' },
  { id: 'skills', label: 'Skills', description: 'Skills currently listed on your profile.' },
];

const statusStyles: Record<MentorRequestRecord['status'], string> = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  ACCEPTED: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
  WITHDRAWN: 'bg-slate-100 text-slate-600 border-slate-200',
};

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Recently' : date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export const MentorConnectPage: React.FC = () => {
  const { student } = useAuth();
  const [mentors, setMentors] = useState<MentorDirectoryProfile[]>([]);
  const [requests, setRequests] = useState<MentorRequestRecord[]>([]);
  const [activeTab, setActiveTab] = useState<ViewTab>('mentors');
  const [search, setSearch] = useState('');
  const [selectedMentor, setSelectedMentor] = useState<MentorDirectoryProfile | null>(null);
  const [goal, setGoal] = useState('');
  const [contextMessage, setContextMessage] = useState('');
  const [preferredTimes, setPreferredTimes] = useState('');
  const [preferredFormat, setPreferredFormat] = useState<'Video call' | 'Chat / async' | 'Either'>('Either');
  const [sharedFields, setSharedFields] = useState<SharedField[]>(['name']);
  const [consent, setConsent] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [workingRequestId, setWorkingRequestId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadData = async () => {
    setIsLoading(true);
    setError('');
    const [directory, studentRequests] = await Promise.all([getMentorDirectory(), getStudentMentorRequests()]);
    let loadError = '';
    if (directory?.success) setMentors(directory.mentors || []);
    else loadError = directory?.error || 'Mentor information could not be loaded. Please try again.';
    if (studentRequests?.success) setRequests(studentRequests.requests || []);
    else loadError = loadError || studentRequests?.error || 'Your mentor requests could not be loaded. Please try again.';
    setError(loadError);
    setIsLoading(false);
  };

  useEffect(() => { void loadData(); }, []);

  const filteredMentors = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return mentors;
    return mentors.filter((mentor) => [mentor.name, mentor.headline, mentor.organization, mentor.bio, ...mentor.expertise]
      .join(' ').toLowerCase().includes(query));
  }, [mentors, search]);

  const activeRequestByMentor = useMemo(() => {
    const map = new Map<string, MentorRequestRecord>();
    requests.forEach((request) => {
      if (request.mentorUserId && ['PENDING', 'ACCEPTED'].includes(request.status)) map.set(request.mentorUserId, request);
    });
    return map;
  }, [requests]);

  const shareValues: Record<SharedField, string | string[]> = {
    name: student.name || 'Student',
    careerGoal: student.targetCareer || '',
    college: student.collegeName || '',
    program: student.branch || '',
    skills: student.skills || [],
  };

  const availableShareOptions = shareOptions.filter(({ id }) => {
    const value = shareValues[id];
    return id === 'name' || (Array.isArray(value) ? value.length > 0 : Boolean(value));
  });

  const toggleSharedField = (field: SharedField) => {
    if (field === 'name') return;
    setSharedFields((current) => current.includes(field)
      ? current.filter((item) => item !== field)
      : [...current, field]);
  };

  const openRequest = (mentor: MentorDirectoryProfile) => {
    setSelectedMentor(mentor);
    setGoal('');
    setContextMessage('');
    setPreferredTimes('');
    setPreferredFormat('Either');
    setSharedFields(['name']);
    setConsent(false);
    setError('');
  };

  const submitRequest = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedMentor) return;
    setIsSubmitting(true);
    setError('');
    const result = await createStudentMentorRequest({
      mentorUserId: selectedMentor.id,
      careerGoal: goal,
      contextMessage,
      preferredTimes,
      preferredFormat,
      sharedFields,
      consent,
    });
    setIsSubmitting(false);
    if (!result?.success) {
      setError(result?.error || 'Your request could not be sent. Please try again.');
      return;
    }
    setSelectedMentor(null);
    setNotice('Mentor request sent. You can track its status here.');
    setActiveTab('requests');
    await loadData();
  };

  const withdrawRequest = async (requestId: string) => {
    setWorkingRequestId(requestId);
    setError('');
    const result = await withdrawStudentMentorRequest(requestId);
    setWorkingRequestId(null);
    if (!result?.success) {
      setError(result?.error || 'The request could not be withdrawn.');
      return;
    }
    setNotice('Request withdrawn.');
    await loadData();
  };

  return (
    <div className="space-y-6 pb-12">
      <section className="relative overflow-hidden rounded-3xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/80 to-cyan-50/70 p-6 sm:p-8 shadow-sm">
        <div className="absolute -right-12 -top-16 h-56 w-56 rounded-full bg-cyan-300/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-white/80 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-blue-700">
              <Handshake className="h-3.5 w-3.5" /> Mentor Connect
            </span>
            <h1 className="mt-3 font-display text-3xl font-black tracking-tight text-[#10274b] sm:text-4xl">Find a mentor who can help you move forward.</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">Tell a mentor what you are working toward, choose the profile details you want to share, and follow your request from here.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:min-w-64">
            <div className="rounded-2xl border border-white/90 bg-white/85 p-4 shadow-sm">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Pending</p>
              <p className="mt-1 text-2xl font-black text-[#10274b]">{requests.filter((request) => request.status === 'PENDING').length}</p>
            </div>
            <div className="rounded-2xl border border-white/90 bg-white/85 p-4 shadow-sm">
              <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">Connected</p>
              <p className="mt-1 text-2xl font-black text-emerald-700">{requests.filter((request) => request.status === 'ACCEPTED').length}</p>
            </div>
          </div>
        </div>
      </section>

      {notice && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800" role="status">
          <span className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4" />{notice}</span>
          <button onClick={() => setNotice('')} aria-label="Dismiss notification" className="rounded-lg p-1 hover:bg-emerald-100"><X className="h-4 w-4" /></button>
        </div>
      )}
      {error && !selectedMentor && <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{error}</div>}

      <div className="flex flex-col gap-4 border-b border-blue-100 pb-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-2" role="tablist" aria-label="Mentor Connect sections">
          <button onClick={() => { setActiveTab('mentors'); setError(''); }} role="tab" aria-selected={activeTab === 'mentors'} className={`rounded-xl px-4 py-2 text-xs font-extrabold transition-colors ${activeTab === 'mentors' ? 'bg-[#10274b] text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-blue-50'}`}>
            Browse mentors <span className="ml-1 opacity-70">{mentors.length}</span>
          </button>
          <button onClick={() => { setActiveTab('requests'); setError(''); }} role="tab" aria-selected={activeTab === 'requests'} className={`rounded-xl px-4 py-2 text-xs font-extrabold transition-colors ${activeTab === 'requests' ? 'bg-[#10274b] text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-blue-50'}`}>
            My requests <span className="ml-1 opacity-70">{requests.length}</span>
          </button>
        </div>
        {activeTab === 'mentors' && (
          <label className="relative block w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search expertise or name" className="w-full rounded-xl border border-blue-100 bg-white py-2.5 pl-9 pr-3 text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" />
          </label>
        )}
      </div>

      {activeTab === 'mentors' && (
        <section className="space-y-4" aria-label="Available mentors">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-3xl border border-blue-100 bg-white py-16 text-sm font-semibold text-slate-500"><LoaderCircle className="h-5 w-5 animate-spin text-blue-600" />Loading mentor profiles...</div>
          ) : filteredMentors.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-blue-200 bg-white/75 px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600"><Users className="h-7 w-7" /></div>
              <h2 className="mt-4 text-lg font-black text-slate-800">{mentors.length ? 'No mentors match that search' : 'No mentor profiles are available yet'}</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{mentors.length ? 'Try another name, specialty, or organization.' : 'When mentors publish their profiles, they will appear here. Your request and profile details stay private until you choose to share them.'}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {filteredMentors.map((mentor) => {
                const activeRequest = activeRequestByMentor.get(mentor.id);
                return (
                  <article key={mentor.id} className="group rounded-3xl border border-blue-100/90 bg-white p-5 shadow-[0_10px_30px_rgba(37,99,235,0.04)] transition-all hover:-translate-y-0.5 hover:border-cyan-200 hover:shadow-lg sm:p-6">
                    <div className="flex items-start gap-4">
                      {mentor.avatarUrl ? <img src={mentor.avatarUrl} alt="" className="h-14 w-14 rounded-2xl border border-blue-100 object-cover shadow-sm" /> : <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/20"><GraduationCap className="h-7 w-7" /></div>}
                      <div className="min-w-0 flex-1">
                        <h2 className="truncate text-base font-black text-[#10274b]">{mentor.name}</h2>
                        <p className="mt-0.5 text-xs font-semibold text-blue-700">{mentor.headline || 'SkillBridge mentor'}</p>
                        {mentor.organization && <p className="mt-1 text-xs text-slate-500">{mentor.organization}</p>}
                      </div>
                      {activeRequest && <span className={`shrink-0 rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-wide ${statusStyles[activeRequest.status]}`}>{activeRequest.status.toLowerCase()}</span>}
                    </div>
                    {mentor.bio && <p className="mt-4 text-xs leading-relaxed text-slate-600">{mentor.bio}</p>}
                    <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                      <CalendarClock className="h-4 w-4 shrink-0 text-cyan-600" />
                      <span>{mentor.availability || 'Availability can be discussed after your request is accepted.'}</span>
                    </div>
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {mentor.expertise.length ? mentor.expertise.map((item) => <span key={item} className="rounded-full border border-blue-100 bg-blue-50/80 px-2.5 py-1 text-[10px] font-bold text-blue-800">{item}</span>) : <span className="text-[10px] font-medium text-slate-400">Expertise not listed yet</span>}
                    </div>
                    <div className="mt-5 border-t border-slate-100 pt-4">
                      {activeRequest ? (
                        <button onClick={() => setActiveTab('requests')} className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-50 px-4 py-2.5 text-xs font-extrabold text-slate-600 transition hover:bg-blue-50 hover:text-blue-700">View your {activeRequest.status.toLowerCase()} request <ArrowRight className="h-4 w-4" /></button>
                      ) : (
                        <button onClick={() => openRequest(mentor)} className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-cyan-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-md shadow-blue-600/15 transition hover:-translate-y-0.5 hover:shadow-lg">Request mentorship <ArrowRight className="h-4 w-4" /></button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {activeTab === 'requests' && (
        <section className="space-y-3" aria-label="My mentor requests">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 rounded-3xl border border-blue-100 bg-white py-16 text-sm font-semibold text-slate-500"><LoaderCircle className="h-5 w-5 animate-spin text-blue-600" />Loading your requests...</div>
          ) : requests.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-blue-200 bg-white/75 px-6 py-14 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700"><MessageSquareText className="h-7 w-7" /></div>
              <h2 className="mt-4 text-lg font-black text-slate-800">Your mentor requests will show here</h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">Choose a mentor, share what kind of guidance you need, and follow their response here.</p>
              <button onClick={() => setActiveTab('mentors')} className="mt-5 rounded-xl bg-[#10274b] px-4 py-2.5 text-xs font-extrabold text-white">Browse mentors</button>
            </div>
          ) : requests.map((request) => (
            <article key={request.id} className="rounded-3xl border border-blue-100/90 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white"><Handshake className="h-5 w-5" /></div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-black text-[#10274b]">{request.mentorName || 'SkillBridge mentor'}</h2><span className={`rounded-full border px-2.5 py-1 text-[9px] font-black uppercase tracking-wide ${statusStyles[request.status]}`}>{request.status.toLowerCase()}</span></div>
                    {request.mentorHeadline && <p className="mt-0.5 text-xs text-slate-500">{request.mentorHeadline}{request.mentorOrganization ? ` · ${request.mentorOrganization}` : ''}</p>}
                    <p className="mt-2 text-xs font-bold text-blue-700">{request.careerGoal}</p>
                    <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-600">{request.contextMessage}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 text-[10px] font-semibold text-slate-400"><Clock3 className="h-3.5 w-3.5" />Sent {formatDate(request.createdAt)}</div>
              </div>
              {request.mentorResponse && <div className="mt-4 rounded-2xl border border-cyan-100 bg-cyan-50/60 px-4 py-3 text-xs text-slate-700"><span className="font-extrabold text-cyan-800">Mentor response: </span>{request.mentorResponse}</div>}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <span className="text-[10px] font-semibold text-slate-400">You shared {Object.keys(request.sharedProfile || {}).filter((field) => field !== 'name').length + 1} profile detail(s); your email stays private.</span>
                {request.status === 'PENDING' && <button disabled={workingRequestId === request.id} onClick={() => void withdrawRequest(request.id)} className="rounded-lg px-3 py-2 text-[10px] font-extrabold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50">{workingRequestId === request.id ? 'Withdrawing...' : 'Withdraw request'}</button>}
              </div>
            </article>
          ))}
        </section>
      )}

      {selectedMentor && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-slate-950/50 p-3 backdrop-blur-sm sm:p-6" role="presentation">
          <form onSubmit={(event) => void submitRequest(event)} className="my-auto w-full max-w-2xl overflow-hidden rounded-3xl border border-white/70 bg-white shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="mentor-request-title">
            <div className="flex items-start justify-between gap-4 border-b border-blue-100 bg-gradient-to-r from-blue-50 to-cyan-50 px-5 py-5 sm:px-7">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-cyan-500 text-white shadow-md"><Handshake className="h-5 w-5" /></div>
                <div><h2 id="mentor-request-title" className="text-lg font-black text-[#10274b]">Request {selectedMentor.name}</h2><p className="mt-0.5 text-xs text-slate-500">Share your goal and choose what profile details to include.</p></div>
              </div>
              <button type="button" onClick={() => setSelectedMentor(null)} aria-label="Close request form" className="rounded-xl p-2 text-slate-500 hover:bg-white"><X className="h-5 w-5" /></button>
            </div>
            <div className="max-h-[70vh] space-y-5 overflow-y-auto px-5 py-5 sm:px-7">
              {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</div>}
              <label className="block space-y-1.5"><span className="text-xs font-extrabold text-slate-700">What do you want help with? <span className="text-rose-500">*</span></span><input required minLength={3} maxLength={120} value={goal} onChange={(event) => setGoal(event.target.value)} placeholder="e.g. Prepare for backend engineering interviews" className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" /></label>
              <label className="block space-y-1.5"><span className="text-xs font-extrabold text-slate-700">Add context for the mentor <span className="text-rose-500">*</span></span><textarea required minLength={15} maxLength={1200} rows={4} value={contextMessage} onChange={(event) => setContextMessage(event.target.value)} placeholder="Tell them what you have tried, where you are stuck, and what outcome would be useful." className="w-full resize-y rounded-xl border border-slate-200 px-3.5 py-3 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100" /><span className="block text-right text-[10px] text-slate-400">{contextMessage.length}/1200</span></label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5"><span className="text-xs font-extrabold text-slate-700">Preferred meeting format</span><select value={preferredFormat} onChange={(event) => setPreferredFormat(event.target.value as typeof preferredFormat)} className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-blue-400"><option>Either</option><option>Video call</option><option>Chat / async</option></select></label>
                <label className="block space-y-1.5"><span className="text-xs font-extrabold text-slate-700">Times that work for you</span><input maxLength={240} value={preferredTimes} onChange={(event) => setPreferredTimes(event.target.value)} placeholder="e.g. Weekday evenings" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs outline-none focus:border-blue-400" /></label>
              </div>

              <fieldset className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4">
                <legend className="px-1 text-xs font-extrabold text-[#10274b]">Choose the details to share</legend>
                <p className="mb-3 flex items-start gap-2 text-[10px] leading-relaxed text-slate-500"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />Only the selected details and this request will be visible to {selectedMentor.name}. Your email, phone, resume, and private activity are not shared.</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {availableShareOptions.map((option) => {
                    const selected = sharedFields.includes(option.id);
                    const value = shareValues[option.id];
                    return <label key={option.id} className={`flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition ${selected ? 'border-blue-300 bg-white shadow-xs' : 'border-transparent bg-white/60 hover:border-blue-200'}`}>
                      <input type="checkbox" checked={selected} disabled={option.id === 'name'} onChange={() => toggleSharedField(option.id)} className="mt-0.5 accent-blue-600" />
                      <span className="min-w-0"><span className="block text-[11px] font-extrabold text-slate-700">{option.label}{option.id === 'name' ? ' · required' : ''}</span><span className="mt-0.5 block truncate text-[10px] text-slate-500">{Array.isArray(value) ? value.join(', ') : value || option.description}</span></span>
                    </label>;
                  })}
                </div>
              </fieldset>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 px-3.5 py-3"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} className="mt-0.5 accent-blue-600" /><span className="text-[11px] font-semibold leading-relaxed text-slate-600">I reviewed the selected details and agree to share them with this mentor to respond to my request.</span></label>
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:justify-end sm:px-7">
              <button type="button" onClick={() => setSelectedMentor(null)} className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-extrabold text-slate-600 hover:bg-slate-50">Cancel</button>
              <button type="submit" disabled={isSubmitting || !consent || contextMessage.trim().length < 15 || goal.trim().length < 3} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-cyan-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md shadow-blue-600/15 disabled:cursor-not-allowed disabled:opacity-50">{isSubmitting ? <><LoaderCircle className="h-4 w-4 animate-spin" />Sending request...</> : <><Send className="h-4 w-4" />Send mentor request</>}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
