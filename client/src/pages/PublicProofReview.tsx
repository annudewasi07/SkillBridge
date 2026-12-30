import React, { useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, LoaderCircle, ShieldCheck, Star } from 'lucide-react';
import { getPublicMissionReview, submitPublicMissionReview } from '../services/api';

type Snapshot = NonNullable<Awaited<ReturnType<typeof getPublicMissionReview>>>['snapshot'];

export const PublicProofReview: React.FC<{ token: string }> = ({ token }) => {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [scores, setScores] = useState<number[]>([]);
  const [feedback, setFeedback] = useState('');
  const [message, setMessage] = useState('Loading this review request…');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    let active = true;
    getPublicMissionReview(token).then((result) => {
      if (!active) return;
      if (result?.success) { setSnapshot(result.snapshot); setScores(result.snapshot.rubric.map(() => 3)); }
      else setMessage(result?.error || 'This review request is unavailable or expired.');
    });
    return () => { active = false; };
  }, [token]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true);
    const result = await submitPublicMissionReview(token, scores, feedback);
    if (result?.success) setDone(true); else setMessage(result?.error || 'Could not submit this review. Refresh the link and try again.');
    setBusy(false);
  };
  return <main className="min-h-screen bg-slate-950 px-4 py-10 text-slate-900"><div className="mx-auto max-w-3xl"><div className="mb-6 flex items-center gap-3 text-white"><div className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-600"><ShieldCheck className="h-5 w-5" /></div><div><p className="text-sm font-black">SkillBridge Proof Arena</p><p className="text-[10px] text-slate-400">Anonymous work sample review</p></div></div>{snapshot ? <article className="overflow-hidden rounded-3xl bg-white shadow-2xl"><div className="bg-gradient-to-r from-[#123a70] to-cyan-700 p-6 text-white sm:p-8"><p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-cyan-100">Review request · {snapshot.skill}</p><h1 className="mt-2 text-2xl font-black">{snapshot.title}</h1><p className="mt-3 text-sm leading-6 text-blue-50">{snapshot.deliverable}</p></div><div className="space-y-6 p-5 sm:p-8">{snapshot.proofUrl && <a href={snapshot.proofUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm font-bold text-blue-800">Open submitted work <ExternalLink className="h-4 w-4" /></a>}<div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900">{snapshot.privacyNote} Please score only the work shown and offer specific, constructive feedback.</div>{done ? <div role="status" className="rounded-2xl bg-emerald-50 p-6 text-center"><CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" /><h2 className="mt-2 font-black text-emerald-900">Review submitted</h2><p className="mt-1 text-sm text-emerald-800">Thank you for helping someone improve their work.</p></div> : snapshot ? <form onSubmit={submit} className="space-y-5"><fieldset><legend className="text-sm font-black">Rate the rubric</legend><p className="mt-1 text-xs text-slate-500">1 = needs work · 2 = developing · 3 = solid · 4 = strong</p><div className="mt-4 space-y-3">{snapshot.rubric.map((item, index) => <div key={item} className="flex flex-col gap-3 rounded-xl border border-slate-200 p-3 sm:flex-row sm:items-center sm:justify-between"><span className="text-sm font-semibold text-slate-800">{item}</span><div className="flex gap-1" role="radiogroup" aria-label={`Score for ${item}`}>{[1, 2, 3, 4].map((score) => <button key={score} type="button" role="radio" aria-checked={scores[index] === score} aria-label={`${score} out of 4`} onClick={() => setScores((current) => current.map((value, itemIndex) => itemIndex === index ? score : value))} className={`grid h-9 w-9 place-items-center rounded-lg border text-xs font-bold ${scores[index] === score ? 'border-blue-700 bg-blue-700 text-white' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{score}</button>)}</div></div>)}</div></fieldset><label className="block text-sm font-bold">Constructive feedback<textarea required minLength={20} maxLength={1200} value={feedback} onChange={(event) => setFeedback(event.target.value)} rows={5} placeholder="What is working well? What is one practical next improvement?" className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 text-sm leading-6 outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-100" /></label>{message.startsWith('Loading') ? null : <p role="alert" className="text-xs text-rose-700">{message}</p>}<button disabled={busy || feedback.trim().length < 20} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-bold text-white disabled:opacity-50">{busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Star className="h-4 w-4" />}Submit anonymous review</button></form> : null}</div></article> : <div role="status" className="rounded-2xl border border-white/10 bg-white p-8 text-center text-sm text-slate-600">{message}</div>}<p className="mt-5 text-center text-[10px] text-slate-500">This one-time link expires after 14 days. SkillBridge does not verify reviewer identity.</p></div></main>;
};
