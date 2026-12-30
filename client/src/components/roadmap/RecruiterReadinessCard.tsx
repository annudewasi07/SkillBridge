import React from 'react';
import { motion } from 'framer-motion';
import { Award, Code, FolderGit2, FileText, Video, MessageSquare, ShieldCheck } from 'lucide-react';

interface RecruiterReadinessCardProps {
  score?: number;
  readiness?: {
    overallReadiness?: number;
    skillScore?: number;
    projectScore?: number;
    quizScore?: number;
    roadmapScore?: number;
    resumeScore?: number;
    interviewScore?: number;
  };
}

export const RecruiterReadinessCard: React.FC<RecruiterReadinessCardProps> = ({ score = 84, readiness }) => {
  const mSkills = readiness?.skillScore ?? Math.min(100, Math.round(score * 0.95));
  const mProjects = readiness?.projectScore ?? Math.min(100, Math.round(score * 0.9));
  const mQuizzes = readiness?.quizScore ?? Math.min(100, Math.round(score * 1.05));
  const mResume = readiness?.resumeScore ?? Math.min(100, Math.round(score * 1.02));
  const mInterview = readiness?.interviewScore ?? Math.min(100, Math.round(score * 0.92));

  const metrics = [
    { label: 'Technical Skills (25%)', val: mSkills, icon: Code, color: 'bg-blue-600' },
    { label: 'Portfolio Projects (20%)', val: mProjects, icon: FolderGit2, color: 'bg-cyan-500' },
    { label: 'Practice Assessments (20%)', val: mQuizzes, icon: Award, color: 'bg-emerald-600' },
    { label: 'ATS Resume Score (10%)', val: mResume, icon: FileText, color: 'bg-indigo-600' },
    { label: 'Mock Interview (10%)', val: mInterview, icon: Video, color: 'bg-amber-500' }
  ];

  // SVG Radial Math
  const radius = 58;
  const strokeWidth = 10;
  const normalizedRadius = radius - strokeWidth * 0.5;
  const circumference = normalizedRadius * 2 * Math.PI;
  const displayScore = readiness?.overallReadiness ?? score;
  const strokeDashoffset = circumference - (displayScore / 100) * circumference;

  return (
    <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-blue-600 text-white shadow-xs">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#0c1e3d]">Recruiter Readiness Score</h2>
            <p className="text-xs text-slate-500">
              Current readiness based on your SkillBridge activity.
            </p>
          </div>
        </div>

        <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
          <ShieldCheck className="w-4 h-4 text-emerald-600" /> Active Student Benchmark
        </span>
      </div>

      {/* Radial Chart & Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        
        {/* Radial Chart Left */}
        <div className="md:col-span-5 flex flex-col items-center justify-center p-4 rounded-2xl bg-gradient-to-b from-blue-50/50 to-slate-50 border border-blue-100/60">
          <div className="relative flex items-center justify-center">
            <svg height={radius * 2} width={radius * 2} className="transform -rotate-90">
              <circle
                stroke="#E2E8F0"
                fill="transparent"
                strokeWidth={strokeWidth}
                r={normalizedRadius}
                cx={radius}
                cy={radius}
              />
              <circle
                stroke="url(#rrGradient)"
                fill="transparent"
                strokeWidth={strokeWidth}
                strokeDasharray={circumference + ' ' + circumference}
                style={{ strokeDashoffset, transition: 'stroke-dashoffset 1s ease' }}
                strokeLinecap="round"
                r={normalizedRadius}
                cx={radius}
                cy={radius}
              />
              <defs>
                <linearGradient id="rrGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1E3A8A" />
                  <stop offset="50%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#06B6D4" />
                </linearGradient>
              </defs>
            </svg>

            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="text-3xl font-black text-[#0c1e3d]">{displayScore}</span>
              <span className="text-[10px] font-bold uppercase text-slate-400">/ 100 Score</span>
            </div>
          </div>

          <div className="mt-3 text-center">
            <span className="text-xs font-extrabold text-blue-700 bg-blue-100/80 px-3 py-1 rounded-full">
              Placement Ready Level
            </span>
          </div>
        </div>

        {/* Breakdown Sub-bars Right */}
        <div className="md:col-span-7 space-y-3">
          {metrics.map((m) => {
            const Icon = m.icon;
            return (
              <div key={m.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                  <span className="flex items-center gap-1.5">
                    <Icon className="w-3.5 h-3.5 text-blue-600" />
                    {m.label}
                  </span>
                  <span className="text-[#0c1e3d]">{m.val}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${m.val}%` }}
                    transition={{ duration: 1 }}
                    className={`h-full rounded-full ${m.color}`}
                  />
                </div>
              </div>
            );
          })}
        </div>

      </div>

    </div>
  );
};
