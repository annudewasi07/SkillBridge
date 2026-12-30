import React from 'react';
import { motion } from 'framer-motion';
import { BarChart3, Clock, CheckSquare, FolderGit2, Flame, TrendingUp } from 'lucide-react';

export const LearningAnalytics: React.FC = () => {
  const statsCards = [
    { label: 'Hours Studied', value: '42.5 hrs', icon: Clock, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'MCQs Solved', value: '148', icon: CheckSquare, color: 'text-cyan-600', bg: 'bg-cyan-50' },
    { label: 'Projects Completed', value: '3 / 11', icon: FolderGit2, color: 'text-indigo-600', bg: 'bg-indigo-50' },
    { label: 'Current Streak', value: '7 Days 🔥', icon: Flame, color: 'text-amber-600', bg: 'bg-amber-50' },
  ];

  // SVG Chart Mock Data
  const weeklyData = [1.5, 2.5, 3.0, 2.0, 3.5, 4.0, 2.5]; // Mon-Sun
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs space-y-6">
      
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-2xl bg-blue-600 text-white shadow-xs">
          <BarChart3 className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-extrabold text-[#0c1e3d]">Learning Analytics Dashboard</h2>
          <p className="text-xs text-slate-500">Track study consistency, practice trends, and milestone velocity.</p>
        </div>
      </div>

      {/* Top 4 Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 flex items-center gap-3">
              <div className={`p-2.5 rounded-xl ${c.bg} ${c.color} shrink-0`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase">{c.label}</p>
                <p className="text-base font-black text-[#0c1e3d]">{c.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Weekly Consistency Bar Chart */}
        <div className="p-5 rounded-2xl border border-blue-100 bg-slate-50/40 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-[#0c1e3d]">Weekly Study Consistency (Hours)</h3>
            <span className="text-[11px] font-bold text-blue-600 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" /> +18% vs Last Week
            </span>
          </div>

          <div className="h-40 flex items-end justify-between gap-3 pt-4 px-2 border-b border-slate-200">
            {weeklyData.map((val, idx) => {
              const heightPercent = (val / 4.5) * 100;
              return (
                <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-[10px] font-bold text-slate-500">{val}h</span>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${heightPercent}%` }}
                    transition={{ duration: 0.8, delay: idx * 0.05 }}
                    className="w-full max-w-[28px] rounded-t-lg bg-gradient-to-t from-blue-600 to-cyan-400"
                  />
                  <span className="text-[10px] font-bold text-slate-400">{days[idx]}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Skill Distribution Progress Overview */}
        <div className="p-5 rounded-2xl border border-blue-100 bg-slate-50/40 space-y-4">
          <h3 className="text-xs font-extrabold text-[#0c1e3d]">Skill Distribution &amp; Stage Velocity</h3>

          <div className="space-y-3 pt-1">
            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>Frontend Architecture</span>
                <span className="text-blue-600">85% Complete</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full w-[85%] bg-blue-600 rounded-full" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>Backend &amp; Relational SQL</span>
                <span className="text-cyan-600">55% Complete</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full w-[55%] bg-cyan-500 rounded-full" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>System Design &amp; DevOps</span>
                <span className="text-indigo-600">30% Complete</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full w-[30%] bg-indigo-600 rounded-full" />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold text-slate-700 mb-1">
                <span>Interview &amp; Placement Readiness</span>
                <span className="text-amber-600">40% Complete</span>
              </div>
              <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                <div className="h-full w-[40%] bg-amber-500 rounded-full" />
              </div>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};
