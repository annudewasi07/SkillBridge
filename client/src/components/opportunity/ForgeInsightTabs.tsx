import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  CheckCircle2,
  Clock3,
  GitBranch,
  Layers,
  Lightbulb,
  LoaderCircle,
  LockKeyhole,
  MessageSquareText,
  RefreshCw,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { compareOpportunityPaths, OpportunityForgeData, OpportunityWorkspace, submitRoleSimulation } from '../../services/api';
import { effectiveStateMeta, EffectiveEvidenceState, ForgeTab, Panel, SectionHeading, SegmentedProgressBar } from './forgeTypes';

export const SkillRadarTab: React.FC<{
  savedJobSignals: NonNullable<OpportunityWorkspace['savedJobSignals']>;
  skillRadar: Array<{ key: string; skill: string; roles: number; latest: string; mentions: number }>;
  onSelectTab: (tab: ForgeTab) => void;
}> = ({ savedJobSignals, skillRadar, onSelectTab }) => (
  <div className="space-y-6">
    <SectionHeading
      eyebrow="05 · Your saved role descriptions"
      title="Skill radar"
      description="See which skills recur across job descriptions you have analyzed in this workspace. This reflects your personal saved sample, not a live labor-market feed."
    />

    {!savedJobSignals.length ? (
      <Panel className="border-blue-100 bg-gradient-to-br from-blue-50/50 via-white to-cyan-50/40 p-8 text-center">
        <Activity className="mx-auto h-8 w-8 text-blue-600" />
        <h3 className="mt-3 font-display text-lg font-black text-slate-900">
          Your radar starts with saved roles
        </h3>
        <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-600">
          Analyze a role description — and add a second one later — to spot which skills show up across multiple opportunities you care about.
        </p>
        <button
          type="button"
          onClick={() => onSelectTab('map')}
          className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
        >
          Analyze a role <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </Panel>
    ) : (
      <>
        <div className="grid gap-5 xl:grid-cols-[1.25fr_0.75fr]">
          <Panel className="p-5 md:p-7">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-blue-700">
                  Personal sample
                </p>
                <h3 className="mt-1 font-display text-lg font-black text-slate-900">
                  {savedJobSignals.length} analyzed role description{savedJobSignals.length === 1 ? '' : 's'}
                </h3>
              </div>
              <Activity className="h-5 w-5 text-blue-700" />
            </div>

            <div className="mt-5 space-y-4">
              {skillRadar.map((item) => {
                const pct = Math.max(6, Math.round((item.roles / savedJobSignals.length) * 100));
                return (
                  <div key={item.key} className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900">{item.skill}</span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-blue-700 ring-1 ring-blue-100">
                        in {item.roles}/{savedJobSignals.length} role{savedJobSignals.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-200/70">
                      <motion.div
                        className="h-full rounded-full bg-gradient-to-r from-blue-600 to-cyan-400"
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.55, ease: 'easeOut' }}
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                      <span>
                        Mentioned {item.mentions} time{item.mentions === 1 ? '' : 's'} across descriptions
                      </span>
                      <span>Last seen {new Date(item.latest).toLocaleDateString()}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel className="p-5 md:p-7">
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-700">
              Sources
            </p>
            <h3 className="mt-1 font-display text-lg font-black text-slate-900">Analyzed roles</h3>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              Only skill labels and dates are used here. The list reflects descriptions you pasted and analyzed.
            </p>
            <div className="mt-4 space-y-2.5">
              {[...savedJobSignals].reverse().map((role, index) => (
                <div
                  key={`${role.observedAt}-${index}`}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-xs font-extrabold text-slate-800">{role.title}</p>
                    <span className="shrink-0 text-[10px] text-slate-500">
                      {new Date(role.observedAt).toLocaleDateString()}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">
                    {role.skills.length} mapped skill categories
                  </p>
                </div>
              ))}
            </div>
          </Panel>
        </div>
        <p className="text-[11px] leading-5 text-slate-500">
          No external job data is collected. Counts can be small or reflect only the roles you chose to analyze.
        </p>
      </>
    )}
  </div>
);

export const OutcomeLoopTab: React.FC<{
  data: OpportunityForgeData | null;
  workspace: OpportunityWorkspace | null;
  busy: boolean;
  outcomeFamily: string;
  setOutcomeFamily: (val: string) => void;
  outcomeSignal: string;
  setOutcomeSignal: (val: string) => void;
  outcomeConsent: boolean;
  setOutcomeConsent: (val: boolean) => void;
  onSubmit: (event: React.FormEvent) => void;
  onDelete: () => void;
}> = ({
  data,
  workspace,
  busy,
  outcomeFamily,
  setOutcomeFamily,
  outcomeSignal,
  setOutcomeSignal,
  outcomeConsent,
  setOutcomeConsent,
  onSubmit,
  onDelete,
}) => (
  <div className="space-y-6">
    <SectionHeading
      eyebrow="06 · Optional and user controlled"
      title="Outcome loop"
      description="Record whether opportunities are moving toward interviews. Share only coarse role-family and outcome categories; no employer name, title, notes, or contact details."
    />

    <div className="grid gap-5 xl:grid-cols-[0.95fr_1.05fr]">
      <Panel className="p-5 md:p-7">
        <div className="flex items-start gap-3">
          <div className="rounded-2xl bg-violet-50 p-2.5 text-violet-700">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-black text-slate-900">
              Contribute an outcome signal
            </h3>
            <p className="mt-1 text-xs leading-5 text-slate-600">
              One latest signal is stored per role family. You stay in control and can delete your signals anytime.
            </p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          <label className="block text-xs font-bold text-slate-700">
            Role family
            <select
              value={outcomeFamily}
              onChange={(event) => setOutcomeFamily(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white"
            >
              <option>Software engineering</option>
              <option>Data and analytics</option>
              <option>Product and design</option>
              <option>IT and security</option>
              <option>Other technology</option>
            </select>
          </label>

          <label className="block text-xs font-bold text-slate-700">
            Latest outcome
            <select
              value={outcomeSignal}
              onChange={(event) => setOutcomeSignal(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm outline-none focus:border-blue-400 focus:bg-white"
            >
              <option value="applied">Applied</option>
              <option value="screening">Recruiter screening</option>
              <option value="interview">Interview</option>
              <option value="offer">Offer</option>
              <option value="no_response">No response yet</option>
            </select>
          </label>

          <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs leading-5 text-slate-600">
            <input
              type="checkbox"
              checked={outcomeConsent}
              onChange={(event) => setOutcomeConsent(event.target.checked)}
              className="mt-1 accent-blue-700"
            />
            <span>
              I consent to storing this category signal for opt-in cohort counts. Results are shown only when at least 10 distinct students match a role-family and outcome group.
            </span>
          </label>

          <button
            disabled={busy || !outcomeConsent}
            className="inline-flex items-center gap-2 rounded-2xl bg-violet-700 px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-violet-800 disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            Save with opt-in consent
          </button>
        </form>
      </Panel>

      <Panel className="p-5 md:p-7">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-widest text-violet-700">
              Privacy-preserving cohort view
            </p>
            <h3 className="mt-1 font-display text-lg font-black text-slate-900">
              Signals from the community
            </h3>
          </div>
          <LockKeyhole className="h-5 w-5 text-violet-700" />
        </div>
        <p className="mt-2 text-xs leading-5 text-slate-600">
          Aggregates require 10 or more distinct students in the same group. Smaller groups remain hidden to protect student privacy.
        </p>

        {data?.outcomes?.aggregates?.length ? (
          <div className="mt-4 space-y-2.5">
            {data.outcomes.aggregates.map((item) => (
              <div
                key={`${item.roleFamily}-${item.signal}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-violet-100 bg-violet-50/80 p-3.5"
              >
                <div>
                  <p className="text-xs font-extrabold text-slate-800">{item.roleFamily}</p>
                  <p className="mt-0.5 text-[11px] capitalize text-slate-600">
                    {item.signal.replace('_', ' ')}
                  </p>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-[11px] font-bold text-violet-900 ring-1 ring-violet-200">
                  {item.cohortSize} opted in
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-violet-200 bg-violet-50/35 p-5 text-center">
            <p className="text-xs font-bold text-slate-800">Privacy threshold active (10+ students)</p>
            <p className="mt-1 text-xs leading-5 text-slate-500">
              No role-family group has reached 10 distinct opted-in students yet, so individual patterns stay completely private.
            </p>
          </div>
        )}

        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs font-bold text-slate-800">
              Your saved signals <span className="text-slate-500">({data?.outcomes?.ownCount || 0})</span>
            </p>
            {(data?.outcomes?.ownCount || 0) > 0 && (
              <button
                type="button"
                onClick={onDelete}
                disabled={busy}
                className="text-xs font-bold text-rose-700 underline"
              >
                Remove my signals
              </button>
            )}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {(workspace?.outcomeSignals || []).map((item) => (
              <span
                key={item.roleFamily}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-700"
              >
                {item.roleFamily}: {item.signal.replace('_', ' ')}
              </span>
            ))}
          </div>
        </div>
      </Panel>
    </div>

    <div className="flex items-start gap-2.5 rounded-2xl border border-slate-200 bg-white p-4 text-xs leading-5 text-slate-600">
      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
      <p>
        Signals are opt in, editable, and removable. Cohort results count distinct student accounts and reveal no individual-level records. This early pilot has no guarantee of statistical representativeness.
      </p>
    </div>
  </div>
);

export const RoleSimulationTab: React.FC<{
  data: OpportunityForgeData | null;
  busy: boolean;
  currentSimulation: OpportunityForgeData['simulations'][number] | undefined;
  setSimulationId: (id: string) => void;
  simulationAnswer: string;
  setSimulationAnswer: (val: string) => void;
  simulationResult: Awaited<ReturnType<typeof submitRoleSimulation>> | null;
  setSimulationResult: (val: Awaited<ReturnType<typeof submitRoleSimulation>> | null) => void;
  recurringPatterns: Array<[string, number]>;
  onSubmit: (event: React.FormEvent) => void;
}> = ({
  data,
  busy,
  currentSimulation,
  setSimulationId,
  simulationAnswer,
  setSimulationAnswer,
  simulationResult,
  setSimulationResult,
  recurringPatterns,
  onSubmit,
}) => (
  <div className="grid gap-6 lg:grid-cols-[0.88fr_1.12fr]">
    <Panel className="p-5 md:p-7">
      <SectionHeading
        eyebrow="04 · Practice under pressure"
        title="Role simulation"
        description="Work through a realistic workplace scenario. The checklist highlights areas to make explicit in your answer; it is a coaching tool, not a hiring grade."
      />
      {data?.simulations?.length ? (
        <div className="mt-6 space-y-2.5">
          {data.simulations.map((item) => {
            const active = currentSimulation?.id === item.id;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => {
                  setSimulationId(item.id);
                  setSimulationResult(null);
                }}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-blue-300 bg-blue-50/80 shadow-xs'
                    : 'border-slate-200 bg-white hover:border-blue-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-slate-900">{item.title}</p>
                  {active && (
                    <span className="rounded-full bg-blue-700 px-2 py-0.5 text-[9px] font-bold text-white">
                      Selected
                    </span>
                  )}
                </div>
                <p className="mt-1 text-[11px] font-semibold text-slate-500">
                  {item.role} · {item.focus.join(' · ')}
                </p>
              </button>
            );
          })}
        </div>
      ) : (
        <p className="mt-6 text-sm text-slate-500">No simulation scenarios are available.</p>
      )}
    </Panel>

    <Panel className="p-5 md:p-7">
      {currentSimulation && (
        <>
          <div className="rounded-2xl bg-gradient-to-br from-[#0b1b43] to-[#143b78] p-5 text-white shadow-sm">
            <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-200">
              Scenario · {currentSimulation.role}
            </p>
            <h3 className="mt-2 font-display text-xl font-black">{currentSimulation.title}</h3>
            <p className="mt-2.5 text-sm leading-6 text-blue-100">{currentSimulation.prompt}</p>
          </div>

          <form onSubmit={onSubmit} className="mt-5">
            <label className="block text-xs font-bold text-slate-700">
              Your response ({simulationAnswer.trim().length}/50 min chars)
              <textarea
                minLength={50}
                maxLength={6000}
                required
                value={simulationAnswer}
                onChange={(event) => setSimulationAnswer(event.target.value)}
                rows={7}
                placeholder="Explain what you would check first, trade-offs you would weigh, and how you would communicate with teammates..."
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-6 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />
            </label>
            <button
              disabled={busy || simulationAnswer.trim().length < 50}
              className="mt-3 inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-blue-800 disabled:opacity-50"
            >
              {busy ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <MessageSquareText className="h-4 w-4" />
              )}
              Review my response
            </button>
          </form>
        </>
      )}

      {simulationResult?.success && simulationResult.result && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-5 rounded-2xl border border-blue-200 bg-blue-50/70 p-4"
        >
          <div className="flex items-center gap-2">
            <Lightbulb className="h-4 w-4 text-blue-700" />
            <h4 className="text-sm font-black text-slate-900">Response patterns to practice</h4>
          </div>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {simulationResult.result.rubric.map((r) => (
              <div
                key={r.key}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold ${
                  r.demonstrated
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-amber-200 bg-amber-50 text-amber-800'
                }`}
              >
                {r.demonstrated ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{r.label}</span>
              </div>
            ))}
          </div>
          <ul className="mt-3 space-y-1.5">
            {simulationResult.result.feedback.map((item) => (
              <li key={item} className="flex gap-2 text-xs leading-5 text-slate-700">
                <ArrowDownRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[10px] leading-4 text-slate-500">
            {simulationResult.result.evaluationMethod}
          </p>
        </motion.div>
      )}
    </Panel>

    {recurringPatterns.length > 0 && (
      <Panel className="p-5 lg:col-span-2">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4 text-violet-600" />
          <h3 className="text-sm font-black text-slate-900">Mistake-pattern coach</h3>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Patterns derived from checklist areas you can make sharper in future practice runs:
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {recurringPatterns.map(([pattern, count]) => (
            <span
              key={pattern}
              className="rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-[11px] font-bold text-violet-800"
            >
              {pattern.replace(/_/g, ' ')} · appeared {count} time{count === 1 ? '' : 's'}
            </span>
          ))}
        </div>
      </Panel>
    )}
  </div>
);

export const TimeMachineTab: React.FC<{
  busy: boolean;
  weeklyHours: number;
  setWeeklyHours: (val: number) => void;
  roleInputs: Array<{ title: string; description: string }>;
  setRoleInputs: React.Dispatch<React.SetStateAction<Array<{ title: string; description: string }>>>;
  comparison: Awaited<ReturnType<typeof compareOpportunityPaths>> | null;
  onCompare: (event: React.FormEvent) => void;
  onUseRole: (title: string, description: string) => void;
}> = ({
  busy,
  weeklyHours,
  setWeeklyHours,
  roleInputs,
  setRoleInputs,
  comparison,
  onCompare,
  onUseRole,
}) => {
  const sharedSet = new Set(comparison?.sharedSkills || []);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <Panel className="p-5 md:p-7">
          <SectionHeading
            eyebrow="05 · Opportunity Time Machine"
            title="Compare proof paths"
            description="Compare up to three job descriptions side by side. Spot shared skills you can prove once and reuse across multiple roles."
          />

          {/* Interactive Weekly Pace Slider */}
          <div className="mt-5 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/80 to-cyan-50/70 p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>Your weekly study budget</span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-indigo-700 ring-1 ring-indigo-200">
                {weeklyHours} hrs / week
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={20}
              value={weeklyHours}
              onChange={(e) => setWeeklyHours(Number(e.target.value))}
              className="mt-3 w-full accent-indigo-600"
            />
            <div className="mt-1 flex justify-between text-[10px] font-medium text-slate-500">
              <span>1h (light)</span>
              <span>10h (steady)</span>
              <span>20h (sprint)</span>
            </div>
          </div>

          <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50 p-4">
            <div className="flex gap-2">
              <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <p className="text-xs leading-5 text-amber-900">
                <strong>Planning estimate only.</strong> Hours come from SkillBridge’s fixed practice templates and your profile. They do not predict employment or hiring timelines.
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-start gap-3 rounded-2xl bg-slate-50 p-4">
            <div className="rounded-xl bg-white p-2 text-indigo-700 shadow-xs">
              <Rocket className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-black text-slate-900">Build once, reuse twice</p>
              <p className="mt-1 text-xs leading-5 text-slate-600">
                Shared requirements can become one reusable proof mission — high leverage when you are short on time.
              </p>
            </div>
          </div>
        </Panel>

        <Panel className="p-5 md:p-7">
          <form onSubmit={onCompare} className="space-y-4">
            {roleInputs.map((role, index) => (
              <div key={index} className="rounded-2xl border border-slate-200 bg-slate-50/40 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-extrabold text-slate-900">Opportunity {index + 1}</p>
                  {roleInputs.length > 2 && index > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setRoleInputs((current) =>
                          current.filter((_, itemIndex) => itemIndex !== index)
                        )
                      }
                      className="text-[11px] font-bold text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <input
                  value={role.title}
                  onChange={(event) =>
                    setRoleInputs((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, title: event.target.value } : item
                      )
                    )
                  }
                  placeholder="Role title"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-blue-400"
                />
                <textarea
                  value={role.description}
                  onChange={(event) =>
                    setRoleInputs((current) =>
                      current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, description: event.target.value } : item
                      )
                    )
                  }
                  rows={4}
                  minLength={80}
                  placeholder="Paste at least 80 characters from the job description..."
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs leading-5 outline-none focus:border-blue-400"
                />
              </div>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() =>
                  setRoleInputs((current) =>
                    current.length < 3 ? [...current, { title: 'Role C', description: '' }] : current
                  )
                }
                disabled={roleInputs.length >= 3}
                className="text-xs font-bold text-blue-700 hover:underline disabled:opacity-40"
              >
                + Add a third role
              </button>
              <button
                disabled={busy || roleInputs.some((role) => role.description.trim().length < 80)}
                className="inline-flex items-center gap-2 rounded-2xl bg-indigo-700 px-5 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-indigo-800 disabled:opacity-50"
              >
                {busy ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <GitBranch className="h-4 w-4" />
                )}
                Compare proof routes
              </button>
            </div>
          </form>
        </Panel>
      </div>

      {comparison?.success && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Panel className="space-y-6 p-5 md:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="rounded-2xl bg-emerald-50 p-2.5 text-emerald-700">
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-black text-slate-900">
                    Side-by-side skill overlap & pacing
                  </h3>
                  <p className="text-xs text-slate-500">{comparison.source}</p>
                </div>
              </div>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-800">
                Paced at {weeklyHours} hrs / week
              </span>
            </div>

            {/* Skill Overlap Visualization */}
            <div className="rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 via-white to-cyan-50/60 p-4 md:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-700" />
                  <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">
                    Shared skills overlap ({comparison.sharedSkills.length})
                  </p>
                </div>
                <span className="text-[11px] text-emerald-800">
                  Prove these once to advance multiple target roles together
                </span>
              </div>
              {comparison.sharedSkills.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {comparison.sharedSkills.map((skill) => (
                    <span
                      key={skill}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-emerald-800 shadow-xs"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-2 text-xs text-slate-600">
                  These role descriptions focus on distinct skill sets with no overlapping keywords detected.
                </p>
              )}
            </div>

            {/* Side-by-side Role Columns */}
            <div
              className={`grid gap-4 ${
                comparison.comparisons.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
              }`}
            >
              {comparison.comparisons.map((role) => {
                const liveWeeks =
                  role.estimatedProofHours > 0
                    ? Math.max(1, Math.ceil(role.estimatedProofHours / weeklyHours))
                    : 0;
                const sharedInRole = role.requirements.filter((r) => sharedSet.has(r.skill));
                const uniqueInRole = role.requirements.filter((r) => !sharedSet.has(r.skill));
                const matchedCount = role.requirements.filter((r) => r.state === 'project-evidence').length;
                const claimCount = role.requirements.filter((r) => r.state === 'profile-claim').length;

                return (
                  <div
                    key={role.title}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-200 hover:shadow-md"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-display text-base font-black text-slate-900">
                          {role.title}
                        </h4>
                        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-800">
                          {role.evidenceCoverage}% coverage
                        </span>
                      </div>

                      <div className="mt-3">
                        <SegmentedProgressBar
                          height="h-2.5"
                          segments={[
                            { key: 'proj', label: 'Project match', count: matchedCount, colorClass: 'bg-emerald-500' },
                            { key: 'claim', label: 'Profile claim', count: claimCount, colorClass: 'bg-amber-400' },
                            { key: 'gap', label: 'Needs proof', count: role.missingCount, colorClass: 'bg-slate-300' },
                          ]}
                        />
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                        <div className="rounded-xl bg-slate-50 p-2.5">
                          <p className="text-[9px] font-bold uppercase text-slate-500">Gaps</p>
                          <p className="mt-0.5 text-base font-black text-slate-900">{role.missingCount}</p>
                        </div>
                        <div className="rounded-xl bg-slate-50 p-2.5">
                          <p className="text-[9px] font-bold uppercase text-slate-500">Hours</p>
                          <p className="mt-0.5 text-base font-black text-slate-900">~{role.estimatedProofHours}h</p>
                        </div>
                        <div className="rounded-xl bg-indigo-50 p-2.5">
                          <p className="text-[9px] font-bold uppercase text-indigo-700">At {weeklyHours}h/w</p>
                          <p className="mt-0.5 text-base font-black text-indigo-900">~{liveWeeks}w</p>
                        </div>
                      </div>

                      {sharedInRole.length > 0 && (
                        <div className="mt-4">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">
                            Shared skills ({sharedInRole.length})
                          </p>
                          <div className="mt-2 space-y-1.5">
                            {sharedInRole.map((item) => {
                              const meta = effectiveStateMeta[item.state as EffectiveEvidenceState];
                              return (
                                <div key={item.key} className="flex items-center justify-between gap-2 text-xs">
                                  <span className="font-semibold text-slate-800">{item.skill}</span>
                                  <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${meta.pillClass}`}>
                                    {meta.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {uniqueInRole.length > 0 && (
                        <div className="mt-4">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                            Role-specific ({uniqueInRole.length})
                          </p>
                          <div className="mt-2 space-y-1.5">
                            {uniqueInRole.map((item) => {
                              const meta = effectiveStateMeta[item.state as EffectiveEvidenceState];
                              return (
                                <div key={item.key} className="flex items-center justify-between gap-2 text-xs">
                                  <span className="text-slate-700">{item.skill}</span>
                                  <span className={`rounded-full border px-2 py-0.5 text-[9px] font-bold ${meta.pillClass}`}>
                                    {meta.label}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onUseRole(role.title, roleInputs.find((i) => i.title === role.title)?.description || '')}
                      className="mt-5 inline-flex items-center gap-1.5 text-xs font-extrabold text-blue-700 hover:text-blue-900"
                    >
                      Load into Opportunity map <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </Panel>
        </motion.div>
      )}
    </div>
  );
};
