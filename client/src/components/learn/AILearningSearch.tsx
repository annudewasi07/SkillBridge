import React, { FormEvent, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Check, Clock3, LoaderCircle, Search, Sparkles, WandSparkles } from 'lucide-react';
import { searchLearningModulesAI } from '../../services/api';

export interface SearchModule {
  id: string;
  title: string;
  platform: string;
  type: string;
  url: string;
  duration: string;
  difficulty: string;
  targetRole: string;
  targetRoles?: string[];
  roadmapSkill?: string;
  skills?: string[];
  moduleLabel?: string;
  learningOutcome?: string;
}

interface AILearningSearchProps {
  modules: SearchModule[];
  targetRole?: string;
}

const QUICK_PROMPTS = [
  'I want to build a full-stack web app from the basics',
  'Prepare me for an AI engineering internship',
  'I need practical cybersecurity labs for beginners'
];

export const AILearningSearch: React.FC<AILearningSearchProps> = ({ modules, targetRole }) => {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [resultIds, setResultIds] = useState<string[]>([]);
  const [searchMode, setSearchMode] = useState<'ai' | 'catalog' | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const moduleById = useMemo(() => new Map(modules.map((module) => [module.id, module])), [modules]);
  const results = resultIds.map((id) => moduleById.get(id)).filter((module): module is SearchModule => Boolean(module));

  const handleSearch = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanQuery = query.trim();
    if (!cleanQuery || loading) return;

    setLoading(true);
    setError('');
    setHasSearched(false);
    try {
      const response = await searchLearningModulesAI({
        query: cleanQuery,
        targetRole,
        modules: modules.map(({ id, title, platform, type, difficulty, targetRole: role, targetRoles: roles, roadmapSkill, skills, moduleLabel, learningOutcome }) => ({
          id,
          title,
          platform,
          type,
          difficulty,
          targetRole: role,
          targetRoles: roles,
          roadmapSkill,
          skills,
          moduleLabel,
          learningOutcome
        }))
      });
      if (!response?.success) {
        setResultIds([]);
        setSearchMode(null);
        setError(response?.error || 'Could not search the learning catalog. Please try again.');
        return;
      }
      setResultIds((response.moduleIds || []).filter((id) => moduleById.has(id)));
      setSearchMode(response.mode || 'catalog');
      setHasSearched(true);
    } catch {
      setError('Learning search is temporarily unavailable. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="relative overflow-hidden rounded-[28px] border border-indigo-200 bg-gradient-to-br from-[#111a3d] via-[#172554] to-[#263c80] p-5 text-white shadow-xl shadow-indigo-950/10 sm:p-7">
      <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-cyan-300/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-violet-400/10 blur-3xl" />

      <div className="relative z-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10 shadow-inner shadow-white/10">
              <WandSparkles className="h-5 w-5 text-cyan-200" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-cyan-200/20 bg-cyan-200/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-cyan-100">Premium learning tool</span>
                {searchMode && <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-blue-100">{searchMode === 'ai' ? 'AI ranked' : 'Smart catalog match'}</span>}
              </div>
              <h2 className="mt-2 text-xl font-black tracking-tight sm:text-2xl">AI Learning Search</h2>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-blue-100/80">Describe what you want to achieve. SkillBridge finds a focused learning path from the modules already in the catalog.</p>
            </div>
          </div>
          <div className="inline-flex shrink-0 items-center gap-2 self-start rounded-2xl border border-white/10 bg-white/[0.06] px-3 py-2 text-[11px] font-semibold text-blue-100/80">
            <BookOpen className="h-3.5 w-3.5 text-cyan-200" /> Catalog-grounded results
          </div>
        </div>

        <form onSubmit={handleSearch} className="mt-6">
          <label htmlFor="ai-learning-search-query" className="mb-2 block text-xs font-bold text-blue-50">What do you want to learn or build?</label>
          <div className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-white p-2 shadow-xl shadow-slate-950/10 sm:flex-row sm:items-end">
            <textarea
              id="ai-learning-search-query"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="For example: I know Python basics and want to build my first machine learning project..."
              rows={2}
              maxLength={400}
              className="min-h-[66px] flex-1 resize-y rounded-xl bg-transparent px-3 py-2.5 text-sm font-medium text-slate-900 outline-none placeholder:text-slate-400"
            />
            <button type="submit" disabled={!query.trim() || loading} className="flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-extrabold text-white shadow-md shadow-blue-900/20 transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50">
              {loading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
              {loading ? 'Searching…' : 'Find my path'}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="mr-1 text-[10px] font-bold uppercase tracking-wider text-blue-200/70">Try</span>
            {QUICK_PROMPTS.map((prompt) => (
              <button key={prompt} type="button" onClick={() => setQuery(prompt)} className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-1.5 text-left text-[10px] font-semibold text-blue-50/90 transition hover:border-cyan-200/40 hover:bg-white/10">
                {prompt}
              </button>
            ))}
          </div>
        </form>

        {error && <p role="alert" className="mt-4 rounded-xl border border-rose-200/20 bg-rose-300/10 px-4 py-3 text-xs font-semibold text-rose-100">{error}</p>}

        {hasSearched && (
          <div className="mt-6 border-t border-white/10 pt-5">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.16em] text-cyan-200">Your suggested sequence</p>
                <h3 className="mt-1 text-base font-extrabold">{results.length ? `${results.length} modules selected for your goal` : 'No close matches found'}</h3>
              </div>
              {targetRole && <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[10px] font-bold text-blue-100">Role focus · {targetRole}</span>}
            </div>

            {results.length ? (
              <ol className="grid gap-3 lg:grid-cols-2">
                {results.map((module, index) => (
                  <li key={module.id} className="flex min-w-0 gap-3 rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-sm transition hover:border-cyan-200/30 hover:bg-white/[0.1]">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-200/10 text-xs font-black text-cyan-100 ring-1 ring-cyan-100/15">{String(index + 1).padStart(2, '0')}</span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-200">{module.moduleLabel || module.roadmapSkill || module.type}</span>
                        <span className="text-[10px] text-blue-100/60">{module.platform}</span>
                      </div>
                      <h4 className="mt-1 text-sm font-extrabold leading-snug text-white">{module.title}</h4>
                      {module.learningOutcome && <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-blue-100/75">{module.learningOutcome}</p>}
                      <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] font-semibold text-blue-100/70">
                        <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{module.duration}</span>
                        <span>·</span><span>{module.difficulty}</span>
                      </div>
                      <a href={module.url} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-cyan-200 transition hover:text-white">
                        Open module <ArrowRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  </li>
                ))}
              </ol>
            ) : (
              <p className="rounded-2xl border border-dashed border-white/15 bg-white/[0.04] px-4 py-5 text-sm text-blue-100/75">Try describing a skill, role, project, or learning goal in a different way.</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
