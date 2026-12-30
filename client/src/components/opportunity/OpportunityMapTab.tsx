import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  FileText,
  Flame,
  GitBranch,
  Lightbulb,
  LoaderCircle,
  Play,
  Sparkles,
} from 'lucide-react';
import { OpportunityWorkspace, ProofMission } from '../../services/api';
import { EmptyFirstStepBanner, EmptyWorkspaceGuide } from './ForgeEmptyStates';
import {
  EffectiveEvidenceState,
  effectiveStateMeta,
  EvidenceFilter,
  ForgeTab,
  getEffectiveEvidenceState,
  getMissionImpact,
  Panel,
  ProgressRing,
  SectionHeading,
  SegmentedProgressBar,
} from './forgeTypes';

const SAMPLE_ROLE_TITLE = 'Junior Full Stack Engineer';
const SAMPLE_ROLE_DESCRIPTION =
  'We are looking for a Junior Full Stack Engineer to build responsive React interfaces, design documented REST APIs with Node.js and Express, write SQL queries and schema migrations, add automated tests for critical user flows, and collaborate clearly via Git pull requests.';

export const OpportunityMapTab: React.FC<{
  workspace: OpportunityWorkspace | null;
  busy: boolean;
  showRoleForm: boolean;
  setShowRoleForm: React.Dispatch<React.SetStateAction<boolean>>;
  jobTitle: string;
  setJobTitle: (val: string) => void;
  jobDescription: string;
  setJobDescription: (val: string) => void;
  weeklyHours: number;
  setWeeklyHours: (val: number) => void;
  evidenceFilter: EvidenceFilter;
  setEvidenceFilter: (val: EvidenceFilter) => void;
  inProgressIds: string[];
  onToggleInProgress: (missionId: string) => void;
  onAnalyze: (event: React.FormEvent) => void;
  onSelectTab: (tab: ForgeTab) => void;
  onStartMissionFocus: (missionId: string) => void;
  onOpenConnectedModule: (view: 'resume' | 'mockinterview') => void;
}> = ({
  workspace,
  busy,
  showRoleForm,
  setShowRoleForm,
  jobTitle,
  setJobTitle,
  jobDescription,
  setJobDescription,
  weeklyHours,
  setWeeklyHours,
  evidenceFilter,
  setEvidenceFilter,
  inProgressIds,
  onToggleInProgress,
  onAnalyze,
  onSelectTab,
  onStartMissionFocus,
  onOpenConnectedModule,
}) => {
  const missions = workspace?.missions || [];
  const evidence = workspace?.evidence || [];
  const evidenceWithState = evidence.map((item) => ({
    item,
    effectiveState: getEffectiveEvidenceState(item, workspace, inProgressIds),
    linkedMission: missions.find(
      (candidate) =>
        candidate.id === `mission-${item.key}` ||
        candidate.skill.toLowerCase() === item.skill.toLowerCase()
    ),
  }));

  const counts = {
    all: evidenceWithState.length,
    proven: evidenceWithState.filter(
      (e) => e.effectiveState === 'project-evidence' || e.effectiveState === 'submitted-proof'
    ).length,
    inProgress: evidenceWithState.filter((e) => e.effectiveState === 'in-progress').length,
    profile: evidenceWithState.filter((e) => e.effectiveState === 'profile-claim').length,
    gap: evidenceWithState.filter((e) => e.effectiveState === 'gap').length,
  };

  const filteredEvidence = evidenceWithState.filter(({ effectiveState }) => {
    if (evidenceFilter === 'all') return true;
    if (evidenceFilter === 'project-evidence') {
      return effectiveState === 'project-evidence' || effectiveState === 'submitted-proof';
    }
    return effectiveState === evidenceFilter;
  });

  const submittedMissions = missions.filter((m) => m.status === 'submitted').length;
  const totalMissions = missions.length;
  const nextMission: ProofMission | undefined =
    missions.find((m) => m.status !== 'submitted' && inProgressIds.includes(m.id)) ||
    missions.find((m) => m.status !== 'submitted');

  const remainingHours = (workspace?.missions || [])
    .filter((m) => m.status !== 'submitted')
    .reduce((sum, m) => sum + (m.estimatedHours || 0), 0);
  const effectiveWeeks = remainingHours > 0 ? Math.max(1, Math.ceil(remainingHours / (workspace?.weeklyHours || weeklyHours))) : 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          eyebrow="Opportunity map"
          title={workspace ? 'Turn this role into a calm proof plan.' : 'Start with a target role.'}
          description={
            workspace
              ? 'See what this role asks for, what your work already demonstrates, and the single clearest next sample to ship.'
              : 'Paste a job description to map its stated requirements against the profile and project evidence in your workspace.'
          }
        />
        {workspace && (
          <button
            type="button"
            onClick={() => onSelectTab('time')}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 shadow-sm transition hover:border-blue-200 hover:text-blue-800"
          >
            <GitBranch className="h-4 w-4 text-blue-600" />
            Compare another role
          </button>
        )}
      </div>

      {workspace && (
        <Panel className="p-4 md:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-slate-500">
                Active target role · {workspace.opportunity?.source || 'student workspace'}
              </p>
              <h2 className="mt-1 font-display text-lg font-black tracking-tight text-slate-900">
                {workspace.opportunity?.title || 'Target opportunity'}
                {workspace.opportunity?.analyzedAt && (
                  <span className="ml-2 text-[11px] font-medium text-slate-500">
                    Analyzed {new Date(workspace.opportunity.analyzedAt).toLocaleDateString()}
                  </span>
                )}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowRoleForm((open) => !open)}
              className="inline-flex w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50/40"
            >
              <FileText className="h-4 w-4 text-blue-600" />
              {showRoleForm ? 'Close role editor' : 'Edit role details'}
            </button>
          </div>
        </Panel>
      )}

      {(!workspace || showRoleForm) && (
        <Panel className="border-blue-100 p-5 md:p-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <SectionHeading
              eyebrow={workspace ? 'Update your role map' : 'Map a role'}
              title={workspace ? 'Edit the job description' : 'Paste a job description'}
              description="Skills are identified from the text you provide. This is a transparent keyword map, not a live market feed or a hiring prediction."
            />
            {workspace && (
              <button
                type="button"
                onClick={() => {
                  setJobTitle(workspace.opportunity?.title || '');
                  setJobDescription(workspace.opportunity?.description || '');
                  setWeeklyHours(workspace.weeklyHours || 5);
                  setShowRoleForm(false);
                }}
                className="text-xs font-bold text-slate-500 underline underline-offset-2 hover:text-slate-800"
              >
                Cancel
              </button>
            )}
          </div>
          <form onSubmit={onAnalyze} className="mt-5 space-y-4">
            <label className="block text-xs font-bold text-slate-700">
              Role title
              <input
                value={jobTitle}
                onChange={(event) => setJobTitle(event.target.value)}
                maxLength={120}
                placeholder="e.g. Junior Backend Engineer"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />
            </label>
            <label className="block text-xs font-bold text-slate-700">
              Job description
              <textarea
                value={jobDescription}
                onChange={(event) => setJobDescription(event.target.value)}
                minLength={80}
                maxLength={16000}
                rows={workspace ? 6 : 8}
                placeholder="Paste responsibilities and requirements from a role you want..."
                className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-6 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100"
              />
            </label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <label className="block text-xs font-bold text-slate-700">
                Time available
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={weeklyHours}
                    onChange={(event) => {
                      const value = Number(event.target.value);
                      setWeeklyHours(value ? Math.min(20, Math.max(1, value)) : 1);
                    }}
                    className="w-20 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-blue-400"
                  />
                  <span className="text-slate-500">hours each week</span>
                </div>
              </label>
              <button
                disabled={busy || jobDescription.trim().length < 80}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-md shadow-blue-700/15 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                {workspace ? 'Update opportunity map' : 'Map this opportunity'}
              </button>
            </div>
            <p className="text-[11px] leading-5 text-slate-500">
              Your pasted description is saved only in your student workspace so you can revisit it. Avoid confidential hiring or personal data.
            </p>
          </form>
        </Panel>
      )}

      {workspace && (
        <>
          {submittedMissions === 0 && nextMission && (
            <EmptyFirstStepBanner
              totalMissions={totalMissions}
              completedMissions={submittedMissions}
              nextMissionTitle={nextMission.title}
              onStartFirst={() => onStartMissionFocus(nextMission.id)}
            />
          )}

          {/* Elevated Suggested Next Step Spotlight */}
          {nextMission ? (
            <motion.section
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative overflow-hidden rounded-3xl border border-blue-200 bg-gradient-to-br from-[#0c1e3d] via-[#143b78] to-[#1769aa] p-6 text-white shadow-lg shadow-blue-950/15 md:p-7"
            >
              <div className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 rounded-full bg-cyan-300/15 blur-2xl" />
              <div className="relative grid gap-6 lg:grid-cols-[1.4fr_0.6fr] lg:items-center">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-400/20 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-cyan-100 ring-1 ring-cyan-300/30">
                      <Flame className="h-3.5 w-3.5 text-cyan-200" /> Suggested next step
                    </span>
                    <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold text-blue-100">
                      {getMissionImpact(nextMission).label} · ~{nextMission.estimatedHours}h
                    </span>
                    {inProgressIds.includes(nextMission.id) && (
                      <span className="rounded-full bg-sky-400/25 px-2.5 py-1 text-[10px] font-bold text-sky-100">
                        Currently in progress
                      </span>
                    )}
                  </div>
                  <h2 className="mt-3 font-display text-2xl font-black tracking-tight text-white">
                    {nextMission.title}
                  </h2>
                  <p className="mt-2 max-w-2xl text-sm leading-6 text-blue-100">
                    {nextMission.deliverable}
                  </p>
                  <p className="mt-2 text-xs text-cyan-100/90">
                    Why this one: it closes a role requirement without a matching project record yet, and one small work sample updates your Evidence Graph and Proof Passport immediately.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onStartMissionFocus(nextMission.id)}
                      className="inline-flex items-center gap-2 rounded-2xl bg-white px-5 py-3 text-xs font-extrabold text-blue-950 shadow-sm transition hover:bg-blue-50"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      {inProgressIds.includes(nextMission.id) ? 'Continue in Focus mode' : 'Start mission in Focus mode'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleInProgress(nextMission.id)}
                      className="inline-flex items-center gap-2 rounded-2xl border border-white/25 bg-white/10 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/20"
                    >
                      {inProgressIds.includes(nextMission.id) ? 'Marked in progress' : 'Mark as in progress'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectTab('missions')}
                      className="text-xs font-bold text-cyan-100 underline underline-offset-4 hover:text-white"
                    >
                      View all {totalMissions} missions
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-widest text-cyan-100">
                        Mission progress
                      </p>
                      <p className="mt-1 text-2xl font-black text-white">
                        {submittedMissions} of {totalMissions}
                      </p>
                      <p className="text-[11px] text-blue-100">missions proven</p>
                    </div>
                    <ProgressRing
                      completed={submittedMissions}
                      total={Math.max(1, totalMissions)}
                      size={64}
                      strokeWidth={6}
                      trackColor="rgba(255,255,255,0.2)"
                      progressColor="#38bdf8"
                    />
                  </div>
                  <div className="mt-3 border-t border-white/15 pt-3 text-[11px] text-blue-100">
                    Gentle pace: <strong className="text-white">{weeklyHours}h/week</strong> → ~{effectiveWeeks} week{effectiveWeeks === 1 ? '' : 's'} remaining
                  </div>
                </div>
              </div>
            </motion.section>
          ) : (
            <Panel className="border-emerald-200 bg-gradient-to-br from-emerald-50 to-teal-50/60 p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" />
                  <div>
                    <h3 className="font-display text-lg font-black text-slate-900">
                      All mapped requirements have project records or submitted proof
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Great consistency. Share your Proof Passport snapshot, invite a reviewer on a mission, or explore an open practice brief.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab('passport')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-emerald-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  Open Proof Passport <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </Panel>
          )}

          {/* Segmented Coverage Bar + Status Strip */}
          <Panel className="p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-blue-700">
                  Evidence balance
                </p>
                <p className="mt-0.5 text-sm font-bold text-slate-900">
                  {counts.proven} of {counts.all} role requirements backed by project records or proof samples
                </p>
              </div>
              <span className="text-xs font-bold text-slate-500">
                {counts.inProgress > 0 ? `${counts.inProgress} in progress · ` : ''}
                {counts.gap} open to build
              </span>
            </div>
            <div className="mt-3">
              <SegmentedProgressBar
                height="h-3"
                segments={[
                  { key: 'proven', label: 'Project or proven', count: counts.proven, colorClass: 'bg-emerald-500' },
                  { key: 'in-progress', label: 'In progress', count: counts.inProgress, colorClass: 'bg-blue-500' },
                  { key: 'profile', label: 'Profile claim', count: counts.profile, colorClass: 'bg-amber-400' },
                  { key: 'gap', label: 'Evidence gap', count: counts.gap, colorClass: 'bg-slate-300' },
                ]}
              />
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {[
                { label: 'Proven / project', value: counts.proven, tone: 'text-emerald-700 bg-emerald-50/60 border-emerald-200/70' },
                { label: 'In progress', value: counts.inProgress, tone: 'text-blue-700 bg-blue-50/60 border-blue-200/70' },
                { label: 'Profile claims', value: counts.profile, tone: 'text-amber-700 bg-amber-50/60 border-amber-200/70' },
                { label: 'Ready to build', value: counts.gap, tone: 'text-slate-700 bg-slate-50 border-slate-200' },
              ].map((stat) => (
                <div key={stat.label} className={`rounded-2xl border px-3.5 py-3 ${stat.tone}`}>
                  <p className="text-2xl font-black tracking-tight">{stat.value}</p>
                  <p className="mt-0.5 text-[11px] font-semibold">{stat.label}</p>
                </div>
              ))}
            </div>
          </Panel>

          <div className="grid gap-5 xl:grid-cols-[1.3fr_0.7fr]">
            <Panel className="p-5 md:p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-blue-700">
                    Requirements from your role
                  </p>
                  <h2 className="mt-1 font-display text-lg font-black text-slate-900">
                    Skills and evidence map
                  </h2>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {evidence.length} skill categories mapped
                </span>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="Filter skills by evidence status">
                {([
                  { id: 'all', label: `All (${counts.all})` },
                  { id: 'gap', label: `Needs proof (${counts.gap})` },
                  { id: 'in-progress', label: `In progress (${counts.inProgress})` },
                  { id: 'profile-claim', label: `Profile claim (${counts.profile})` },
                  { id: 'project-evidence', label: `Project / proven (${counts.proven})` },
                ] as Array<{ id: EvidenceFilter; label: string }>).map((filter) => (
                  <button
                    type="button"
                    key={filter.id}
                    aria-pressed={evidenceFilter === filter.id}
                    onClick={() => setEvidenceFilter(filter.id)}
                    className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                      evidenceFilter === filter.id
                        ? 'border-blue-300 bg-blue-50 text-blue-800 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>

              {filteredEvidence.length ? (
                <div className="mt-4 space-y-3">
                  {filteredEvidence.map(({ item, effectiveState, linkedMission }, index) => {
                    const meta = effectiveStateMeta[effectiveState as EffectiveEvidenceState];
                    const StatusIcon = meta.icon;
                    return (
                      <article
                        key={item.key}
                        className={`rounded-2xl border p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-md ${meta.cardTint}`}
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="flex items-start gap-3">
                            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-white/90 text-[11px] font-black text-slate-700 ring-1 ring-slate-200/80">
                              {String(index + 1).padStart(2, '0')}
                            </span>
                            <div>
                              <h3 className="text-sm font-extrabold text-slate-900">{item.skill}</h3>
                              <p className="mt-0.5 text-[11px] text-slate-500">
                                Mentioned {item.mentions} time{item.mentions === 1 ? '' : 's'} in this description
                              </p>
                            </div>
                          </div>
                          <span
                            className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${meta.pillClass}`}
                          >
                            <StatusIcon className="h-3.5 w-3.5" />
                            {meta.label}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-col gap-2 border-t border-slate-200/60 pt-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0">
                            {linkedMission?.status === 'submitted' ? (
                              <p className="text-[11px] font-medium text-teal-800">
                                Proof sample submitted ({linkedMission.attempts?.length || 1} attempt{(linkedMission.attempts?.length || 1) === 1 ? '' : 's'}) · student-submitted until reviewed
                              </p>
                            ) : item.sources.length ? (
                              item.sources.map((source, sourceIndex) => (
                                <p key={`${source.type}-${sourceIndex}`} className="text-[11px] leading-5 text-slate-600">
                                  <span className="font-bold">{source.type}</span>
                                  {source.title ? ` · ${source.title}` : ''} · {source.status}
                                </p>
                              ))
                            ) : (
                              <p className="text-[11px] leading-5 text-slate-500">{item.note}</p>
                            )}
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            {linkedMission && linkedMission.status !== 'submitted' && (
                              <button
                                type="button"
                                onClick={() => onToggleInProgress(linkedMission.id)}
                                className={`rounded-lg border px-2.5 py-1 text-[10px] font-bold transition ${
                                  inProgressIds.includes(linkedMission.id)
                                    ? 'border-blue-300 bg-blue-100/70 text-blue-800'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-blue-200'
                                }`}
                              >
                                {inProgressIds.includes(linkedMission.id) ? 'In progress' : 'Mark in progress'}
                              </button>
                            )}
                            {effectiveState !== 'project-evidence' && (
                              <button
                                type="button"
                                onClick={() =>
                                  linkedMission ? onStartMissionFocus(linkedMission.id) : onSelectTab('missions')
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-extrabold text-blue-700 hover:text-blue-900"
                              >
                                {linkedMission?.status === 'submitted' ? 'Review proof' : 'Build proof'}
                                <ArrowRight className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center text-xs text-slate-500">
                  No skills match this filter right now. Try selecting another evidence state above.
                </div>
              )}

              <div className="mt-4 flex items-start gap-2.5 rounded-2xl bg-slate-50 p-3.5 text-[11px] leading-5 text-slate-600">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>
                  Text matches are leads for review. SkillBridge has not independently verified profile claims or project work.
                </span>
              </div>
            </Panel>

            <aside className="space-y-4">
              <Panel className="p-5">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
                  At-a-glance status key
                </p>
                <div className="mt-3 space-y-2.5">
                  {(['project-evidence', 'submitted-proof', 'in-progress', 'profile-claim', 'gap'] as EffectiveEvidenceState[]).map((key) => {
                    const meta = effectiveStateMeta[key];
                    const Icon = meta.icon;
                    return (
                      <div key={key} className="flex items-center justify-between gap-2">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${meta.pillClass}`}>
                          <Icon className="h-3 w-3" />
                          {meta.label}
                        </span>
                        <span className="text-[11px] text-slate-500">{meta.shortDesc}</span>
                      </div>
                    );
                  })}
                </div>
              </Panel>

              <Panel className="border-indigo-100 bg-gradient-to-br from-indigo-50/90 to-cyan-50/90 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-700">
                      Gentle weekly plan
                    </p>
                    <h3 className="mt-1 font-display text-lg font-black text-slate-900">
                      {remainingHours > 0
                        ? `About ${effectiveWeeks} week${effectiveWeeks === 1 ? '' : 's'}`
                        : 'Plan complete'}
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      {remainingHours > 0
                        ? `${remainingHours} estimated hours left at ${workspace.weeklyHours}h/week — roughly 1 focused sample every few days.`
                        : 'You have submitted evidence for all planned missions.'}
                    </p>
                  </div>
                  <Clock3 className="h-5 w-5 shrink-0 text-indigo-700" />
                </div>
                <p className="mt-2 text-[10px] leading-4 text-slate-500">
                  {workspace.timeMachine?.confidence || 'planning estimate; actual time varies'}.
                </p>
                <button
                  type="button"
                  onClick={() => onSelectTab('time')}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-extrabold text-indigo-800 hover:text-indigo-950"
                >
                  Adjust weekly pace or compare roles <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </Panel>

              <Panel className="p-5">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-slate-500">
                  Use this role across SkillBridge
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Carry your target role keywords directly into your resume or mock interview.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenConnectedModule('resume')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800"
                  >
                    Tailor resume <ArrowRight className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenConnectedModule('mockinterview')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-800"
                  >
                    Practice interview <ArrowRight className="h-3 w-3" />
                  </button>
                </div>
              </Panel>
            </aside>
          </div>
        </>
      )}

      {!workspace && (
        <EmptyWorkspaceGuide
          onPasteSample={() => {
            setJobTitle(SAMPLE_ROLE_TITLE);
            setJobDescription(SAMPLE_ROLE_DESCRIPTION);
          }}
          onBrowseBriefs={() => onSelectTab('missions')}
        />
      )}
    </div>
  );
};
