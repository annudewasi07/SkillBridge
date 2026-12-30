import React, { useEffect, useMemo, useState } from 'react';
import {
  getRecruiterCandidates,
  getRecruiterJobDrives,
  createRecruiterJobDrive,
  updateRecruiterCandidateStatus,
  scheduleRecruiterInterview,
  addRecruiterCandidateNote
} from '../services/api';
import { Candidate, CandidateStatus, JobDrive, JobDriveForm } from '../types/recruiter';
import { defaultJobForm } from '../data/recruiterFallback';
import {
  BrainCircuit,
  Building2,
  CheckCircle2,
  Download,
  ExternalLink,
  Filter,
  Loader2,
  MessageSquareText,
  Plus,
  Search,
  Target,
  UserCheck,
  X,
  Calendar,
  Eye,
  UserPlus,
  UserX,
  Trophy
} from 'lucide-react';
import { motion } from 'framer-motion';

export const RecruiterDashboard: React.FC = () => {
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [jobDrives, setJobDrives] = useState<JobDrive[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Load candidates + job drives from the backend on mount.
  // (Falls back to bundled sample data automatically if the API is unreachable — see services/api.ts)
  useEffect(() => {
    let cancelled = false;

    (async () => {
      const [candidatesResponse, jobDrivesResponse] = await Promise.all([
        getRecruiterCandidates(),
        getRecruiterJobDrives()
      ]);
      if (cancelled) return;
      setCandidates(candidatesResponse.candidates);
      setJobDrives(jobDrivesResponse);
      setIsLoading(false);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  // Search, Filters & Ranking State
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('All');
  const [skillFilter, setSkillFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All Candidates' | 'Shortlisted' | 'Interview Scheduled' | 'Hired' | 'Rejected'>('All Candidates');
  const [sortBy, setSortBy] = useState<'Employability Score' | 'ATS Score' | 'Coding Score' | 'Communication Score'>('Employability Score');

  const [minRoleMatch, setMinRoleMatch] = useState(50);
  const [minAtsScore, setMinAtsScore] = useState(50);
  const [minCodingScore, setMinCodingScore] = useState(50);
  const [minCommunicationScore, setMinCommunicationScore] = useState(50);

  // Modals & Drawers State
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [schedulingCandidateId, setSchedulingCandidateId] = useState<string | null>(null);
  const [interviewForm, setInterviewForm] = useState({ date: '', time: '10:00 AM', round: 'Technical Interview' });

  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [jobForm, setJobForm] = useState<JobDriveForm>(defaultJobForm);
  const [isPublishingJob, setIsPublishingJob] = useState(false);

  const [noteDraft, setNoteDraft] = useState('');
  const [isSavingNote, setIsSavingNote] = useState(false);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!toastMessage) return;
    const timeout = window.setTimeout(() => setToastMessage(null), 3000);
    return () => window.clearTimeout(timeout);
  }, [toastMessage]);

  // Update Status Handler — persists to the backend, then reflects the confirmed result locally
  const handleUpdateStatus = async (candidateId: string, nextStatus: CandidateStatus) => {
    const result = await updateRecruiterCandidateStatus(candidateId, nextStatus);
    if (!result.success || !result.candidate) {
      setToastMessage(result.message || 'Could not update candidate status. Please try again.');
      return;
    }
    const updated = result.candidate;
    setCandidates((prev) => prev.map((c) => (c.id === candidateId ? updated : c)));
    setToastMessage(`Updated candidate status to "${nextStatus}"!`);
  };

  // Schedule Interview Submit
  const handleScheduleInterviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedulingCandidateId || !interviewForm.date) return;

    const targetCand = candidates.find((c) => c.id === schedulingCandidateId);
    const result = await scheduleRecruiterInterview(schedulingCandidateId, interviewForm);

    if (!result.success || !result.candidate) {
      setToastMessage(result.message || 'Could not schedule the interview. Please try again.');
      return;
    }

    const updated = result.candidate;
    setCandidates((prev) => prev.map((c) => (c.id === schedulingCandidateId ? updated : c)));
    setToastMessage(`Interview scheduled for ${targetCand?.name || 'Candidate'} on ${interviewForm.date} at ${interviewForm.time}!`);
    setSchedulingCandidateId(null);
  };

  // Add Note Handler
  const handleAddNote = async (candidateId: string) => {
    const text = noteDraft.trim();
    if (!text) return;

    setIsSavingNote(true);
    const result = await addRecruiterCandidateNote(candidateId, text);
    setIsSavingNote(false);

    if (!result.success || !result.candidate) {
      setToastMessage(result.message || 'Could not save the note. Please try again.');
      return;
    }

    const updated = result.candidate;
    setCandidates((prev) => prev.map((c) => (c.id === candidateId ? updated : c)));
    setNoteDraft('');
  };

  // Export shortlisted candidates as a CSV recruiters can hand off to their hiring team
  const handleExportShortlistCsv = () => {
    const rows = candidates.filter((c) => c.status === 'Shortlisted');
    if (rows.length === 0) return;

    const headers = ['Name', 'Target Career', 'College', 'Branch', 'CGPA', 'ATS Score', 'Coding Score', 'Communication Score', 'Role Match Score'];
    const csvLines = [
      headers.join(','),
      ...rows.map((c) =>
        [c.name, c.targetCareer, c.collegeName, c.branch, c.cgpa, c.atsScore, c.codingScore, c.communicationScore, c.roleMatchScore]
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(',')
      )
    ];

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `shortlisted-candidates-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Metrics Calculation
  const metrics = useMemo(() => {
    const total = candidates.length;
    const shortlisted = candidates.filter((c) => c.status === 'Shortlisted').length;
    const interviews = candidates.filter((c) => c.status === 'Interview Scheduled').length;
    const hired = candidates.filter((c) => c.status === 'Hired').length;
    const rejected = candidates.filter((c) => c.status === 'Rejected').length;

    return { total, shortlisted, interviews, hired, rejected };
  }, [candidates]);

  // 5. Smart Ranking & Filtering Logic
  const filteredAndRankedCandidates = useMemo(() => {
    const list = candidates.filter((candidate) => {
      const matchesSearch =
        candidate.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        candidate.targetCareer.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'All Candidates' || candidate.status === statusFilter;
      const matchesBranch = selectedBranch === 'All' || candidate.branch.includes(selectedBranch);
      const matchesSkill =
        !skillFilter ||
        candidate.skills.some((skill) => skill.toLowerCase().includes(skillFilter.toLowerCase()));

      const matchesAts = candidate.atsScore >= minAtsScore;
      const matchesCoding = candidate.codingScore >= minCodingScore;
      const matchesCommunication = candidate.communicationScore >= minCommunicationScore;
      const matchesRoleMatch = candidate.roleMatchScore >= minRoleMatch;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesBranch &&
        matchesSkill &&
        matchesAts &&
        matchesCoding &&
        matchesCommunication &&
        matchesRoleMatch
      );
    });

    // Apply Smart Ranking Sort
    return list.sort((a, b) => {
      if (sortBy === 'ATS Score') return b.atsScore - a.atsScore;
      if (sortBy === 'Coding Score') return b.codingScore - a.codingScore;
      if (sortBy === 'Communication Score') return b.communicationScore - a.communicationScore;
      return b.roleMatchScore - a.roleMatchScore; // Default Employability Match
    });
  }, [candidates, searchTerm, statusFilter, selectedBranch, skillFilter, minAtsScore, minCodingScore, minCommunicationScore, minRoleMatch, sortBy]);

  // Selected Candidate for Profile Modal
  const selectedCandidate = useMemo(
    () => candidates.find((c) => c.id === selectedCandidateId) || null,
    [selectedCandidateId, candidates]
  );

  // Shortlisted Candidates List
  const shortlistedCandidatesList = useMemo(
    () => candidates.filter((c) => c.status === 'Shortlisted'),
    [candidates]
  );

  // Job Posting Modal Handlers
  const handlePublishJobDrive = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!jobForm.jobTitle.trim() || !jobForm.jobDescription.trim()) {
      setToastMessage('Please fill out the Job Title and Job Description fields.');
      return;
    }

    setIsPublishingJob(true);
    const result = await createRecruiterJobDrive(jobForm);
    setIsPublishingJob(false);

    if (!result.success || !result.job) {
      setToastMessage('Could not publish the job drive. Please try again.');
      return;
    }

    setJobDrives((prev) => [result.job, ...prev]);
    setToastMessage(`Job Drive "${result.job.jobTitle}" created and saved successfully!`);
    setIsJobModalOpen(false);
    setJobForm(defaultJobForm);
  };

  const candidateStatusStyles: Record<Candidate['status'], string> = {
    New: 'bg-slate-100 text-slate-700 border-slate-200',
    Shortlisted: 'bg-emerald-100 text-emerald-800 border-emerald-300 font-extrabold',
    'Interview Scheduled': 'bg-indigo-100 text-indigo-800 border-indigo-300 font-extrabold',
    Hired: 'bg-violet-100 text-violet-800 border-violet-300 font-extrabold',
    Rejected: 'bg-rose-100 text-rose-700 border-rose-200'
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-32 text-slate-500">
        <Loader2 className="w-6 h-6 animate-spin" />
        <p className="text-xs font-bold uppercase tracking-wider">Loading candidates…</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header Card */}
      <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-700">
              RECRUITER SUITE
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Recruiter Decision Center</h1>
          </div>
          <p className="text-xs text-slate-500">
            Evaluate candidate profiles, review ATS & communication scores, shortlist talent, and post job drives. (Sample recruiter cohort stored in-memory for demo.)
          </p>
        </div>

        {/* Post Job Drive Modal Trigger */}
        <button
          onClick={() => setIsJobModalOpen(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs shadow-md shadow-blue-500/20 transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Post New Job Drive</span>
        </button>
      </div>

      {/* Metrics Banner */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-4.5 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Total Candidates</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{metrics.total}</p>
        </div>
        <div className="glass-card p-4.5 rounded-2xl border border-emerald-200 bg-emerald-50/50 shadow-sm">
          <p className="text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider">Shortlisted Candidates</p>
          <p className="text-2xl font-black text-emerald-700 mt-1">{metrics.shortlisted}</p>
        </div>
        <div className="glass-card p-4.5 rounded-2xl border border-indigo-200 bg-indigo-50/50 shadow-sm">
          <p className="text-[10px] font-extrabold text-indigo-700 uppercase tracking-wider">Interviews Scheduled</p>
          <p className="text-2xl font-black text-indigo-700 mt-1">{metrics.interviews}</p>
        </div>
        <div className="glass-card p-4.5 rounded-2xl border border-slate-200/80 shadow-sm">
          <p className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Hires Made</p>
          <p className="text-2xl font-black text-violet-700 mt-1">{metrics.hired}</p>
        </div>
      </div>

      {/* Shortlisted Candidates Gallery (Requirement #3) */}
      <div className="glass-card p-6 rounded-3xl border border-emerald-200 bg-emerald-50/30 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-emerald-100 pb-3">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-emerald-600" />
            <h2 className="text-base font-extrabold text-slate-900">Shortlisted Candidates Gallery</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold">
              {shortlistedCandidatesList.length} Shortlisted
            </span>
            {shortlistedCandidatesList.length > 0 && (
              <button
                type="button"
                onClick={handleExportShortlistCsv}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-emerald-200 text-emerald-700 text-xs font-extrabold hover:bg-emerald-50 transition-all"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
          </div>
        </div>

        {shortlistedCandidatesList.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {shortlistedCandidatesList.map((candidate) => (
              <div key={candidate.id} className="rounded-2xl border border-emerald-200 bg-white p-4 space-y-3 shadow-sm">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img src={candidate.avatarUrl} alt={candidate.name} className="w-10 h-10 rounded-xl object-cover ring-2 ring-emerald-300" />
                    <div>
                      <p className="text-sm font-black text-slate-900">{candidate.name}</p>
                      <p className="text-[11px] font-semibold text-emerald-700">{candidate.targetCareer}</p>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                    Shortlisted
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-[9px] font-bold text-slate-400 block">ATS</span>
                    <span className="font-extrabold text-slate-900">{candidate.atsScore}%</span>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-[9px] font-bold text-slate-400 block">COMM</span>
                    <span className="font-extrabold text-slate-900">{candidate.communicationScore}%</span>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-[9px] font-bold text-slate-400 block">CODING</span>
                    <span className="font-extrabold text-slate-900">{candidate.codingScore}%</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    onClick={() => setSelectedCandidateId(candidate.id)}
                    className="flex-1 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-bold transition-all text-center"
                  >
                    View Details
                  </button>
                  <button
                    onClick={() => setSchedulingCandidateId(candidate.id)}
                    className="flex-1 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all text-center"
                  >
                    Schedule Interview
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6 text-center text-xs text-slate-500 font-medium">
            No candidates shortlisted yet. Click "Shortlist" on any candidate below to move them here!
          </div>
        )}
      </div>

      {/* Active Job Drives List */}
      <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-extrabold text-slate-900">Active Job Drives ({jobDrives.length})</h2>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobDrives.map((drive) => (
            <div key={drive.id} className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">{drive.jobTitle}</h3>
                  <p className="text-xs font-semibold text-slate-600 mt-0.5">{drive.companyName} • {drive.location}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                  {drive.salaryRange}
                </span>
              </div>

              <p className="text-xs text-slate-700 line-clamp-2">{drive.jobDescription}</p>

              <div className="flex flex-wrap gap-1">
                {drive.requiredSkills.map((skill) => (
                  <span key={skill} className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-100 text-blue-700 text-[10px] font-bold">
                    {skill}
                  </span>
                ))}
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold pt-2 border-t border-slate-200">
                <span>Experience: {drive.experienceLevel}</span>
                <span>Deadline: {drive.applicationDeadline}</span>
              </div>

              {drive.aiRecommendedCandidates.length > 0 && (
                <p className="text-[11px] font-bold text-indigo-600">
                  {drive.aiRecommendedCandidates.length} AI-recommended candidate{drive.aiRecommendedCandidates.length === 1 ? '' : 's'} match this role
                </p>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Candidate Search, Smart Ranking & Action Controls */}
      <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <Filter className="w-5 h-5 text-blue-600" />
            <h2 className="text-base font-extrabold text-slate-900">All Candidates & Smart Ranking</h2>
          </div>

          {/* Smart Ranking Dropdown (Requirement #5) */}
          <div className="flex items-center gap-2 bg-slate-100 p-1.5 rounded-2xl border border-slate-200">
            <Trophy className="w-4 h-4 text-amber-500 ml-2" />
            <span className="text-xs font-bold text-slate-600">Rank By:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="bg-white px-3 py-1 rounded-xl text-xs font-extrabold text-slate-900 border border-slate-200 outline-none cursor-pointer"
            >
              <option value="Employability Score">Overall Employability Match</option>
              <option value="ATS Score">ATS Resume Score</option>
              <option value="Coding Score">Coding Score</option>
              <option value="Communication Score">Communication Score</option>
            </select>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search candidate name or role..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white outline-none"
            >
              <option value="All Candidates">All Statuses</option>
              <option value="Shortlisted">Shortlisted</option>
              <option value="Interview Scheduled">Interview Scheduled</option>
              <option value="Hired">Hired</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          <div>
            <select
              value={selectedBranch}
              onChange={(e) => setSelectedBranch(e.target.value)}
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold focus:bg-white outline-none"
            >
              <option value="All">All Colleges</option>
              <option value="Computer Science">Computer Science & Engineering</option>
              <option value="Data Science">Data Science & AI</option>
              <option value="Information Technology">Information Technology</option>
            </select>
          </div>

          <div>
            <input
              type="text"
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              placeholder="Filter by skill (e.g. React, Python)"
              className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>
        </div>

        {/* Candidate List Cards (Requirement #2, #3, #4, #5) */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pt-2">
          {filteredAndRankedCandidates.map((candidate, rankIndex) => (
            <motion.div
              key={candidate.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass-card p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-4 relative flex flex-col justify-between"
            >
              {/* Rank Badge for Top 3 */}
              {rankIndex < 3 && (
                <span className="absolute -top-3 left-4 px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[10px] font-black uppercase tracking-wider shadow-sm flex items-center gap-1">
                  <Trophy className="w-3 h-3" /> Rank #{rankIndex + 1}
                </span>
              )}

              <div className="space-y-3.5">
                {/* Header Info */}
                <div className="flex items-start justify-between gap-3 pt-1">
                  <div className="flex items-center gap-3">
                    <img src={candidate.avatarUrl} alt={candidate.name} className="w-12 h-12 rounded-2xl object-cover ring-2 ring-blue-500/20" />
                    <div>
                      <h3 className="font-extrabold text-base text-slate-900">{candidate.name}</h3>
                      <p className="text-[11px] font-semibold text-blue-600">{candidate.targetCareer}</p>
                    </div>
                  </div>
                  <span className={`rounded-full border px-2.5 py-0.5 text-[10px] ${candidateStatusStyles[candidate.status]}`}>
                    {candidate.status}
                  </span>
                </div>

                {/* Match Badges */}
                <div className="flex flex-wrap gap-1">
                  {candidate.skills.slice(0, 4).map((skill) => (
                    <span key={skill} className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100">
                      {skill}
                    </span>
                  ))}
                </div>

                {/* Score Grid */}
                <div className="grid grid-cols-4 gap-2 text-center text-xs">
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">Role Match</span>
                    <span className="font-black text-slate-900">{candidate.roleMatchScore}%</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">ATS</span>
                    <span className="font-black text-slate-900">{candidate.atsScore}%</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">Coding</span>
                    <span className="font-black text-slate-900">{candidate.codingScore}%</span>
                  </div>
                  <div className="p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <span className="text-[9px] font-bold text-slate-400 block uppercase">Comm</span>
                    <span className="font-black text-slate-900">{candidate.communicationScore}%</span>
                  </div>
                </div>

                <p className="text-xs text-slate-600 line-clamp-2">
                  <strong>Top Project:</strong> {candidate.topProject}
                </p>
              </div>

              {/* Requirement 2: Candidate Action Buttons */}
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {/* View Profile */}
                  <button
                    onClick={() => setSelectedCandidateId(candidate.id)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-extrabold transition-all"
                    type="button"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View Profile</span>
                  </button>

                  {/* Shortlist */}
                  <button
                    onClick={() => handleUpdateStatus(candidate.id, 'Shortlisted')}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm transition-all"
                    type="button"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Shortlist</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {/* Schedule Interview */}
                  <button
                    onClick={() => setSchedulingCandidateId(candidate.id)}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-sm transition-all"
                    type="button"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Schedule</span>
                  </button>

                  {/* Reject */}
                  <button
                    onClick={() => handleUpdateStatus(candidate.id, 'Rejected')}
                    className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-all"
                    type="button"
                  >
                    <UserX className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Requirement 1: Interactive Job Posting Modal */}
      {isJobModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-600">Recruiter Drive Creator</p>
                <h2 className="text-xl font-extrabold text-slate-900">Post New Job Drive</h2>
              </div>
              <button
                type="button"
                onClick={() => setIsJobModalOpen(false)}
                className="rounded-xl border border-slate-200 bg-slate-50 p-2 text-slate-600 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePublishJobDrive} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">Job Title *</label>
                  <input
                    type="text"
                    required
                    value={jobForm.jobTitle}
                    onChange={(e) => setJobForm({ ...jobForm, jobTitle: e.target.value })}
                    placeholder="e.g. Full Stack Developer"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">Company Name *</label>
                  <input
                    type="text"
                    required
                    value={jobForm.companyName}
                    onChange={(e) => setJobForm({ ...jobForm, companyName: e.target.value })}
                    placeholder="e.g. Nexus AI Labs"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">Experience *</label>
                  <input
                    type="text"
                    required
                    value={jobForm.experienceLevel}
                    onChange={(e) => setJobForm({ ...jobForm, experienceLevel: e.target.value })}
                    placeholder="e.g. 0-2 years"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">Location *</label>
                  <input
                    type="text"
                    required
                    value={jobForm.location}
                    onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })}
                    placeholder="e.g. Vellore / Remote"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">Salary *</label>
                  <input
                    type="text"
                    required
                    value={jobForm.salaryRange}
                    onChange={(e) => setJobForm({ ...jobForm, salaryRange: e.target.value })}
                    placeholder="e.g. ₹12 - ₹18 LPA"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">Required Skills (Comma-separated) *</label>
                <input
                  type="text"
                  required
                  value={jobForm.requiredSkills.join(', ')}
                  onChange={(e) =>
                    setJobForm({ ...jobForm, requiredSkills: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })
                  }
                  placeholder="React.js, TypeScript, Node.js, Docker..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">Job Description *</label>
                <textarea
                  required
                  rows={4}
                  value={jobForm.jobDescription}
                  onChange={(e) => setJobForm({ ...jobForm, jobDescription: e.target.value })}
                  placeholder="Describe key responsibilities, role requirements, and technical expectations..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-slate-700 outline-none focus:bg-white focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsJobModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold hover:bg-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPublishingJob}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-extrabold shadow-md shadow-blue-500/20"
                >
                  {isPublishingJob ? 'Publishing…' : 'Save & Publish Job Drive'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Interview Modal */}
      {schedulingCandidateId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-extrabold text-slate-900">Schedule Interview</h3>
              </div>
              <button onClick={() => setSchedulingCandidateId(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleScheduleInterviewSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">Interview Date *</label>
                <input
                  type="date"
                  required
                  value={interviewForm.date}
                  onChange={(e) => setInterviewForm({ ...interviewForm, date: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">Time *</label>
                <input
                  type="text"
                  required
                  value={interviewForm.time}
                  onChange={(e) => setInterviewForm({ ...interviewForm, time: e.target.value })}
                  placeholder="e.g. 10:00 AM"
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 outline-none"
                />
              </div>

              <div>
                <label className="block text-[10px] font-extrabold uppercase text-slate-500 mb-1">Round Type</label>
                <select
                  value={interviewForm.round}
                  onChange={(e) => setInterviewForm({ ...interviewForm, round: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 outline-none"
                >
                  <option value="Technical System Design Round">Technical System Design Round</option>
                  <option value="Live Coding Pair Session">Live Coding Pair Session</option>
                  <option value="Behavioral & Leadership Loop">Behavioral & Leadership Loop</option>
                  <option value="Final HR Round">Final HR Round</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setSchedulingCandidateId(null)}
                  className="px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 font-bold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold shadow-md shadow-indigo-500/20"
                >
                  Confirm & Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Requirement 4: Candidate Details Full Profile Drawer Modal */}
      {selectedCandidate && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex justify-end animate-fade-in">
          <div className="h-full w-full max-w-3xl overflow-y-auto bg-white shadow-2xl border-l border-slate-200 p-6 lg:p-8 space-y-6">
            {/* Modal Header */}
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-4">
                <img src={selectedCandidate.avatarUrl} alt={selectedCandidate.name} className="w-14 h-14 rounded-2xl object-cover ring-2 ring-blue-500/20" />
                <div>
                  <h2 className="text-xl font-extrabold text-slate-900">{selectedCandidate.name}</h2>
                  <p className="text-xs font-bold text-blue-600">{selectedCandidate.targetCareer} • {selectedCandidate.collegeName}</p>
                </div>
              </div>
              <button onClick={() => setSelectedCandidateId(null)} className="rounded-xl bg-slate-100 p-2 text-slate-600 hover:bg-slate-200">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Candidate Action Buttons in Modal Header */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-4">
              <button
                onClick={() => handleUpdateStatus(selectedCandidate.id, 'Shortlisted')}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm flex items-center gap-1.5"
              >
                <UserPlus className="w-3.5 h-3.5" /> Shortlist Candidate
              </button>
              <button
                onClick={() => setSchedulingCandidateId(selectedCandidate.id)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-sm flex items-center gap-1.5"
              >
                <Calendar className="w-3.5 h-3.5" /> Schedule Interview
              </button>
              <button
                onClick={() => handleUpdateStatus(selectedCandidate.id, 'Rejected')}
                className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold flex items-center gap-1.5"
              >
                <UserX className="w-3.5 h-3.5" /> Reject
              </button>
            </div>

            {/* Score Grid (Requirement #4) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-100">
                <span className="text-[10px] font-extrabold text-indigo-600 uppercase tracking-wider block">ATS Score</span>
                <span className="text-2xl font-black text-slate-900 mt-1 block">{selectedCandidate.atsScore}%</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-100">
                <span className="text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider block">Coding Score</span>
                <span className="text-2xl font-black text-slate-900 mt-1 block">{selectedCandidate.codingScore}%</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-100">
                <span className="text-[10px] font-extrabold text-blue-700 uppercase tracking-wider block">Communication</span>
                <span className="text-2xl font-black text-slate-900 mt-1 block">{selectedCandidate.communicationScore}%</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-violet-50 border border-violet-100">
                <span className="text-[10px] font-extrabold text-violet-700 uppercase tracking-wider block">Mock Interview</span>
                <span className="text-2xl font-black text-slate-900 mt-1 block">{selectedCandidate.mockInterviewScore}%</span>
              </div>
            </div>

            {/* Skill Gap Analysis (Requirement #4) */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <BrainCircuit className="w-4 h-4 text-indigo-600" />
                <h3 className="text-sm font-extrabold text-slate-900">Skill Gap Analysis</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <p className="text-[10px] font-extrabold uppercase text-emerald-600 tracking-wider">Strengths & Core Skills</p>
                  {selectedCandidate.aiRecommendation.strengths.map((s) => (
                    <div key={s} className="flex items-center gap-2 text-xs text-slate-700 bg-white p-2 rounded-xl border border-slate-200">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5">
                  <p className="text-[10px] font-extrabold uppercase text-amber-600 tracking-wider">Missing Skill Gaps</p>
                  {selectedCandidate.skillGaps.map((g) => (
                    <div key={g} className="flex items-center gap-2 text-xs text-slate-700 bg-white p-2 rounded-xl border border-slate-200">
                      <Target className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>{g}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Resume Preview & Details (Requirement #4) */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <MessageSquareText className="w-4 h-4 text-blue-600" />
                <h3 className="text-sm font-extrabold text-slate-900">Resume Executive Preview</h3>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed bg-white p-3 rounded-xl border border-slate-200">
                "{selectedCandidate.resumePreview}"
              </p>
            </div>

            {/* Projects Section (Requirement #4) */}
            <div className="space-y-3">
              <h3 className="text-sm font-extrabold text-slate-900">Featured Portfolio Projects</h3>
              <div className="space-y-3">
                {selectedCandidate.projects.map((proj) => (
                  <div key={proj.title} className="p-4 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="text-sm font-extrabold text-slate-900">{proj.title}</h4>
                      <a href={`https://${proj.link}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[10px] font-extrabold text-blue-700 hover:underline">
                        <ExternalLink className="w-3.5 h-3.5" /> {proj.link}
                      </a>
                    </div>
                    <p className="text-xs text-slate-700">{proj.description}</p>
                    <p className="text-[11px] font-semibold text-slate-500">Tech Stack: {proj.stack}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Recruiter Notes */}
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex items-center gap-2">
                <MessageSquareText className="w-4 h-4 text-slate-600" />
                <h3 className="text-sm font-extrabold text-slate-900">Recruiter Notes</h3>
              </div>

              <div className="flex items-start gap-2">
                <textarea
                  rows={2}
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Add a private note about this candidate…"
                  className="flex-1 p-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-700 outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
                <button
                  type="button"
                  disabled={!noteDraft.trim() || isSavingNote}
                  onClick={() => handleAddNote(selectedCandidate.id)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-extrabold shrink-0"
                >
                  {isSavingNote ? 'Saving…' : 'Add'}
                </button>
              </div>

              {selectedCandidate.notes && selectedCandidate.notes.length > 0 ? (
                <div className="space-y-2">
                  {selectedCandidate.notes.map((note) => (
                    <div key={note.id} className="bg-white p-2.5 rounded-xl border border-slate-200 text-xs text-slate-700">
                      <p>{note.text}</p>
                      <p className="text-[10px] font-bold text-slate-400 mt-1">
                        {note.author} • {new Date(note.createdAt).toLocaleString()}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 font-medium">No notes yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-[60] rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 shadow-lg animate-fade-in">
          <p className="text-xs font-extrabold text-emerald-700 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{toastMessage}</span>
          </p>
        </div>
      )}
    </div>
  );
};
