import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Sparkles, 
  FileText, 
  Bot, 
  Map, 
  TrendingUp, 
  Award, 
  Send, 
  Mic, 
  ArrowRight, 
  Clock, 
  BookOpen, 
  ChevronRight,
  Zap,
  Flame,
  Target,
  Trophy,
  Star,
  Compass,
  AlertCircle,
  Handshake
} from 'lucide-react';
import { GlassCard } from '../components/ui/GlassCard';
import { AnimatedCounter } from '../components/ui/AnimatedCounter';
import { getSavedRoadmap, fetchSkillGapEngineData, sendAssistantQuery } from '../services/api';
import { calculateUnifiedStudentMetrics } from '../utils/studentMetrics';

export const HomePage: React.FC = () => {
  const { user, student, setCurrentView } = useAuth();
  const [aiQuery, setAiQuery] = useState('');
  const [savedRoadmap, setSavedRoadmap] = useState<any>(null);
  const [hasRoadmap, setHasRoadmap] = useState(false);
  const [skillGapData, setSkillGapData] = useState<any>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const metrics = calculateUnifiedStudentMetrics(user, student);

  // Dynamic time-based greeting
  const currentHour = new Date().getHours();
  const greetingText =
    currentHour < 12 ? 'Good Morning' : currentHour < 17 ? 'Good Afternoon' : 'Good Evening';

  // Fetch student's real saved roadmap & skill gap data
  useEffect(() => {
    let isMounted = true;
    const loadHomeData = async () => {
      if (!student?.targetCareer) return;
      try {
        const rmRes = await getSavedRoadmap(student.targetCareer);
        if (isMounted && rmRes && rmRes.success && rmRes.hasRoadmap && Array.isArray(rmRes.stages)) {
          setSavedRoadmap(rmRes);
          setHasRoadmap(true);
        } else {
          // Check local storage fallback
          const localSaved = localStorage.getItem(`pathfinder_roadmap_stages_${student.targetCareer}`);
          if (localSaved && isMounted) {
            const parsed = JSON.parse(localSaved);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setSavedRoadmap({ stages: parsed, targetRole: student.targetCareer });
              setHasRoadmap(true);
            }
          }
        }

        const sgRes = await fetchSkillGapEngineData(student.targetCareer);
        if (isMounted && sgRes && !sgRes.error) {
          setSkillGapData(sgRes);
        }
      } catch (err) {
        console.warn('Error loading home data:', err);
      }
    };

    loadHomeData();
    return () => { isMounted = false; };
  }, [student?.targetCareer]);

  // AI Assistant Messages
  const [aiMessages, setAiMessages] = useState<Array<{ sender: 'user' | 'ai'; text: string }>>([]);

  useEffect(() => {
    setAiMessages([
      {
        sender: 'ai',
        text: `Hello ${metrics.userName}! I am SkillBridge AI. ${
          metrics.targetCareer !== 'Target role not set'
            ? `Based on your target role (${metrics.targetCareer}), complete your next learning action to boost your recruiter priority index.`
            : 'Set your target career role to receive personalized AI learning recommendations.'
        }`,
      },
    ]);
  }, [metrics.userName, metrics.targetCareer]);

  // Calculate Roadmap Progress
  let totalSubtopics = 0;
  let completedSubtopics = 0;
  let completedStagesCount = 0;
  let activeStageTitle = 'Foundations';

  if (hasRoadmap && savedRoadmap?.stages && Array.isArray(savedRoadmap.stages)) {
    savedRoadmap.stages.forEach((stg: any) => {
      if (stg.status === 'Completed') completedStagesCount++;
      if (stg.status === 'Current') activeStageTitle = stg.title;
      if (Array.isArray(stg.subtopics)) {
        stg.subtopics.forEach((st: any) => {
          totalSubtopics++;
          if (st.completed) completedSubtopics++;
        });
      }
    });
  }

  const roadmapProgressPercent = totalSubtopics > 0 ? Math.round((completedSubtopics / totalSubtopics) * 100) : 0;

  // Real Data Metrics List (Displays N/A / Empty state if no data available)
  const statsList = [
    {
      title: 'Resume Score',
      displayVal: metrics.resumeScore !== null ? `${metrics.resumeScore}` : 'N/A',
      numVal: metrics.resumeScore || 0,
      suffix: metrics.resumeScore !== null ? '/100' : '',
      icon: FileText,
      subText: metrics.resumeScore !== null ? 'ATS Verified' : 'No Resume Uploaded',
      color: 'text-blue-600'
    },
    {
      title: 'Skills Completed',
      displayVal: `${metrics.skillsCompletedCount}`,
      numVal: metrics.skillsCompletedCount,
      suffix: `/${metrics.totalTargetSkills}`,
      icon: Award,
      subText: 'Verified Skills',
      color: 'text-cyan-600'
    },
    {
      title: 'Interview Readiness',
      displayVal: metrics.interviewScore !== null ? `${metrics.interviewScore}` : 'N/A',
      numVal: metrics.interviewScore || 0,
      suffix: metrics.interviewScore !== null ? '%' : '',
      icon: Bot,
      subText: metrics.interviewScore !== null ? 'AI Evaluated' : 'No Interview Data',
      color: 'text-indigo-600'
    },
    {
      title: 'Employability Match',
      displayVal: metrics.employabilityScore !== null ? `${metrics.employabilityScore}` : 'N/A',
      numVal: metrics.employabilityScore || 0,
      suffix: metrics.employabilityScore !== null ? '%' : '',
      icon: TrendingUp,
      subText: metrics.employabilityScore !== null ? 'Role Match' : 'Pending Evaluation',
      color: 'text-emerald-600'
    },
  ];

  // Achievements Badges
  const achievements = [
    {
      id: 'ach-1',
      title: 'Resume Pioneer',
      desc: 'Achieved 80+ ATS Score',
      icon: Star,
      unlocked: (metrics.resumeScore || 0) >= 80,
      badgeColor: (metrics.resumeScore || 0) >= 80 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-400 border-slate-200'
    },
    {
      id: 'ach-2',
      title: 'Streak Specialist',
      desc: `${metrics.streakDays}-Day Learning Streak`,
      icon: Flame,
      unlocked: metrics.streakDays >= 7,
      badgeColor: metrics.streakDays >= 7 ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-slate-100 text-slate-400 border-slate-200'
    },
    {
      id: 'ach-3',
      title: 'Roadmap Explorer',
      desc: `Mastering ${metrics.targetCareer}`,
      icon: Map,
      unlocked: hasRoadmap,
      badgeColor: hasRoadmap ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-100 text-slate-400 border-slate-200'
    },
    {
      id: 'ach-4',
      title: 'Interview Ready',
      desc: '75%+ Mock Interview Score',
      icon: Trophy,
      unlocked: (metrics.interviewScore || 0) >= 75,
      badgeColor: (metrics.interviewScore || 0) >= 75 ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-400 border-slate-200'
    },
  ];

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  // Derive Synced Learning Modules dynamically from User's active Roadmap
  const coursesList = (hasRoadmap && savedRoadmap?.stages && Array.isArray(savedRoadmap.stages))
    ? savedRoadmap.stages.map((stg: any, idx: number) => {
        let progress = 0;
        if (stg.status === 'Completed') progress = 100;
        else if (stg.status === 'Current') {
          const total = Array.isArray(stg.subtopics) ? stg.subtopics.length : 0;
          const done = Array.isArray(stg.subtopics) ? stg.subtopics.filter((s: any) => s.completed).length : 0;
          progress = total > 0 ? Math.round((done / total) * 100) : 25;
        }
        return {
          id: stg.id || `stage-${idx}`,
          title: stg.title || `Stage ${idx + 1}`,
          progress,
          duration: stg.duration || '1-2 weeks',
          difficulty: idx === 0 ? 'Foundations' : idx < 3 ? 'Intermediate' : 'Advanced'
        };
      })
    : [];

  const actionCards = [
    {
      id: 'skillgap',
      title: 'Skill Gap Heatmap',
      desc: 'Compare your skills directly against top recruiter job postings in real time.',
      icon: Target,
      view: 'skillgap',
    },
    {
      id: 'roadmap',
      title: 'Interactive Roadmap',
      desc: 'View your step-by-step career path, toggle stage progress, and unlock milestones.',
      icon: Map,
      view: 'roadmap',
    },
    {
      id: 'learn',
      title: 'Learning Modules',
      desc: 'Access handpicked courses, system design primer, DSA, and Git & GitHub labs.',
      icon: BookOpen,
      view: 'learn',
    },
    {
      id: 'mentor-connect',
      title: 'Mentor Connect',
      desc: 'Find an experienced mentor, share your goals, and get guidance tailored to your next step.',
      icon: Handshake,
      view: 'mentor-connect',
    },
  ];

  const handleSendAiQuery = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!aiQuery.trim() || isAiLoading) return;

    const query = aiQuery.trim();
    const currentHistory = aiMessages;
    setAiMessages((prev) => [...prev, { sender: 'user', text: query }]);
    setAiQuery('');
    setIsAiLoading(true);

    // Show loading indicator inside existing chat messages
    setAiMessages((prev) => [...prev, { sender: 'ai', text: 'SkillBridge AI is thinking...' }]);

    try {
      const res = await sendAssistantQuery(query, currentHistory, {
        targetCareer: metrics.targetCareer,
        name: metrics.userName,
        employabilityScore: metrics.employabilityScore
      });

      if (res && (res.answer || res.text) && res.success !== false) {
        const answer = res.answer || res.text || '';
        setAiMessages((prev) => [
          ...prev.slice(0, -1),
          { sender: 'ai', text: answer }
        ]);
      } else {
        const errorMsg = res?.error || 'SkillBridge AI is temporarily unavailable. Please try again.';
        setAiMessages((prev) => [
          ...prev.slice(0, -1),
          { sender: 'ai', text: errorMsg }
        ]);
      }
    } catch (err) {
      setAiMessages((prev) => [
        ...prev.slice(0, -1),
        { sender: 'ai', text: 'SkillBridge AI is temporarily unavailable. Please try again.' }
      ]);
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#F7F9FC] text-[#0c1e3d] p-4 sm:p-6 lg:p-8 font-sans overflow-x-hidden space-y-8">
      
      {/* 1. PERSONALIZED HERO GREETING CARD — PREMIUM BLUE GLASSMORPHISM */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0c1e3d] via-[#172554] via-blue-900 to-[#0e3a6a] border border-blue-500/20 p-6 sm:p-8 md:p-9 shadow-[0_20px_50px_rgba(15,23,42,0.22)] text-white backdrop-blur-xl">
        {/* Ambient Glow & Radial Light Effects */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none opacity-40" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-400/10 border border-cyan-400/30 text-cyan-300 text-xs font-extrabold tracking-wide backdrop-blur-md shadow-xs">
              <Sparkles className="w-3.5 h-3.5 text-cyan-300 animate-pulse" />
              <span>PERSONALIZED HOME HUB</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight drop-shadow-sm">
              {greetingText}, {metrics.userName}! 👋
            </h1>

            <p className="text-blue-100/90 text-sm sm:text-base font-medium flex flex-wrap items-center gap-2">
              <span>Role Target:</span>
              <strong className="text-cyan-300 font-extrabold bg-cyan-500/10 px-2.5 py-0.5 rounded-lg border border-cyan-400/20 shadow-2xs">
                {metrics.targetCareer}
              </strong>
              <span className="text-blue-300/60">•</span>
              <span>Employability Index:</span>
              <strong className="text-emerald-300 font-extrabold bg-emerald-500/10 px-2.5 py-0.5 rounded-lg border border-emerald-400/20 shadow-2xs">
                {metrics.employabilityScore !== null ? `${metrics.employabilityScore}%` : 'N/A'}
              </strong>
            </p>
          </div>

          <button
            onClick={() => setCurrentView('dashboard')}
            className="group relative px-7 py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-extrabold text-sm shadow-[0_10px_25px_rgba(37,99,235,0.4)] hover:shadow-[0_15px_30px_rgba(6,182,212,0.5)] border border-cyan-300/30 flex items-center justify-center gap-2.5 hover:-translate-y-0.5 transition-all duration-300 cursor-pointer shrink-0"
          >
            <span>Open Full Dashboard</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform duration-300" />
          </button>
        </div>
      </div>

      {/* 2. DYNAMIC STREAK & ROADMAP PROGRESS BANNER */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Dynamic Learning Streak Card */}
        <div className="bg-white/90 backdrop-blur-md p-6 rounded-3xl border border-blue-100/80 shadow-[0_10px_30px_rgba(37,99,235,0.04)] hover:shadow-[0_15px_35px_rgba(37,99,235,0.08)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Learning Streak</span>
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20 shadow-xs">
              <Flame className="w-5 h-5 fill-amber-500 animate-pulse drop-shadow-[0_0_8px_rgba(245,158,11,0.5)]" />
            </div>
          </div>
          <div>
            <div className="text-4xl font-black font-display text-[#0c1e3d] flex items-baseline gap-2">
              <span>{metrics.streakDays} Days</span>
              <span className="text-xs font-extrabold text-emerald-600 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200/60">
                {metrics.streakDays > 0 ? 'Active Streak 🔥' : 'No Activity Yet'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">Keep learning daily to maintain recruiter priority placement boost!</p>
          </div>
          <div className="flex gap-1.5 mt-4 pt-3 border-t border-slate-100">
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, i) => (
              <div
                key={i}
                className={`flex-1 py-1.5 rounded-xl text-center text-xs font-extrabold transition-all duration-300 ${
                  i < (metrics.streakDays % 7 || (metrics.streakDays > 0 ? 7 : 0))
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-500/20 ring-2 ring-blue-100'
                    : 'bg-slate-100/80 text-slate-400 border border-slate-200/40'
                }`}
              >
                {day}
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Active Career Roadmap Card */}
        <div className="lg:col-span-2 bg-white/90 backdrop-blur-md p-6 rounded-3xl border border-blue-100/80 shadow-[0_10px_30px_rgba(37,99,235,0.04)] hover:shadow-[0_15px_35px_rgba(37,99,235,0.08)] transition-all duration-300 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wider text-blue-600">Active Career Roadmap</span>
              <h3 className="text-lg font-extrabold text-[#0c1e3d] mt-0.5">{metrics.targetCareer} Track</h3>
            </div>
            <button
              onClick={() => setCurrentView('roadmap')}
              className="group px-4 py-2 rounded-xl bg-blue-50/80 hover:bg-blue-100/80 text-blue-700 font-bold text-xs border border-blue-200/80 hover:border-blue-300 hover:shadow-xs transition-all duration-200 cursor-pointer flex items-center gap-1.5"
            >
              <span>{hasRoadmap ? 'View Roadmap' : 'Generate Roadmap'}</span>
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform duration-200" />
            </button>
          </div>

          {hasRoadmap ? (
            <div className="space-y-3 my-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Active: {activeStageTitle}</span>
                <span className="text-blue-600 font-extrabold bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">{roadmapProgressPercent}% Overall Progress</span>
              </div>
              <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden p-0.5 border border-slate-200/50">
                <div
                  className="bg-gradient-to-r from-[#172554] via-blue-600 to-cyan-400 h-full rounded-full transition-all duration-700 shadow-xs"
                  style={{ width: `${roadmapProgressPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                <span>Completed: {completedStagesCount} / {savedRoadmap?.stages?.length || 0} Stages</span>
                <span>Est. Completion: 6 Weeks</span>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100/80 flex items-center justify-between my-2">
              <div className="flex items-center gap-3">
                <AlertCircle className="w-5 h-5 text-blue-600 shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-[#0c1e3d]">No Active Adaptive Roadmap Generated</h4>
                  <p className="text-[11px] text-slate-500">Generate your personalized AI curriculum for {metrics.targetCareer}.</p>
                </div>
              </div>
              <button
                onClick={() => setCurrentView('roadmap')}
                className="px-4 py-1.5 bg-[#0c1e3d] hover:bg-blue-900 text-white font-bold text-xs rounded-xl transition-all cursor-pointer shadow-xs"
              >
                Generate Path
              </button>
            </div>
          )}
        </div>

      </div>

      {/* 3. LIVE EMPLOYABILITY METRICS GRID */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-600 animate-pulse" />
            <span>Live Employability Metrics</span>
          </h2>
          <span className="text-[10px] font-extrabold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
            Real-Time Sync
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {statsList.map((stat, idx) => {
            const Icon = stat.icon;

            const themeStyles = [
              {
                iconContainer: 'bg-gradient-to-br from-blue-500 via-blue-600 to-blue-700 text-white shadow-[0_8px_20px_rgba(37,99,235,0.3)] border-blue-400/40',
                outerGlow: 'bg-blue-500/10',
                accentPill: 'bg-blue-50 text-blue-700 border-blue-200/80',
                prefixIcon: '✓ '
              },
              {
                iconContainer: 'bg-gradient-to-br from-cyan-500 via-teal-500 to-cyan-600 text-white shadow-[0_8px_20px_rgba(6,182,212,0.3)] border-cyan-400/40',
                outerGlow: 'bg-cyan-500/10',
                accentPill: 'bg-cyan-50 text-cyan-700 border-cyan-200/80',
                prefixIcon: '✓ '
              },
              {
                iconContainer: 'bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 text-white shadow-[0_8px_20px_rgba(99,102,241,0.3)] border-indigo-400/40',
                outerGlow: 'bg-indigo-500/10',
                accentPill: 'bg-indigo-50 text-indigo-700 border-indigo-200/80',
                prefixIcon: '⚡ '
              },
              {
                iconContainer: 'bg-gradient-to-br from-emerald-500 via-teal-600 to-emerald-700 text-white shadow-[0_8px_20px_rgba(16,185,129,0.3)] border-emerald-400/40',
                outerGlow: 'bg-emerald-500/10',
                accentPill: 'bg-emerald-50 text-emerald-700 border-emerald-200/80',
                prefixIcon: '↗ '
              }
            ];

            const currentTheme = themeStyles[idx % themeStyles.length];

            return (
              <div
                key={idx}
                className="group relative bg-white/95 backdrop-blur-md p-6 rounded-3xl border border-blue-100/90 shadow-[0_10px_30px_rgba(37,99,235,0.04)] hover:shadow-[0_20px_45px_rgba(37,99,235,0.12)] hover:border-cyan-300/80 hover:-translate-y-1.5 transition-all duration-300 overflow-hidden flex flex-col justify-between"
              >
                {/* Subtle Abstract Wave / Analytics Lines Overlay */}
                <div className="absolute right-0 bottom-0 opacity-[0.07] pointer-events-none group-hover:opacity-15 transition-opacity duration-300">
                  <svg width="120" height="80" viewBox="0 0 120 80" fill="none">
                    <path d="M0 60 Q 30 20 60 40 T 120 10 L 120 80 L 0 80 Z" fill="url(#waveGrad)" />
                    <defs>
                      <linearGradient id="waveGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2563eb" />
                        <stop offset="100%" stopColor="#06b6d4" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                  </svg>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">{stat.title}</span>
                    
                    {/* Layered Circular Glass 3D Icon Container */}
                    <div className="relative">
                      <div className={`absolute -inset-1 rounded-2xl blur-md pointer-events-none opacity-60 group-hover:opacity-100 transition-opacity ${currentTheme.outerGlow}`} />
                      <div className={`relative w-11 h-11 rounded-2xl flex items-center justify-center border transition-transform duration-300 group-hover:scale-105 ${currentTheme.iconContainer}`}>
                        <Icon className="w-5 h-5 drop-shadow-xs" />
                      </div>
                    </div>
                  </div>

                  {/* Focal Point Number Display */}
                  <div className="my-2">
                    <div className="text-3xl font-black font-display text-[#0F172A] tracking-tight group-hover:text-blue-600 transition-colors duration-200">
                      {typeof stat.displayVal === 'string' && stat.displayVal.includes('N/A') ? (
                        <span className="text-slate-400 text-lg font-bold">{stat.displayVal}</span>
                      ) : (
                        <AnimatedCounter value={stat.numVal} suffix={stat.suffix} />
                      )}
                    </div>
                  </div>
                </div>

                {/* Secondary Status Label Pill */}
                <div className="pt-3 border-t border-slate-100/80 flex items-center justify-between">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider border shadow-2xs ${currentTheme.accentPill}`}>
                    {currentTheme.prefixIcon}{stat.subText}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. DYNAMIC ACHIEVEMENTS & BADGES SHOWCASE */}
      <div className="relative bg-white/95 backdrop-blur-md p-7 sm:p-8 rounded-3xl border border-blue-200/80 shadow-[0_15px_40px_rgba(37,99,235,0.06)] space-y-6 overflow-hidden">
        {/* Ambient Decorative Background Glows */}
        <div className="absolute -right-20 -top-20 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-20 -bottom-20 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center shadow-lg shadow-amber-500/25 border border-amber-300/40">
              <Trophy className="w-5 h-5 fill-white" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#0F172A] tracking-tight">Dynamic Achievements & Badges</h2>
              <p className="text-xs text-slate-500 font-medium">Earn 3D metallic career milestone badges as you progress</p>
            </div>
          </div>
          <span className="self-start sm:self-auto text-xs font-black text-blue-700 bg-blue-50 px-3.5 py-1.5 rounded-full border border-blue-200/80 shadow-2xs">
            🏆 {unlockedCount} of {achievements.length} Unlocked
          </span>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {achievements.map((ach, idx) => {
            const Icon = ach.icon;

            const badgeSpecs = [
              {
                unlockedBg: 'bg-gradient-to-br from-amber-500 via-amber-600 to-orange-600 text-white border-amber-300/60 shadow-amber-500/30',
                unlockedCard: 'bg-gradient-to-br from-amber-50/90 via-orange-50/40 to-white border-amber-300/70 shadow-amber-500/10',
                accentPill: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
              },
              {
                unlockedBg: 'bg-gradient-to-br from-rose-500 via-rose-600 to-red-600 text-white border-rose-300/60 shadow-rose-500/30',
                unlockedCard: 'bg-gradient-to-br from-rose-50/90 via-red-50/40 to-white border-rose-300/70 shadow-rose-500/10',
                accentPill: 'bg-gradient-to-r from-rose-500 to-red-500 text-white'
              },
              {
                unlockedBg: 'bg-gradient-to-br from-blue-600 via-blue-700 to-cyan-500 text-white border-cyan-300/60 shadow-blue-500/35 ring-4 ring-blue-100/80',
                unlockedCard: 'bg-gradient-to-br from-blue-50/90 via-cyan-50/50 to-white border-blue-300/80 shadow-md shadow-blue-500/15 ring-2 ring-blue-100/60',
                accentPill: 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white'
              },
              {
                unlockedBg: 'bg-gradient-to-br from-emerald-500 via-emerald-600 to-teal-600 text-white border-emerald-300/60 shadow-emerald-500/30',
                unlockedCard: 'bg-gradient-to-br from-emerald-50/90 via-teal-50/40 to-white border-emerald-300/70 shadow-emerald-500/10',
                accentPill: 'bg-gradient-to-r from-emerald-500 to-teal-500 text-white'
              }
            ];

            const currentSpec = badgeSpecs[idx % badgeSpecs.length];

            return (
              <div
                key={ach.id}
                className={`group relative p-5 rounded-3xl border transition-all duration-300 flex flex-col justify-between overflow-hidden ${
                  ach.unlocked
                    ? `${currentSpec.unlockedCard} hover:-translate-y-1.5 hover:shadow-xl`
                    : 'bg-slate-50/80 border-slate-200/60 opacity-80 hover:opacity-100 hover:border-slate-300 hover:-translate-y-1'
                }`}
              >
                {ach.unlocked && (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
                )}

                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <div
                      className={`relative w-13 h-13 rounded-2xl border shadow-md flex items-center justify-center shrink-0 transition-all duration-300 group-hover:scale-110 ${
                        ach.unlocked
                          ? currentSpec.unlockedBg
                          : 'bg-slate-200/90 text-slate-400 border-slate-300/60 shadow-xs'
                      }`}
                    >
                      <Icon className={`w-6 h-6 ${ach.unlocked ? 'drop-shadow-md' : ''}`} />
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider shadow-xs ${
                        ach.unlocked
                          ? `${currentSpec.accentPill} text-white`
                          : 'bg-slate-200/80 text-slate-500 border border-slate-300/40'
                      }`}
                    >
                      {ach.unlocked ? 'UNLOCKED ✓' : 'IN PROGRESS'}
                    </span>
                  </div>

                  <h4 className="text-sm font-black text-[#0F172A] tracking-tight group-hover:text-blue-600 transition-colors">{ach.title}</h4>
                  <p className="text-xs text-slate-500 mt-1 leading-snug font-medium">{ach.desc}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/40">
                  <div className="w-full bg-slate-200/60 h-1.5 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        ach.unlocked
                          ? 'bg-gradient-to-r from-[#172554] via-blue-600 to-cyan-400'
                          : 'bg-slate-300'
                      }`}
                      style={{ width: ach.unlocked ? '100%' : '35%' }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. SYNCED LEARNING MODULES */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-blue-600" />
            <span>Synced Learning Modules</span>
          </h2>
          <button onClick={() => setCurrentView('learn')} className="text-xs text-blue-600 font-extrabold hover:underline cursor-pointer flex items-center gap-1">
            <span>View All Courses</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {coursesList.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {coursesList.map((course: any) => (
              <GlassCard
                key={course.id}
                hoverEffect={true}
                className="p-5 border-blue-100/80 bg-white/90 backdrop-blur-md shadow-2xs hover:shadow-md hover:-translate-y-1 hover:border-blue-300/80 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/60">
                      {course.difficulty}
                    </span>
                    <span className="text-xs text-slate-400 font-semibold flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" /> {course.duration}
                    </span>
                  </div>

                  <h3 className="font-display font-extrabold text-sm text-[#0c1e3d] mb-3 group-hover:text-blue-600 transition-colors">{course.title}</h3>

                  <div className="space-y-1.5 mb-4">
                    <div className="flex items-center justify-between text-xs text-slate-500 font-semibold">
                      <span>Progress</span>
                      <span className="font-mono font-bold text-blue-600">{course.progress}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden p-0.5 border border-slate-200/40">
                      <div
                        className="h-full bg-gradient-to-r from-blue-600 to-cyan-500 rounded-full transition-all duration-500"
                        style={{ width: `${course.progress}%` }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setCurrentView('learn')}
                  className="w-full py-2.5 bg-blue-50/80 hover:bg-blue-100/80 text-[#0c1e3d] rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 border border-blue-200/80 transition-all duration-200 cursor-pointer shadow-2xs"
                >
                  <span>Continue</span>
                  <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-1.5 transition-transform duration-200" />
                </button>
              </GlassCard>
            ))}
          </div>
        ) : (
          <div className="p-6 bg-white/90 backdrop-blur-md rounded-3xl border border-blue-100/80 text-center text-xs text-slate-400 font-bold shadow-2xs">
            No enrolled learning modules yet. Generate your adaptive roadmap or start a course in Learn Module.
          </div>
        )}
      </div>

      {/* 6. PERSONALIZED AI RECOMMENDATION CARD & ASSISTANT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Tailored AI Card */}
        <div className="bg-gradient-to-br from-[#0c1e3d] via-[#172554] to-blue-900 text-white p-6 rounded-3xl shadow-lg border border-blue-400/20 flex flex-col justify-between relative overflow-hidden backdrop-blur-md">
          <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 text-cyan-300 text-xs font-extrabold uppercase tracking-wider mb-2">
              <Compass className="w-4 h-4 text-cyan-300 animate-pulse" />
              Personalized AI Career Insight
            </div>
            <h3 className="text-lg font-extrabold mb-2">Target Recommendation for {metrics.targetCareer}</h3>
            <p className="text-xs text-blue-100/90 leading-relaxed mb-4">
              {skillGapData?.nextBestAction ? (
                <>Next focus: <strong>{skillGapData.nextBestAction.focusSkill}</strong>. {skillGapData.nextBestAction.miniProject ? `Project: ${skillGapData.nextBestAction.miniProject}.` : ''}</>
              ) : metrics.targetCareer !== 'Target role not set' ? (
                `Your current employability index is ${metrics.employabilityScore !== null ? `${metrics.employabilityScore}%` : 'pending evaluation'}. Complete roadmap stages for ${metrics.targetCareer} to increase recruiter priority.`
              ) : (
                'Set your target career role to receive personalized AI recommendations.'
              )}
            </p>
          </div>

          <button
            onClick={() => setCurrentView('skillgap')}
            className="relative z-10 w-full py-3 bg-gradient-to-r from-cyan-400 to-cyan-500 hover:from-cyan-300 hover:to-cyan-400 text-[#0c1e3d] font-black text-xs rounded-2xl transition-all duration-300 shadow-md flex items-center justify-center gap-2 cursor-pointer hover:-translate-y-0.5"
          >
            <span>Analyze Skill Gaps Now</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* AI Career Assistant Chat Widget */}
        <div className="lg:col-span-2">
          <GlassCard hoverEffect={false} className="p-6 border-blue-100/80 bg-white/90 backdrop-blur-md shadow-2xs h-full flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2.5 rounded-2xl bg-blue-500/10 text-blue-600 border border-blue-200/80 shadow-2xs">
                  <Bot className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <h3 className="font-display font-extrabold text-base text-[#0c1e3d]">Ask SkillBridge AI Assistant</h3>
                  <p className="text-xs text-slate-500">Instant AI guidance for DSA, System Design, Resumes, and Interviews</p>
                </div>
              </div>

              {/* Chat Output */}
              <div className="mb-4 space-y-2.5 max-h-36 overflow-y-auto pr-2">
                {aiMessages.map((msg, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-2xl text-xs leading-relaxed max-w-xl ${
                      msg.sender === 'user'
                        ? 'ml-auto bg-gradient-to-r from-[#0c1e3d] to-blue-900 text-white font-medium shadow-xs'
                        : 'bg-blue-50/80 text-[#0c1e3d] border border-blue-100/80 font-medium'
                    }`}
                  >
                    {msg.text}
                  </div>
                ))}
              </div>
            </div>

            {/* Input Box */}
            <form onSubmit={handleSendAiQuery} className="relative flex items-center gap-2">
              <input
                type="text"
                value={aiQuery}
                onChange={(e) => setAiQuery(e.target.value)}
                placeholder="Ask about your roadmap, coding problems, or interviews..."
                className="w-full pl-4 pr-24 py-3 bg-slate-50/80 border border-blue-200/80 rounded-2xl text-xs text-[#0c1e3d] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-200"
              />

              <div className="absolute right-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => alert("Voice assistant mode active. Speak now...")}
                  className="p-1.5 rounded-xl bg-blue-50/80 hover:bg-blue-100 text-blue-600 border border-blue-200/80 transition-all duration-200 cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5 animate-pulse" />
                </button>
                <button
                  type="submit"
                  className="p-1.5 rounded-xl bg-[#0c1e3d] hover:bg-blue-900 text-white font-bold transition-all duration-200 shadow-xs cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </form>
          </GlassCard>
        </div>

      </div>

      {/* 7. CORE EMPLOYABILITY MODULES - PREMIUM UI/UX SHOWCASE */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xs font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
            <Zap className="w-4 h-4 text-blue-600 animate-pulse" />
            <span>Core Employability Modules</span>
          </h2>
          <span className="text-[10px] font-black text-cyan-700 bg-cyan-50 px-2.5 py-0.5 rounded-full border border-cyan-200/80 shadow-2xs">
            Interactive Suite
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {actionCards.map((card, idx) => {
            const Icon = card.icon;

            const moduleStyles = [
              {
                cardBg: 'bg-gradient-to-br from-blue-50/70 via-cyan-50/20 to-white/95 border-blue-200/80 hover:border-cyan-300/90 shadow-[0_10px_35px_rgba(37,99,235,0.05)] hover:shadow-[0_22px_50px_rgba(6,182,212,0.15)]',
                iconPod: 'bg-gradient-to-br from-blue-600 via-blue-700 to-cyan-500 text-white shadow-md shadow-blue-500/30 border-cyan-300/40',
                iconDimension: 'feature-icon-pod--blue',
                outerGlow: 'bg-cyan-500/15',
                linkText: 'text-cyan-700 group-hover:text-blue-700',
                arrowHover: 'text-cyan-600 group-hover:translate-x-1.5',
                decorativeBg: (
                  <svg className="absolute right-0 bottom-0 opacity-15 pointer-events-none group-hover:opacity-25 transition-opacity duration-300" width="140" height="90" viewBox="0 0 140 90" fill="none">
                    <rect x="10" y="20" width="16" height="16" rx="4" fill="#2563eb" fillOpacity="0.4" />
                    <rect x="32" y="20" width="16" height="16" rx="4" fill="#06b6d4" fillOpacity="0.7" />
                    <rect x="54" y="20" width="16" height="16" rx="4" fill="#2563eb" fillOpacity="0.3" />
                    <rect x="76" y="20" width="16" height="16" rx="4" fill="#06b6d4" fillOpacity="0.9" />
                    <rect x="10" y="42" width="16" height="16" rx="4" fill="#06b6d4" fillOpacity="0.8" />
                    <rect x="32" y="42" width="16" height="16" rx="4" fill="#2563eb" fillOpacity="0.5" />
                    <rect x="54" y="42" width="16" height="16" rx="4" fill="#06b6d4" fillOpacity="1" />
                    <rect x="76" y="42" width="16" height="16" rx="4" fill="#2563eb" fillOpacity="0.4" />
                  </svg>
                )
              },
              {
                cardBg: 'bg-gradient-to-br from-violet-50/70 via-indigo-50/25 to-white/95 border-violet-200/80 hover:border-fuchsia-300/90 shadow-[0_10px_35px_rgba(139,92,246,0.06)] hover:shadow-[0_22px_50px_rgba(168,85,247,0.16)]',
                iconPod: 'bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-500 text-white shadow-md shadow-violet-500/30 border-fuchsia-300/50',
                iconDimension: 'feature-icon-pod--violet',
                outerGlow: 'bg-violet-500/15',
                linkText: 'text-violet-700 group-hover:text-fuchsia-700',
                arrowHover: 'text-violet-600 group-hover:translate-x-1.5',
                decorativeBg: (
                  <svg className="absolute right-0 bottom-0 opacity-20 pointer-events-none group-hover:opacity-35 transition-opacity duration-300" width="150" height="90" viewBox="0 0 150 90" fill="none">
                    <path d="M10 65 Q 45 25 80 50 T 145 20" stroke="#6366f1" strokeWidth="2.5" strokeDasharray="4 4" />
                    <circle cx="20" cy="58" r="5" fill="#2563eb" />
                    <circle cx="70" cy="45" r="5" fill="#6366f1" />
                    <circle cx="120" cy="30" r="5" fill="#06b6d4" />
                  </svg>
                )
              },
              {
                cardBg: 'bg-gradient-to-br from-teal-50/70 via-cyan-50/20 to-white/95 border-teal-200/80 hover:border-teal-300/90 shadow-[0_10px_35px_rgba(20,184,166,0.05)] hover:shadow-[0_22px_50px_rgba(20,184,166,0.15)]',
                iconPod: 'bg-gradient-to-br from-cyan-600 via-teal-500 to-emerald-600 text-white shadow-md shadow-teal-500/30 border-teal-300/40',
                iconDimension: 'feature-icon-pod--teal',
                outerGlow: 'bg-teal-500/15',
                linkText: 'text-teal-700 group-hover:text-cyan-700',
                arrowHover: 'text-teal-600 group-hover:translate-x-1.5',
                decorativeBg: (
                  <svg className="absolute right-0 bottom-0 opacity-15 pointer-events-none group-hover:opacity-25 transition-opacity duration-300" width="140" height="90" viewBox="0 0 140 90" fill="none">
                    <circle cx="30" cy="30" r="14" fill="#06b6d4" fillOpacity="0.2" stroke="#06b6d4" strokeWidth="1.5" />
                    <circle cx="75" cy="55" r="18" fill="#10b981" fillOpacity="0.2" stroke="#10b981" strokeWidth="1.5" />
                    <circle cx="115" cy="25" r="12" fill="#3b82f6" fillOpacity="0.2" stroke="#3b82f6" strokeWidth="1.5" />
                    <line x1="42" y1="36" x2="60" y2="46" stroke="#06b6d4" strokeWidth="1.5" strokeDasharray="2 2" />
                    <line x1="90" y1="46" x2="105" y2="32" stroke="#10b981" strokeWidth="1.5" strokeDasharray="2 2" />
                  </svg>
                )
              },
              {
                cardBg: 'bg-gradient-to-br from-rose-50/70 via-pink-50/25 to-white/95 border-rose-200/80 hover:border-pink-300/90 shadow-[0_10px_35px_rgba(225,29,72,0.05)] hover:shadow-[0_22px_50px_rgba(219,39,119,0.15)]',
                iconPod: 'bg-gradient-to-br from-rose-500 via-pink-600 to-violet-600 text-white shadow-md shadow-rose-500/30 border-pink-300/50',
                iconDimension: 'feature-icon-pod--rose',
                outerGlow: 'bg-rose-500/15',
                linkText: 'text-rose-700 group-hover:text-pink-700',
                arrowHover: 'text-rose-600 group-hover:translate-x-1.5',
                decorativeBg: (
                  <svg className="absolute right-0 bottom-0 opacity-20 pointer-events-none group-hover:opacity-30 transition-opacity duration-300" width="140" height="90" viewBox="0 0 140 90" fill="none">
                    <path d="M90 70c17-22 24-31 42-48" stroke="#e879a3" strokeWidth="3" strokeLinecap="round" strokeDasharray="3 6" />
                    <circle cx="90" cy="70" r="8" fill="#fda4af" />
                    <circle cx="112" cy="43" r="6" fill="#c084fc" />
                    <circle cx="132" cy="22" r="5" fill="#67e8f9" />
                  </svg>
                )
              }
            ];

            const currentStyle = moduleStyles[idx % moduleStyles.length];

            return (
              <div
                key={card.id}
                onClick={() => setCurrentView(card.view)}
                className={`group relative p-6 sm:p-7 rounded-3xl border cursor-pointer backdrop-blur-md transition-all duration-300 ease-out hover:-translate-y-1.5 active:scale-[0.99] flex flex-col justify-between overflow-hidden ${currentStyle.cardBg}`}
              >
                {/* Decorative Visual Background Layer */}
                {currentStyle.decorativeBg}

                {/* Top Glowing Ambient Aura */}
                <div className={`absolute -top-12 -right-12 w-32 h-32 rounded-full blur-2xl pointer-events-none transition-opacity duration-300 opacity-70 group-hover:opacity-100 ${currentStyle.outerGlow}`} />

                <div className="relative z-10">
                  {/* Premium Icon Container */}
                  <div className="relative mb-5 inline-block">
                    <div className={`feature-icon-pod ${currentStyle.iconDimension} relative w-13 h-13 rounded-2xl border flex items-center justify-center transition-transform duration-300 ${currentStyle.iconPod}`}>
                      <Icon className="w-6 h-6 drop-shadow-md" />
                    </div>
                  </div>

                  <h3 className="font-display font-black text-lg text-[#0F172A] mb-2 tracking-tight transition-colors duration-200">
                    {card.title}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium leading-relaxed mb-6">{card.desc}</p>
                </div>

                {/* Compact Interactive Action Link */}
                <div className="relative z-10 pt-4 border-t border-slate-200/50 flex items-center justify-between text-xs font-black">
                  <span className={`transition-colors duration-200 ${currentStyle.linkText}`}>
                    Launch Module
                  </span>
                  <div className={`flex items-center gap-1 transition-transform duration-200 ${currentStyle.arrowHover}`}>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
};

