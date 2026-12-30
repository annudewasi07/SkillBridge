import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ChevronDown,
  ExternalLink,
  Network,
  Play,
  ShieldCheck,
} from 'lucide-react';
import { OpportunityWorkspace } from '../../services/api';
import {
  EffectiveEvidenceState,
  effectiveStateMeta,
  ForgeTab,
  getEffectiveEvidenceState,
  Panel,
  SectionHeading,
} from './forgeTypes';

export const EvidenceGraphTab: React.FC<{
  workspace: OpportunityWorkspace | null;
  graphQuery: string;
  setGraphQuery: (q: string) => void;
  inProgressIds: string[];
  onStartMissionFocus: (missionId: string) => void;
  onSelectTab: (tab: ForgeTab) => void;
}> = ({
  workspace,
  graphQuery,
  setGraphQuery,
  inProgressIds,
  onStartMissionFocus,
  onSelectTab,
}) => {
  const [expandedKeys, setExpandedKeys] = useState<Record<string, boolean>>({});

  const toggleExpand = (key: string) => {
    setExpandedKeys((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const items = (workspace?.evidence || []).filter((item) =>
    item.skill.toLowerCase().includes(graphQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <SectionHeading
          eyebrow="04 · Follow the evidence"
          title="Evidence graph"
          description="Trace each role requirement from its source in your account through proof work and any reviewer notes. Hover or expand any trail to inspect details."
        />
        <label className="text-xs font-bold text-slate-600">
          Filter skills
          <input
            value={graphQuery}
            onChange={(event) => setGraphQuery(event.target.value)}
            placeholder="Search evidence..."
            className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm outline-none transition focus:border-blue-400 focus:ring-4 focus:ring-blue-100 md:w-64"
          />
        </label>
      </div>

      {!workspace ? (
        <Panel className="border-blue-100 bg-gradient-to-br from-blue-50/50 via-white to-cyan-50/40 p-8 text-center">
          <Network className="mx-auto h-7 w-7 text-blue-600" />
          <h3 className="mt-3 font-display text-lg font-black text-slate-900">
            Your evidence lineage appears here
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-600">
            Map a target role first so we can connect each requirement to your project records, proof missions, and reviewer trail.
          </p>
          <button
            type="button"
            onClick={() => onSelectTab('map')}
            className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800"
          >
            Map a role <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </Panel>
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const effectiveState = getEffectiveEvidenceState(item, workspace, inProgressIds);
            const meta = effectiveStateMeta[effectiveState as EffectiveEvidenceState];
            const StatusIcon = meta.icon;
            const linked = (workspace.missions || []).filter(
              (mission) =>
                mission.id === `mission-${item.key}` ||
                mission.skill.toLowerCase().includes(item.skill.toLowerCase())
            );
            const attempts = linked.flatMap((mission) =>
              (mission.attempts || []).map((attempt, index) => ({ mission, attempt, index }))
            );
            const hasProofWork = linked.some((m) => m.status === 'submitted');
            const hasInProgress = linked.some((m) => inProgressIds.includes(m.id));
            const hasReviews = attempts.some((a) => (a.attempt.reviews?.length || 0) > 0);
            const isExpanded = Boolean(expandedKeys[item.key]);

            const nodes = [
              {
                step: '1. Role requirement',
                title: item.skill,
                subtitle: `${item.mentions} mention${item.mentions === 1 ? '' : 's'}`,
                active: true,
                ring: 'border-blue-300 bg-blue-50/70 text-blue-900',
                dot: 'bg-blue-600',
              },
              {
                step: '2. Evidence source',
                title: (item.sources || []).length ? item.sources[0].type : 'No source matched yet',
                subtitle: (item.sources || []).length
                  ? item.sources[0].title || item.sources[0].status
                  : 'Waiting for work sample',
                active: (item.sources || []).length > 0,
                ring:
                  item.state === 'project-evidence'
                    ? 'border-emerald-300 bg-emerald-50/70 text-emerald-900'
                    : item.state === 'profile-claim'
                    ? 'border-amber-300 bg-amber-50/70 text-amber-900'
                    : 'border-slate-200 bg-slate-50 text-slate-600',
                dot:
                  item.state === 'project-evidence'
                    ? 'bg-emerald-500'
                    : item.state === 'profile-claim'
                    ? 'bg-amber-500'
                    : 'bg-slate-400',
              },
              {
                step: '3. Proof work',
                title: hasProofWork
                  ? 'Sample submitted'
                  : hasInProgress
                  ? 'In progress'
                  : linked.length
                  ? 'Mission ready'
                  : 'No mission yet',
                subtitle: linked[0]?.title || 'Create in Proof Arena',
                active: hasProofWork || hasInProgress,
                ring: hasProofWork
                  ? 'border-teal-300 bg-teal-50/75 text-teal-900'
                  : hasInProgress
                  ? 'border-sky-300 bg-sky-50/75 text-sky-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600',
                dot: hasProofWork ? 'bg-teal-500' : hasInProgress ? 'bg-sky-500' : 'bg-slate-400',
              },
              {
                step: '4. Reviewer trail',
                title: hasReviews
                  ? 'Feedback received'
                  : attempts.length
                  ? 'Awaiting reviewer'
                  : 'Not shared yet',
                subtitle: hasReviews
                  ? `${attempts.reduce((n, a) => n + (a.attempt.reviews?.length || 0), 0)} anonymous note(s)`
                  : '14-day single-use link',
                active: hasReviews,
                ring: hasReviews
                  ? 'border-violet-300 bg-violet-50/75 text-violet-900'
                  : 'border-slate-200 bg-slate-50 text-slate-600',
                dot: hasReviews ? 'bg-violet-500' : 'bg-slate-300',
              },
            ];

            return (
              <Panel
                key={item.key}
                className="overflow-hidden transition duration-200 hover:border-blue-200 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => toggleExpand(item.key)}
                  aria-expanded={isExpanded}
                  className="w-full p-5 text-left transition hover:bg-slate-50/50"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-bold ${meta.pillClass}`}
                      >
                        <StatusIcon className="h-3.5 w-3.5" />
                        {meta.label}
                      </span>
                      <h3 className="font-display text-base font-black text-slate-900">
                        {item.skill}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500">
                      {isExpanded ? 'Hide details' : 'Inspect trail'}
                      <ChevronDown
                        className={`h-4 w-4 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  </div>

                  {/* Visual Horizontal 4-Stage Pipeline */}
                  <div className="mt-4 grid gap-2 md:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] md:items-center">
                    {nodes.map((node, nodeIdx) => (
                      <React.Fragment key={node.step}>
                        <div className={`rounded-2xl border p-3 transition ${node.ring}`}>
                          <div className="flex items-center gap-1.5">
                            <span className={`h-2 w-2 rounded-full ${node.dot}`} />
                            <p className="text-[9px] font-extrabold uppercase tracking-wider opacity-75">
                              {node.step}
                            </p>
                          </div>
                          <p className="mt-1 truncate text-xs font-extrabold">{node.title}</p>
                          <p className="mt-0.5 truncate text-[10px] opacity-80">{node.subtitle}</p>
                        </div>
                        {nodeIdx < nodes.length - 1 && (
                          <div className="hidden items-center justify-center md:flex">
                            <div className="flex items-center">
                              <span
                                className={`h-0.5 w-4 rounded-full ${
                                  nodes[nodeIdx + 1].active ? 'bg-blue-400' : 'bg-slate-200'
                                }`}
                              />
                              <ArrowRight
                                className={`h-3.5 w-3.5 ${
                                  nodes[nodeIdx + 1].active ? 'text-blue-500' : 'text-slate-300'
                                }`}
                              />
                            </div>
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden border-t border-slate-100 bg-slate-50/70"
                    >
                      <div className="grid gap-4 p-5 md:grid-cols-3">
                        <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                            Source breakdown
                          </p>
                          <p className="mt-1.5 text-xs leading-5 text-slate-600">{item.note}</p>
                          {(item.sources || []).map((source, idx) => (
                            <p key={idx} className="mt-2 text-[11px] font-semibold text-slate-700">
                              • {source.type}
                              {source.title ? ` (${source.title})` : ''} · {source.status}
                            </p>
                          ))}
                        </div>

                        <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                            Linked proof work
                          </p>
                          {linked.length ? (
                            <div className="mt-2 space-y-2">
                              {linked.map((mission) => (
                                <div key={mission.id} className="text-xs text-slate-700">
                                  <p className="font-bold">{mission.title}</p>
                                  <p className="text-[11px] text-slate-500">
                                    {mission.status === 'submitted'
                                      ? `${mission.attempts?.length || 1} submission(s)`
                                      : inProgressIds.includes(mission.id)
                                      ? 'Marked in progress'
                                      : 'Mission planned'}
                                  </p>
                                  <div className="mt-2 flex flex-wrap gap-2">
                                    {mission.proofUrl && (
                                      <a
                                        href={mission.proofUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-700 underline"
                                      >
                                        Open sample <ExternalLink className="h-3 w-3" />
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => onStartMissionFocus(mission.id)}
                                      className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 hover:text-blue-700"
                                    >
                                      <Play className="h-3 w-3" /> Open in Focus mode
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-2 text-xs text-slate-500">
                              No mission linked yet. Add a brief in Proof Arena to generate one.
                            </p>
                          )}
                        </div>

                        <div className="rounded-2xl border border-slate-200/80 bg-white p-4">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
                            Reviewer notes
                          </p>
                          {attempts.length ? (
                            <div className="mt-2 space-y-2">
                              {attempts.map(({ mission, attempt, index }) => (
                                <div key={attempt.id} className="rounded-xl bg-slate-50 p-2.5">
                                  <p className="text-[10px] font-bold text-slate-700">
                                    {mission.title} · attempt {index + 1}
                                  </p>
                                  {attempt.reviews?.length ? (
                                    attempt.reviews.map((rev) => (
                                      <p key={rev.id} className="mt-1 text-[11px] leading-4 text-slate-600">
                                        “{rev.feedback}”
                                      </p>
                                    ))
                                  ) : (
                                    <p className="mt-1 text-[10px] text-slate-500">
                                      Awaiting external reviewer feedback
                                    </p>
                                  )}
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-2 text-xs text-slate-500">
                              No reviewer notes yet. Invites expire in 14 days and hide your private reflections.
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Panel>
            );
          })}
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-2xl border border-amber-100 bg-amber-50 p-4 text-xs leading-5 text-amber-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
        <p>
          Graph links are based on text matches and your own submissions. Anonymous reviews are self-reported, and reviewer identities are not verified.
        </p>
      </div>
    </div>
  );
};
