import React from 'react';
import { motion } from 'framer-motion';
import { Sparkles, TrendingUp, Award, Bot, FileText, CheckCircle2, ShieldCheck } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';

export const DashboardPreview: React.FC = () => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
      className="relative w-full max-w-lg mx-auto lg:max-w-none"
    >
      {/* Outer Floating Glass Frame */}
      <div className="relative rounded-3xl bg-[#0c192e]/80 backdrop-blur-2xl border border-slate-700/60 p-5 shadow-[0_25px_60px_-15px_rgba(0,0,0,0.5)] overflow-hidden">
        
        {/* Top Header Bar */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-rose-500/80" />
            <div className="w-3 h-3 rounded-full bg-amber-500/80" />
            <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
            <span className="text-[11px] font-mono text-slate-400 ml-2">SkillBridge AI • Live Intelligence Engine</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-500/10 text-cyan-300 border border-cyan-500/20 text-[10px] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
            Active
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-2 gap-3">
          
          {/* Widget 1: ATS Resume Score */}
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold">ATS Resume Match</span>
              <FileText className="w-4 h-4 text-cyan-400" />
            </div>
            <div className="mt-3 flex items-baseline gap-1">
              <AnimatedCounter value={92} suffix="%" className="text-2xl font-bold text-white font-display" />
              <span className="text-[10px] text-emerald-400 font-bold flex items-center">
                <TrendingUp className="w-3 h-3 mr-0.5" /> +14%
              </span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '92%' }}
                transition={{ duration: 1.2, delay: 0.5 }}
                className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"
              />
            </div>
          </div>

          {/* Widget 2: Skill Readiness */}
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-semibold">Skill Gap Index</span>
              <Award className="w-4 h-4 text-purple-400" />
            </div>
            <div className="mt-3 flex items-baseline gap-1">
              <AnimatedCounter value={88} suffix="%" className="text-2xl font-bold text-white font-display" />
              <span className="text-[10px] text-cyan-300 font-bold">Tier 1 Ready</span>
            </div>
            <div className="w-full bg-slate-800 h-1.5 rounded-full mt-2 overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: '88%' }}
                transition={{ duration: 1.2, delay: 0.7 }}
                className="h-full bg-gradient-to-r from-purple-500 to-blue-500 rounded-full"
              />
            </div>
          </div>

          {/* Widget 3: AI Interview Confidence */}
          <div className="col-span-2 p-4 rounded-2xl bg-gradient-to-r from-blue-900/30 via-slate-900/50 to-cyan-900/30 border border-blue-500/30">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-600/30 text-cyan-300 border border-blue-400/30">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white">AI Mock Interview Simulator</h4>
                  <p className="text-[11px] text-slate-400">Target Role: Senior Full Stack Engineer</p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
                95% Pass Rate
              </span>
            </div>
          </div>

        </div>

        {/* Floating Accent Badge 1 - Top Right */}
        <motion.div
          animate={{ y: [0, -8, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -top-3 -right-3 px-3 py-1.5 rounded-2xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white text-xs font-bold shadow-lg shadow-cyan-500/20 border border-cyan-300/40 flex items-center gap-1.5 z-20"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Employability OS v2.0</span>
        </motion.div>

        {/* Floating Accent Badge 2 - Bottom Left */}
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
          className="absolute -bottom-3 -left-3 px-3.5 py-2 rounded-2xl bg-[#091527]/90 backdrop-blur-xl text-slate-200 text-xs font-semibold shadow-xl border border-slate-700 flex items-center gap-2 z-20"
        >
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>Placement Score: <strong className="text-emerald-400 font-mono">98/100</strong></span>
        </motion.div>

      </div>
    </motion.div>
  );
};
