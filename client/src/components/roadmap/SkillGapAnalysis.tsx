import React from 'react';
import { motion } from 'framer-motion';
import { Brain, CheckCircle, AlertTriangle, Lightbulb, ShieldCheck, TrendingUp } from 'lucide-react';

interface SkillGapAnalysisProps {
  confidenceScore?: number;
  strongSkills?: { name: string; score: number }[];
  weakSkills?: { name: string; score: number }[];
  aiSuggestions?: string[];
}

export const SkillGapAnalysis: React.FC<SkillGapAnalysisProps> = ({
  confidenceScore = 85,
  strongSkills = [],
  weakSkills = [],
  aiSuggestions = []
}) => {

  return (
    <div className="rounded-3xl border border-blue-100 bg-gradient-to-br from-white via-blue-50/20 to-indigo-50/20 p-6 shadow-xs space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-indigo-600 text-white shadow-sm">
            <Brain className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-[#0c1e3d]">Skill Gap Analysis</h2>
            <p className="text-xs text-slate-500">
              Real-time skill diagnostic based on quiz performance and project code reviews.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-2xl border border-blue-100 shadow-2xs">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <div>
            <p className="text-[10px] font-bold uppercase text-slate-400">AI Confidence</p>
            <p className="text-xs font-black text-emerald-600">{confidenceScore}% Accurate</p>
          </div>
        </div>
      </div>

      {/* Grid Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Strong Skills */}
        <div className="bg-white p-5 rounded-2xl border border-emerald-100 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-700">
            <CheckCircle className="w-4 h-4 text-emerald-500" />
            <span>Strong Proficiency Areas</span>
          </div>

          <div className="space-y-3">
            {strongSkills.map((sk) => (
              <div key={sk.name} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>{sk.name}</span>
                  <span className="text-emerald-600 font-extrabold">{sk.score}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${sk.score}%` }}
                    transition={{ duration: 1 }}
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Weak / Focus Skills */}
        <div className="bg-white p-5 rounded-2xl border border-amber-100 space-y-4">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-700">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <span>Recommended Revision Areas</span>
          </div>

          <div className="space-y-3">
            {weakSkills.map((sk) => (
              <div key={sk.name} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-slate-700">
                  <span>{sk.name}</span>
                  <span className="text-amber-600 font-extrabold">{sk.score}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${sk.score}%` }}
                    transition={{ duration: 1 }}
                    className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-400"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* AI Next Steps */}
        <div className="bg-white p-5 rounded-2xl border border-blue-100 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-blue-800">
            <Lightbulb className="w-4 h-4 text-amber-500" />
            <span>AI Personalization Suggestions</span>
          </div>

          <div className="space-y-2.5">
            {aiSuggestions.map((sug, i) => (
              <div key={i} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-blue-50/50 border border-blue-100/60 text-xs text-slate-700">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-600 text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                <p className="leading-snug">{sug}</p>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
