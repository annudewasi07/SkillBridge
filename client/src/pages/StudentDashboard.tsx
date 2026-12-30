import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { EmployabilityGauge } from '../components/common/EmployabilityGauge';
import { calculateUnifiedStudentMetrics } from '../utils/studentMetrics';
import { getSavedRoadmap, getStudentDashboardData } from '../services/api';
import { 
  Sparkles, 
  Flame, 
  Clock, 
  BookOpen, 
  FileCheck2, 
  Bot, 
  Award, 
  Zap, 
  Code2, 
  Activity, 
  Globe, 
  Link as LinkIcon, 
  X,
  Trophy,
  Star,
  Map
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  XAxis, 
  YAxis, 
  Tooltip, 
  AreaChart, 
  Area, 
  PieChart, 
  Pie, 
  Cell,
  BarChart,
  Bar
} from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { ActivityHeatmap } from '../components/ui/activity-heatmap';
import { SkillRevisionAlerts } from '../components/dashboard/SkillRevisionAlerts';

export const StudentDashboard: React.FC = () => {
  const { user, student, updateStudentData, updateCodingProfileHandle } = useAuth();

  // Handle modal state for connecting coding handles & editing profile
  const [activePlatformModal, setActivePlatformModal] = useState<string | null>(null);
  const [handleInput, setHandleInput] = useState('');
  const [hasRoadmap, setHasRoadmap] = useState(false);
  const [completedStagesCount, setCompletedStagesCount] = useState(0);
  const [dashboardSummary, setDashboardSummary] = useState<any>(null);

  // Edit Profile State (CGPA & Branch)
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [cgpaInput, setCgpaInput] = useState<string>('');
  const [branchInput, setBranchInput] = useState<string>('');
  const [collegeInput, setCollegeInput] = useState<string>('');
  const [profileError, setProfileError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchDashboard = async () => {
      try {
        const res = await getStudentDashboardData();
        if (isMounted && res && res.success && res.student) {
          setDashboardSummary(res);
        }
      } catch (e) {
        console.warn('[StudentDashboard] Failed to fetch live summary:', e);
      }
    };
    fetchDashboard();
    return () => { isMounted = false; };
  }, []);

  const activeStudent = dashboardSummary?.student
    ? {
        ...student,
        ...dashboardSummary.student,
        current_streak: dashboardSummary.student.current_streak ?? dashboardSummary.student.currentStreak ?? dashboardSummary.student.streakDays,
        currentStreak: dashboardSummary.student.currentStreak ?? dashboardSummary.student.current_streak ?? dashboardSummary.student.streakDays,
        streakDays: dashboardSummary.student.streakDays ?? dashboardSummary.student.current_streak ?? dashboardSummary.student.currentStreak,
        heatmapDetails: dashboardSummary.student.heatmapDetails || (student as any)?.heatmapDetails || dashboardSummary.student.heatmapData,
        heatmapData: dashboardSummary.student.heatmapData || (student as any)?.heatmapData || dashboardSummary.student.heatmapDetails
      }
    : student;

  const metrics = calculateUnifiedStudentMetrics(user, activeStudent);

  const handleOpenEditProfile = () => {
    setCgpaInput(activeStudent?.cgpa !== undefined && activeStudent?.cgpa !== null ? String(activeStudent.cgpa) : '');
    setBranchInput(activeStudent?.branch || 'Computer Science & Engineering');
    setCollegeInput(activeStudent?.collegeName || 'Vellore Institute of Technology (VIT)');
    setProfileError(null);
    setIsEditProfileOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);

    const parsedCgpa = parseFloat(cgpaInput);
    if (isNaN(parsedCgpa) || parsedCgpa < 0.0 || parsedCgpa > 10.0) {
      setProfileError('Please enter a valid CGPA between 0.00 and 10.00 scale.');
      return;
    }

    try {
      await updateStudentData({
        cgpa: parsedCgpa,
        branch: branchInput.trim(),
        collegeName: collegeInput.trim()
      });
      const res = await getStudentDashboardData();
      if (res && res.success && res.student) {
        setDashboardSummary(res);
      }
      setIsEditProfileOpen(false);
    } catch (err: any) {
      setProfileError(err.message || 'Failed to update profile.');
    }
  };

  useEffect(() => {
    let isMounted = true;
    const checkRoadmap = async () => {
      if (!activeStudent?.targetCareer) return;
      try {
        const rmRes = await getSavedRoadmap(activeStudent.targetCareer);
        if (isMounted && rmRes && rmRes.success && rmRes.hasRoadmap && Array.isArray(rmRes.stages)) {
          setHasRoadmap(true);
          const done = rmRes.stages.filter((s: any) => s.status === 'Completed').length;
          setCompletedStagesCount(done);
        } else {
          const localSaved = localStorage.getItem(`pathfinder_roadmap_stages_${activeStudent.targetCareer}`);
          if (localSaved && isMounted) {
            const parsed = JSON.parse(localSaved);
            if (Array.isArray(parsed) && parsed.length > 0) {
              setHasRoadmap(true);
              const done = parsed.filter((s: any) => s.status === 'Completed').length;
              setCompletedStagesCount(done);
            }
          }
        }
      } catch (e) {}
    };
    checkRoadmap();
    return () => { isMounted = false; };
  }, [activeStudent?.targetCareer]);

  // Achievements Badges (LOCKED by default unless actual database criteria met)
  const achievements = [
    {
      id: 'ach-1',
      title: 'Resume Pioneer',
      desc: 'Achieved 80+ ATS Score',
      icon: Star,
      unlocked: (metrics.resumeScore !== null && metrics.resumeScore >= 80),
      badgeColor: (metrics.resumeScore !== null && metrics.resumeScore >= 80) ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-400 border-slate-200'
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
      unlocked: Boolean(hasRoadmap && completedStagesCount > 0),
      badgeColor: Boolean(hasRoadmap && completedStagesCount > 0) ? 'bg-blue-50 text-blue-700 border-blue-200' : 'bg-slate-100 text-slate-400 border-slate-200'
    },
    {
      id: 'ach-4',
      title: 'Interview Ready',
      desc: '75%+ Mock Interview Score',
      icon: Trophy,
      unlocked: (metrics.interviewScore !== null && metrics.interviewScore >= 75),
      badgeColor: (metrics.interviewScore !== null && metrics.interviewScore >= 75) ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-400 border-slate-200'
    },
  ];

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  // Dynamic Accuracy Metrics
  const overallAccuracy = (activeStudent as any)?.accuracy !== undefined ? (activeStudent as any).accuracy : null;
  const mcqAccuracy = (activeStudent as any)?.mcqAccuracy !== undefined ? (activeStudent as any).mcqAccuracy : null;
  const codingAccuracy = (activeStudent as any)?.codingAccuracy !== undefined ? (activeStudent as any).codingAccuracy : null;

  // Real Weekly Trend Chart Data (empty array if no data)
  const weeklyTrendData: any[] = (activeStudent as any)?.weeklyActivityChart || [];

  // Subject Accuracy List (real records if present)
  const subjectAccuracyList: any[] = (activeStudent as any)?.subjectAccuracy || [];

  // Topic Accuracy Donut Data (real records if present)
  const codingAccuracyTopicData: any[] = (activeStudent as any)?.topicAccuracy || [];

  // Heatmap Data (365 Days)
  const heatmapWeeks = Array.from({ length: 52 }, (_, weekIndex) => {
    return Array.from({ length: 7 }, (_, dayIndex) => {
      const userActivityList: any[] = (activeStudent as any)?.activityHistory || [];
      const match = userActivityList.find((a: any) => a.week === weekIndex && a.day === dayIndex);
      return {
        day: dayIndex,
        week: weekIndex,
        count: match ? match.count : 0,
        dateStr: match ? match.dateStr : null,
        detail: match ? match.detail : null
      };
    });
  });

  const monthLabels = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep'];

  const handleOpenConnectModal = (platform: string, currentHandle?: string) => {
    setActivePlatformModal(platform);
    setHandleInput(currentHandle || '');
  };

  const handleSaveHandle = (e: React.FormEvent) => {
    e.preventDefault();
    if (activePlatformModal) {
      updateCodingProfileHandle(activePlatformModal, handleInput);
      setActivePlatformModal(null);
    }
  };

  return (
    <div className="space-y-8 pb-16 w-full font-sans">
      
      {/* 1. HERO HEADER CARD (LIGHT PREMIUM BLUE DESIGN - CLEAN BACKGROUND, ZERO DECORATIVE LINES) */}
      <div className="rounded-3xl p-6 lg:p-8 border border-blue-200/80 shadow-xl shadow-blue-900/5 hover:border-blue-300 transition-all duration-300 relative overflow-hidden bg-gradient-to-br from-[#EFF7FF] via-[#F7FBFF] to-[#EAF4FF]">
        {/* Soft Subtle Ambient Glow (NO curved/dotted lines or floating background nodes) */}
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-blue-200/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-cyan-200/20 rounded-full blur-3xl pointer-events-none" />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center relative z-10">
          
          {/* Left: Student Dynamic Profile */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="px-3.5 py-1.5 rounded-full text-xs font-black bg-blue-100/70 text-blue-700 border border-blue-200/80 flex items-center gap-2 shadow-2xs backdrop-blur-md">
                <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                Target Role: {metrics.targetCareer}
              </span>
            </div>

            <div>
              <h1 className="text-3xl lg:text-4xl font-black text-[#0F172A] tracking-tight">
                Welcome Back, {metrics.userName}! 👋
              </h1>
              <p className="text-sm font-medium text-slate-500 mt-1 max-w-xl">
                Your AI Employability Engine has synchronized your live database metrics.
              </p>
            </div>

            {/* Metric Badges (PURE WHITE CARDS) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
              <div className="p-3.5 rounded-2xl bg-white border border-blue-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-50 text-amber-500 border border-amber-200/80 shadow-2xs">
                  <Flame className="w-5 h-5 fill-amber-400 text-amber-500" />
                </div>
                <div>
                  <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Learning Streak</p>
                  <p className="text-lg font-black text-[#0F172A]">{metrics.streakDays} Days 🔥</p>
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white border border-blue-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80 shadow-2xs">
                  <Clock className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Weekly Hours</p>
                  <p className="text-lg font-black text-[#0F172A]">{metrics.weeklyHours} hrs</p>
                </div>
              </div>

              <div
                onClick={handleOpenEditProfile}
                className="p-3.5 rounded-2xl bg-white border border-blue-100 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex items-center gap-3 col-span-2 sm:col-span-1 cursor-pointer group"
                title="Click to edit CGPA & Branch profile"
              >
                <div className="p-2.5 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80 group-hover:scale-105 transition-transform shadow-2xs">
                  <Award className="w-5 h-5 text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">CGPA / Branch</p>
                    <span className="text-[10px] text-blue-600 font-extrabold group-hover:underline">Edit ✎</span>
                  </div>
                  <p className="text-xs font-black text-[#0F172A] truncate">{metrics.cgpaDisplay} • {metrics.branchDisplay}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Right: Employability Score Ring (PURE WHITE CARD) */}
          <div className="flex flex-col items-center justify-center p-6 bg-white rounded-3xl border border-slate-200/80 shadow-md shadow-blue-900/5 hover:shadow-lg transition-all duration-300">
            <p className="text-xs font-black text-slate-500 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-blue-600" />
              Overall Employability Score
            </p>
            {metrics.employabilityScore !== null ? (
              <EmployabilityGauge score={metrics.employabilityScore} size={165} strokeWidth={14} />
            ) : (
              <div className="h-40 flex flex-col items-center justify-center text-center p-4">
                <p className="text-xs font-bold text-slate-700">Not enough data yet</p>
                <p className="text-[10px] text-slate-400 mt-1">Complete assessments or skill gap analysis to generate score</p>
              </div>
            )}
            <p className="text-[11px] font-medium text-slate-400 mt-2.5 text-center leading-relaxed">
              Formula: 30% Skills + 20% Projects + 20% Resume + 20% Interview + 10% Comm
            </p>
          </div>
        </div>
      </div>

      {/* 2. DYNAMIC ACHIEVEMENTS & BADGES SECTION (PREMIUM HOME HUB STYLE) */}
      <div className="bg-white/90 backdrop-blur-xl p-6 lg:p-7 rounded-3xl border border-blue-200/80 shadow-md shadow-blue-900/5 hover:border-blue-300 transition-all duration-300 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-blue-100/80">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-gradient-to-br from-blue-700 via-blue-600 to-cyan-700 text-white shadow-md shadow-blue-600/25 border border-blue-400/30">
              <Trophy className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <h2 className="text-base font-black text-[#0F172A] tracking-tight">Dynamic Achievements & Badges</h2>
              <p className="text-xs font-medium text-slate-500">Live milestones synchronized with your database records</p>
            </div>
          </div>
          <span className="text-xs font-black px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/90 shadow-2xs flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
            {unlockedCount} of {achievements.length} Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4.5">
          {achievements.map((ach) => {
            const Icon = ach.icon;
            return (
              <div
                key={ach.id}
                className={`p-5 rounded-3xl border transition-all duration-300 flex flex-col justify-between group cursor-pointer ${
                  ach.unlocked
                    ? 'bg-gradient-to-br from-white via-blue-50/60 to-sky-50/40 border-blue-200/90 shadow-sm hover:-translate-y-1 hover:shadow-xl hover:shadow-blue-500/10 hover:border-blue-300'
                    : 'bg-slate-50/70 backdrop-blur-sm border-slate-200/80 hover:-translate-y-1 hover:bg-white hover:border-blue-200 hover:shadow-md'
                }`}
              >
                <div className="flex items-start gap-4 mb-3">
                  <div
                    className={`p-3.5 rounded-2xl border shrink-0 transition-all duration-300 group-hover:scale-110 ${
                      ach.unlocked
                        ? 'bg-gradient-to-br from-blue-700 via-blue-600 to-cyan-600 text-white border-blue-300/60 shadow-md shadow-blue-500/20'
                        : 'bg-slate-100 text-slate-400 border-slate-200/80 group-hover:bg-blue-50 group-hover:text-blue-500 group-hover:border-blue-200'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-black tracking-tight text-[#0F172A]">{ach.title}</h4>
                    <p className="text-xs font-medium text-slate-500 mt-0.5 leading-relaxed">{ach.desc}</p>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Status</span>
                  <span
                    className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border transition-all ${
                      ach.unlocked
                        ? 'bg-gradient-to-r from-blue-700 to-blue-600 text-white border-blue-400/40 shadow-xs shadow-blue-500/20'
                        : 'bg-slate-100 text-slate-500 border-slate-200'
                    }`}
                  >
                    {ach.unlocked ? 'UNLOCKED ✓' : 'IN PROGRESS'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3. ACTIVITY OVERVIEW */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#0F172A] flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
              <Activity className="w-5 h-5" />
            </div>
            Activity Overview
          </h2>
          <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/80 shadow-2xs">
            Updated Real-time
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="bg-gradient-to-br from-blue-50/80 via-white to-blue-50/30 p-5 rounded-3xl border border-blue-100/90 shadow-2xs hover:-translate-y-1.5 hover:shadow-md hover:border-blue-300 transition-all duration-300 cursor-pointer group">
            <div className="feature-icon-pod feature-icon-pod--blue p-2.5 rounded-2xl bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-700 text-white border border-blue-300/60 w-fit mb-3">
              <FileCheck2 className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Assessment</p>
            <p className="text-2xl font-black text-[#0F172A] mt-0.5">{metrics.assessmentCount}</p>
            <p className="text-[10px] text-emerald-600 font-extrabold mt-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Completed Tests
            </p>
          </div>

          <div className="bg-gradient-to-br from-blue-50/70 via-white to-sky-50/30 p-5 rounded-3xl border border-blue-100/90 shadow-2xs hover:-translate-y-1.5 hover:shadow-md hover:border-blue-300 transition-all duration-300 cursor-pointer group">
            <div className="feature-icon-pod feature-icon-pod--violet p-2.5 rounded-2xl bg-gradient-to-br from-violet-500 via-purple-600 to-fuchsia-600 text-white border border-violet-300/60 w-fit mb-3">
              <Code2 className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Practice</p>
            <p className="text-2xl font-black text-[#0F172A] mt-0.5">{metrics.practiceCount}</p>
            <p className="text-[10px] text-blue-600 font-extrabold mt-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              Questions Solved
            </p>
          </div>

          <div className="bg-gradient-to-br from-blue-50/60 via-white to-sky-50/25 p-5 rounded-3xl border border-blue-100/90 shadow-2xs hover:-translate-y-1.5 hover:shadow-md hover:border-blue-300 transition-all duration-300 cursor-pointer group">
            <div className="feature-icon-pod feature-icon-pod--rose p-2.5 rounded-2xl bg-gradient-to-br from-rose-500 via-pink-600 to-violet-600 text-white border border-rose-300/60 w-fit mb-3">
              <Bot className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Versant / AI</p>
            <p className="text-2xl font-black text-[#0F172A] mt-0.5">{metrics.interviewCount}</p>
            <p className="text-[10px] text-blue-700 font-extrabold mt-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
              Evaluated Rounds
            </p>
          </div>

          <div className="bg-gradient-to-br from-blue-50/70 via-white to-cyan-50/25 p-5 rounded-3xl border border-blue-100/90 shadow-2xs hover:-translate-y-1.5 hover:shadow-md hover:border-blue-300 transition-all duration-300 cursor-pointer group">
            <div className="feature-icon-pod feature-icon-pod--teal p-2.5 rounded-2xl bg-gradient-to-br from-teal-500 via-emerald-500 to-cyan-600 text-white border border-teal-300/60 w-fit mb-3">
              <BookOpen className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Course</p>
            <p className="text-2xl font-black text-[#0F172A] mt-0.5">{metrics.courseCount}</p>
            <p className="text-[10px] text-emerald-600 font-extrabold mt-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Completed Items
            </p>
          </div>

          <div className="bg-gradient-to-br from-blue-50/60 via-white to-slate-50/70 p-5 rounded-3xl border border-blue-100/90 shadow-2xs hover:-translate-y-1.5 hover:shadow-md hover:border-blue-300 transition-all duration-300 cursor-pointer group col-span-2 sm:col-span-1">
            <div className="feature-icon-pod feature-icon-pod--amber p-2.5 rounded-2xl bg-gradient-to-br from-amber-400 via-orange-500 to-rose-500 text-white border border-amber-300/60 w-fit mb-3">
              <Zap className="w-5 h-5" />
            </div>
            <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Training</p>
            <p className="text-2xl font-black text-[#0F172A] mt-0.5">{metrics.trainingCount}</p>
            <p className="text-[10px] text-blue-700 font-extrabold mt-1 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
              Active Projects
            </p>
          </div>
        </div>
      </div>

      {/* 4. PERFORMANCE ANALYTICS SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Overall Accuracy Circle + Stats */}
        <div className="bg-white/90 backdrop-blur-md p-6 lg:p-7 rounded-3xl border border-[#BFDBFE] shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-black text-[#0F172A] mb-0.5">Performance Analytics</h3>
            <p className="text-xs font-medium text-slate-500">Overall Accuracy & Problem Solving Metrics</p>
          </div>

          <div className="my-6 flex flex-col items-center justify-center">
            {/* Circular Progress Ring */}
            <div className="relative w-44 h-44 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" stroke="#e2e8f0" strokeWidth="9" fill="none" />
                <circle
                  cx="50"
                  cy="50"
                  r="42"
                  stroke="#2563eb"
                  strokeWidth="9"
                  fill="none"
                  strokeDasharray="264"
                  strokeDashoffset={overallAccuracy !== null ? 264 - (264 * overallAccuracy) / 100 : 264}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute flex flex-col items-center text-center">
                <span className="text-3xl font-black text-[#0F172A]">
                  {overallAccuracy !== null ? `${overallAccuracy}%` : 'N/A'}
                </span>
                <span className="text-[10px] font-black text-blue-600 uppercase tracking-wider mt-0.5">Overall Accuracy</span>
              </div>
            </div>
          </div>

          {/* MCQ & Coding Stats */}
          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-blue-100/80">
            <div className="p-3.5 bg-blue-50/70 rounded-2xl border border-blue-100 text-center hover:border-blue-200 transition-all">
              <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">MCQ Accuracy</p>
              <p className="text-lg font-black text-blue-700 mt-0.5">
                {mcqAccuracy !== null ? `${mcqAccuracy}%` : 'N/A'}
              </p>
            </div>
            <div className="p-3.5 bg-blue-50/70 rounded-2xl border border-blue-100 text-center hover:border-blue-200 transition-all">
              <p className="text-[11px] font-extrabold text-slate-400 uppercase tracking-wider">Coding Accuracy</p>
              <p className="text-lg font-black text-blue-700 mt-0.5">
                {codingAccuracy !== null ? `${codingAccuracy}%` : 'N/A'}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Weekly Trend Line Graph */}
        <div className="lg:col-span-2 bg-white/90 backdrop-blur-md p-6 lg:p-7 rounded-3xl border border-[#BFDBFE] shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-blue-100/80">
            <div>
              <h3 className="text-base font-black text-[#0F172A]">Weekly Trend</h3>
              <p className="text-xs font-medium text-slate-500">Accuracy & Questions solved over past 7 days</p>
            </div>
            <span className="text-xs font-extrabold text-blue-600 px-3 py-1 rounded-full bg-blue-50 border border-blue-200/80 shadow-2xs">
              7-Day Trend
            </span>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            {weeklyTrendData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={weeklyTrendData}>
                  <defs>
                    <linearGradient id="accuracyGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563eb" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0F172A', color: '#fff', borderRadius: '16px', border: '1px solid rgba(59, 130, 246, 0.3)' }}
                  />
                  <Area type="monotone" dataKey="accuracy" stroke="#2563eb" strokeWidth={3} fillOpacity={1} fill="url(#accuracyGrad)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center p-8 bg-slate-50/80 rounded-2xl border border-slate-200/80 w-full flex flex-col items-center justify-center space-y-2">
                <div className="p-3 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200/80">
                  <Activity className="w-6 h-6" />
                </div>
                <p className="text-xs font-bold text-slate-500">No weekly activity recorded yet.</p>
                <p className="text-[11px] text-slate-400 max-w-sm">Complete Practice Labs or Quizzes to generate your live weekly trend graph.</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {/* 5. CODING PROFILES & PLATFORMS */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-[#0F172A] flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
              <Globe className="w-5 h-5" />
            </div>
            Coding Profiles & Platforms
          </h2>
          <span className="text-xs font-medium text-slate-500">Connect handles to auto-sync stats</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {(activeStudent?.codingProfiles || [
            { platform: 'LeetCode', handle: '', connected: false, rating: 0, solvedCount: 0 },
            { platform: 'Codeforces', handle: '', connected: false, rating: 0, solvedCount: 0 },
            { platform: 'CodeChef', handle: '', connected: false, rating: 0, solvedCount: 0 },
            { platform: 'HackerRank', handle: '', connected: false, rating: 0, solvedCount: 0 },
            { platform: 'HackerEarth', handle: '', connected: false, rating: 0, solvedCount: 0 },
          ]).map((cp: any) => {
            const isConnected = Boolean(cp.connected && cp.handle && cp.handle.trim());

            return (
              <div
                key={cp.platform}
                className="bg-white/90 backdrop-blur-md p-5 rounded-3xl border border-[#BFDBFE] shadow-2xs hover:-translate-y-1 hover:shadow-md hover:border-blue-300 transition-all duration-300 flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3.5">
                    <span className="font-black text-sm text-[#0F172A]">{cp.platform}</span>
                    <span
                      className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                        isConnected
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/90 shadow-2xs'
                          : 'bg-slate-100 text-slate-500 border-slate-200/80'
                      }`}
                    >
                      {isConnected ? 'Connected' : 'Not Linked'}
                    </span>
                  </div>

                  {isConnected ? (
                    <div className="space-y-1 pt-1">
                      <p className="text-xs font-black text-blue-600 font-mono">@{cp.handle}</p>
                      <p className="text-xs text-slate-500 font-semibold">Rating: {cp.rating ? cp.rating : 'N/A'}</p>
                      <p className="text-xs text-slate-500 font-semibold">
                        Solved: {cp.solvedCount ? `${cp.solvedCount} problems` : 'N/A'}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic pt-1">No handle connected yet.</p>
                  )}
                </div>

                <button
                  onClick={() => handleOpenConnectModal(cp.platform, cp.handle)}
                  className={`mt-4 w-full py-2.5 px-3 rounded-2xl text-xs font-extrabold transition-all cursor-pointer flex items-center justify-center gap-1.5 shadow-2xs ${
                    isConnected
                      ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200/90'
                      : 'bg-[#0F172A] text-white hover:bg-blue-900 border border-blue-900'
                  }`}
                >
                  <LinkIcon className="w-3.5 h-3.5" />
                  {isConnected ? 'Edit Handle' : 'Connect Handle'}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 6. SUBJECT ACCURACY & TOPIC BREAKDOWN */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Subject Accuracy Grid */}
        <div className="lg:col-span-2 bg-white/90 backdrop-blur-md p-6 lg:p-7 rounded-3xl border border-[#BFDBFE] shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-blue-100/80">
            <div>
              <h3 className="text-base font-black text-[#0F172A]">Subject Accuracy Breakdown</h3>
              <p className="text-xs font-medium text-slate-500">Strength indicators per core CS subject</p>
            </div>
          </div>

          {subjectAccuracyList.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {subjectAccuracyList.map((item) => (
                <div key={item.subject} className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100/90 flex items-center justify-between hover:border-blue-300 hover:bg-blue-50/80 transition-all">
                  <div>
                    <p className="text-xs font-bold text-[#0F172A] max-w-[200px] leading-snug">{item.subject}</p>
                    <p className="text-lg font-black text-blue-700 mt-1">{item.accuracy}%</p>
                  </div>
                  <span className={`text-[11px] font-black px-3 py-1 rounded-full border ${item.color || 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                    {item.status || 'Evaluated'}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center bg-slate-50/80 rounded-2xl border border-slate-200/80 text-xs text-slate-400 font-bold flex flex-col items-center justify-center space-y-1">
              <p className="font-extrabold text-slate-500">No subject accuracy data recorded yet.</p>
              <p className="text-[11px] text-slate-400">Complete Practice Labs to generate breakdown.</p>
            </div>
          )}
        </div>

        {/* Coding Accuracy Donut Chart */}
        <div className="bg-white/90 backdrop-blur-md p-6 lg:p-7 rounded-3xl border border-[#BFDBFE] shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-300 flex flex-col justify-between">
          <div className="pb-2 border-b border-blue-100/80">
            <h3 className="text-base font-black text-[#0F172A]">Coding Accuracy by Topic</h3>
            <p className="text-xs font-medium text-slate-500">Distribution across problem categories</p>
          </div>

          {codingAccuracyTopicData.length > 0 ? (
            <>
              <div className="h-56 w-full my-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={codingAccuracyTopicData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {codingAccuracyTopicData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color || '#2563eb'} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#0F172A', color: '#fff', borderRadius: '14px', border: '1px solid rgba(59,130,246,0.3)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-3 border-t border-slate-100">
                {codingAccuracyTopicData.map((item) => (
                  <div key={item.name} className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color || '#2563eb' }} />
                    <span className="text-slate-600 font-bold truncate">{item.name}: {item.value}%</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="p-8 text-center bg-slate-50/80 rounded-2xl border border-slate-200/80 text-xs text-slate-400 font-bold my-auto flex flex-col items-center justify-center space-y-1">
              <p className="font-extrabold text-slate-500">No topic accuracy distribution recorded yet.</p>
              <p className="text-[11px] text-slate-400">Solve topic-wise coding problems to see distribution.</p>
            </div>
          )}
        </div>

      </div>

      {/* 7. PREMIUM 365-DAY CONTRIBUTION HEATMAP */}
      <ActivityHeatmap data={(activeStudent as any)?.heatmapDetails || (activeStudent as any)?.activityHistory || []} />

      {/* 8. SKILL REVISION REMINDERS (Additive non-destructive alerts) */}
      <SkillRevisionAlerts />

      {/* EDIT ACADEMIC PROFILE MODAL (CGPA & BRANCH) */}
      <AnimatePresence>
        {isEditProfileOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0c1e3d]/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-lg bg-white rounded-3xl p-6 shadow-2xl border border-blue-100 relative"
            >
              <button
                onClick={() => setIsEditProfileOpen(false)}
                className="absolute top-4 right-4 p-2 text-slate-400 hover:text-[#0c1e3d] rounded-full hover:bg-slate-100 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 mb-5">
                <div className="p-3 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200">
                  <Award className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-[#0c1e3d]">Edit Academic Profile</h3>
                  <p className="text-xs text-slate-500">Update CGPA & Branch stored in your official record</p>
                </div>
              </div>

              {profileError && (
                <div className="mb-4 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-bold">
                  {profileError}
                </div>
              )}

              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#0c1e3d] mb-1.5 uppercase">
                    Cumulative GPA (CGPA) (Scale 0.0 - 10.0)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="10"
                    required
                    value={cgpaInput}
                    onChange={(e) => setCgpaInput(e.target.value)}
                    placeholder="e.g. 9.8"
                    className="w-full px-4 py-3 rounded-2xl bg-blue-50/40 border border-blue-200 text-sm text-[#0c1e3d] font-mono focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-apple"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">Valid scale range: 0.00 to 10.00</p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0c1e3d] mb-1.5 uppercase">
                    Engineering Branch / Department
                  </label>
                  <select
                    value={branchInput}
                    onChange={(e) => setBranchInput(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl bg-blue-50/40 border border-blue-200 text-sm text-[#0c1e3d] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-apple"
                  >
                    <option value="Computer Science & Engineering">Computer Science & Engineering</option>
                    <option value="Information Technology">Information Technology</option>
                    <option value="Artificial Intelligence & Data Science">Artificial Intelligence & Data Science</option>
                    <option value="Electronics & Communication Engineering">Electronics & Communication Engineering</option>
                    <option value="Electrical & Electronics Engineering">Electrical & Electronics Engineering</option>
                    <option value="Mechanical Engineering">Mechanical Engineering</option>
                    <option value="Civil Engineering">Civil Engineering</option>
                    <option value="Software Engineering">Software Engineering</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0c1e3d] mb-1.5 uppercase">
                    College / University Name
                  </label>
                  <input
                    type="text"
                    value={collegeInput}
                    onChange={(e) => setCollegeInput(e.target.value)}
                    placeholder="e.g. Vellore Institute of Technology (VIT)"
                    className="w-full px-4 py-3 rounded-2xl bg-blue-50/40 border border-blue-200 text-sm text-[#0c1e3d] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-apple"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3">
                  <button
                    type="button"
                    onClick={() => setIsEditProfileOpen(false)}
                    className="px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-2xl text-xs font-bold bg-[#0c1e3d] text-white hover:bg-blue-900 transition-all cursor-pointer shadow-md"
                  >
                    Save & Update Profile
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* CONNECT HANDLE MODAL */}
      <AnimatePresence>
        {activePlatformModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0c1e3d]/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="w-full max-w-md bg-white rounded-3xl p-6 shadow-2xl border border-blue-100 relative"
            >
              <button
                onClick={() => setActivePlatformModal(null)}
                className="absolute top-4 right-4 p-2 text-slate-400 hover:text-[#0c1e3d] rounded-full hover:bg-slate-100 transition-all cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="p-3 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200">
                  <LinkIcon className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-[#0c1e3d]">Connect {activePlatformModal}</h3>
                  <p className="text-xs text-slate-500">Enter your official handle to sync live stats</p>
                </div>
              </div>

              <form onSubmit={handleSaveHandle} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-[#0c1e3d] mb-1.5 uppercase">
                    {activePlatformModal} Username / Handle
                  </label>
                  <input
                    type="text"
                    required
                    value={handleInput}
                    onChange={(e) => setHandleInput(e.target.value)}
                    placeholder={`e.g. ${activePlatformModal.toLowerCase()}_dev`}
                    className="w-full px-4 py-3 rounded-2xl bg-blue-50/40 border border-blue-200 text-sm text-[#0c1e3d] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-apple"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setActivePlatformModal(null)}
                    className="px-4 py-2.5 rounded-2xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-all cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 rounded-2xl text-xs font-bold bg-[#0c1e3d] text-white hover:bg-blue-900 transition-all cursor-pointer shadow-md"
                  >
                    Save & Sync
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
