import React, { useEffect, useRef, useState } from 'react';
import {
  API_BASE,
  submitInterviewAnswer,
  startInterviewSession,
  getNextInterviewQuestion,
  summarizeInterview,
  getStudentDashboardData,
  InterviewQuestion
} from '../services/api';
import { Bot, Mic, Send, Sparkles, Trophy, CheckCircle2, AlertCircle, RefreshCw, Volume2, Clock3, History, ShieldAlert } from 'lucide-react';
import { motion } from 'framer-motion';

type Mode = 'HR' | 'Technical' | 'Behavioral' | 'Panel';
type Difficulty = 'Easy' | 'Medium' | 'Hard';

type InterviewResponse = {
  questionId: string;
  question: string;
  answer: string;
  mode: string;
  difficulty: string;
  isFollowUp?: boolean;
  evaluation: any;
  elapsedSeconds: number;
};
type HistoryItem = {
  id: string;
  createdAt: string;
  role: string;
  style: string;
  score: number;
  readiness: string;
  result?: string;
};

const HISTORY_KEY = 'pathfinder_interview_history';
const RESUME_KEY = 'pathfinder_resume';
const ROLE_OPTIONS = [
  'Full Stack Developer',
  'Frontend Developer',
  'Backend Developer',
  'Software Engineer',
  'Java Developer',
  'Python Developer',
  'Data Analyst',
  'Data Scientist',
  'DevOps Engineer',
  'Cybersecurity Analyst',
  'Cloud Engineer',
  'Mobile App Developer'
];

function getStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) as T : fallback;
  } catch {
    return fallback;
  }
}

