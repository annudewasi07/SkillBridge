import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  BadgeCheck,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Network,
  Radar,
  Target,
  Timer,
  Users,
  WandSparkles,
} from 'lucide-react';
import { OpportunityWorkspace } from '../../services/api';
import { ForgeTab, Notice, ProgressRing, SegmentedProgressBar } from './forgeTypes';

const FORGE_TABS: Array<{ id: ForgeTab; label: string; icon: React.ElementType }> = [
  { id: 'map', label: 'Opportunity map', icon: Radar },
  { id: 'missions', label: 'Proof Arena', icon: Target },
  { id: 'graph', label: 'Evidence graph', icon: Network },
  { id: 'radar', label: 'Skill radar', icon: Activity },
  { id: 'outcomes', label: 'Outcome loop', icon: Users },
  { id: 'simulation', label: 'Role simulation', icon: BriefcaseBusiness },
  { id: 'time', label: 'Time machine', icon: Timer },
  { id: 'passport', label: 'Proof passport', icon: BadgeCheck },
];

export const ForgeHeaderAndNav: React.FC<{
  workspace: OpportunityWorkspace | null;
  tab: ForgeTab;
  onSelectTab: (tab: ForgeTab) => void;
  notice: Notice;
  provenCount: number;
  inProgressCount: number;
  profileClaimCount: number;
  gapCount: number;
  totalRequirements: number;
  submittedMissionsCount: number;
  totalMissionsCount: number;
  remainingHours: number;
}> = ({
  workspace,
  tab,
  onSelectTab,
  notice,
  provenCount,
  inProgressCount,
  profileClaimCount,
  gapCount,
  totalRequirements,
  submittedMissionsCount,
  totalMissionsCount,
  remainingHours,
}) => {
  const weeklyHours = workspace?.weeklyHours || 5;
  const estimatedWeeks = remainingHours > 0 ? Math.max(1, Math.ceil(remainingHours / weeklyHours)) : 0;

  return (
    <>
      <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#0b1b43] via-[#143b78] to-[#1769aa] p-7 text-white shadow-xl shadow-blue-950/15 md:p-9">
        <div className="pointer-events-none absolute -right-14 -top-24 h-80 w-80 rounded-full bg-cyan-300/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-blue-400/10 blur-3xl" />

        <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.15em] text-cyan-100 backdrop-blur-sm">
              <WandSparkles className="h-3.5 w-3.5" /> Opportunity Forge
            </div>
            <h1 className="mt-4 font-display text-3xl font-black tracking-tight md:text-5xl">
              Turn a target role into proof you can show.
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-blue-100 md:text-base">
              Map a real job description to your current evidence, ship small focused proof missions, and share a transparent snapshot of your work.
            </p>
          </div>

          <div className="flex flex-col gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-md sm:flex-row sm:items-center lg:min-w-[330px]">
            <ProgressRing
              completed={workspace ? provenCount : 0}
              total={workspace ? Math.max(1, totalRequirements) : 6}
              size={78}
              strokeWidth={7}
              trackColor="rgba(255,255,255,0.18)"
              progressColor="#34d399"
              labelClassName="text-white"
              sublabel="proven"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-cyan-100">
                  {workspace ? 'Readiness snapshot' : 'Ready to begin'}
                </span>
                {workspace && (
                  <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-bold text-white">
                    {submittedMissionsCount}/{totalMissionsCount} missions
                  </span>
                )}
              </div>
              <SegmentedProgressBar
                height="h-2"
                segments={[
                  { key: 'proven', label: 'Project or proof', count: provenCount, colorClass: 'bg-emerald-400' },
                  { key: 'progress', label: 'In progress', count: inProgressCount, colorClass: 'bg-sky-400' },
                  { key: 'claim', label: 'Profile claim', count: profileClaimCount, colorClass: 'bg-amber-300' },
                  { key: 'gap', label: 'Needs proof', count: workspace ? gapCount : 6, colorClass: 'bg-white/25' },
                ]}
              />
              <div className="flex items-center justify-between gap-2 text-[11px] text-blue-100">
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-3 w-3 text-cyan-200" />
                  {workspace
                    ? remainingHours > 0
                      ? `~${remainingHours}h left · ${estimatedWeeks}w at ${weeklyHours}h/wk`
                      : 'All mapped missions submitted'
                    : 'Paste a role to estimate hours'}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative mt-7 flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-50">
          {[
            { label: 'Job description', active: true },
            { label: 'Evidence map', active: Boolean(workspace) },
            { label: 'Proof missions', active: submittedMissionsCount > 0 || inProgressCount > 0 },
            { label: 'Shareable passport', active: Boolean(workspace && provenCount > 0) },
          ].map((step, index) => (
            <React.Fragment key={step.label}>
              {index > 0 && <ChevronRight className="h-3.5 w-3.5 opacity-55" />}
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 transition ${
                  step.active
                    ? 'bg-white/18 text-white ring-1 ring-white/25'
                    : 'bg-white/8 text-blue-100/80'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    step.active ? 'bg-emerald-300' : 'bg-white/40'
                  }`}
                />
                {step.label}
              </span>
            </React.Fragment>
          ))}
        </div>
      </header>

      {notice && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          role="status"
          className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm shadow-sm ${
            notice.kind === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          {notice.kind === 'error' ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span className="font-medium">{notice.text}</span>
        </motion.div>
      )}

      <div className="sticky top-16 z-20 -mx-1 overflow-x-auto rounded-2xl border border-slate-200/90 bg-white/95 p-1.5 shadow-sm backdrop-blur-md">
        <nav className="flex min-w-max gap-1" aria-label="Opportunity Forge sections">
          {FORGE_TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectTab(item.id)}
                className={`relative inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors md:px-4 ${
                  active ? 'text-white' : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="forge-active-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-slate-900 shadow-sm"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-2">
                  <Icon className="h-4 w-4" />
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </>
  );
};
