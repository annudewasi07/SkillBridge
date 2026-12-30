import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Compass, Rocket, Sparkles, Target } from 'lucide-react';
import { Panel, ProgressRing } from './forgeTypes';

export const EmptyRoleIllustration: React.FC = () => (
  <div className="relative mx-auto flex h-36 w-52 items-center justify-center">
    <motion.div
      animate={{ y: [0, -5, 0] }}
      transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      className="relative"
    >
      <svg viewBox="0 0 220 140" className="h-36 w-52" fill="none" aria-hidden="true">
        <rect x="18" y="24" width="124" height="92" rx="16" fill="#EFF6FF" stroke="#BFDBFE" strokeWidth="2" />
        <rect x="34" y="42" width="58" height="8" rx="4" fill="#93C5FD" />
        <rect x="34" y="58" width="90" height="6" rx="3" fill="#CBD5E1" />
        <rect x="34" y="70" width="76" height="6" rx="3" fill="#CBD5E1" />
        <rect x="34" y="88" width="44" height="14" rx="7" fill="#2563EB" />
        <rect x="108" y="14" width="94" height="64" rx="14" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="2" />
        <circle cx="130" cy="38" r="11" fill="#D1FAE5" />
        <path d="M125 38l3.5 3.5L135 34.5" stroke="#059669" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="148" y="31" width="40" height="6" rx="3" fill="#0F172A" fillOpacity="0.8" />
        <rect x="148" y="42" width="30" height="5" rx="2.5" fill="#64748B" fillOpacity="0.6" />
        <rect x="122" y="56" width="66" height="8" rx="4" fill="#E0F2FE" />
        <circle cx="184" cy="108" r="18" fill="#FEF3C7" stroke="#FDE68A" strokeWidth="2" />
        <path d="M184 99v18M175 108h18" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    </motion.div>
  </div>
);

export const EmptyFirstStepBanner: React.FC<{
  totalMissions: number;
  completedMissions: number;
  nextMissionTitle?: string;
  onStartFirst: () => void;
}> = ({ totalMissions, completedMissions, nextMissionTitle, onStartFirst }) => (
  <Panel className="overflow-hidden border-blue-200/80 bg-gradient-to-br from-blue-50/80 via-white to-cyan-50/70 p-5 md:p-6">
    <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
      <div className="flex items-start gap-4">
        <ProgressRing
          completed={completedMissions}
          total={Math.max(1, totalMissions)}
          size={68}
          strokeWidth={6}
          trackColor="#DBEAFE"
          progressColor="#2563EB"
          labelClassName="text-slate-900"
          sublabel="done"
        />
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100/80 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-blue-800">
            <Sparkles className="h-3 w-3" /> Fresh starting line
          </span>
          <h3 className="mt-2 font-display text-lg font-black text-slate-900">
            {completedMissions === 0
              ? 'Every strong portfolio starts with one small proof sample.'
              : `${completedMissions} of ${totalMissions} missions submitted — keep the momentum going.`}
          </h3>
          <p className="mt-1 text-xs leading-5 text-slate-600">
            {nextMissionTitle
              ? `Your quickest high-impact win right now: "${nextMissionTitle}". Pick one small deliverable and ship it at your own pace.`
              : 'You do not need every skill checked off today. Start with one focused mission and build real evidence step by step.'}
          </p>
        </div>
      </div>
      <button
        type="button"
        onClick={onStartFirst}
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-blue-700 px-5 py-3 text-xs font-bold text-white shadow-md shadow-blue-700/20 transition hover:bg-blue-800"
      >
        <Rocket className="h-4 w-4" />
        Start your first proof mission
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  </Panel>
);

export const EmptyWorkspaceGuide: React.FC<{
  onPasteSample?: () => void;
  onBrowseBriefs?: () => void;
}> = ({ onPasteSample, onBrowseBriefs }) => (
  <Panel className="border-blue-100 bg-gradient-to-br from-white via-blue-50/35 to-cyan-50/40 p-7 text-center md:p-10">
    <EmptyRoleIllustration />
    <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-blue-700">
      <Compass className="h-3.5 w-3.5" /> 0/6 ready · Your map begins here
    </span>
    <h3 className="mt-3 font-display text-xl font-black text-slate-900">
      Turn any job post into a calm, step-by-step proof plan
    </h3>
    <p className="mx-auto mt-2 max-w-xl text-xs leading-6 text-slate-600">
      Paste a job description above and we will highlight what you already show, turn missing areas into small weekend-sized missions, and help you build a shareable Proof Passport.
    </p>
    <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
      {onPasteSample && (
        <button
          type="button"
          onClick={onPasteSample}
          className="inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800"
        >
          <Sparkles className="h-3.5 w-3.5" />
          Try a sample role description
        </button>
      )}
      {onBrowseBriefs && (
        <button
          type="button"
          onClick={onBrowseBriefs}
          className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:text-blue-800"
        >
          <Target className="h-3.5 w-3.5 text-blue-600" />
          Browse open practice briefs
        </button>
      )}
    </div>
  </Panel>
);