export const MockInterviewPage: React.FC = () => {
  const [mode, setMode] = useState<Mode>('Technical');
  const [difficulty, setDifficulty] = useState<Difficulty>('Medium');
  const [questionCount, setQuestionCount] = useState(3);
  const [timeLimit, setTimeLimit] = useState(120);
  const [useResume, setUseResume] = useState(true);
  const [targetRole, setTargetRole] = useState('Full Stack Developer');
  const [resumeData, setResumeData] = useState<any>(() => getStoredJson<any>(RESUME_KEY, null));

  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [currentQuestions, setCurrentQuestions] = useState<InterviewQuestion[]>([]);
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<any>(null);
  const [responses, setResponses] = useState<InterviewResponse[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() => getStoredJson(HISTORY_KEY, []));
  const [remainingSeconds, setRemainingSeconds] = useState(timeLimit);
  const [questionStartedAt, setQuestionStartedAt] = useState(Date.now());
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [sttMode, setSttMode] = useState<'browser' | 'whisper'>('browser');
  const [retrySnapshot, setRetrySnapshot] = useState<any>(null);
  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const autoSubmitRef = useRef(false);
  const isListeningRef = useRef(false);

  const currentQuestion = currentQuestions[currentQuestionIdx];
  const currentRound = currentQuestion?.mode || (mode === 'Panel' ? 'Panel' : mode);
  const resumeAvailable = !!resumeData && !!(resumeData.skills?.length || resumeData.projects?.length || resumeData.experience?.length);
  const transcriptForApi = responses.map(r => ({
    question: r.question,
    answer: r.answer,
    mode: r.mode,
    difficulty: r.difficulty,
    isFollowUp: r.isFollowUp,
    evaluation: r.evaluation
  }));
  const primaryCompleted = responses.filter(r => !r.isFollowUp).length;

  useEffect(() => {
    let active = true;
    let opportunityRole = '';
    try {
      const context = JSON.parse(sessionStorage.getItem('pathfinder_opportunity_context') || 'null');
      if (typeof context?.title === 'string') opportunityRole = context.title;
    } catch {}
    getStudentDashboardData().then(data => {
      if (active && (opportunityRole || data?.student?.targetCareer)) setTargetRole(opportunityRole || data.student.targetCareer);
    });
    const refreshResume = () => {
      setResumeData(getStoredJson<any>(RESUME_KEY, null));
    };
    refreshResume();
    window.addEventListener('storage', refreshResume);
    return () => {
      active = false;
      window.removeEventListener('storage', refreshResume);
    };
  }, []);

  useEffect(() => {
    if (!isSessionActive || !currentQuestion) return;
    setRemainingSeconds(timeLimit);
    setQuestionStartedAt(Date.now());
    setRetrySnapshot(null);
    autoSubmitRef.current = false;
  }, [currentQuestionIdx, currentQuestion?.id, isSessionActive, timeLimit]);

  useEffect(() => {
    if (!isSessionActive || !currentQuestion) return;
    const timer = window.setInterval(() => {
      setRemainingSeconds(prev => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!autoSubmitRef.current && !isEvaluating) {
            autoSubmitRef.current = true;
            handleSubmitAnswer(true);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isSessionActive, currentQuestion?.id, isEvaluating]);

  useEffect(() => {
    return () => {
      isListeningRef.current = false;
      try { recognitionRef.current?.stop?.(); } catch {}
      try { mediaRecorderRef.current?.stop?.(); } catch {}
    };
  }, []);

  const handleStartSession = async () => {
    setIsStarting(true);
    setSummary(null);
    setResponses([]);
    setFeedback(null);
    setCurrentQuestionIdx(0);
    setAnswer('');
    const session = await startInterviewSession({
      mode,
      difficulty,
      role: targetRole,
      count: questionCount,
      questionType: 'standard',
      resumeContext: useResume && resumeAvailable ? resumeData : undefined
    });
    setCurrentQuestions(session.questions || (session.firstQuestion ? [session.firstQuestion] : []));
    setIsSessionActive(true);
    setIsStarting(false);
  };

  const handleNextQuestion = async (nextDifficulty: Difficulty, currentResponse: InterviewResponse, nextPrimaryIndex: number) => {
    if (nextPrimaryIndex >= questionCount) return;
    setIsEvaluating(true);
    const next = await getNextInterviewQuestion({
      mode,
      difficulty: nextDifficulty,
      role: targetRole,
      questionType: 'standard',
      history: [...transcriptForApi, {
        question: currentResponse.question,
        answer: currentResponse.answer,
        mode: currentResponse.mode,
        evaluation: currentResponse.evaluation
      }],
      questionIndex: nextPrimaryIndex,
      resumeContext: useResume && resumeAvailable ? resumeData : undefined
    });
    setCurrentQuestions(prev => [...prev, next]);
    setCurrentQuestionIdx(prev => prev + 1);
    setAnswer('');
    setFeedback(null);
    setIsEvaluating(false);
  };

  const finishSession = async (finalResponses = responses) => {
    if (!finalResponses.length) {
      setIsSessionActive(false);
      return;
    }
    setIsEvaluating(true);
    const result = await summarizeInterview({
      role: targetRole,
      interviewStyle: mode === 'Panel' ? 'Full Panel Loop' : `${mode} Round`,
      transcript: finalResponses.map(r => ({
        question: r.question,
        answer: r.answer,
        mode: r.mode,
        difficulty: r.difficulty,
            evaluation: r.evaluation
      })),
      resumeContext: useResume && resumeAvailable ? resumeData : undefined
    });
    setSummary(result);
    setIsSessionActive(false);
    setIsEvaluating(false);
    const item: HistoryItem = {
      id: `ih-${Date.now()}`,
      createdAt: new Date().toISOString(),
      role: targetRole,
      style: mode === 'Panel' ? 'Full Panel Loop' : `${mode} Round`,
      score: result.overallScore || 0,
      readiness: result.readiness || 'NOT READY',
      result: result.result || (result.readiness === 'READY' ? 'PASS' : result.readiness === 'BORDERLINE' ? 'CONDITIONAL' : 'FAIL')
    };
    const nextHistory = [item, ...history].slice(0, 10);
    setHistory(nextHistory);
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(nextHistory)); } catch {}
  };

  const handleSubmitAnswer = async (forced = false) => {
    if (!currentQuestion || (!answer.trim() && !forced)) return;
    const finalAnswer = answer.trim();
    setIsEvaluating(true);
    const elapsedSeconds = Math.max(0, Math.round((Date.now() - questionStartedAt) / 1000));
    const fillerCount = (finalAnswer.match(/\b(um|uh|like|you know|basically|actually|sort of|kind of)\b/gi) || []).length;
    const prior = responses.find(r => r.questionId === currentQuestion.id);
    if (prior) setRetrySnapshot(prior.evaluation);
    const result = await submitInterviewAnswer({
      question: currentQuestion.question,
      answer: finalAnswer,
      mode: currentRound,
      difficulty: currentQuestion.difficulty as Difficulty,
      role: targetRole,
      questionType: 'standard',
      resumeContext: useResume && resumeAvailable ? resumeData : undefined,
      previousAnswer: prior?.answer || '',
      elapsedSeconds,
      fillerCount,
      isFollowUp: !!currentQuestion.isFollowUp,
      parentQuestion: currentQuestion.parentQuestion || '',
      followUpAlreadyAsked: !!currentQuestion.isFollowUp
    });
    const response: InterviewResponse = {
      questionId: currentQuestion.id,
      question: currentQuestion.question,
      answer: finalAnswer,
      mode: currentRound,
      difficulty: currentQuestion.difficulty,
      isFollowUp: !!currentQuestion.isFollowUp,
      evaluation: result,
      elapsedSeconds
    };
    const nextResponses = prior
      ? responses.map(r => r.questionId === currentQuestion.id ? response : r)
      : [...responses, response];
    setResponses(nextResponses);
    setFeedback(result);
    setIsEvaluating(false);
    setRemainingSeconds(timeLimit);
    autoSubmitRef.current = false;

    if (result.followUpQuestion && !currentQuestion.isFollowUp) {
      const followUp: InterviewQuestion = {
        id: `${currentQuestion.id}-followup`,
        question: result.followUpQuestion,
        mode: currentRound,
        difficulty: currentQuestion.difficulty,
        questionType: 'standard',
        isFollowUp: true,
        parentQuestion: currentQuestion.question
      };
      setCurrentQuestions(prev => [...prev, followUp]);
      setCurrentQuestionIdx(prev => prev + 1);
      setAnswer('');
      return;
    }

    const completedPrimary = nextResponses.filter(r => !r.isFollowUp).length;
    if (!currentQuestion.isFollowUp && completedPrimary >= questionCount) {
      await finishSession(nextResponses);
      return;
    }

    const adaptive = (result.nextDifficulty || currentQuestion.difficulty) as Difficulty;
    await handleNextQuestion(adaptive, response, completedPrimary);
  };

  const stopBrowserRecognition = () => {
    isListeningRef.current = false;
    try { recognitionRef.current?.stop?.(); } catch {}
    recognitionRef.current = null;
    setIsListening(false);
  };

  const stopMediaRecording = async () => {
    return new Promise<Blob | null>((resolve) => {
      const recorder = mediaRecorderRef.current;
      if (!recorder || recorder.state === 'inactive') {
        resolve(null);
        return;
      }
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        audioChunksRef.current = [];
        mediaRecorderRef.current = null;
        resolve(blob);
      };
      try { recorder.stop(); } catch { resolve(null); }
    });
  };

  const blobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        resolve(base64 || '');
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  const transcribeWithWhisper = async (blob: Blob) => {
    setIsTranscribing(true);
    try {
      const audioBase64 = await blobToBase64(blob);
      const token = localStorage.getItem('pathfinder_token');
      const res = await fetch(`${API_BASE}/interview/transcribe`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          audioBase64,
          mimeType: blob.type || 'audio/webm',
          language: 'en'
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Transcription failed');
      }
      const data = await res.json();
      if (data?.text) {
        setAnswer(prev => `${prev}${prev ? ' ' : ''}${data.text}`.trim());
      }
    } catch (e: any) {
      console.warn('Whisper transcription failed:', e?.message);
      alert('Server Whisper transcription is unavailable (set OPENAI_API_KEY on the server). Switch to Browser STT or type your answer.');
      setSttMode('browser');
    } finally {
      setIsTranscribing(false);
    }
  };

  const toggleVoiceInput = async () => {
    if (isListening || isTranscribing) {
      if (sttMode === 'whisper' && mediaRecorderRef.current) {
        isListeningRef.current = false;
        setIsListening(false);
        const blob = await stopMediaRecording();
        if (blob && blob.size > 1000) await transcribeWithWhisper(blob);
      } else {
        stopBrowserRecognition();
      }
      return;
    }

    // Prefer Whisper path when user selected it (more accurate for technical answers)
    if (sttMode === 'whisper' && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioChunksRef.current = [];
        const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
          ? 'audio/webm;codecs=opus'
          : MediaRecorder.isTypeSupported('audio/webm')
            ? 'audio/webm'
            : '';
        const recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;
        recorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) audioChunksRef.current.push(e.data);
        };
        recorder.onstop = () => {
          stream.getTracks().forEach(t => t.stop());
        };
        recorder.start(250);
        isListeningRef.current = true;
        setIsListening(true);
        return;
      } catch {
        alert('Microphone permission denied. Falling back to browser speech recognition.');
        setSttMode('browser');
      }
    }

    // Improved browser Web Speech API (Chrome / Edge)
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in this browser. Use Chrome or Edge, or enable Whisper mode with a server key.');
      return;
    }
    stopBrowserRecognition();
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-IN';
    recognition.interimResults = true;
    recognition.continuous = true;
    recognition.maxAlternatives = 1;
    let finalTranscript = '';
    recognition.onresult = (event: any) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const piece = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += piece + ' ';
        } else {
          interim += piece;
        }
      }
      // Only commit final segments to the answer so interim noise does not pollute the text
      if (finalTranscript.trim()) {
        const committed = finalTranscript.trim();
        finalTranscript = '';
        setAnswer(prev => `${prev}${prev ? ' ' : ''}${committed}`.trim());
      }
      // Optional: could surface interim in a separate preview; for now we keep the textarea clean
    };
    recognition.onend = () => {
      // Auto-restart while user still wants continuous dictation (browser often ends after silence)
      if (isListeningRef.current && recognitionRef.current === recognition) {
        try { recognition.start(); } catch {
          isListeningRef.current = false;
          setIsListening(false);
        }
      } else {
        isListeningRef.current = false;
        setIsListening(false);
      }
    };
    recognition.onerror = (ev: any) => {
      if (ev?.error === 'no-speech' || ev?.error === 'aborted') return;
      isListeningRef.current = false;
      setIsListening(false);
    };
    recognitionRef.current = recognition;
    try {
      recognition.start();
      isListeningRef.current = true;
      setIsListening(true);
    } catch {
      isListeningRef.current = false;
      setIsListening(false);
    }
  };

  const readQuestion = () => {
    if (!currentQuestion || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(currentQuestion.question);
    utterance.rate = 0.95;
    window.speechSynthesis.speak(utterance);
  };

  const resetToRetry = () => {
    setAnswer(responses.find(r => r.questionId === currentQuestion?.id)?.answer || '');
    setFeedback(null);
    setRetrySnapshot(null);
    setRemainingSeconds(timeLimit);
    setQuestionStartedAt(Date.now());
  };

  const scoreDelta = retrySnapshot && feedback ? feedback.overallScore - retrySnapshot.overallScore : null;

  return (
    <div className="w-full min-w-0 space-y-6 pb-16">
      {/* Top Header Bar */}
      <div className="bg-gradient-to-br from-white via-blue-50/50 to-indigo-50/30 p-6 lg:p-7 rounded-3xl border border-blue-200/80 shadow-xl shadow-blue-900/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase bg-blue-100/80 text-blue-700 border border-blue-200/80 shadow-2xs">
              AI MOCK INTERVIEW
            </span>
            <h1 className="text-2xl lg:text-3xl font-black text-[#0F172A] tracking-tight">AI Mock Interview Engine</h1>
          </div>
          <p className="text-xs font-medium text-slate-500">
            Strict, adaptive HR, Technical, Behavioral, and full-panel interview simulation tailored to your target role.
          </p>
        </div>

        {!isSessionActive && !summary && (
          <button
            onClick={handleStartSession}
            disabled={isStarting}
            className="relative z-10 flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white font-black text-xs shadow-md shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 hover:scale-[1.01] transition-all cursor-pointer disabled:opacity-60 border border-blue-400/30 shrink-0"
          >
            {isStarting ? (
              <RefreshCw className="w-4 h-4 animate-spin text-cyan-300" />
            ) : (
              <Sparkles className="w-4 h-4 text-cyan-300" />
            )}
            <span>{isStarting ? 'Generating Questions...' : 'Start AI Interview Session'}</span>
          </button>
        )}
      </div>

      {!isSessionActive ? (
        <>
          {/* FINAL INTERVIEW REPORT (SUMMARY SCREEN) */}
          {summary && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white p-6 lg:p-8 rounded-3xl border border-blue-200/80 shadow-lg shadow-blue-900/5 space-y-6 w-full"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-blue-100/80 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/80">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-[#0F172A]">Final Interview Performance Report</h2>
                    <p className="text-xs text-slate-500 font-medium">Comprehensive evaluation across technical depth & communication</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-black tracking-wide px-4 py-1.5 rounded-full border shadow-2xs ${
                      summary.result === 'PASS'
                        ? 'bg-emerald-600 text-white border-emerald-700'
                        : summary.result === 'CONDITIONAL'
                        ? 'bg-amber-500 text-white border-amber-600'
                        : 'bg-rose-600 text-white border-rose-700'
                    }`}
                  >
                    {summary.result || (summary.readiness === 'READY' ? 'PASS' : summary.readiness === 'BORDERLINE' ? 'CONDITIONAL' : 'FAIL')}
                  </span>
                  <span
                    className={`text-xs font-extrabold px-3 py-1 rounded-full border ${
                      summary.readiness === 'READY'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        : summary.readiness === 'BORDERLINE'
                        ? 'bg-amber-50 text-amber-800 border-amber-200'
                        : 'bg-rose-50 text-rose-800 border-rose-200'
                    }`}
                  >
                    {summary.readiness}
                  </span>
                </div>
              </div>

              {/* Score ring + stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                <div className="flex flex-col items-center justify-center p-5 rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#1E1B4B] text-white shadow-xl shadow-slate-900/10 relative overflow-hidden">
                  <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-500/10 rounded-full blur-xl pointer-events-none" />
                  <div className="relative w-28 h-28">
                    <svg viewBox="0 0 36 36" className="w-28 h-28 -rotate-90">
                      <path
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="#334155"
                        strokeWidth="3"
                      />
                      <path
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke={summary.overallScore >= 75 ? '#34d399' : summary.overallScore >= 60 ? '#fbbf24' : '#f87171'}
                        strokeWidth="3"
                        strokeDasharray={`${Math.min(100, summary.overallScore || 0)}, 100`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center rotate-0">
                      <span className="text-2xl font-black">{summary.overallScore}%</span>
                      <span className="text-[9px] font-extrabold text-slate-400 uppercase tracking-wider">Overall</span>
                    </div>
                  </div>
                  <p className="text-[10px] font-bold text-slate-400 mt-2">Pass Benchmark: 75%</p>
                </div>

                <div className="sm:col-span-2 grid grid-cols-3 gap-3">
                  <div className="p-3.5 rounded-2xl bg-blue-50/50 border border-blue-200/70 text-center">
                    <p className="text-[10px] font-black text-blue-900 uppercase tracking-wider">Questions</p>
                    <p className="text-2xl font-black text-[#0F172A] mt-0.5">{responses.length}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-blue-50/50 border border-blue-200/70 text-center">
                    <p className="text-[10px] font-black text-blue-900 uppercase tracking-wider">Primary</p>
                    <p className="text-2xl font-black text-[#0F172A] mt-0.5">{primaryCompleted}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-blue-50/50 border border-blue-200/70 text-center">
                    <p className="text-[10px] font-black text-blue-900 uppercase tracking-wider">Target Role</p>
                    <p className="text-xs font-black text-[#0F172A] mt-1.5 leading-tight truncate">{targetRole}</p>
                  </div>

                  <div className="col-span-3 pt-1">
                    <div className="h-3 rounded-full bg-slate-100 overflow-hidden p-0.5 border border-slate-200/60">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          summary.overallScore >= 75
                            ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                            : summary.overallScore >= 60
                            ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                            : 'bg-gradient-to-r from-rose-500 to-red-500'
                        }`}
                        style={{ width: `${Math.min(100, summary.overallScore || 0)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[9px] font-extrabold text-slate-400 mt-1.5">
                      <span>0%</span>
                      <span>60% Conditional</span>
                      <span>75% Pass</span>
                      <span>100%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Hiring Verdict Box */}
              <div
                className={`p-4.5 rounded-2xl border-2 ${
                  summary.result === 'PASS'
                    ? 'bg-emerald-50/80 border-emerald-300 text-emerald-900'
                    : summary.result === 'CONDITIONAL'
                    ? 'bg-amber-50/80 border-amber-300 text-amber-900'
                    : 'bg-rose-50/80 border-rose-300 text-rose-900'
                }`}
              >
                <p className="text-[10px] font-black uppercase tracking-wider opacity-75 mb-1">Interviewer Hiring Verdict</p>
                <p className="text-sm font-extrabold leading-relaxed">{summary.verdict}</p>
              </div>

              {/* Per-question score bars */}
              {responses.length > 0 && (
                <div className="p-4.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
                  <p className="text-xs font-black text-[#0F172A]">Per-Question Performance Breakdown</p>
                  {responses.map((r, i) => {
                    const sc = Number(r.evaluation?.overallScore || 0);
                    return (
                      <div key={r.questionId || i} className="flex items-center gap-3">
                        <span className="text-[10px] font-black text-slate-500 w-7 shrink-0">Q{i + 1}</span>
                        <div className="flex-1 h-2.5 rounded-full bg-slate-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              sc >= 75 ? 'bg-emerald-500' : sc >= 60 ? 'bg-amber-400' : 'bg-rose-400'
                            }`}
                            style={{ width: `${Math.min(100, sc)}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-black text-[#0F172A] w-9 text-right">{sc}%</span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Strengths & Critical Gaps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4.5 rounded-2xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
                  <div className="flex items-center gap-2 text-emerald-800 font-black text-xs">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Key Demonstrated Strengths</span>
                  </div>
                  {(summary.strengths || []).length ? (
                    (summary.strengths || []).map((x: string, i: number) => (
                      <p key={i} className="text-xs text-slate-700 font-medium pl-6 leading-relaxed">
                        • {x}
                      </p>
                    ))
                  ) : (
                    <p className="text-xs text-slate-500 italic pl-6">No major strengths recorded.</p>
                  )}
                </div>

                <div className="p-4.5 rounded-2xl bg-rose-50/70 border border-rose-200/80 space-y-2">
                  <div className="flex items-center gap-2 text-rose-800 font-black text-xs">
                    <AlertCircle className="w-4 h-4 text-rose-600" />
                    <span>Critical Gaps to Fix</span>
                  </div>
                  {(summary.criticalGaps || []).map((x: string, i: number) => (
                    <p key={i} className="text-xs text-slate-700 font-medium pl-6 leading-relaxed">
                      • {x}
                    </p>
                  ))}
                </div>
              </div>

              {/* Target Companies Suggestions */}
              {summary.companySuggestions?.companies?.length > 0 && (
                <div className="p-5 rounded-2xl bg-gradient-to-br from-blue-50/70 to-indigo-50/70 border border-blue-200/80 space-y-3">
                  <div>
                    <p className="text-xs font-black text-indigo-900">Recommended Target Companies ({targetRole})</p>
                    <p className="text-[11px] font-medium text-indigo-700 mt-0.5">{summary.companySuggestions.note}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {summary.companySuggestions.companies.map((c: any, i: number) => (
                      <div key={i} className="p-3.5 rounded-xl bg-white border border-indigo-100 shadow-2xs space-y-1">
                        <p className="text-xs font-black text-[#0F172A]">{c.name}</p>
                        <p className="text-[10px] font-bold text-indigo-600">
                          {c.size} · {c.fit}
                        </p>
                        <p className="text-[10px] text-slate-500 font-medium">{c.focus}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Next Steps & Action Plan */}
              <div className="p-5 rounded-2xl bg-gradient-to-br from-[#0F172A] to-[#1E293B] text-white space-y-3 shadow-md">
                <p className="text-xs font-black text-cyan-300 uppercase tracking-wider">Actionable Improvement Plan</p>
                {(summary.nextSteps || []).map((x: string, i: number) => (
                  <p key={i} className="text-xs text-slate-200 font-medium leading-relaxed">
                    {i + 1}. {x}
                  </p>
                ))}
                <div className="border-t border-slate-700/80 pt-3 mt-3">
                  <p className="text-xs font-black text-white">Final Recommendation: {summary.recommendation}</p>
                </div>
              </div>

              <button
                onClick={() => {
                  setSummary(null);
                  setResponses([]);
                  setCurrentQuestions([]);
                  setFeedback(null);
                }}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-blue-500/20 transition-all cursor-pointer"
              >
                Start Another AI Interview Session →
              </button>
            </motion.div>
          )}

          {/* SETUP FORM & PARAMETERS PANEL */}
          {!summary && (
            <div className="bg-white p-6 lg:p-8 rounded-3xl border border-blue-200/80 shadow-md shadow-blue-900/5 space-y-6 w-full">
              <div className="border-b border-blue-100/80 pb-3">
                <h2 className="text-lg font-black text-[#0F172A]">Configure Interview Parameters</h2>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  The AI interviewer adapts difficulty dynamically to your responses and provides rigorous real-world feedback.
                </p>
              </div>

              <div className="space-y-6">
                {/* 1. Interview Mode Selector */}
                <div className="space-y-2.5">
                  <label className="block text-[11px] font-black uppercase tracking-wider text-blue-900">
                    1. Select Interview Mode
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { id: 'Technical' as Mode, title: 'Technical Round', desc: 'System design, debugging, algorithms & tech stack' },
                      { id: 'HR' as Mode, title: 'HR Round', desc: 'Career fit, motivation, background & self-awareness' },
                      { id: 'Behavioral' as Mode, title: 'Behavioral Round', desc: 'STAR format past scenarios, teamwork & leadership' },
                      { id: 'Panel' as Mode, title: 'Full Panel Loop', desc: 'Integrated mix of Technical + HR + Behavioral' }
                    ].map((m) => {
                      const isActive = mode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setMode(m.id)}
                          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer relative overflow-hidden ${
                            isActive
                              ? 'bg-gradient-to-br from-blue-600 to-indigo-600 text-white border-blue-500 shadow-md shadow-blue-500/20 ring-2 ring-blue-400/40'
                              : 'bg-slate-50 hover:bg-slate-100/80 text-slate-700 border-slate-200'
                          }`}
                        >
                          <span className="block text-xs font-black">{m.title}</span>
                          <span className={`block text-[10px] mt-1 leading-snug font-medium ${isActive ? 'text-blue-100' : 'text-slate-500'}`}>
                            {m.desc}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-slate-500 font-medium">
                    Questions are tailored to your target career role ({targetRole}).
                  </p>
                </div>

                {/* 2. Difficulty Pills */}
                <div className="space-y-2.5">
                  <label className="block text-[11px] font-black uppercase tracking-wider text-blue-900">
                    2. Difficulty Level
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    {(['Easy', 'Medium', 'Hard'] as Difficulty[]).map((d) => {
                      const isActive = difficulty === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setDifficulty(d)}
                          className={`p-3 rounded-2xl border text-center text-xs font-black transition-all cursor-pointer ${
                            isActive
                              ? 'bg-gradient-to-r from-[#172554] to-[#1e3a8a] text-white border-blue-900 shadow-md'
                              : 'bg-slate-50 hover:bg-slate-100/80 text-slate-700 border-slate-200'
                          }`}
                        >
                          {d} Level
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Session Controls (Dropdowns) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase text-slate-600">Primary Questions</label>
                    <select
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                      className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value={3}>3 Primary Questions</option>
                      <option value={5}>5 Primary Questions</option>
                      <option value={7}>7 Primary Questions</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase text-slate-600">Timer Per Question</label>
                    <select
                      value={timeLimit}
                      onChange={(e) => setTimeLimit(Number(e.target.value))}
                      className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value={60}>60 seconds</option>
                      <option value={90}>90 seconds</option>
                      <option value={120}>120 seconds</option>
                      <option value={180}>180 seconds</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[11px] font-extrabold uppercase text-slate-600">Target Role</label>
                    <select
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                      className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 focus:bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      {Array.from(new Set([targetRole, ...ROLE_OPTIONS])).map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Resume Context & Adaptive Engine Warning */}
                <div className="space-y-3 pt-1">
                  <label
                    className={`flex items-center gap-3 text-xs font-extrabold text-slate-800 p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200/80 ${
                      resumeAvailable ? 'cursor-pointer' : 'opacity-70'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={useResume}
                      disabled={!resumeAvailable}
                      onChange={(e) => setUseResume(e.target.checked)}
                      className="w-4 h-4 rounded border-blue-300 text-blue-600 focus:ring-blue-500"
                    />
                    <span>Include ATS Resume Details & Ask Resume-Targeted Questions {resumeAvailable ? '' : '(Upload a resume first)'}</span>
                  </label>

                  <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 text-white text-xs flex items-start gap-3 shadow-sm">
                    <ShieldAlert className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                    <span className="text-slate-200 leading-relaxed font-medium">
                      Adaptive Evaluation Mode: The interviewer challenges weak or vague responses, probes missing technical details, and adjusts question difficulty based on your real-time performance.
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* INTERVIEW HISTORY PANEL */}
          {history.length > 0 && !summary && (
            <div className="bg-white p-6 rounded-3xl border border-blue-200/80 shadow-md shadow-blue-900/5 w-full">
              <div className="flex items-center justify-between border-b border-blue-100/80 pb-3 gap-3">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-blue-600" />
                  <h2 className="text-base font-black text-[#0F172A]">Recent Interview Attempts</h2>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    try {
                      localStorage.removeItem(HISTORY_KEY);
                    } catch {}
                  }}
                  className="text-[11px] font-extrabold px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-all cursor-pointer"
                >
                  Clear History
                </button>
              </div>

              <div className="space-y-2 mt-3.5">
                {history.slice(0, 5).map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <div>
                      <p className="text-xs font-extrabold text-[#0F172A]">{item.role}</p>
                      <p className="text-[10px] text-slate-500 font-medium">
                        {item.style} • {new Date(item.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-black text-blue-700">{item.score}%</p>
                      <p
                        className={`text-[10px] font-black ${
                          item.result === 'PASS'
                            ? 'text-emerald-600'
                            : item.result === 'CONDITIONAL'
                            ? 'text-amber-600'
                            : 'text-rose-600'
                        }`}
                      >
                        {item.result || item.readiness}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        /* ACTIVE INTERVIEW WORKSPACE SESSION */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full min-w-0">
          
          {/* Main Interview Panel (Left 2/3) */}
          <div className="lg:col-span-2 min-w-0 bg-white p-6 lg:p-8 rounded-3xl border border-blue-200/80 shadow-md shadow-blue-900/5 space-y-6">
            
            {/* Top Workspace Header */}
            <div className="flex items-center justify-between border-b border-blue-100/80 pb-3.5">
              <span className="text-xs font-black px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/90 shadow-2xs">
                {mode === 'Panel' ? `Panel Loop • ${currentRound}` : `${currentRound} Round`} • Question {currentQuestionIdx + 1}
              </span>
              <div className="flex items-center gap-4">
                <span className={`text-xs font-black flex items-center gap-1 ${remainingSeconds <= 15 ? 'text-rose-600 animate-pulse' : 'text-slate-600'}`}>
                  <Clock3 className="w-3.5 h-3.5 text-blue-600" />
                  {remainingSeconds}s
                </span>
                <button
                  onClick={() => finishSession(responses)}
                  className="text-xs font-extrabold text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
                >
                  End Session ✕
                </button>
              </div>
            </div>

            {/* AI Bot Question Box */}
            <div className="p-6 lg:p-7 rounded-3xl bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#1E1B4B] text-white space-y-3.5 shadow-xl shadow-slate-900/15 relative overflow-hidden border border-slate-700/50">
              <div className="flex items-center justify-between text-xs font-bold text-cyan-300">
                <div className="flex items-center gap-2">
                  <Bot className="w-5 h-5 text-cyan-400" />
                  <span className="font-black uppercase tracking-wider text-[11px]">Strict AI Interviewer ({currentQuestion?.difficulty})</span>
                </div>
                <button onClick={readQuestion} title="Read question aloud" className="p-1 text-slate-300 hover:text-white transition-colors cursor-pointer">
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
              <h2 className="text-lg sm:text-xl font-black leading-snug text-white">
                &quot;{currentQuestion?.question}&quot;
              </h2>
              {currentQuestion?.isFollowUp && (
                <div className="p-2.5 rounded-xl bg-rose-500/20 border border-rose-500/40 text-[11px] font-bold text-rose-200">
                  Follow-up probe: Testing a specific unresolved detail from your previous answer.
                </div>
              )}
            </div>

            {/* Answer Input Textarea & Voice Controls */}
            <div className="space-y-3.5">
              <label className="block text-[11px] font-black uppercase tracking-wider text-blue-900">
                Your Answer Response (Voice Dictation / Text Input)
              </label>
              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                rows={6}
                className="w-full p-4 bg-slate-50/80 border border-slate-200/90 rounded-2xl text-xs sm:text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 leading-relaxed"
                placeholder="Type your response or click 'Start voice answer' to dictate live..."
              />

              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3 flex-wrap">
                  <button
                    onClick={toggleVoiceInput}
                    disabled={isTranscribing}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-black transition-all border cursor-pointer ${
                      isListening
                        ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                        : isTranscribing
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100'
                    } disabled:opacity-40`}
                  >
                    <Mic className={`w-3.5 h-3.5 ${isListening ? 'animate-bounce' : ''}`} />
                    <span>
                      {isTranscribing
                        ? 'Transcribing with Whisper…'
                        : isListening
                        ? sttMode === 'whisper'
                          ? 'Stop & Transcribe'
                          : 'Stop Live Dictation'
                        : 'Start Voice Answer'}
                    </span>
                  </button>

                  <div className="flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => {
                        if (!isListening && !isTranscribing) setSttMode('browser');
                      }}
                      className={`px-2.5 py-1 rounded-lg border font-extrabold cursor-pointer transition-all ${
                        sttMode === 'browser' ? 'bg-blue-600 text-white border-blue-600 shadow-2xs' : 'bg-transparent border-transparent text-slate-600'
                      }`}
                    >
                      Browser STT
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (!isListening && !isTranscribing) setSttMode('whisper');
                      }}
                      className={`px-2.5 py-1 rounded-lg border font-extrabold cursor-pointer transition-all ${
                        sttMode === 'whisper' ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs' : 'bg-transparent border-transparent text-slate-600'
                      }`}
                      title="Records audio and sends to OpenAI Whisper on the server (requires OPENAI_API_KEY)"
                    >
                      Whisper AI
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {feedback && (
                    <button
                      onClick={resetToRetry}
                      className="flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 text-xs font-black transition-all cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Retry Answer
                    </button>
                  )}
                  <button
                    onClick={() => handleSubmitAnswer(false)}
                    disabled={isEvaluating || !answer.trim()}
                    className="flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-black shadow-md shadow-blue-500/20 transition-all cursor-pointer disabled:opacity-40"
                  >
                    {isEvaluating ? <RefreshCw className="w-4 h-4 animate-spin text-white" /> : <Send className="w-4 h-4" />}
                    <span>{isEvaluating ? 'Evaluating Response...' : 'Submit Answer →'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Response Evaluation Report Box */}
            {feedback && (
              <motion.div
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                  <h3 className="text-sm font-black text-[#0F172A]">AI Response Evaluation Report</h3>
                  <span className="text-xs font-black px-3 py-1 rounded-full bg-[#0F172A] text-white">
                    Score: {feedback.overallScore}%
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="p-3 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                    <p className="text-[10px] font-black text-slate-400 uppercase">Technical</p>
                    <p className="text-base font-black text-blue-600 mt-0.5">{feedback.techScore}%</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                    <p className="text-[10px] font-black text-slate-400 uppercase">Communication</p>
                    <p className="text-base font-black text-cyan-600 mt-0.5">{feedback.commScore}%</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                    <p className="text-[10px] font-black text-slate-400 uppercase">Confidence</p>
                    <p className="text-base font-black text-indigo-600 mt-0.5">{feedback.confScore}%</p>
                  </div>
                  <div className="p-3 rounded-2xl bg-white border border-slate-200 shadow-2xs">
                    <p className="text-[10px] font-black text-slate-400 uppercase">Structure</p>
                    <p className="text-base font-black text-purple-600 mt-0.5">{feedback.structScore}%</p>
                  </div>
                </div>

                {scoreDelta !== null && (
                  <div
                    className={`p-3 rounded-2xl border text-xs font-extrabold ${
                      scoreDelta >= 0 ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    Retry Delta: {scoreDelta >= 0 ? '+' : ''}
                    {scoreDelta} points compared to your previous attempt.
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-black text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    What Worked Well
                  </p>
                  {(feedback.strengths || []).map((s: string, idx: number) => (
                    <p key={idx} className="text-xs text-slate-600 font-medium pl-6 leading-relaxed">
                      • {s}
                    </p>
                  ))}
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-black text-amber-800 flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    Areas to Improve
                  </p>
                  {(feedback.improvements || []).map((imp: string, idx: number) => (
                    <p key={idx} className="text-xs text-slate-600 font-medium pl-6 leading-relaxed">
                      • {imp}
                    </p>
                  ))}
                </div>

                <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-1">
                  <p className="text-xs font-black text-[#0F172A]">Strong Answer Benchmark</p>
                  <p className="text-xs text-slate-600 font-medium leading-relaxed">{feedback.modelAnswerHint}</p>
                  {feedback.sampleAnswer && (
                    <p className="text-xs text-slate-800 font-semibold mt-2 border-t border-slate-100 pt-2">
                      <strong>Sample Response:</strong> {feedback.sampleAnswer}
                    </p>
                  )}
                </div>

                {feedback.followUpQuestion && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-1">
                    <p className="text-xs font-black text-rose-800">Interviewer Challenge Triggered</p>
                    <p className="text-xs text-slate-700 font-medium leading-relaxed">{feedback.followUpQuestion}</p>
                  </div>
                )}

                {typeof feedback.fillerCount === 'number' && (
                  <p className="text-[11px] font-extrabold text-slate-400">
                    Filler Words Detected: {feedback.fillerCount} • Response Time: {Math.max(0, timeLimit - remainingSeconds)}s
                  </p>
                )}
              </motion.div>
            )}
          </div>

          {/* Right Question Navigation Feed (Right 1/3) */}
          <div className="min-w-0 bg-white p-6 rounded-3xl border border-blue-200/80 shadow-md shadow-blue-900/5 space-y-4 self-start">
            <h2 className="text-sm font-black text-[#0F172A] border-b border-blue-100/80 pb-3">Question Timeline</h2>
            <div className="space-y-2">
              {currentQuestions.map((q, idx) => {
                const isCurrent = currentQuestionIdx === idx;
                return (
                  <div
                    key={q.id}
                    onClick={() => {
                      setCurrentQuestionIdx(idx);
                      setAnswer(responses.find((r) => r.questionId === q.id)?.answer || '');
                      setFeedback(responses.find((r) => r.questionId === q.id)?.evaluation || null);
                    }}
                    className={`p-3.5 rounded-2xl border text-xs font-bold cursor-pointer transition-all ${
                      isCurrent
                        ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span>Question {idx + 1}</span>
                      {q.isFollowUp && (
                        <span className="text-[9px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-700">
                          Follow-up
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] mt-1 opacity-80 truncate font-medium">{q.question}</p>
                  </div>
                );
              })}
            </div>

            <div className="p-4 rounded-2xl bg-gradient-to-br from-[#0F172A] to-[#1E293B] text-white text-xs space-y-1">
              <p className="font-black text-cyan-300">Adaptive AI Engine</p>
              <p className="text-slate-300 text-[11px] leading-relaxed font-medium">
                {primaryCompleted}/{questionCount} primary questions completed. Dynamic follow-ups fire whenever response accuracy or detail drops.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

