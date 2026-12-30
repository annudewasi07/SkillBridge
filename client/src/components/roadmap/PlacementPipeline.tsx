import React from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { Map, FolderGit2, FileText, Video, Briefcase, ArrowRight } from 'lucide-react';

export const PlacementPipeline: React.FC = () => {
  const { setCurrentView } = useAuth();

  const pipelineSteps = [
    {
      id: 'step-1',
      title: 'AI Roadmap',
      desc: '11-Stage Curriculum',
      icon: Map,
      view: 'roadmap',
      active: true,
      badge: 'Current Stage',
    },
    {
      id: 'step-2',
      title: 'Portfolio Projects',
      desc: 'Build & Deploy Labs',
      icon: FolderGit2,
      view: 'projects',
      active: false,
      badge: 'Step 2',
    },
    {
      id: 'step-3',
      title: 'ATS Resume Builder',
      desc: 'Score & Optimize',
      icon: FileText,
      view: 'resume',
      active: false,
      badge: 'Step 3',
    },
    {
      id: 'step-4',
      title: 'AI Mock Interview',
      desc: 'Voice & Technical Prep',
      icon: Video,
      view: 'mockinterview',
      active: false,
      badge: 'Step 4',
    },
    {
      id: 'step-5',
      title: 'Job & Placement Portal',
      desc: 'Recruiter Matchmaking',
      icon: Briefcase,
      view: 'recruiter',
      active: false,
      badge: 'Final Goal',
    },
  ];

  return (
    <div className="rounded-3xl border border-blue-100 bg-[#0c1e3d] p-6 text-white shadow-md space-y-6">
      
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-900/60 pb-4">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Full End-to-End Placement Pipeline</h2>
          <p className="text-xs text-blue-200 mt-0.5">
            Your roadmap seamlessly feeds into SkillBridge portfolio projects, ATS resume scoring, AI mock interviews, and recruiter matching.
          </p>
        </div>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-bold border border-cyan-400/30 self-start sm:self-auto">
          🚀 Integrated Ecosystem
        </span>
      </div>

      {/* Interactive Step Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {pipelineSteps.map((s, idx) => {
          const Icon = s.icon;
          return (
            <motion.button
              key={s.id}
              type="button"
              onClick={() => setCurrentView(s.view)}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative flex flex-col justify-between h-36 ${
                s.active
                  ? 'border-cyan-400 bg-gradient-to-b from-blue-900/80 to-blue-950 text-white shadow-lg ring-2 ring-cyan-400/40'
                  : 'border-blue-900/60 bg-blue-950/40 hover:bg-blue-900/40 text-blue-100'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className={`p-2 rounded-xl ${s.active ? 'bg-cyan-500 text-slate-950' : 'bg-blue-900/60 text-cyan-300'}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/10 text-blue-200">
                    {s.badge}
                  </span>
                </div>

                <h3 className="text-xs font-bold text-white leading-snug">{s.title}</h3>
                <p className="text-[10px] text-blue-300 mt-0.5">{s.desc}</p>
              </div>

              <div className="flex items-center text-[10px] font-bold text-cyan-300 gap-1 pt-2">
                <span>Launch Module</span>
                <ArrowRight className="w-3 h-3" />
              </div>
            </motion.button>
          );
        })}
      </div>

    </div>
  );
};
