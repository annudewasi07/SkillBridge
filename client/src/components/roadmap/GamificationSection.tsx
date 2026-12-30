import React from 'react';
import { motion } from 'framer-motion';
import { Award, Flame, Zap, ShieldAlert, CheckCircle2, Lock } from 'lucide-react';

interface GamificationSectionProps {
  xp?: number;
  streakDays?: number;
}

export const GamificationSection: React.FC<GamificationSectionProps> = ({
  xp = 2450,
  streakDays = 7,
}) => {
  const badges = [
    {
      id: 'b1',
      title: '7-Day Streak',
      desc: 'Consistent daily study',
      unlocked: streakDays >= 7,
      icon: Flame,
      color: 'from-amber-500 to-orange-500',
    },
    {
      id: 'b2',
      title: 'Frontend Master',
      desc: 'React 18 & TypeScript',
      unlocked: true,
      icon: Award,
      color: 'from-blue-600 to-cyan-500',
    },
    {
      id: 'b3',
      title: 'Backend Builder',
      desc: 'Express & PostgreSQL',
      unlocked: true,
      icon: Zap,
      color: 'from-indigo-600 to-purple-600',
    },
    {
      id: 'b4',
      title: 'Project Champion',
      desc: 'Completed 3 Mini Projects',
      unlocked: true,
      icon: Award,
      color: 'from-emerald-500 to-teal-500',
    },
    {
      id: 'b5',
      title: 'Interview Ready',
      desc: 'Passed AI Mock Interview',
      unlocked: false,
      icon: Lock,
      color: 'from-slate-400 to-slate-500',
    },
    {
      id: 'b6',
      title: 'Placement Ready',
      desc: '100% Roadmap Finished',
      unlocked: false,
      icon: Lock,
      color: 'from-slate-400 to-slate-500',
    },
  ];

  return (
    <div className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs space-y-6">
      
      {/* Top XP & Streak Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-blue-50/80 via-indigo-50/40 to-cyan-50/60 border border-blue-100">
        
        <div className="flex items-center gap-4">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md">
            <Flame className="w-6 h-6 animate-bounce" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-black text-[#0c1e3d]">{streakDays} Days</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                Active Streak 🔥
              </span>
            </div>
            <p className="text-xs text-slate-500">Keep studying daily to maintain your placement multiplier!</p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-white px-5 py-2.5 rounded-2xl border border-blue-100 shadow-2xs">
          <Zap className="w-5 h-5 text-amber-500" />
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">Total Experience</p>
            <p className="text-base font-black text-blue-700">{xp.toLocaleString()} XP</p>
          </div>
        </div>

      </div>

      {/* Badges Grid */}
      <div>
        <h3 className="text-sm font-extrabold text-[#0c1e3d] mb-3">Placement Badges &amp; Achievements</h3>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {badges.map((b) => {
            const Icon = b.icon;
            return (
              <motion.div
                key={b.id}
                whileHover={{ y: -4 }}
                className={`p-3.5 rounded-2xl border flex flex-col items-center text-center transition-all ${
                  b.unlocked
                    ? 'border-blue-100 bg-white shadow-2xs'
                    : 'border-slate-100 bg-slate-50/60 opacity-60'
                }`}
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl text-white shadow-sm mb-2.5 bg-gradient-to-br ${b.color}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <h4 className="text-xs font-bold text-[#0c1e3d] leading-tight">{b.title}</h4>
                <p className="text-[10px] text-slate-400 mt-1 line-clamp-1">{b.desc}</p>
              </motion.div>
            );
          })}
        </div>
      </div>

    </div>
  );
};
