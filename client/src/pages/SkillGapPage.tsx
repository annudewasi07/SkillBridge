import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { fetchSkillGapEngineData, uploadResumeSkills, syncGithubProfile, reanalyzeSkillProfile } from '../services/api';
import { Target, Sparkles, ArrowRight, CheckCircle2, AlertCircle, BookOpen, TrendingUp, FileText, Flame, Zap, Building2, Briefcase, ChevronDown, ChevronUp, Clock, RefreshCw, Upload, GitBranch, Activity, BarChart3, CheckSquare, Code2, Bot, ShieldCheck, Code, Pin, Eye, ListChecks, CircleDashed } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  SkillGapErrorBoundary,
  SkillGapProgressRing,
  SkillGapSegmentedBar,
  SkillGapSkeleton,
  EmptyAnalysisLaunchpad,
  EarlyEvidenceOnboardingCard,
} from '../components/skillgap/SkillGapVisuals';

export const SkillGapPage: React.FC = () => {
  const { student, setCurrentView } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'ai_engine' | 'heatmap' | 'demand' | 'resume'>('ai_engine');

  // Predefined Goal Options
  const PREDEFINED_ROLES = [
    "Software Engineer",
    "Frontend Developer",
    "Backend Developer",
    "Full Stack Developer",
    "Data Analyst",
    "Data Scientist",
    "AI / Machine Learning Engineer",
    "DevOps / Cloud Engineer",
    "QA / Automation Engineer",
    "Cybersecurity Engineer"
  ];

  const PREDEFINED_COMPANIES = [
    "Amazon",
    "Google",
    "Microsoft",
    "Adobe",
    "TCS",
    "Infosys",
    "Accenture"
  ];

  // Persistent Goal Selection State (User Scoped)
  const userKey = student?.id || 'std';

  const [selectedRoleOption, setSelectedRoleOption] = useState<string>(() => {
    try {
      return localStorage.getItem(`pathfinder_sg_role_option_${userKey}`) || student?.targetCareer || 'Full Stack Developer';
    } catch {
      return student?.targetCareer || 'Full Stack Developer';
    }
  });

  const [customRoleInput, setCustomRoleInput] = useState<string>(() => {
    try {
      return localStorage.getItem(`pathfinder_sg_custom_role_${userKey}`) || '';
    } catch {
      return '';
    }
  });

  const [selectedCompanyOption, setSelectedCompanyOption] = useState<string>(() => {
    try {
      return localStorage.getItem(`pathfinder_sg_company_option_${userKey}`) || 'Amazon';
    } catch {
      return 'Amazon';
    }
  });

  const [customCompanyInput, setCustomCompanyInput] = useState<string>(() => {
    try {
      return localStorage.getItem(`pathfinder_sg_custom_company_${userKey}`) || '';
    } catch {
      return '';
    }
  });

  // Engine Data State
  const [engineData, setEngineData] = useState<any>(null);
  const [showReasoning, setShowReasoning] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const [heatmapFilter, setHeatmapFilter] = useState<'ALL' | 'HIGH' | 'MEDIUM' | 'LOW'>('ALL');
  const [openChecklistSkill, setOpenChecklistSkill] = useState<Record<string, boolean>>({});
  const profileInputsRef = useRef<HTMLDivElement | null>(null);
  const [pinnedSkills, setPinnedSkills] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(`pathfinder_sg_pinned_${userKey}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.slice(0, 2) : [];
    } catch {
      return [];
    }
  });

  // Optional AI Inputs State
  const [resumeText, setResumeText] = useState('');
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'done'>('idle');
  const [githubUser, setGithubUser] = useState('');
  const [githubStatus, setGithubStatus] = useState<'idle' | 'syncing' | 'done'>('idle');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Compute Effective Goal Parameters
  const effectiveRole = selectedRoleOption === 'custom'
    ? customRoleInput.trim()
    : (selectedRoleOption === 'none' ? '' : selectedRoleOption);

  const effectiveCompany = selectedCompanyOption === 'custom'
    ? customCompanyInput.trim()
    : (selectedCompanyOption === 'none' ? '' : selectedCompanyOption);

  const readinessValue = typeof engineData?.readinessPrediction?.currentReadiness === 'number'
    ? engineData.readinessPrediction.currentReadiness
    : null;
  const strongestSkill = Array.isArray(engineData?.explainableRecommendation?.strongestSkills)
    ? engineData.explainableRecommendation.strongestSkills[0]
    : null;
  const rankedGaps = Array.isArray(engineData?.evidenceBasedGaps)
    ? [...engineData.evidenceBasedGaps].filter((gap: any) => gap?.skill)
      .sort((a: any, b: any) => (typeof a.score === 'number' ? a.score : 101) - (typeof b.score === 'number' ? b.score : 101))
    : [];
  const focusCandidates = rankedGaps.filter((gap: any) => typeof gap.score !== 'number' || gap.score < 80);
  const prioritySkill = (Array.isArray(engineData?.explainableRecommendation?.missingSkills)
    ? engineData.explainableRecommendation.missingSkills[0]
    : null) || focusCandidates[0]?.skill || null;
  const focusSkills: string[] = Array.isArray(engineData?.explainableRecommendation?.missingSkills) && engineData.explainableRecommendation.missingSkills.length > 0
    ? engineData.explainableRecommendation.missingSkills.slice(0, 3)
    : focusCandidates.slice(0, 3).map((gap: any) => gap.skill);
  const priorityGap = rankedGaps.find((gap: any) => gap.skill === prioritySkill) || rankedGaps[0];
  const strongestGap = rankedGaps.find((gap: any) => gap.skill === strongestSkill);
  const priorityDemand = typeof priorityGap?.marketDemand === 'number'
    ? priorityGap.marketDemand
    : typeof priorityGap?.industryDemand?.marketDemand === 'number'
      ? priorityGap.industryDemand.marketDemand
      : null;

  // Defensive normalized collections & tier breakdown
  const compatibilityList = Array.isArray(engineData?.careerCompatibility) ? engineData.careerCompatibility : [];
  const heatmapList = Array.isArray(engineData?.priorityHeatmap) ? engineData.priorityHeatmap : [];
  const demandList = Array.isArray(engineData?.industryDemand) ? engineData.industryDemand : [];
  const resumeSkillsList = Array.isArray(engineData?.resumeMatchSkills) ? engineData.resumeMatchSkills : [];

  const strongSkillCount = rankedGaps.filter((g: any) => typeof g.score === 'number' && g.score >= 80).length;
  const mediumSkillCount = rankedGaps.filter((g: any) => typeof g.score === 'number' && g.score >= 60 && g.score < 80).length;
  const lowSkillCount = rankedGaps.filter((g: any) => typeof g.score === 'number' && g.score < 60).length;
  const unverifiedSkillCount = rankedGaps.filter((g: any) => typeof g.score !== 'number').length;
  const verifiedSkillCount = strongSkillCount + mediumSkillCount + lowSkillCount;
  const isEarlyEvidence = Boolean(engineData?.hasAnalysis) && (engineData?.hasEvidence === false || verifiedSkillCount === 0);

  const togglePinSkill = (skillName: string) => {
    setPinnedSkills((prev) => {
      const exists = prev.includes(skillName);
      const next = exists ? prev.filter((s) => s !== skillName) : [...prev, skillName].slice(-2);
      try {
        localStorage.setItem(`pathfinder_sg_pinned_${userKey}`, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const displayedGaps = focusMode
    ? rankedGaps.filter((g: any) =>
        pinnedSkills.length > 0
          ? pinnedSkills.includes(g.skill)
          : focusSkills.includes(g.skill) || (typeof g.score === 'number' && g.score < 80)
      ).slice(0, 3)
    : (Array.isArray(engineData?.evidenceBasedGaps) ? engineData.evidenceBasedGaps : []);

  // Save Goal Selections to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(`pathfinder_sg_role_option_${userKey}`, selectedRoleOption);
      localStorage.setItem(`pathfinder_sg_custom_role_${userKey}`, customRoleInput);
      localStorage.setItem(`pathfinder_sg_company_option_${userKey}`, selectedCompanyOption);
      localStorage.setItem(`pathfinder_sg_custom_company_${userKey}`, customCompanyInput);
    } catch (e) {
      // ignore storage error
    }
  }, [selectedRoleOption, customRoleInput, selectedCompanyOption, customCompanyInput, userKey]);

  useEffect(() => {
    loadEngine();
  }, [selectedRoleOption, customRoleInput, selectedCompanyOption, customCompanyInput]);

  const loadEngine = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchSkillGapEngineData(
        effectiveRole || "General Employability",
        effectiveCompany || "General Market",
        selectedRoleOption === 'custom' ? customRoleInput : "",
        selectedCompanyOption === 'custom' ? customCompanyInput : "",
        student?.id || ""
      );

      if (data && data.success) {
        if (data.hasAnalysis) {
          setEngineData(data);
        } else {
          // Check local storage fallback for this student
          const localKey = `pathfinder_sg_analysis_${student?.id || 'std'}_${effectiveRole}_${effectiveCompany}`.toLowerCase();
          const latestKey = `pathfinder_sg_analysis_${student?.id || 'std'}_latest`.toLowerCase();
          const savedLocal = localStorage.getItem(localKey) || localStorage.getItem(latestKey);
          if (savedLocal) {
            try {
              setEngineData(JSON.parse(savedLocal));
            } catch {
              setEngineData(null);
            }
          } else {
            setEngineData(null);
          }
        }
      } else {
        setError(data?.error || data?.message || "Failed to fetch Skill Gap analysis.");
      }
    } catch (err: any) {
      setError("Unable to connect to Skill Gap engine. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleReanalyze = async () => {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      // Gather Real User Evidence from Student Context and Local Storage
      const skillVaultRaw = localStorage.getItem('pathfinder_skill_vault');
      let verifiedSkills: string[] = [];
      if (skillVaultRaw) {
        try {
          const parsedVault = JSON.parse(skillVaultRaw);
          if (Array.isArray(parsedVault)) {
            verifiedSkills = parsedVault.map((item: any) => item.title || item.name || item.skillName).filter(Boolean);
          }
        } catch {}
      }

      const resumeRaw = localStorage.getItem(`pathfinder_resume_${student?.id}`) || localStorage.getItem('pathfinder_resume');
      let resumeMatchStatus = student?.resumeScore ? `ATS Score: ${student.resumeScore}%` : null;
      let resumeKeywords = '';
      if (resumeRaw) {
        try {
          const parsedResume = JSON.parse(resumeRaw);
          if (parsedResume.skills) {
            const rSkills = typeof parsedResume.skills === 'string' ? parsedResume.skills : JSON.stringify(parsedResume.skills);
            resumeKeywords = rSkills;
            if (!resumeMatchStatus) resumeMatchStatus = 'Resume Uploaded';
          }
        } catch {}
      }

      const interviewHistoryRaw = localStorage.getItem('pathfinder_interview_history');
      let mockInterviewFeedback: string | null = student?.interviewScore ? `Latest Score: ${student.interviewScore}%` : null;
      if (interviewHistoryRaw) {
        try {
          const parsedHistory = JSON.parse(interviewHistoryRaw);
          if (Array.isArray(parsedHistory) && parsedHistory.length > 0) {
            const latestInterview = parsedHistory[0];
            mockInterviewFeedback = latestInterview.readiness || latestInterview.result || `Completed interview with score ${latestInterview.score}%`;
          }
        } catch {}
      }

      const projectsRaw = localStorage.getItem('pathfinder_user_projects');
      let projectsList: string[] = [];
      if (projectsRaw) {
        try {
          const parsedProjects = JSON.parse(projectsRaw);
          if (Array.isArray(parsedProjects)) {
            projectsList = parsedProjects.map((p: any) => p.title || p.name).filter(Boolean);
          }
        } catch {}
      }

      const mcqHistoryRaw = localStorage.getItem('pathfinder_mcq_results');
      let quizAccuracy: string | null = null;
      if (mcqHistoryRaw) {
        try {
          const parsedMcq = JSON.parse(mcqHistoryRaw);
          if (parsedMcq && parsedMcq.accuracy) {
            quizAccuracy = `${parsedMcq.accuracy}%`;
          }
        } catch {}
      }

      const codingLevel = (student?.codingProfiles && student.codingProfiles.some(p => p.connected))
        ? 'Active Connected Platforms'
        : (student?.skillScore && student.skillScore > 50 ? 'Intermediate' : null);

      const userEvidence = {
        name: student?.name || 'Student',
        branch: student?.branch || '',
        cgpa: student?.cgpa || null,
        skills: verifiedSkills,
        quizAccuracy,
        codingLevel,
        resumeMatch: resumeMatchStatus,
        resumeKeywords,
        mockInterviewFeedback,
        interviewScore: student?.interviewScore || null,
        projectsList,
        communicationScore: student?.communicationScore || null
      };

      const reanalyzed = await reanalyzeSkillProfile({
        studentId: student?.id || 'default_student',
        targetRole: effectiveRole,
        customTargetRole: selectedRoleOption === 'custom' ? customRoleInput : "",
        dreamCompany: effectiveCompany,
        customDreamCompany: selectedCompanyOption === 'custom' ? customCompanyInput : "",
        userEvidence
      });

      if (reanalyzed && reanalyzed.success && reanalyzed.hasAnalysis) {
        setEngineData(reanalyzed);
        const localKey = `pathfinder_sg_analysis_${student?.id || 'std'}_${effectiveRole}_${effectiveCompany}`.toLowerCase();
        const latestKey = `pathfinder_sg_analysis_${student?.id || 'std'}_latest`.toLowerCase();
        try {
          localStorage.setItem(localKey, JSON.stringify(reanalyzed));
          localStorage.setItem(latestKey, JSON.stringify(reanalyzed));
        } catch {}
        setToastMessage("Skill profile re-analyzed & updated successfully.");
        setTimeout(() => setToastMessage(null), 4000);
      } else {
        setError(reanalyzed?.error || reanalyzed?.message || "Unable to generate Skill Gap analysis. Please try again.");
      }
    } catch (err: any) {
      setError("Unable to generate Skill Gap analysis. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleResumeUpload = async () => {
    if (!resumeText.trim()) return;
    setUploadStatus('uploading');
    setError(null);
    try {
      const res = await uploadResumeSkills(resumeText);
      if (res?.success) {
        setUploadStatus('done');
        setToastMessage(`Extracted ${res.extracted?.technicalKeywords?.length || 0} skills from resume text into your Skill DNA.`);
        await handleReanalyze();
      } else {
        setUploadStatus('idle');
        setError(res?.error || 'Could not extract skills from resume text.');
      }
    } catch {
      setUploadStatus('idle');
      setError('Unable to reach server to extract resume skills.');
    }
  };

  const handleGithubSync = async () => {
    if (!githubUser.trim()) return;
    setGithubStatus('syncing');
    setError(null);
    try {
      const res = await syncGithubProfile(githubUser);
      if (res?.success) {
        setGithubStatus('done');
        setToastMessage(`Synced ${res.reposSynced || 0} public GitHub repos for @${res.username}. Re-analyzing Skill DNA...`);
        await handleReanalyze();
      } else {
        setGithubStatus('idle');
        setError(res?.error || 'Could not sync GitHub repositories.');
      }
    } catch {
      setGithubStatus('idle');
      setError('Unable to sync GitHub repositories right now.');
    }
  };

  const handleStartLearning = (courseTitle: string) => {
    try {
      localStorage.setItem('pathfinder_target_course', courseTitle);
    } catch {}
    setCurrentView('learn');
  };

  return (
    <SkillGapErrorBoundary onReset={loadEngine}>
      <div className="space-y-7 pb-16 w-full font-sans">

      {/* TOAST & ERROR NOTIFICATIONS */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-extrabold text-xs shadow-lg flex items-center justify-between border border-emerald-400/30"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-100" />
              <span>{toastMessage}</span>
            </div>
          </motion.div>
        )}

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-4 rounded-2xl bg-rose-50/90 backdrop-blur-md border border-rose-200 text-rose-900 font-extrabold text-xs shadow-md flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              onClick={handleReanalyze}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black flex items-center gap-1.5 cursor-pointer shadow-2xs transition-all"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Retry
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* TOP NAVIGATION TABS (PREMIUM SEGMENTED CONTROL) */}
      <div className="p-1.5 bg-white/90 backdrop-blur-md rounded-2xl border border-[#BFDBFE] shadow-2xs flex items-center gap-1.5 overflow-x-auto">
        <button
          onClick={() => setActiveTab('ai_engine')}
          className={`px-4 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'ai_engine'
              ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white shadow-md shadow-blue-500/20 border border-blue-400/30 ring-1 ring-white/20 font-black'
              : 'bg-transparent text-slate-600 hover:text-[#0F172A] hover:bg-blue-50/70 font-bold'
          }`}
        >
          <Target className={`w-3.5 h-3.5 ${activeTab === 'ai_engine' ? 'text-white' : 'text-blue-600'}`} />
          Skill Gap Engine
        </button>
        <button
          onClick={() => setActiveTab('heatmap')}
          className={`px-4 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'heatmap'
              ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white shadow-md shadow-blue-500/20 border border-blue-400/30 ring-1 ring-white/20 font-black'
              : 'bg-transparent text-slate-600 hover:text-[#0F172A] hover:bg-blue-50/70 font-bold'
          }`}
        >
          <Flame className={`w-3.5 h-3.5 ${activeTab === 'heatmap' ? 'text-white' : 'text-amber-500'}`} />
          Priority Heatmap
        </button>
        <button
          onClick={() => setActiveTab('demand')}
          className={`px-4 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'demand'
              ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white shadow-md shadow-blue-500/20 border border-blue-400/30 ring-1 ring-white/20 font-black'
              : 'bg-transparent text-slate-600 hover:text-[#0F172A] hover:bg-blue-50/70 font-bold'
          }`}
        >
          <TrendingUp className={`w-3.5 h-3.5 ${activeTab === 'demand' ? 'text-white' : 'text-emerald-600'}`} />
          Industry Demand Indicator
        </button>
        <button
          onClick={() => setActiveTab('resume')}
          className={`px-4 py-2.5 rounded-xl text-xs transition-all duration-200 cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'resume'
              ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white shadow-md shadow-blue-500/20 border border-blue-400/30 ring-1 ring-white/20 font-black'
              : 'bg-transparent text-slate-600 hover:text-[#0F172A] hover:bg-blue-50/70 font-bold'
          }`}
        >
          <FileText className={`w-3.5 h-3.5 ${activeTab === 'resume' ? 'text-white' : 'text-indigo-600'}`} />
          ATS Resume Integration
        </button>
      </div>

      {/* SKILL GAP ENGINE TAB */}
      {activeTab === 'ai_engine' && (
        <div className="space-y-7">

          {/* CAREER TARGET & ANALYSIS CONTROLS */}
          <section className="rounded-[28px] border border-blue-100 bg-white shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6 lg:p-7">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-700 ring-1 ring-blue-100">
                    <Target className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600">Skill Gap Engine</p>
                    <h2 className="mt-1 text-xl font-black tracking-tight text-slate-950">Career analytics</h2>
                    <p className="mt-1 max-w-xl text-sm leading-6 text-slate-500">Evidence-based role benchmarking, with your goals and analysis in one place.</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-2 self-start rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Goal preferences saved
                </span>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
                <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label htmlFor="skill-gap-target-role" className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-slate-600">
                      <Briefcase className="h-3.5 w-3.5 text-blue-600" /> Target role
                    </label>
                    {selectedRoleOption !== 'none' && <button type="button" onClick={() => setSelectedRoleOption('none')} className="text-[10px] font-bold text-slate-400 underline-offset-2 hover:text-blue-700 hover:underline">Clear</button>}
                  </div>
                  <select
                    id="skill-gap-target-role"
                    value={selectedRoleOption}
                    onChange={(event) => setSelectedRoleOption(event.target.value)}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-bold text-slate-900 outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100"
                  >
                    <option value="none">No target role</option>
                    {!PREDEFINED_ROLES.includes(selectedRoleOption) && selectedRoleOption !== 'custom' && selectedRoleOption !== 'none' && <option value={selectedRoleOption}>{selectedRoleOption}</option>}
                    {PREDEFINED_ROLES.map((role) => <option key={role} value={role}>{role}</option>)}
                    <option value="custom">Other / custom role</option>
                  </select>
                  {selectedRoleOption === 'custom' && (
                    <input type="text" value={customRoleInput} onChange={(event) => setCustomRoleInput(event.target.value)} placeholder="Enter a target role" aria-label="Custom target role" className="mt-2.5 w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-100" />
                  )}
                </div>

                <div className="min-w-0 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label htmlFor="skill-gap-target-company" className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-slate-600">
                      <Building2 className="h-3.5 w-3.5 text-cyan-700" /> Dream company
                    </label>
                    {selectedCompanyOption !== 'none' && <button type="button" onClick={() => setSelectedCompanyOption('none')} className="text-[10px] font-bold text-slate-400 underline-offset-2 hover:text-cyan-700 hover:underline">Clear</button>}
                  </div>
                  <select
                    id="skill-gap-target-company"
                    value={selectedCompanyOption}
                    onChange={(event) => setSelectedCompanyOption(event.target.value)}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-bold text-slate-900 outline-none transition focus:border-cyan-400 focus:ring-4 focus:ring-cyan-100"
                  >
                    <option value="none">No company preference</option>
                    {!PREDEFINED_COMPANIES.includes(selectedCompanyOption) && selectedCompanyOption !== 'custom' && selectedCompanyOption !== 'none' && <option value={selectedCompanyOption}>{selectedCompanyOption}</option>}
                    {PREDEFINED_COMPANIES.map((company) => <option key={company} value={company}>{company}</option>)}
                    <option value="custom">Other / custom company</option>
                  </select>
                  {selectedCompanyOption === 'custom' && (
                    <input type="text" value={customCompanyInput} onChange={(event) => setCustomCompanyInput(event.target.value)} placeholder="Enter a company" aria-label="Custom dream company" className="mt-2.5 w-full rounded-xl border border-cyan-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100" />
                  )}
                </div>

                <button
                  onClick={handleReanalyze}
                  disabled={loading}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-blue-700 px-5 py-3 text-sm font-extrabold text-white shadow-lg shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60 lg:w-auto lg:min-w-[160px]"
                >
                  {loading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-cyan-200" />}
                  {loading ? 'Analyzing…' : 'Re-analyze'}
                </button>
              </div>

              <div className="mt-4 flex flex-col gap-3 rounded-2xl bg-blue-50/70 px-4 py-3.5 text-sm text-slate-700 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5 leading-5">
                  <Zap className="mt-0.5 h-4 w-4 shrink-0 fill-amber-400 text-amber-500" />
                  <span>{engineData?.priorityNotice || (effectiveRole || effectiveCompany ? `Skill priorities are aligned for ${effectiveRole || 'General Employability'}${effectiveCompany ? ` at ${effectiveCompany}` : ''}.` : 'Choose a career goal to personalize your evidence-based analysis.')}</span>
                </div>
                <span className="shrink-0 text-xs font-semibold text-slate-500">
                  {engineData?.lastAnalyzed ? <span className="inline-flex items-center gap-1.5"><Clock className="h-3.5 w-3.5 text-blue-600" />Last analyzed {engineData.lastAnalyzed}</span> : 'Analysis updates when you re-analyze'}
                </span>
              </div>
            </div>

            {engineData?.hasAnalysis && (
              <div className="grid grid-cols-1 border-t border-blue-100 lg:grid-cols-12">
                <div className="flex flex-col justify-between gap-4 bg-gradient-to-br from-[#0c1e3d] via-[#172554] to-[#1e3a8a] px-5 py-5 text-white sm:px-6 lg:col-span-6">
                  <div className="flex items-center gap-4">
                    <SkillGapProgressRing
                      value={readinessValue}
                      size={80}
                      strokeWidth={7}
                      trackColor="rgba(255,255,255,0.18)"
                      progressColor={readinessValue !== null && readinessValue >= 70 ? '#34d399' : '#38bdf8'}
                      sublabel="ready"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-200">
                        Role readiness · {verifiedSkillCount}/{rankedGaps.length || 0} skills verified
                      </span>
                      <p className="mt-1 text-sm font-black leading-snug text-white">
                        {readinessValue !== null
                          ? `You’re at ${readinessValue}% for ${effectiveRole || 'this role'}`
                          : `Baseline ready — let’s verify your first skill`}
                      </p>
                      <p className="mt-1 text-[11px] leading-4 text-blue-100">
                        {prioritySkill
                          ? `Next lift: verify ${prioritySkill} via quiz, coding, or resume to raise your score.`
                          : 'Complete a quiz or upload your resume to update your readiness.'}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <SkillGapSegmentedBar
                      strongCount={strongSkillCount}
                      mediumCount={mediumSkillCount}
                      lowCount={lowSkillCount}
                      unverifiedCount={unverifiedSkillCount}
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-blue-100">
                      <span>
                        {strongSkillCount} Strong · {mediumSkillCount} Building · {lowSkillCount} Low · {unverifiedSkillCount} Unverified
                      </span>
                      {prioritySkill && (
                        <button
                          type="button"
                          onClick={() => handleStartLearning(prioritySkill)}
                          className="inline-flex items-center gap-1 rounded-lg bg-cyan-400 px-3 py-1 text-[10px] font-black text-slate-950 transition hover:bg-cyan-300"
                        >
                          Boost with {prioritySkill} <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between border-t border-slate-100 px-5 py-5 sm:px-6 lg:col-span-3 lg:border-l lg:border-t-0">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Strongest area</span>
                    <div className="mt-2 truncate text-base font-extrabold text-slate-900">
                      {strongestSkill || 'Ready to discover'}
                    </div>
                  </div>
                  <p className="mt-2 text-xs font-medium text-emerald-700">
                    {typeof strongestGap?.score === 'number'
                      ? `Verified · ${strongestGap.score}%`
                      : strongestSkill
                        ? 'Verified skill'
                        : 'Add quiz, project, or resume evidence'}
                  </p>
                </div>

                <div className="flex flex-col justify-between border-t border-slate-100 bg-amber-50/35 px-5 py-5 sm:px-6 lg:col-span-3 lg:border-l lg:border-t-0">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-700">Best next action</span>
                    <div className="mt-2 truncate text-base font-extrabold text-slate-950">
                      {prioritySkill || 'No priority gap identified'}
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-amber-800">
                      {priorityDemand !== null ? `Demand · ${priorityDemand}%` : 'Highest-leverage skill'}
                    </span>
                    {prioritySkill && (
                      <button
                        type="button"
                        onClick={() => handleStartLearning(prioritySkill)}
                        className="text-xs font-black text-blue-700 hover:text-blue-900"
                      >
                        Start →
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* LOADING SKELETON OR EMPTY / EARLY ONBOARDING STATES */}
          {loading && !engineData ? (
            <SkillGapSkeleton />
          ) : !engineData?.hasAnalysis ? (
            <EmptyAnalysisLaunchpad
              targetRole={effectiveRole}
              targetCompany={effectiveCompany}
              loading={loading}
              onAnalyze={handleReanalyze}
            />
          ) : (
            <div className="space-y-7">
              {isEarlyEvidence && (
                <EarlyEvidenceOnboardingCard
                  targetRole={effectiveRole || 'your target role'}
                  totalSkills={rankedGaps.length}
                  verifiedCount={verifiedSkillCount}
                  firstSkill={prioritySkill}
                  onGoPractice={() => setCurrentView('practice')}
                  onGoResume={() => {
                    profileInputsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }}
                  onStartSkill={handleStartLearning}
                />
              )}

              {/* GRID: CAREER MATCH SCORE & INDUSTRY READINESS PREDICTION */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">

                {/* CAREER COMPATIBILITY */}
                <div className="space-y-4 rounded-[26px] border border-blue-100 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:p-6 lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-blue-100/80 pb-3">
                    <h2 className="text-base font-black text-[#0F172A] flex items-center gap-2.5">
                      <Briefcase className="w-5 h-5 text-blue-600" />
                      Career Compatibility
                    </h2>
                    <span className="text-[10px] font-black px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/90 shadow-2xs">
                      Dynamic Benchmarking
                    </span>
                  </div>

                  <div className="space-y-3">
                    {compatibilityList.length > 0 ? (
                      compatibilityList.map((item: any, idx: number) => {
                        const hasVal = typeof item?.matchPercentage === 'number';
                        return (
                          <div key={idx} className="p-4 rounded-2xl bg-blue-50/40 border border-blue-100/90 flex items-center justify-between gap-3 hover:border-blue-300 hover:bg-blue-50/70 transition-all">
                            <span className="text-xs font-bold text-[#0F172A] truncate">{item?.role || 'Target Role'}</span>
                            <div className="flex items-center gap-3 shrink-0">
                              <div className="w-28 bg-slate-200/90 h-2.5 rounded-full overflow-hidden hidden sm:block">
                                <motion.div
                                  initial={{ width: 0 }}
                                  animate={{ width: `${hasVal ? item.matchPercentage : 0}%` }}
                                  transition={{ duration: 0.55, ease: 'easeOut' }}
                                  className={`h-full rounded-full ${hasVal && item.matchPercentage >= 80 ? 'bg-gradient-to-r from-emerald-500 to-teal-500' : hasVal && item.matchPercentage >= 60 ? 'bg-gradient-to-r from-blue-600 to-cyan-500' : 'bg-gradient-to-r from-amber-500 to-orange-500'}`}
                                />
                              </div>
                              <span className={`text-xs font-black text-right min-w-[96px] ${hasVal ? 'text-blue-900' : 'text-slate-500 font-bold'}`}>
                                {hasVal ? `${item.matchPercentage}%` : 'Awaiting proof'}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200/80 text-center text-xs text-slate-500 font-bold">
                        Add your first skill or resume signal to benchmark career compatibility.
                      </div>
                    )}
                  </div>
                </div>

                {/* INDUSTRY READINESS PREDICTION */}
                <div className="flex flex-col justify-between space-y-4 rounded-[26px] border border-blue-100 bg-white p-5 shadow-sm transition hover:border-blue-200 hover:shadow-md sm:p-6 lg:col-span-5">
                  <div>
                    <div className="flex items-center justify-between border-b border-blue-100/80 pb-3">
                      <h2 className="text-base font-black text-[#0F172A] flex items-center gap-2.5">
                        <Activity className="w-5 h-5 text-emerald-600" />
                        Industry Readiness Prediction
                      </h2>
                      <span className="text-[10px] font-black px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/90 shadow-2xs">
                        Predictive Model
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-5">
                      {/* Circular Readiness Progress */}
                      <div className="flex flex-col items-center justify-center p-4 bg-emerald-50/50 rounded-2xl border border-emerald-100/90 text-center">
                        <SkillGapProgressRing
                          value={typeof engineData?.readinessPrediction?.currentReadiness === 'number' ? engineData.readinessPrediction.currentReadiness : null}
                          size={78}
                          strokeWidth={6}
                          trackColor="#D1FAE5"
                          progressColor="#059669"
                          labelClassName="text-emerald-950"
                          sublabel={typeof engineData?.readinessPrediction?.currentReadiness === 'number' ? 'ready' : 'baseline'}
                        />
                        <span className="text-[11px] font-black text-emerald-900 mt-2.5 uppercase tracking-wider">Current Readiness</span>
                        {typeof engineData?.readinessPrediction?.currentReadiness !== 'number' && (
                          <span className="mt-0.5 text-[10px] font-semibold text-emerald-700">Verify 1 skill to unlock</span>
                        )}
                      </div>

                      <div className="flex flex-col items-center justify-center p-4 bg-blue-50/50 rounded-2xl border border-blue-100/90 text-center">
                        <Clock className="w-6 h-6 text-blue-600 mb-1.5" />
                        <span className="text-sm font-black text-[#0F172A] text-center">
                          {typeof engineData?.readinessPrediction?.estimatedJobReadyWeeks === 'number' ? `${engineData.readinessPrediction.estimatedJobReadyWeeks} Weeks` : 'Est. after 1st proof'}
                        </span>
                        <span className="text-[11px] font-black text-slate-500 mt-1 uppercase tracking-wider">Estimated Job Ready</span>
                        {typeof engineData?.readinessPrediction?.estimatedJobReadyWeeks !== 'number' && (
                          <span className="mt-0.5 text-[10px] font-medium text-slate-500">Updates once you log a score</span>
                        )}
                      </div>

                      <div className="flex flex-col items-center justify-center p-4 bg-cyan-50/50 rounded-2xl border border-cyan-100/90 text-center">
                        <TrendingUp className="w-6 h-6 text-cyan-600 mb-1.5" />
                        <span className="text-xs font-black text-cyan-900 text-center">
                          {engineData?.readinessPrediction?.weeklyImprovementRate && !String(engineData.readinessPrediction.weeklyImprovementRate).toLowerCase().includes('not enough')
                            ? engineData.readinessPrediction.weeklyImprovementRate
                            : 'Ready to track pace'}
                        </span>
                        <span className="text-[11px] font-black text-slate-500 mt-1 uppercase tracking-wider">Weekly Pace</span>
                        {(!engineData?.readinessPrediction?.weeklyImprovementRate || String(engineData.readinessPrediction.weeklyImprovementRate).toLowerCase().includes('not enough')) && (
                          <span className="mt-0.5 text-[10px] font-medium text-cyan-800">1 quiz/week builds momentum</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 italic pt-2">
                    *Prediction models leverage active quiz scores, code evaluation runtime, resume keywords, and mock interview transcripts.
                  </p>
                </div>

              </div>

              {/* PRIORITY FOCUS AREAS */}
              <section className="rounded-[26px] border border-blue-100 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-[0.18em] text-blue-600">Your next areas to grow</p>
                    <h2 className="mt-1 text-base font-black text-slate-950">Focus areas</h2>
                    <p className="mt-1 text-xs text-slate-500">Priority skills from your current analysis. Choose one to start learning.</p>
                  </div>
                  {focusSkills.length > 0 && <span className="text-xs font-semibold text-slate-400">{focusSkills.length} priorities</span>}
                </div>
                {focusSkills.length > 0 ? (
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {focusSkills.map((skill, index) => (
                      <button key={skill} onClick={() => handleStartLearning(skill)} className={`rounded-xl border px-4 py-2.5 text-left text-xs font-extrabold transition hover:-translate-y-0.5 hover:shadow-sm ${index === 0 ? 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100' : index === 1 ? 'border-blue-200 bg-blue-50 text-blue-900 hover:bg-blue-100' : 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'}`}>
                        {skill}<ArrowRight className="ml-2 inline h-3.5 w-3.5 opacity-60" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">No priority gaps identified from the available evidence.</p>
                )}
              </section>

              {/* EVIDENCE-BASED SKILL GAP SCORING (PREMIUM SKILL INTELLIGENCE ANALYTICS CENTER) */}
              <div className="bg-gradient-to-br from-white/98 via-blue-50/40 to-indigo-50/20 backdrop-blur-xl p-6 lg:p-8 rounded-3xl border border-blue-200/80 shadow-xl shadow-blue-900/5 hover:border-blue-300 transition-all duration-300 space-y-6 relative overflow-hidden">
                
                {/* Subtle Ambient Radial Glow */}
                <div className="absolute top-0 right-0 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-96 h-96 bg-cyan-400/10 rounded-full blur-3xl pointer-events-none" />

                {/* Section Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-blue-100/80 relative z-10">
                  <div className="flex items-center gap-3.5">
                    <div className="p-3 rounded-2xl bg-gradient-to-br from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white shadow-md shadow-blue-600/25 border border-blue-400/30">
                      <BarChart3 className="w-5 h-5 text-cyan-300" />
                    </div>
                    <div>
                      <h2 className="text-base lg:text-lg font-black text-[#0F172A] tracking-tight">
                        Evidence-Based Skill Gap Scoring
                      </h2>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">
                        Multi-source breakdown computed from Quizzes, Playground Code, Resume, and Mock Interviews
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => setFocusMode((prev) => !prev)}
                      aria-pressed={focusMode}
                      className={`text-xs font-black px-3.5 py-1.5 rounded-full border transition-all flex items-center gap-1.5 cursor-pointer ${
                        focusMode
                          ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {focusMode ? 'Focus Mode: On' : 'Focus Mode'}
                    </button>
                    <span className="text-xs font-black px-4 py-1.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/90 shadow-2xs flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                      Validated Evidence Sources
                    </span>
                  </div>
                </div>

                {/* Skills Intelligence List */}
                <div className="space-y-5 relative z-10">
                  {displayedGaps.length > 0 ? (
                    displayedGaps.map((gap: any, idx: number) => {
                      const scoreVal = typeof gap?.score === 'number' ? gap.score : null;
                      const isHighGap = scoreVal !== null && scoreVal < 60;
                      const isModerateGap = scoreVal !== null && scoreVal >= 60 && scoreVal < 80;
                      const isStrong = scoreVal !== null && scoreVal >= 80;
                      const capabilityLabel = scoreVal === null
                        ? 'Unverified · Ready to prove'
                        : isStrong
                          ? `Strong · ${scoreVal}%`
                          : isModerateGap
                            ? `Medium · ${scoreVal}%`
                            : `Low · ${scoreVal}%`;
                      const demandValue = typeof gap?.marketDemand === 'number'
                        ? gap.marketDemand
                        : typeof gap?.industryDemand?.marketDemand === 'number'
                          ? gap.industryDemand.marketDemand
                          : null;
                      const isPinned = pinnedSkills.includes(gap.skill);
                      const checklistOpen = Boolean(openChecklistSkill[gap.skill]);

                      const hasQuizEv = Boolean(gap?.evidence?.quizAccuracy && !String(gap.evidence.quizAccuracy).toLowerCase().includes('no quiz'));
                      const hasCodingEv = Boolean(gap?.evidence?.codingPlayground && !String(gap.evidence.codingPlayground).toLowerCase().includes('no coding'));
                      const hasResumeEv = Boolean(gap?.evidence?.resumeMatch && !String(gap.evidence.resumeMatch).toLowerCase().includes('no resume'));
                      const hasInterviewEv = Boolean(gap?.evidence?.mockInterviewFeedback && !String(gap.evidence.mockInterviewFeedback).toLowerCase().includes('no mock'));
                      const evCount = [hasQuizEv, hasCodingEv, hasResumeEv, hasInterviewEv].filter(Boolean).length;

                      return (
                        <div
                          key={gap.skill || idx}
                          className={`bg-white/95 backdrop-blur-md rounded-3xl border p-5 lg:p-6 space-y-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-500/10 group relative overflow-hidden ${
                            isPinned
                              ? 'border-blue-400 ring-2 ring-blue-100'
                              : isStrong
                                ? 'border-emerald-200/90 hover:border-emerald-300'
                                : isHighGap
                                  ? 'border-rose-200/90 hover:border-rose-300'
                                  : isModerateGap
                                    ? 'border-amber-200/90 hover:border-amber-300'
                                    : 'border-slate-200/90 hover:border-blue-300'
                          }`}
                        >
                          {/* Accent Top Border Bar */}
                          <div className={`absolute top-0 left-0 right-0 h-1.5 transition-all duration-300 ${
                            isHighGap
                              ? 'bg-rose-500'
                              : isModerateGap
                                ? 'bg-amber-500'
                                : isStrong
                                  ? 'bg-emerald-500'
                                  : 'bg-gradient-to-r from-blue-400 to-cyan-400'
                          }`} />

                          {/* Skill Header Row */}
                          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
                            <div className="flex items-start gap-3.5 min-w-0 flex-1">
                              <div className={`w-11 h-11 rounded-2xl flex items-center justify-center font-black text-sm shadow-sm shrink-0 border ${
                                isStrong
                                  ? 'bg-emerald-600 text-white border-emerald-400/30'
                                  : isHighGap
                                    ? 'bg-rose-600 text-white border-rose-400/30'
                                    : 'bg-gradient-to-br from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white border-blue-400/30'
                              }`}>
                                <Code2 className="w-5 h-5 text-cyan-200" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="font-black text-base lg:text-lg text-[#0F172A] tracking-tight">
                                    {gap.skill}
                                  </h3>
                                  {isPinned && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-black text-blue-800">
                                      <Pin className="h-3 w-3" /> Current Focus
                                    </span>
                                  )}
                                  <span className="text-[10px] font-bold text-slate-400">
                                    · {evCount}/4 evidence signals
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-2 mt-1.5">
                                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider">Capability:</span>
                                  <span
                                    className={`text-xs font-black px-3 py-0.5 rounded-full border flex items-center gap-1.5 ${
                                      scoreVal !== null
                                        ? isHighGap
                                          ? 'bg-rose-50 text-rose-700 border-rose-200/90'
                                          : isModerateGap
                                            ? 'bg-amber-50 text-amber-800 border-amber-200/90'
                                            : 'bg-emerald-50 text-emerald-700 border-emerald-200/90'
                                        : 'bg-slate-100 text-slate-700 border-slate-200'
                                    }`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full ${
                                      scoreVal !== null
                                        ? isHighGap ? 'bg-rose-500' : isModerateGap ? 'bg-amber-500' : 'bg-emerald-500'
                                        : 'bg-slate-400'
                                    }`} />
                                    {capabilityLabel}
                                  </span>

                                  <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wider ml-1">Demand Benchmark:</span>
                                  <span className="text-xs font-black px-3 py-0.5 rounded-full border bg-blue-50 text-blue-700 border-blue-200/90 flex items-center gap-1">
                                    <TrendingUp className="w-3 h-3 text-blue-600 inline" />
                                    {demandValue !== null ? `${demandValue}%` : 'Unavailable'}
                                  </span>

                                  {gap.evidenceConfidence && (
                                    <span
                                      title={gap.whatRaisesConfidence || 'Confidence grows as you add verified evidence'}
                                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                                        gap.evidenceConfidence === 'HIGH'
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : gap.evidenceConfidence === 'MEDIUM'
                                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                                            : gap.evidenceConfidence === 'LOW'
                                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                                              : 'bg-slate-100 text-slate-600 border-slate-200'
                                      }`}
                                    >
                                      {gap.evidenceConfidence === 'NONE' ? 'No Proof Yet' : `${gap.evidenceConfidence} Confidence`}
                                    </span>
                                  )}
                                </div>

                                {Array.isArray(gap.evidenceSources) && gap.evidenceSources.length > 0 && (
                                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                                    {gap.evidenceSources.map((src: any, sIdx: number) => (
                                      <span
                                        key={`${src.sourceType}-${sIdx}`}
                                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold ${
                                          src.verified
                                            ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800'
                                            : 'border-slate-200 bg-slate-50 text-slate-600'
                                        }`}
                                      >
                                        {src.verified ? '✓' : '•'} {src.label}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {gap.whatRaisesConfidence && (
                                  <p className="mt-1.5 text-[11px] font-semibold text-blue-700">
                                    Next proof step: {gap.whatRaisesConfidence}
                                  </p>
                                )}

                                {/* Visual Capability vs Industry Demand Comparison */}
                                <div className="mt-3 grid max-w-md grid-cols-2 gap-3">
                                  <div>
                                    <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1">
                                      <span>Your Capability</span>
                                      <span>{scoreVal !== null ? `${scoreVal}%` : '0%'}</span>
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                      <div
                                        className={`h-full rounded-full ${isStrong ? 'bg-emerald-500' : isModerateGap ? 'bg-amber-500' : isHighGap ? 'bg-rose-500' : 'bg-slate-300'}`}
                                        style={{ width: `${scoreVal ?? 0}%` }}
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1">
                                      <span>Market Demand</span>
                                      <span className="text-blue-700">{demandValue !== null ? `${demandValue}%` : '—'}</span>
                                    </div>
                                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-blue-50">
                                      <div
                                        className="h-full rounded-full bg-blue-600"
                                        style={{ width: `${demandValue ?? 0}%` }}
                                      />
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Right Actions: Pin + Checklist + Prominent Fix Gap CTA */}
                            <div className="flex flex-wrap items-center gap-2 shrink-0 self-start lg:self-center">
                              <button
                                type="button"
                                onClick={() => togglePinSkill(gap.skill)}
                                title="Pin up to 2 skills as Current Focus"
                                className={`px-3 py-2 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition cursor-pointer ${
                                  isPinned
                                    ? 'bg-blue-50 border-blue-300 text-blue-800'
                                    : 'bg-white border-slate-200 text-slate-600 hover:border-blue-200 hover:text-blue-700'
                                }`}
                              >
                                <Pin className="w-3.5 h-3.5" />
                                {isPinned ? 'Pinned' : 'Pin focus'}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenChecklistSkill((prev) => ({
                                    ...prev,
                                    [gap.skill]: !prev[gap.skill],
                                  }))
                                }
                                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-[11px] font-bold text-slate-600 hover:border-blue-200 hover:text-blue-700 flex items-center gap-1.5 transition cursor-pointer"
                              >
                                <ListChecks className="w-3.5 h-3.5" />
                                Checklist
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStartLearning(gap.skill)}
                                className="px-5 py-2.5 rounded-2xl bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white font-black text-xs shadow-md shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 hover:from-blue-600 hover:to-cyan-500 transition-all duration-300 flex items-center justify-center gap-2 group/btn cursor-pointer border border-blue-400/30"
                              >
                                <span>{isStrong ? 'Practice More' : 'Fix Gap'}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-cyan-300 group-hover/btn:translate-x-1 transition-transform duration-200" />
                              </button>
                            </div>
                          </div>

                          {/* Optional Simple Evidence Checklist */}
                          {checklistOpen && (
                            <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4 space-y-2.5">
                              <p className="text-[11px] font-black uppercase tracking-wider text-blue-900">
                                Evidence Checklist for {gap.skill}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                                {[
                                  { label: 'Skill Quiz', done: hasQuizEv, action: () => setCurrentView('practice'), cta: 'Take quiz' },
                                  { label: 'Coding Practice', done: hasCodingEv, action: () => setCurrentView('practice'), cta: 'Code lab' },
                                  { label: 'Resume Keywords', done: hasResumeEv, action: () => setCurrentView('resume'), cta: 'Update resume' },
                                  { label: 'Mock Interview', done: hasInterviewEv, action: () => setCurrentView('mockinterview'), cta: 'Practice' },
                                ].map((step) => (
                                  <div
                                    key={step.label}
                                    className={`flex items-center justify-between rounded-xl border px-3 py-2 ${
                                      step.done ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-white text-slate-700'
                                    }`}
                                  >
                                    <span className="inline-flex items-center gap-1.5 font-bold">
                                      {step.done ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> : <CircleDashed className="h-3.5 w-3.5 text-slate-400" />}
                                      {step.label}
                                    </span>
                                    {!step.done && (
                                      <button type="button" onClick={step.action} className="text-[10px] font-black text-blue-700 hover:underline">
                                        {step.cta}
                                      </button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* 4 Multi-Source Evidence Cards Grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                            {/* Quiz Accuracy Card */}
                            <div className={`p-4 rounded-2xl border transition-all duration-200 ${
                              hasQuizEv
                                ? 'bg-gradient-to-br from-blue-50/90 via-white to-blue-50/30 border-blue-200/90 shadow-2xs'
                                : 'bg-slate-50/60 border-slate-200/80 border-dashed'
                            }`}>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-black text-blue-900/80 uppercase tracking-wider flex items-center gap-1.5">
                                  <CheckSquare className="w-3.5 h-3.5 text-blue-600" />
                                  Quiz Accuracy
                                </span>
                                <span className={`w-2 h-2 rounded-full ${hasQuizEv ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                              </div>
                              <p className={`text-xs truncate ${hasQuizEv ? 'font-black text-[#0F172A]' : 'font-semibold text-slate-500'}`}>
                                {hasQuizEv ? gap.evidence.quizAccuracy : 'Not checked yet'}
                              </p>
                            </div>

                            {/* Coding Level Card */}
                            <div className={`p-4 rounded-2xl border transition-all duration-200 ${
                              hasCodingEv
                                ? 'bg-gradient-to-br from-indigo-50/90 via-white to-indigo-50/30 border-indigo-200/90 shadow-2xs'
                                : 'bg-slate-50/60 border-slate-200/80 border-dashed'
                            }`}>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-black text-indigo-900/80 uppercase tracking-wider flex items-center gap-1.5">
                                  <Code className="w-3.5 h-3.5 text-indigo-600" />
                                  Coding Level
                                </span>
                                <span className={`w-2 h-2 rounded-full ${hasCodingEv ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                              </div>
                              <p className={`text-xs truncate ${hasCodingEv ? 'font-black text-[#0F172A]' : 'font-semibold text-slate-500'}`}>
                                {hasCodingEv ? gap.evidence.codingPlayground : 'Not checked yet'}
                              </p>
                            </div>

                            {/* Resume Match Card */}
                            <div className={`p-4 rounded-2xl border transition-all duration-200 ${
                              hasResumeEv
                                ? 'bg-gradient-to-br from-cyan-50/90 via-white to-cyan-50/30 border-cyan-200/90 shadow-2xs'
                                : 'bg-slate-50/60 border-slate-200/80 border-dashed'
                            }`}>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-black text-cyan-900/80 uppercase tracking-wider flex items-center gap-1.5">
                                  <FileText className="w-3.5 h-3.5 text-cyan-600" />
                                  Resume Match
                                </span>
                                <span className={`w-2 h-2 rounded-full ${hasResumeEv ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                              </div>
                              <p className={`text-xs truncate ${hasResumeEv ? 'font-black text-[#0F172A]' : 'font-semibold text-slate-500'}`}>
                                {hasResumeEv ? gap.evidence.resumeMatch : 'Not added yet'}
                              </p>
                            </div>

                            {/* Mock Interview Feedback Card */}
                            <div className={`p-4 rounded-2xl border transition-all duration-200 ${
                              hasInterviewEv
                                ? 'bg-gradient-to-br from-violet-50/90 via-white to-violet-50/30 border-violet-200/90 shadow-2xs'
                                : 'bg-slate-50/60 border-slate-200/80 border-dashed'
                            }`}>
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-black text-violet-900/80 uppercase tracking-wider flex items-center gap-1.5">
                                  <Bot className="w-3.5 h-3.5 text-violet-600" />
                                  Mock Interview Feedback
                                </span>
                                <span className={`w-2 h-2 rounded-full ${hasInterviewEv ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                              </div>
                              <p className={`text-xs truncate ${hasInterviewEv ? 'font-black text-[#0F172A]' : 'font-semibold text-slate-500'}`}>
                                {hasInterviewEv ? gap.evidence.mockInterviewFeedback : 'Not practiced yet'}
                              </p>
                            </div>
                          </div>

                          {/* AI Conclusion / Reasoning */}
                          {gap.aiConclusion && (
                            <div className="p-4 rounded-2xl bg-gradient-to-r from-blue-50/70 via-slate-50/60 to-cyan-50/40 border border-blue-100/90 text-slate-700 text-xs font-medium flex items-start gap-3">
                              <Sparkles className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                              <span><strong className="font-extrabold text-slate-900">Guidance:</strong> {gap.aiConclusion}</span>
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-10 rounded-3xl bg-slate-50/80 border border-slate-200/80 text-center text-xs text-slate-500 font-bold">
                      {focusMode
                        ? 'No skills pinned or below target in Focus Mode. Turn off Focus Mode to view all skills.'
                        : 'No skill gap evidence recorded yet. Click "Re-analyze" or complete Practice Labs & Learning Modules to generate evidence.'}
                    </div>
                  )}
                </div>
              </div>

              {/* EXPLAINABLE RECOMMENDATION (COLLAPSIBLE) */}
              <div className="bg-white/90 backdrop-blur-md rounded-3xl border border-[#BFDBFE] shadow-sm overflow-hidden hover:shadow-md hover:border-blue-300 transition-all duration-300">
                <button
                  onClick={() => setShowReasoning(!showReasoning)}
                  className="w-full p-6 flex items-center justify-between text-left hover:bg-blue-50/40 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-2xl bg-blue-100/80 text-blue-800">
                      <Sparkles className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-[#0F172A]">Why did the engine make this recommendation?</h2>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">Click to view explainable rationale & confidence scoring</p>
                    </div>
                  </div>

                  {showReasoning ? <ChevronUp className="w-5 h-5 text-slate-400" /> : <ChevronDown className="w-5 h-5 text-slate-400" />}
                </button>

                <AnimatePresence>
                  {showReasoning && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="px-6 pb-6 pt-0 border-t border-blue-100/80 space-y-4"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 text-xs">
                        <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100/90">
                          <span className="text-[10px] text-slate-400 font-black block uppercase tracking-wider">Recommended Role</span>
                          <span className="text-sm font-black text-[#0F172A] mt-0.5 block">
                            {engineData?.explainableRecommendation?.recommendedRole || effectiveRole || 'Not available'}
                          </span>
                        </div>

                        <div className="p-4 rounded-2xl bg-emerald-50/50 border border-emerald-100/90">
                          <span className="text-[10px] text-slate-400 font-black block uppercase tracking-wider">Confidence Score</span>
                          <span className="text-sm font-black text-emerald-800 mt-0.5 block">
                            {typeof engineData?.explainableRecommendation?.confidenceScore === 'number'
                              ? `${engineData.explainableRecommendation.confidenceScore}%`
                              : 'Baseline (grows as you verify skills)'}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                        <div className="p-4 rounded-2xl bg-emerald-50/30 border border-emerald-100/90">
                          <span className="text-xs font-black text-emerald-900 block mb-2.5 uppercase tracking-wider">Strongest Verified Skills</span>
                          <div className="flex flex-wrap gap-1.5">
                            {engineData?.explainableRecommendation?.strongestSkills && engineData.explainableRecommendation.strongestSkills.length > 0 ? (
                              engineData.explainableRecommendation.strongestSkills.map((s: string) => (
                                <span key={s} className="px-3 py-1 rounded-xl bg-white border border-emerald-200 text-emerald-800 font-extrabold shadow-2xs">
                                  ✓ {s}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs font-medium text-slate-500">
                                Complete a quick quiz or add your resume to highlight your strengths here.
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="p-4 rounded-2xl bg-rose-50/30 border border-rose-100/90">
                          <span className="text-xs font-black text-rose-900 block mb-2.5 uppercase tracking-wider">Missing Priority Skills</span>
                          <div className="flex flex-wrap gap-1.5">
                            {engineData?.explainableRecommendation?.missingSkills && engineData.explainableRecommendation.missingSkills.length > 0 ? (
                              engineData.explainableRecommendation.missingSkills.map((s: string) => (
                                <span key={s} className="px-3 py-1 rounded-xl bg-white border border-rose-200 text-rose-800 font-extrabold shadow-2xs">
                                  ! {s}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs font-medium text-emerald-700">All mapped priority skills look well supported.</span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100/90 text-xs text-slate-700 leading-relaxed font-semibold">
                        <strong className="text-blue-900 font-black">Engine Rationale: </strong>
                        {engineData?.explainableRecommendation?.reason || 'No recommendation rationale is available from the current evidence.'}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* GRID: TODAY'S RECOMMENDATION & OPTIONAL PROFILE INPUTS */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* TODAY'S RECOMMENDATION */}
                <div className="lg:col-span-2 bg-gradient-to-br from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white p-6 lg:p-7 rounded-3xl shadow-xl border border-blue-400/30 flex flex-col justify-between space-y-4 relative overflow-hidden">
                  <div className="absolute top-0 right-0 w-80 h-80 bg-cyan-400/10 rounded-full blur-3xl pointer-events-none" />

                  <div className="relative z-10">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-blue-400/30 pb-3">
                      <span className="px-3 py-1 rounded-full text-[10px] font-black tracking-wider bg-cyan-400 text-slate-950 uppercase shadow-2xs">
                        NEXT BEST LEARNING ACTION
                      </span>
                      <span className="text-xs text-cyan-200 font-bold">
                        {effectiveRole ? `Boosts readiness for ${effectiveRole}` : "Today's Highest-Impact Focus"}
                      </span>
                    </div>

                    <div className="mt-5 space-y-4">
                      <div>
                        <h3 className="text-2xl font-black text-white tracking-tight">
                          {engineData?.nextBestAction?.focusSkill || prioritySkill || 'No recommended skill available'}
                        </h3>
                        <p className="mt-1.5 text-xs leading-5 text-blue-100">
                          Focusing on one high-leverage skill at a time keeps momentum steady and directly strengthens your evidence profile.
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-3 text-xs font-extrabold text-slate-200">
                        <span className="px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/20 backdrop-blur-md">
                          ⏱ Est. Time: {engineData?.nextBestAction?.estimatedTime || '30–60 mins'}
                        </span>
                        <span className="px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/20 backdrop-blur-md">
                          📊 Difficulty: {engineData?.nextBestAction?.difficulty || 'Guided'}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                        <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md">
                          <span className="text-[10px] text-cyan-300 font-black block uppercase tracking-wider">Recommended Mini Project</span>
                          <span className="font-extrabold mt-0.5 block">{engineData?.nextBestAction?.miniProject || 'Build a focused starter sample'}</span>
                        </div>
                        <div className="p-3.5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md">
                          <span className="text-[10px] text-cyan-300 font-black block uppercase tracking-wider">Target Practice Quiz</span>
                          <span className="font-extrabold mt-0.5 block">{engineData?.nextBestAction?.practiceQuiz || 'Quick diagnostic check'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => (engineData?.nextBestAction?.focusSkill || prioritySkill) && handleStartLearning(engineData?.nextBestAction?.focusSkill || prioritySkill || '')}
                    disabled={!engineData?.nextBestAction?.focusSkill && !prioritySkill}
                    className="w-full py-3.5 bg-cyan-400 hover:bg-cyan-300 text-slate-950 rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer mt-3 relative z-10 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <span>Execute Next Best Action</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* OPTIONAL PROFILE INPUTS */}
                <div ref={profileInputsRef} className="bg-white/90 backdrop-blur-md p-6 rounded-3xl border border-[#BFDBFE] shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 space-y-4">
                  <div>
                    <h3 className="text-base font-black text-[#0F172A] flex items-center gap-2">
                      <Upload className="w-4 h-4 text-blue-600" />
                      Profile Integration (Optional)
                    </h3>
                    <p className="text-xs font-medium text-slate-500 mt-1">Upload resume or sync GitHub to refine proficiency scores</p>
                  </div>

                  <div className="space-y-3.5 text-xs">
                    {/* Resume Upload Input */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700">Paste Resume Text / PDF Summary</label>
                      <textarea
                        value={resumeText}
                        onChange={(e) => setResumeText(e.target.value)}
                        placeholder="Paste resume skills, projects, certifications..."
                        rows={2}
                        className="w-full p-3 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
                      />
                      <button
                        onClick={handleResumeUpload}
                        disabled={uploadStatus === 'uploading'}
                        className="w-full py-2.5 bg-[#0F172A] hover:bg-blue-950 text-white font-extrabold rounded-xl text-xs transition-all cursor-pointer shadow-2xs"
                      >
                        {uploadStatus === 'uploading' ? 'Extracting...' : uploadStatus === 'done' ? '✓ Skills Updated' : 'Parse Resume Skills'}
                      </button>
                    </div>

                    {/* GitHub Sync */}
                    <div className="space-y-1.5 pt-3 border-t border-slate-100">
                      <label className="font-bold text-slate-700 flex items-center gap-1.5">
                        <GitBranch className="w-3.5 h-3.5 text-blue-600" />
                        GitHub Username
                      </label>
                      <input
                        type="text"
                        value={githubUser}
                        onChange={(e) => setGithubUser(e.target.value)}
                        placeholder="e.g. octocat"
                        className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
                      />
                      <button
                        onClick={handleGithubSync}
                        disabled={githubStatus === 'syncing'}
                        className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-extrabold rounded-xl text-xs transition-all cursor-pointer shadow-2xs"
                      >
                        {githubStatus === 'syncing' ? 'Syncing Repos...' : githubStatus === 'done' ? '✓ Repos Synced' : 'Sync GitHub Repos'}
                      </button>
                    </div>
                  </div>
                </div>

              </div>

            </div>
          )}

        </div>
      )}

      {/* PRIORITY HEATMAP TAB */}
      {activeTab === 'heatmap' && (
        <motion.div
          key="heatmap"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="space-y-6"
        >
          <div className="bg-white/95 backdrop-blur-md p-6 lg:p-7 rounded-3xl border border-[#BFDBFE] shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-100/80 pb-4">
              <div>
                <h2 className="text-base font-black text-[#0F172A] flex items-center gap-2.5">
                  <Flame className="w-5 h-5 text-rose-500" />
                  Skill Priority Heatmap Matrix
                </h2>
                <p className="text-xs font-medium text-slate-500 mt-0.5">Compare your verified capability against hiring demand to spot high-leverage wins</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(['ALL', 'HIGH', 'MEDIUM', 'LOW'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setHeatmapFilter(tier)}
                    className={`rounded-full border px-3 py-1 text-[10px] font-black transition cursor-pointer ${
                      heatmapFilter === tier
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                    }`}
                  >
                    {tier === 'ALL' ? `All (${heatmapList.length})` : `${tier} Priority`}
                  </button>
                ))}
              </div>
            </div>

            {loading && !engineData ? (
              <SkillGapSkeleton />
            ) : !engineData?.hasAnalysis ? (
              <EmptyAnalysisLaunchpad
                targetRole={effectiveRole}
                targetCompany={effectiveCompany}
                loading={loading}
                onAnalyze={handleReanalyze}
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {heatmapList
                  .filter((item: any) => heatmapFilter === 'ALL' || String(item?.priority || '').toUpperCase() === heatmapFilter)
                  .map((item: any, idx: number) => {
                    const userPct = typeof item?.userScore === 'number' ? item.userScore : null;
                    const demandPct = typeof item?.marketDemand === 'number' ? item.marketDemand : null;
                    const gapPoints = userPct !== null && demandPct !== null ? Math.max(0, demandPct - userPct) : null;
                    return (
                      <div key={item?.skill || idx} className={`p-5 rounded-3xl border shadow-2xs space-y-4 flex flex-col justify-between hover:-translate-y-1 hover:shadow-md transition-all duration-200 ${item?.color || 'bg-blue-50/40 border-blue-100 text-blue-900'}`}>
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2.5">
                            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-white/90 uppercase tracking-wider border border-current shadow-2xs">
                              {item?.category || 'Core Skill'}
                            </span>
                            <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-white/90 uppercase border border-current shadow-2xs">
                              {item?.priority || 'Focused'}
                            </span>
                          </div>

                          <h3 className="font-black text-base text-[#0F172A] leading-snug">{item?.skill}</h3>
                          {gapPoints !== null && gapPoints > 0 && (
                            <p className="mt-1 text-[11px] font-bold text-slate-600">
                              +{gapPoints} pts opportunity to match market demand
                            </p>
                          )}

                          <div className="mt-4 space-y-3 rounded-2xl bg-white/80 p-3.5 border border-white">
                            <div>
                              <div className="flex justify-between text-xs font-semibold mb-1">
                                <span className="text-slate-600">Your Capability</span>
                                <span className="font-black text-slate-900">{userPct !== null ? `${userPct}%` : 'Awaiting proof'}</span>
                              </div>
                              <div className="w-full bg-slate-200/80 h-2 rounded-full overflow-hidden">
                                <div className="bg-gradient-to-r from-[#172554] to-[#2563eb] h-full rounded-full transition-all duration-500" style={{ width: `${userPct ?? 0}%` }} />
                              </div>
                            </div>

                            <div>
                              <div className="flex justify-between text-xs font-semibold mb-1">
                                <span className="text-slate-600">Industry Demand</span>
                                <span className="font-black text-blue-700">{demandPct !== null ? `${demandPct}%` : 'Unavailable'}</span>
                              </div>
                              <div className="w-full bg-blue-100/80 h-2 rounded-full overflow-hidden">
                                <div className="bg-gradient-to-r from-cyan-500 to-blue-600 h-full rounded-full transition-all duration-500" style={{ width: `${demandPct ?? 0}%` }} />
                              </div>
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => item?.skill && handleStartLearning(item.skill)}
                          className="w-full mt-2 py-3 bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] hover:from-blue-600 hover:to-cyan-500 hover:shadow-md text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-sm transition-all cursor-pointer"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-cyan-200" />
                          <span>Start Learning</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* INDUSTRY DEMAND TAB */}
      {activeTab === 'demand' && (
        <motion.div
          key="demand"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="bg-white/95 backdrop-blur-md p-6 lg:p-7 rounded-3xl border border-[#BFDBFE] shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100/80 pb-3.5">
            <div>
              <h2 className="text-base font-black text-[#0F172A] flex items-center gap-2.5">
                <TrendingUp className="w-5 h-5 text-emerald-600" />
                Industry Hiring Demand Indicators
              </h2>
              <p className="text-xs font-medium text-slate-500 mt-0.5">Benchmarked demand signals for {effectiveRole || 'your target role'}{effectiveCompany ? ` (${effectiveCompany})` : ''}</p>
            </div>
            <span className="text-xs font-black px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              {demandList.length} Role Signals
            </span>
          </div>

          {loading && !engineData ? (
            <SkillGapSkeleton />
          ) : !engineData?.hasAnalysis ? (
            <EmptyAnalysisLaunchpad
              targetRole={effectiveRole}
              targetCompany={effectiveCompany}
              loading={loading}
              onAnalyze={handleReanalyze}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {demandList.map((ind: any, i: number) => {
                const demandScore = typeof ind?.marketDemand === 'number' ? ind.marketDemand : null;
                return (
                  <div key={ind?.skill || i} className="p-5 rounded-3xl bg-gradient-to-br from-blue-50/50 via-white to-cyan-50/30 border border-blue-100/90 flex flex-col justify-between space-y-4 hover:border-blue-300 hover:shadow-md transition-all duration-200">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${ind?.color || 'text-blue-600 bg-blue-50 border-blue-200'}`}>
                          {ind?.recruiterTag || 'Demand data'}
                        </span>
                        <h3 className="font-black text-base text-[#0F172A] mt-2.5">{ind?.skill}</h3>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-lg font-black text-emerald-600">{ind?.demandGrowth ?? 'Unavailable'}</span>
                        <p className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wider">YoY Demand</p>
                      </div>
                    </div>

                    {demandScore !== null && (
                      <div>
                        <div className="flex justify-between text-[11px] font-bold text-slate-500 mb-1">
                          <span>Hiring Demand Index</span>
                          <span className="text-blue-700 font-black">{demandScore}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500" style={{ width: `${demandScore}%` }} />
                        </div>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-3 border-t border-blue-100/80 text-xs">
                      <span className="text-slate-600 font-semibold">Active Openings: <strong className="text-[#0F172A]">{ind?.jobOpenings ?? 'Unavailable'}</strong></span>
                      <button
                        type="button"
                        onClick={() => ind?.skill && handleStartLearning(ind.skill)}
                        className="px-4 py-2 bg-gradient-to-r from-[#172554] to-[#2563eb] text-white hover:shadow-md rounded-xl font-black text-xs flex items-center gap-1.5 cursor-pointer transition-all shadow-2xs"
                      >
                        <span>Start Learning</span>
                        <ArrowRight className="w-3.5 h-3.5 text-cyan-300" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </motion.div>
      )}

      {/* ATS RESUME TAB */}
      {activeTab === 'resume' && (
        <motion.div
          key="resume"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="grid grid-cols-1 lg:grid-cols-3 gap-6"
        >
          <div className="lg:col-span-2 bg-white/95 backdrop-blur-md p-6 lg:p-7 rounded-3xl border border-[#BFDBFE] shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-100/80 pb-3.5">
              <div>
                <h2 className="text-base font-black text-[#0F172A] flex items-center gap-2.5">
                  <FileText className="w-5 h-5 text-blue-600" />
                  Resume Keywords vs Target Role Requirements
                </h2>
                <p className="text-xs font-medium text-slate-500 mt-0.5">Comparing your active ATS resume against recruiter filters</p>
              </div>
              <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200/90 shadow-2xs">
                {(engineData?.resumeScore || student?.resumeScore) ? `Current Resume ATS Score: ${engineData?.resumeScore || student?.resumeScore}%` : 'Resume Not Available'}
              </span>
            </div>

            {resumeSkillsList.length > 0 && (
              <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4">
                {(() => {
                  const matched = resumeSkillsList.filter((s: any) => s?.inResume).length;
                  const pct = Math.round((matched / resumeSkillsList.length) * 100);
                  return (
                    <>
                      <div className="flex items-center justify-between text-xs font-bold text-slate-800 mb-2">
                        <span>{matched} of {resumeSkillsList.length} role keywords found in your resume</span>
                        <span className="text-blue-700 font-black">{pct}% match</span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white border border-blue-100">
                        <div className="h-full rounded-full bg-gradient-to-r from-blue-600 to-emerald-500 transition-all duration-500" style={{ width: `${pct}%` }} />
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            {!engineData?.hasAnalysis && !student?.resumeScore ? (
              <div className="p-8 text-center bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-3">
                <p className="text-xs text-slate-600 font-bold">
                  Resume not available yet. Build or upload your resume to unlock ATS keyword matching.
                </p>
                <button
                  type="button"
                  onClick={() => setCurrentView('resume')}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800"
                >
                  Open ATS Resume Builder <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {resumeSkillsList.map((sk: any, idx: number) => (
                  <div key={sk?.name || idx} className={`p-4 rounded-2xl border flex items-center justify-between transition-all ${
                    sk?.inResume ? 'border-emerald-200/80 bg-emerald-50/35' : 'border-blue-100/80 bg-blue-50/30 hover:border-blue-300'
                  }`}>
                    <span className="text-xs font-black text-[#0F172A]">{sk?.name}</span>
                    <span className={`text-[10px] font-black px-2.5 py-1 rounded-full border ${
                      sk?.inResume
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}>
                      {sk?.status || 'Missing'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white/95 backdrop-blur-md p-6 lg:p-7 rounded-3xl border border-[#BFDBFE] shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 flex flex-col justify-between space-y-4">
            <div className="space-y-3">
              <h3 className="text-base font-black text-[#0F172A]">Resume Optimization Tip</h3>
              <p className="text-xs font-medium text-slate-600 leading-relaxed">
                Highlight relevant projects, verified skills, and completed courses so your resume reflects concrete evidence matching your target role.
              </p>
              <button
                type="button"
                onClick={() => setCurrentView('resume')}
                className="inline-flex items-center gap-1.5 text-xs font-black text-blue-700 hover:underline"
              >
                Open ATS Resume Builder <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => (engineData?.nextBestAction?.focusSkill || prioritySkill) && handleStartLearning(engineData?.nextBestAction?.focusSkill || prioritySkill || '')}
              disabled={!engineData?.nextBestAction?.focusSkill && !prioritySkill}
              className="w-full py-3.5 bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white rounded-2xl font-black text-xs flex items-center justify-center gap-2 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <BookOpen className="w-4 h-4 text-cyan-300" />
              <span>{(engineData?.nextBestAction?.focusSkill || prioritySkill) ? `Start Learning ${engineData?.nextBestAction?.focusSkill || prioritySkill}` : 'No learning action available'}</span>
            </button>
          </div>
        </motion.div>
      )}

      </div>
    </SkillGapErrorBoundary>
  );
};
