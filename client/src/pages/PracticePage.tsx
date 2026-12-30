import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  generateCodingChallengeSet,
  generateCodingChallenge,
  runCodingSolution,
  evaluateCodingSolution,
  generateMCQAssessment,
  evaluateMCQAssessment
} from '../services/api';
import { MCQQuestion } from '../types';
import {
  CheckCircle2,
  XCircle,
  Play,
  Trophy,
  AlertTriangle,
  Clock,
  ArrowRight,
  Lightbulb,
  Code2,
  Sparkles,
  HelpCircle,
  Sliders,
  Check,
  Award,
  BarChart3,
  X,
  RotateCcw,
  CheckCircle,
  ChevronRight,
  BookOpen
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// CS Topics List for Practice Lab
const CS_TOPICS = [
  "C",
  "C++",
  "Java",
  "Python",
  "JavaScript",
  "TypeScript",
  "SQL",
  "Git & GitHub",
  "Data Structures",
  "Algorithms",
  "OOP",
  "Arrays",
  "Strings",
  "Linked Lists",
  "Stacks",
  "Queues",
  "Trees",
  "Graphs",
  "Dynamic Programming",
  "Recursion"
];

const PROGRAMMING_LANGUAGES = ["C", "C++", "Java", "Python", "JavaScript"];

interface PracticeMCQ {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  codeSnippet?: string;
  difficultyLevel?: string;
}

interface CodingProblem {
  id: string;
  title: string;
  difficulty: string;
  topic: string;
  problemStatement: string;
  inputFormat: string | string[];
  outputFormat: string;
  constraints: string | string[];
  sampleInput: string;
  sampleOutput: string;
  explanation: string;
  starterCode: string;
  hints?: string[];
  testCases?: { input: string; expected: string }[];
  edgeCases?: string[];
  testCasesCount?: { verified: number; hidden: number };
}

export const PracticePage: React.FC = () => {
  const { student, setCurrentView, refreshStudentProfile } = useAuth();
  const [activeSection, setActiveSection] = useState<'mcqs' | 'coding'>('coding');

  // ===========================================================================
  // MODULE 1 — AI CODING PLAYGROUND STATE
  // ===========================================================================
  const [selectedTopic, setSelectedTopic] = useState<string>("Arrays");
  const [customTopic, setCustomTopic] = useState<string>("");
  const [selectedLanguage, setSelectedLanguage] = useState<string>("JavaScript");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("Intermediate");
  const [codingQuestionCount, setCodingQuestionCount] = useState<number>(5);

  const [isGeneratingChallenge, setIsGeneratingChallenge] = useState<boolean>(false);
  const [codingErrorMsg, setCodingErrorMsg] = useState<string | null>(null);
  const [isCodingActive, setIsCodingActive] = useState<boolean>(false);
  const [codingQuestions, setCodingQuestions] = useState<CodingProblem[]>([]);
  const [activeCodingIdx, setActiveCodingIdx] = useState<number>(0);

  // Per-question code drafts & execution state
  const [userCodesMap, setUserCodesMap] = useState<Record<number, string>>({});
  const [hintUsageMap, setHintUsageMap] = useState<Record<number, number>>({}); // max unlocked hint level (1, 2, 3)
  const [runResultsMap, setRunResultsMap] = useState<Record<number, any>>({});
  const [evalResultsMap, setEvalResultsMap] = useState<Record<number, any>>({});
  const [codingQuestionStatus, setCodingQuestionStatus] = useState<Record<number, 'unattempted' | 'attempted' | 'solved'>>({});

  const [isRunningCode, setIsRunningCode] = useState<boolean>(false);
  const [isEvaluatingCode, setIsEvaluatingCode] = useState<boolean>(false);
  const [activeConsoleTab, setActiveConsoleTab] = useState<'sample' | 'eval'>('sample');

  const [isCodingSessionComplete, setIsCodingSessionComplete] = useState<boolean>(false);
  const [showCodingExitModal, setShowCodingExitModal] = useState<boolean>(false);

  // Smart Navigation Prefill from Roadmap / Learn page target
  useEffect(() => {
    try {
      const targetCourse = localStorage.getItem('pathfinder_target_course');
      if (targetCourse) {
        if (CS_TOPICS.includes(targetCourse)) {
          setSelectedTopic(targetCourse);
        } else {
          setCustomTopic(targetCourse);
        }
      }
    } catch {}
  }, []);

  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => setToastMessage(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // Generate Coding Challenge Set
  const handleGenerateCodingSet = async () => {
    console.log('[PracticePage] "Start New Challenge Set" / Generate Challenge button clicked');
    const topicToUse = selectedTopic;
    setIsGeneratingChallenge(true);
    setCodingErrorMsg(null);
    try {
      console.log('[PracticePage] API Request: generating new coding challenge set', {
        topic: topicToUse,
        language: selectedLanguage,
        difficulty: selectedDifficulty,
        numberOfQuestions: codingQuestionCount,
        customTopic
      });
      const questions = await generateCodingChallengeSet(topicToUse, selectedLanguage, selectedDifficulty, codingQuestionCount, customTopic);
      console.log('[PracticePage] API Response received successfully:', questions);

      setCodingQuestions(questions);
      setActiveCodingIdx(0);

      // Initialize state maps
      const initialCodes: Record<number, string> = {};
      const initialStatus: Record<number, 'unattempted' | 'attempted' | 'solved'> = {};
      questions.forEach((q: CodingProblem, idx: number) => {
        initialCodes[idx] = q.starterCode || `// Write your ${selectedLanguage} solution here\n`;
        initialStatus[idx] = 'unattempted';
      });

      setUserCodesMap(initialCodes);
      setHintUsageMap({});
      setRunResultsMap({});
      setEvalResultsMap({});
      setCodingQuestionStatus(initialStatus);

      setIsCodingActive(true);
      setIsCodingSessionComplete(false);
      setActiveConsoleTab('sample');
    } catch (err: any) {
      console.error('[PracticePage] API Error Response generating challenge set:', err);
      const errMsg = err.message || 'Unable to generate challenge set. Please try again.';
      setCodingErrorMsg(errMsg);
      setToastMessage({ type: 'error', text: errMsg });
    } finally {
      setIsGeneratingChallenge(false);
    }
  };

  // Switch Active Coding Question
  const handleSelectCodingQuestion = (idx: number) => {
    setActiveCodingIdx(idx);
    setActiveConsoleTab(evalResultsMap[idx] ? 'eval' : 'sample');
  };

  // Update current code & clear stale execution results
  const handleCodeChange = (newCode: string) => {
    setUserCodesMap((prev) => ({
      ...prev,
      [activeCodingIdx]: newCode
    }));

    // PART 17: Immediately clear stale results when student edits code
    setRunResultsMap((prev) => {
      const next = { ...prev };
      delete next[activeCodingIdx];
      return next;
    });
    setEvalResultsMap((prev) => {
      const next = { ...prev };
      delete next[activeCodingIdx];
      return next;
    });

    setCodingQuestionStatus((prev) => ({
      ...prev,
      [activeCodingIdx]: 'attempted'
    }));
  };

  // Reset code for current question
  const handleResetCurrentCode = () => {
    if (!codingQuestions[activeCodingIdx]) return;
    const starter = codingQuestions[activeCodingIdx].starterCode;
    handleCodeChange(starter);
  };

  // Unlock hint sequentially
  const handleUnlockHint = (hintLevel: number) => {
    const currentUnlocked = hintUsageMap[activeCodingIdx] || 0;
    if (hintLevel <= currentUnlocked + 1) {
      setHintUsageMap((prev) => ({
        ...prev,
        [activeCodingIdx]: Math.max(currentUnlocked, hintLevel)
      }));
    }
  };

  // [ Run ] Button Action — Sample tests only
  const handleRunCode = async () => {
    const currentQ = codingQuestions[activeCodingIdx];
    if (!currentQ) return;
    const currentCode = userCodesMap[activeCodingIdx] ?? currentQ.starterCode;

    // Validation: Reject empty, null, undefined, or whitespace-only code
    if (!currentCode || typeof currentCode !== 'string' || currentCode.trim().length === 0) {
      const validationError = "Please write code before running.";
      setRunResultsMap((prev) => ({
        ...prev,
        [activeCodingIdx]: {
          status: 'not_evaluated',
          type: 'not_evaluated',
          message: validationError,
          output: validationError,
          passed: false
        }
      }));
      setActiveConsoleTab('sample');
      return;
    }

    setIsRunningCode(true);
    setActiveConsoleTab('sample');
    try {
      const topicToUse = customTopic.trim() || selectedTopic;
      const res = await runCodingSolution({
        code: currentCode,
        topic: topicToUse,
        language: selectedLanguage,
        difficulty: selectedDifficulty,
        sampleInput: currentQ.sampleInput,
        sampleOutput: currentQ.sampleOutput,
        starterCode: currentQ.starterCode
      });

      if (res && res.success === false) {
        const errorText = res.message || res.error || "Please write code before running.";
        setRunResultsMap((prev) => ({
          ...prev,
          [activeCodingIdx]: {
            status: 'not_evaluated',
            type: 'not_evaluated',
            message: errorText,
            output: errorText,
            passed: false
          }
        }));
        setCodingQuestionStatus((prev) => ({
          ...prev,
          [activeCodingIdx]: 'unattempted'
        }));
      } else {
        setRunResultsMap((prev) => ({
          ...prev,
          [activeCodingIdx]: res
        }));

        if (res.status === 'not_evaluated' || res.type === 'not_evaluated') {
          setCodingQuestionStatus((prev) => ({
            ...prev,
            [activeCodingIdx]: 'unattempted'
          }));
        } else {
          setCodingQuestionStatus((prev) => ({
            ...prev,
            [activeCodingIdx]: 'attempted'
          }));
        }
      }
    } catch (err) {
      console.error('Error running sample code:', err);
    } finally {
      setIsRunningCode(false);
    }
  };

  // [ Submit Solution ] Button Action — Hidden test case evaluation
  const handleSubmitCodingSolution = async () => {
    const currentQ = codingQuestions[activeCodingIdx];
    if (!currentQ) return;
    const currentCode = userCodesMap[activeCodingIdx] ?? currentQ.starterCode;

    // Validation: Reject empty, null, undefined, or whitespace-only code
    if (!currentCode || typeof currentCode !== 'string' || currentCode.trim().length === 0) {
      const validationError = "Please write code before submitting.";
      setEvalResultsMap((prev) => ({
        ...prev,
        [activeCodingIdx]: {
          status: 'not_evaluated',
          type: 'not_evaluated',
          mistakeExplanation: validationError,
          score: 0,
          passed: false
        }
      }));
      setActiveConsoleTab('eval');
      return;
    }

    setIsEvaluatingCode(true);
    setActiveConsoleTab('eval');
    try {
      const topicToUse = customTopic.trim() || selectedTopic;
      const res = await evaluateCodingSolution({
        code: currentCode,
        topic: topicToUse,
        language: selectedLanguage,
        difficulty: selectedDifficulty,
        sampleInput: currentQ.sampleInput,
        sampleOutput: currentQ.sampleOutput,
        starterCode: currentQ.starterCode,
        testCases: currentQ.testCases
      });

      if (res && res.success === false) {
        const errorText = res.message || res.error || (res.evaluation && res.evaluation.mistakeExplanation) || "Please write code before submitting.";
        setEvalResultsMap((prev) => ({
          ...prev,
          [activeCodingIdx]: {
            status: 'not_evaluated',
            type: 'not_evaluated',
            mistakeExplanation: errorText,
            score: 0,
            passed: false
          }
        }));
      } else {
        setEvalResultsMap((prev) => ({
          ...prev,
          [activeCodingIdx]: res
        }));

        const isPassed = res.status === 'correct' || (res.passed && res.score === 100);
        setCodingQuestionStatus((prev) => ({
          ...prev,
          [activeCodingIdx]: isPassed ? 'solved' : 'attempted'
        }));
        if (refreshStudentProfile) refreshStudentProfile();
      }
    } catch (err) {
      console.error('Error evaluating coding solution:', err);
    } finally {
      setIsEvaluatingCode(false);
    }
  };

  // Confirm Exit Coding Challenge
  const handleConfirmExitCoding = () => {
    setIsCodingActive(false);
    setIsCodingSessionComplete(false);
    setShowCodingExitModal(false);
  };

  // Finish Coding Session
  const handleFinishCodingSession = () => {
    setIsCodingSessionComplete(true);
  };

  // ===========================================================================
  // MODULE 2 — AI MCQ ASSESSMENT STATE
  // ===========================================================================
  const [mcqTopic, setMcqTopic] = useState<string>("Arrays");
  const [mcqCustomTopic, setMcqCustomTopic] = useState<string>("");
  const [mcqLanguage, setMcqLanguage] = useState<string>("JavaScript");
  const [mcqDifficulty, setMcqDifficulty] = useState<string>("Intermediate");
  const [mcqQuestionCount, setMcqQuestionCount] = useState<number>(10);

  const [isGeneratingMCQ, setIsGeneratingMCQ] = useState<boolean>(false);
  const [mcqErrorMsg, setMcqErrorMsg] = useState<string | null>(null);
  const [isMCQActive, setIsMCQActive] = useState<boolean>(false);
  const [mcqQuestions, setMcqQuestions] = useState<PracticeMCQ[]>([]);
  const [currentMCQIdx, setCurrentMCQIdx] = useState<number>(0);
  const [selectedAnswersMap, setSelectedAnswersMap] = useState<Record<number, number>>({});
  const [isMCQSubmitted, setIsMCQSubmitted] = useState<boolean>(false);
  const [mcqAnalysis, setMcqAnalysis] = useState<any>(null);
  const [timerSeconds, setTimerSeconds] = useState<number>(600);

  const [showMCQSubmitModal, setShowMCQSubmitModal] = useState<boolean>(false);
  const [showMCQExitModal, setShowMCQExitModal] = useState<boolean>(false);

  // Timer countdown
  useEffect(() => {
    if (!isMCQActive || isMCQSubmitted || mcqQuestions.length === 0) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handlePerformMCQSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isMCQActive, isMCQSubmitted, mcqQuestions.length]);

  const handleGenerateMCQ = async () => {
    const topicToUse = mcqTopic;
    setIsGeneratingMCQ(true);
    setMcqErrorMsg(null);
    try {
      const questions = await generateMCQAssessment(topicToUse, mcqLanguage, mcqDifficulty, mcqQuestionCount, mcqCustomTopic);
      setMcqQuestions(questions);
      setCurrentMCQIdx(0);
      setSelectedAnswersMap({});
      setIsMCQSubmitted(false);
      setMcqAnalysis(null);
      setTimerSeconds(mcqQuestionCount * 60); // 1 min per question
      setIsMCQActive(true);
    } catch (err: any) {
      console.error('Error generating MCQ assessment:', err);
      setMcqErrorMsg(err.message || 'Unable to generate MCQ assessment. Please try again.');
    } finally {
      setIsGeneratingMCQ(false);
    }
  };

  const handleSelectMCQOption = (optIdx: number) => {
    if (isMCQSubmitted) return;
    setSelectedAnswersMap((prev) => ({
      ...prev,
      [currentMCQIdx]: optIdx
    }));
  };

  const handleRequestMCQSubmit = () => {
    // Check if unanswered questions exist
    const answeredCount = Object.keys(selectedAnswersMap).length;
    if (answeredCount < mcqQuestions.length) {
      setShowMCQSubmitModal(true);
    } else {
      handlePerformMCQSubmit();
    }
  };

  const handlePerformMCQSubmit = async () => {
    setShowMCQSubmitModal(false);
    setIsMCQSubmitted(true);
    const answersArr = mcqQuestions.map((_, i) => selectedAnswersMap[i] ?? -1);
    try {
      const analysis = await evaluateMCQAssessment({
        selectedAnswers: answersArr,
        questions: mcqQuestions,
        topic: mcqCustomTopic.trim() || mcqTopic
      });
      setMcqAnalysis(analysis);
      if (refreshStudentProfile) refreshStudentProfile();
    } catch (err) {
      console.error('Error evaluating MCQ assessment:', err);
    }
  };

  const handleConfirmExitMCQ = () => {
    setIsMCQActive(false);
    setIsMCQSubmitted(false);
    setShowMCQExitModal(false);
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Helper for active coding question object
  const activeCodingQ = codingQuestions[activeCodingIdx];

  return (
    <div className="space-y-6 pb-12 w-full font-sans text-slate-800">

      {/* 1. TOP HEADER & MODULE TOGGLE */}
      <div className="bg-gradient-to-br from-white via-blue-50/50 to-indigo-50/30 p-6 lg:p-7 rounded-3xl border border-blue-200/80 shadow-xl shadow-blue-900/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-3 py-1 rounded-full text-[10px] font-black tracking-wider bg-blue-100/70 text-blue-700 border border-blue-200/80 uppercase shadow-2xs">
              PRACTICE LAB 2.0
            </span>
            <h1 className="text-2xl lg:text-3xl font-black text-[#0F172A] tracking-tight">AI Practice & Assessment Lab</h1>
          </div>
          <p className="text-xs font-medium text-slate-500">
            Intelligent Coding Playground & Multi-Question Assessment Engine
          </p>
        </div>

        <div className="flex items-center gap-1.5 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/80 relative z-10 shrink-0">
          <button
            onClick={() => {
              if (isCodingActive && !isCodingSessionComplete) {
                setShowCodingExitModal(true);
              } else {
                setActiveSection('coding');
              }
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all duration-200 cursor-pointer ${
              activeSection === 'coding'
                ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white shadow-md shadow-blue-500/20 border border-blue-400/30 ring-1 ring-white/20'
                : 'text-slate-600 hover:text-[#0F172A] hover:bg-white/60'
            }`}
          >
            <Code2 className={`w-4 h-4 ${activeSection === 'coding' ? 'text-cyan-300' : 'text-blue-600'}`} />
            <span>Coding Playground</span>
          </button>

          <button
            onClick={() => {
              if (isMCQActive && !isMCQSubmitted) {
                setShowMCQExitModal(true);
              } else {
                setActiveSection('mcqs');
              }
            }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black transition-all duration-200 cursor-pointer ${
              activeSection === 'mcqs'
                ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white shadow-md shadow-blue-500/20 border border-blue-400/30 ring-1 ring-white/20'
                : 'text-slate-600 hover:text-[#0F172A] hover:bg-white/60'
            }`}
          >
            <HelpCircle className={`w-4 h-4 ${activeSection === 'mcqs' ? 'text-cyan-300' : 'text-indigo-600'}`} />
            <span>MCQ Assessment</span>
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODULE 1 — CODING PLAYGROUND */}
      {/* ========================================================================= */}
      {activeSection === 'coding' && (
        <div className="space-y-6">

          {/* SETUP CONTROLS PANEL (Hidden during active challenge) */}
          {!isCodingActive && !isCodingSessionComplete && (
            <div className="bg-white p-6 lg:p-7 rounded-3xl border border-blue-200/80 shadow-md shadow-blue-900/5 space-y-5">
              <div className="flex items-center justify-between border-b border-blue-100/80 pb-3.5">
                <h2 className="text-base font-black text-[#0F172A] flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200/80">
                    <Sliders className="w-5 h-5" />
                  </div>
                  Playground Controls
                </h2>
                <span className="text-xs font-black px-3.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200/90 shadow-2xs">
                  Dynamic Multi-Question Generator
                </span>
              </div>

              {codingErrorMsg && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl text-xs flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{codingErrorMsg}</span>
                  </div>
                  <button
                    onClick={handleGenerateCodingSet}
                    disabled={isGeneratingChallenge}
                    className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    Try Again
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                {/* Topic Selector */}
                <div className="space-y-1.5 p-3.5 rounded-2xl bg-[#F7FAFF] border border-blue-100/90 hover:border-blue-300 transition-all">
                  <label className="font-extrabold text-slate-700 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                    <BookOpen className="w-3.5 h-3.5 text-blue-600" />
                    Topic
                  </label>
                  <select
                    value={selectedTopic}
                    onChange={(e) => {
                      setSelectedTopic(e.target.value);
                      setCustomTopic("");
                    }}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
                  >
                    {CS_TOPICS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                {/* Custom Topic Input */}
                <div className="space-y-1.5 p-3.5 rounded-2xl bg-[#F7FAFF] border border-blue-100/90 hover:border-blue-300 transition-all">
                  <label className="font-extrabold text-slate-700 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
                    Custom Topic (Optional)
                  </label>
                  <input
                    type="text"
                    value={customTopic}
                    onChange={(e) => setCustomTopic(e.target.value)}
                    placeholder="e.g. Graph Dijkstra Algorithm"
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
                  />
                </div>

                {/* Language Selector */}
                <div className="space-y-1.5 p-3.5 rounded-2xl bg-[#F7FAFF] border border-blue-100/90 hover:border-blue-300 transition-all">
                  <label className="font-extrabold text-slate-700 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                    <Code2 className="w-3.5 h-3.5 text-indigo-600" />
                    Programming Language
                  </label>
                  <select
                    value={selectedLanguage}
                    onChange={(e) => setSelectedLanguage(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
                  >
                    {PROGRAMMING_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>{lang}</option>
                    ))}
                  </select>
                </div>

                {/* Difficulty Selector */}
                <div className="space-y-1.5 p-3.5 rounded-2xl bg-[#F7FAFF] border border-blue-100/90 hover:border-blue-300 transition-all">
                  <label className="font-extrabold text-slate-700 flex items-center gap-1.5 uppercase text-[10px] tracking-wider">
                    <BarChart3 className="w-3.5 h-3.5 text-emerald-600" />
                    Difficulty
                  </label>
                  <select
                    value={selectedDifficulty}
                    onChange={(e) => setSelectedDifficulty(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-1">
                <div className="space-y-1.5 p-3.5 rounded-2xl bg-[#F7FAFF] border border-blue-100/90 hover:border-blue-300 transition-all">
                  <label className="font-extrabold text-slate-700 uppercase text-[10px] tracking-wider">Number of Questions</label>
                  <select
                    value={codingQuestionCount}
                    onChange={(e) => setCodingQuestionCount(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-white text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 shadow-2xs"
                  >
                    <option value={1}>1 Question</option>
                    <option value={3}>3 Questions</option>
                    <option value={5}>5 Questions</option>
                    <option value={10}>10 Questions</option>
                    <option value={15}>15 Questions</option>
                    <option value={20}>20 Questions</option>
                  </select>
                </div>

                <div className="flex items-end justify-end">
                  <button
                    onClick={handleGenerateCodingSet}
                    disabled={isGeneratingChallenge}
                    className="w-full sm:w-auto px-8 py-3.5 bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white rounded-2xl text-xs font-black flex items-center justify-center gap-2.5 shadow-md shadow-blue-500/20 hover:shadow-xl hover:shadow-blue-500/30 hover:scale-[1.01] transition-all cursor-pointer disabled:opacity-60 border border-blue-400/30"
                  >
                    <Sparkles className="w-4 h-4 text-cyan-300 animate-pulse" />
                    <span>{isGeneratingChallenge ? 'Generating Challenge...' : 'Generate Challenge'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ACTIVE CODING CHALLENGE MODE */}
          {isCodingActive && !isCodingSessionComplete && activeCodingQ && (
            <div className="space-y-4">

              {/* CHALLENGE SESSION TOP BAR & QUESTION MAP */}
              <div className="bg-white p-4 rounded-3xl border border-blue-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-[#0c1e3d] text-cyan-300">
                    Question {activeCodingIdx + 1} of {codingQuestions.length}
                  </span>
                  <span className="text-xs font-bold text-slate-700">
                    Topic: <strong className="text-blue-900">{customTopic.trim() || selectedTopic}</strong>
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    Language: <strong className="text-slate-800">{selectedLanguage}</strong>
                  </span>
                  <span className={`text-[10px] font-black px-2.5 py-0.5 rounded-full border ${
                    selectedDifficulty === 'Beginner' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                    selectedDifficulty === 'Intermediate' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                    'bg-rose-50 text-rose-700 border-rose-200'
                  }`}>
                    {selectedDifficulty}
                  </span>
                </div>

                {/* Question Navigator Map (1..N) */}
                <div className="flex items-center gap-2 overflow-x-auto max-w-full pb-1 md:pb-0">
                  {codingQuestions.map((q, idx) => {
                    const st = codingQuestionStatus[idx] || 'unattempted';
                    const isActive = idx === activeCodingIdx;
                    return (
                      <button
                        key={q.id || idx}
                        onClick={() => handleSelectCodingQuestion(idx)}
                        className={`w-8 h-8 rounded-xl text-xs font-extrabold flex items-center justify-center transition-all cursor-pointer relative shrink-0 ${
                          isActive
                            ? 'bg-[#0c1e3d] text-cyan-300 ring-2 ring-cyan-400 shadow-sm'
                            : st === 'solved'
                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 hover:bg-emerald-200'
                            : st === 'attempted'
                            ? 'bg-amber-100 text-amber-900 border border-amber-300 hover:bg-amber-200'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                        title={`Question ${idx + 1}: ${q.title} (${st.toUpperCase()})`}
                      >
                        {idx + 1}
                        {st === 'solved' && (
                          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[8px]">
                            ✓
                          </span>
                        )}
                      </button>
                    );
                  })}

                  <div className="h-6 w-px bg-slate-200 mx-1" />

                  <button
                    onClick={() => setShowCodingExitModal(true)}
                    className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-bold transition-all cursor-pointer shrink-0"
                  >
                    Exit Session
                  </button>

                  <button
                    onClick={handleFinishCodingSession}
                    className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold transition-all cursor-pointer shrink-0 shadow-xs"
                  >
                    Finish Session
                  </button>
                </div>
              </div>

              {/* MAIN PROBLEM & EDITOR GRID */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                {/* PROBLEM STATEMENT CARD */}
                <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm space-y-4 flex flex-col justify-between overflow-y-auto max-h-[800px]">
                  <div className="space-y-4">

                    {/* Title */}
                    <div className="border-b border-slate-100 pb-3">
                      <h3 className="font-extrabold text-lg text-[#0c1e3d]">
                        {activeCodingQ.title}
                      </h3>
                      <p className="text-xs text-slate-500 font-medium mt-0.5">
                        Topic: {activeCodingQ.topic || selectedTopic} • Language: {selectedLanguage}
                      </p>
                    </div>

                    {/* Problem Statement */}
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Problem Statement</h4>
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">
                        {activeCodingQ.problemStatement}
                      </p>
                    </div>

                    {/* Input Format */}
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Input Format</h4>
                      <div className="text-xs text-slate-700 font-medium">
                        {Array.isArray(activeCodingQ.inputFormat) ? (
                          <ul className="list-disc list-inside space-y-0.5">
                            {activeCodingQ.inputFormat.map((item, i) => <li key={i}>{item}</li>)}
                          </ul>
                        ) : (
                          <p>{activeCodingQ.inputFormat}</p>
                        )}
                      </div>
                    </div>

                    {/* Output Format */}
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Output Format</h4>
                      <p className="text-xs text-slate-700 font-medium">{activeCodingQ.outputFormat}</p>
                    </div>

                    {/* Constraints */}
                    <div className="space-y-1">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Constraints</h4>
                      <div className="text-xs text-slate-700 font-mono">
                        {Array.isArray(activeCodingQ.constraints) ? (
                          <ul className="list-disc list-inside space-y-0.5">
                            {activeCodingQ.constraints.map((c, i) => <li key={i}>{c}</li>)}
                          </ul>
                        ) : (
                          <p>{activeCodingQ.constraints}</p>
                        )}
                      </div>
                    </div>

                    {/* Sample Input / Output */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sample Input</h4>
                        <pre className="p-3 rounded-2xl bg-slate-900 text-cyan-200 font-mono text-[11px] overflow-x-auto">
                          <code>{activeCodingQ.sampleInput}</code>
                        </pre>
                      </div>
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Sample Output</h4>
                        <pre className="p-3 rounded-2xl bg-slate-900 text-cyan-200 font-mono text-[11px] overflow-x-auto">
                          <code>{activeCodingQ.sampleOutput}</code>
                        </pre>
                      </div>
                    </div>

                    {/* Explanation */}
                    {activeCodingQ.explanation && (
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Explanation</h4>
                        <p className="text-xs text-slate-600 bg-blue-50/60 p-3 rounded-2xl border border-blue-100 font-medium">
                          {activeCodingQ.explanation}
                        </p>
                      </div>
                    )}

                    {/* Edge Cases */}
                    {activeCodingQ.edgeCases && activeCodingQ.edgeCases.length > 0 && (
                      <div className="space-y-1">
                        <h4 className="text-xs font-bold text-amber-700 uppercase tracking-wider">Edge Cases to Consider</h4>
                        <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5 font-medium bg-amber-50/50 p-3 rounded-2xl border border-amber-200">
                          {activeCodingQ.edgeCases.map((ec, i) => <li key={i}>{ec}</li>)}
                        </ul>
                      </div>
                    )}

                    {/* 3 PROGRESSIVE HINTS ACCORDION */}
                    <div className="pt-2 space-y-2 border-t border-slate-100">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-extrabold text-[#0c1e3d] flex items-center gap-1.5">
                          <Lightbulb className="w-4 h-4 text-amber-500" />
                          Progressive AI Hints
                        </h4>
                        <span className="text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200">
                          💡 Hints Used: {hintUsageMap[activeCodingIdx] || 0}/3
                        </span>
                      </div>

                      <div className="space-y-2 text-xs">
                        {[1, 2, 3].map((lvl) => {
                          const isUnlocked = (hintUsageMap[activeCodingIdx] || 0) >= lvl;
                          const canUnlock = (hintUsageMap[activeCodingIdx] || 0) >= lvl - 1;
                          const hintText = activeCodingQ.hints?.[lvl - 1] || (
                            lvl === 1 ? `Consider standard loop structures and lookup tables suitable for ${activeCodingQ.topic}.` :
                            lvl === 2 ? `Iterate over elements and use a secondary index or hash map to check constraints in O(N) time.` :
                            `Tip: Store seen elements in a dictionary/map and check complement values inside the loop.`
                          );

                          return (
                            <div key={lvl} className={`rounded-2xl border transition-all ${
                              isUnlocked ? 'bg-amber-50/60 border-amber-200 text-slate-800' : 'bg-slate-50 border-slate-200 text-slate-400'
                            }`}>
                              {isUnlocked ? (
                                <div className="p-3.5 space-y-1">
                                  <span className="font-extrabold text-amber-900 text-[11px] block">
                                    💡 Hint {lvl}: {lvl === 1 ? 'Concept Overview' : lvl === 2 ? 'Algorithm Approach' : 'Code Structure Tip'}
                                  </span>
                                  <p className="text-xs text-slate-700 leading-relaxed font-medium">{hintText}</p>
                                </div>
                              ) : (
                                <button
                                  onClick={() => handleUnlockHint(lvl)}
                                  disabled={!canUnlock}
                                  className={`w-full p-3 text-left font-bold flex items-center justify-between text-xs cursor-pointer ${
                                    canUnlock ? 'hover:bg-amber-100/50 text-slate-700' : 'opacity-60 cursor-not-allowed text-slate-400'
                                  }`}
                                >
                                  <span>💡 Hint {lvl} ({lvl === 1 ? 'Concept' : lvl === 2 ? 'Approach' : 'Code Tip'})</span>
                                  <span className="px-2 py-0.5 rounded-lg bg-white border border-slate-200 text-[10px] text-slate-600">
                                    {canUnlock ? 'Click to Unlock' : 'Unlock Previous Hint First'}
                                  </span>
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                  </div>

                  {/* Test case count bar */}
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold mt-4">
                    <span className="text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                      Verified Test Cases: {activeCodingQ.testCasesCount?.verified || 5}
                    </span>
                    <span className="text-slate-500 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
                      Hidden Test Cases: {activeCodingQ.testCasesCount?.hidden || 15}
                    </span>
                  </div>
                </div>

                {/* CODE EDITOR & RUN / SUBMIT PANEL */}
                <div className="bg-[#0c1e3d] text-white p-6 rounded-3xl shadow-md flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between border-b border-blue-900 pb-3">
                      <div className="flex items-center gap-2">
                        <Code2 className="w-4 h-4 text-cyan-300" />
                        <span className="text-xs font-bold text-cyan-200">Code Editor ({selectedLanguage})</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={handleResetCurrentCode}
                          className="px-3 py-1 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-300 transition-all cursor-pointer flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reset</span>
                        </button>
                      </div>
                    </div>

                    {/* Code Textarea */}
                    <textarea
                      value={userCodesMap[activeCodingIdx] ?? activeCodingQ.starterCode}
                      onChange={(e) => handleCodeChange(e.target.value)}
                      rows={14}
                      className="w-full p-4 rounded-2xl bg-slate-950/90 border border-blue-900 text-cyan-100 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-cyan-400 leading-relaxed resize-none"
                      placeholder={`// Write your ${selectedLanguage} solution...`}
                    />
                  </div>

                  {/* CONSOLE & OUTPUT PANEL */}
                  <div className="space-y-3">
                    {/* Console Tab Selector */}
                    <div className="flex items-center justify-between border-b border-blue-950 pb-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setActiveConsoleTab('sample')}
                          className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                            activeConsoleTab === 'sample' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Sample Test Console
                        </button>
                        <button
                          onClick={() => setActiveConsoleTab('eval')}
                          className={`px-3 py-1 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                            activeConsoleTab === 'eval' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Official Evaluation
                        </button>
                      </div>

                      <span className="text-[10px] text-slate-400">
                        Status: {codingQuestionStatus[activeCodingIdx]?.toUpperCase()}
                      </span>
                    </div>

                    {/* Console Output Display */}
                    <div className="min-h-[100px] max-h-[220px] overflow-y-auto p-3 rounded-2xl bg-slate-950 border border-blue-900 font-mono text-xs text-slate-300 space-y-2">
                      {activeConsoleTab === 'sample' && (
                        runResultsMap[activeCodingIdx] ? (
                          <div className="space-y-2 text-xs">
                            <div className="flex items-center justify-between font-bold border-b border-slate-800 pb-1.5">
                              <span className="text-cyan-300">Sample Run ({runResultsMap[activeCodingIdx].runtimeMs || 15} ms)</span>
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                                runResultsMap[activeCodingIdx].status === 'not_evaluated' || runResultsMap[activeCodingIdx].type === 'not_evaluated'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  : runResultsMap[activeCodingIdx].status === 'compile_error' || runResultsMap[activeCodingIdx].type === 'compilation_error'
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                  : runResultsMap[activeCodingIdx].status === 'runtime_error'
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                  : runResultsMap[activeCodingIdx].status === 'wrong_answer'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              }`}>
                                {runResultsMap[activeCodingIdx].status?.replace('_', ' ')?.toUpperCase() || (runResultsMap[activeCodingIdx].passed ? 'CORRECT' : 'WRONG ANSWER')}
                              </span>
                            </div>

                            {/* State: NOT EVALUATED */}
                            {(runResultsMap[activeCodingIdx].status === 'not_evaluated' || runResultsMap[activeCodingIdx].type === 'not_evaluated') && (
                              <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-800/50 text-amber-300 font-sans space-y-1">
                                <p className="font-bold flex items-center gap-1 text-xs">
                                  <span>⚠️</span> NOT EVALUATED
                                </p>
                                <p className="text-slate-300 text-[11px] leading-relaxed">
                                  {runResultsMap[activeCodingIdx].message || runResultsMap[activeCodingIdx].output || "Please write your solution before running the code."}
                                </p>
                              </div>
                            )}

                            {/* State: COMPILE ERROR */}
                            {(runResultsMap[activeCodingIdx].status === 'compile_error' || runResultsMap[activeCodingIdx].type === 'compilation_error') && (
                              <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-800/50 text-rose-300 space-y-1">
                                <p className="font-bold text-xs">COMPILE ERROR</p>
                                <pre className="text-rose-200 text-[11px] whitespace-pre-wrap font-mono overflow-x-auto">
                                  {runResultsMap[activeCodingIdx].error || runResultsMap[activeCodingIdx].output}
                                </pre>
                              </div>
                            )}

                            {/* State: RUNTIME ERROR */}
                            {runResultsMap[activeCodingIdx].status === 'runtime_error' && (
                              <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-800/50 text-rose-300 space-y-1">
                                <p className="font-bold text-xs">RUNTIME ERROR</p>
                                <pre className="text-rose-200 text-[11px] whitespace-pre-wrap font-mono overflow-x-auto">
                                  {runResultsMap[activeCodingIdx].error || runResultsMap[activeCodingIdx].output}
                                </pre>
                              </div>
                            )}

                            {/* State: WRONG ANSWER */}
                            {runResultsMap[activeCodingIdx].status === 'wrong_answer' && (
                              <div className="space-y-2">
                                <p className="text-amber-400 font-bold text-xs flex items-center gap-1">
                                  <span>⚠️</span> WRONG ANSWER
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div>
                                    <span className="text-slate-400 text-[10px] font-extrabold uppercase block mb-0.5">Expected Output</span>
                                    <pre className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-cyan-300 text-[11px] font-mono overflow-x-auto">
                                      {runResultsMap[activeCodingIdx].expectedOutput || activeCodingQ.sampleOutput}
                                    </pre>
                                  </div>
                                  <div>
                                    <span className="text-slate-400 text-[10px] font-extrabold uppercase block mb-0.5">Received Output</span>
                                    <pre className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-rose-300 text-[11px] font-mono overflow-x-auto">
                                      {runResultsMap[activeCodingIdx].actualOutput || runResultsMap[activeCodingIdx].output}
                                    </pre>
                                  </div>
                                </div>
                              </div>
                            )}

                            {/* State: CORRECT */}
                            {(runResultsMap[activeCodingIdx].status === 'correct' || runResultsMap[activeCodingIdx].type === 'sample_test_passed') && (
                              <div className="space-y-1.5">
                                <p className="text-emerald-400 font-bold text-xs">✓ SAMPLE TEST PASSED</p>
                                <div>
                                  <span className="text-slate-400 text-[10px] font-extrabold uppercase block mb-0.5">Actual Output</span>
                                  <pre className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-emerald-300 text-[11px] font-mono whitespace-pre-wrap overflow-x-auto">
                                    {runResultsMap[activeCodingIdx].actualOutput || runResultsMap[activeCodingIdx].output}
                                  </pre>
                                </div>
                                <p className="text-[10px] text-slate-400 italic">
                                  *Sample test passed. Click "Submit Solution" to evaluate against hidden test cases.
                                </p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-slate-500 italic">Click [ Run Code ] to test your code against sample input cases.</p>
                        )
                      )}

                      {activeConsoleTab === 'eval' && (
                        evalResultsMap[activeCodingIdx] ? (
                          <div className="space-y-2 text-xs font-sans">
                            <div className="flex items-center justify-between font-bold border-b border-slate-800 pb-1.5">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase font-mono ${
                                evalResultsMap[activeCodingIdx].status === 'not_evaluated' || evalResultsMap[activeCodingIdx].type === 'not_evaluated'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  : evalResultsMap[activeCodingIdx].status === 'compile_error' || evalResultsMap[activeCodingIdx].type === 'compilation_error'
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                  : evalResultsMap[activeCodingIdx].status === 'runtime_error'
                                  ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                  : evalResultsMap[activeCodingIdx].status === 'wrong_answer' || !evalResultsMap[activeCodingIdx].passed
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              }`}>
                                {evalResultsMap[activeCodingIdx].status?.replace('_', ' ')?.toUpperCase() || (evalResultsMap[activeCodingIdx].passed ? 'PASSED ALL TEST CASES' : 'NEEDS REFINEMENT')}
                              </span>
                              <span className="text-cyan-300 font-mono">Score: {evalResultsMap[activeCodingIdx].score || 0}%</span>
                            </div>

                            {/* State: NOT EVALUATED */}
                            {(evalResultsMap[activeCodingIdx].status === 'not_evaluated' || evalResultsMap[activeCodingIdx].type === 'not_evaluated') && (
                              <div className="p-2.5 rounded-xl bg-amber-950/40 border border-amber-800/50 text-amber-300 space-y-1">
                                <p className="font-bold text-xs">⚠️ NOT EVALUATED</p>
                                <p className="text-slate-300 text-[11px] leading-relaxed">
                                  {evalResultsMap[activeCodingIdx].mistakeExplanation || "Please write your solution before submitting."}
                                </p>
                              </div>
                            )}

                            {/* State: COMPILE ERROR */}
                            {(evalResultsMap[activeCodingIdx].status === 'compile_error' || evalResultsMap[activeCodingIdx].type === 'compilation_error') && (
                              <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-800/50 text-rose-300 font-mono space-y-1">
                                <p className="font-bold text-xs">COMPILE ERROR</p>
                                <pre className="text-rose-200 text-[11px] whitespace-pre-wrap overflow-x-auto">
                                  {evalResultsMap[activeCodingIdx].compileError || evalResultsMap[activeCodingIdx].mistakeExplanation}
                                </pre>
                              </div>
                            )}

                            {/* State: RUNTIME ERROR */}
                            {evalResultsMap[activeCodingIdx].status === 'runtime_error' && (
                              <div className="p-2.5 rounded-xl bg-rose-950/40 border border-rose-800/50 text-rose-300 font-mono space-y-1">
                                <p className="font-bold text-xs">RUNTIME ERROR</p>
                                <pre className="text-rose-200 text-[11px] whitespace-pre-wrap overflow-x-auto">
                                  {evalResultsMap[activeCodingIdx].runtimeError || evalResultsMap[activeCodingIdx].mistakeExplanation}
                                </pre>
                              </div>
                            )}

                            {/* State: EVALUATION RESULT */}
                            {evalResultsMap[activeCodingIdx].status !== 'not_evaluated' && evalResultsMap[activeCodingIdx].status !== 'compile_error' && evalResultsMap[activeCodingIdx].status !== 'runtime_error' && (
                              <div className="space-y-2">
                                <p className="text-slate-200 text-xs leading-relaxed">{evalResultsMap[activeCodingIdx].mistakeExplanation}</p>
                                <div className="flex items-center justify-between text-[11px] text-cyan-200 pt-1.5 border-t border-slate-800">
                                  <span>Test Cases Passed: <strong className="text-white font-mono">{evalResultsMap[activeCodingIdx].testCasesPassed || 0} / {evalResultsMap[activeCodingIdx].testCasesTotal || 1}</strong></span>
                                  <span>Complexity: <strong className="text-white font-mono">{evalResultsMap[activeCodingIdx].timeComplexity || 'O(N)'}</strong></span>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <p className="text-slate-500 italic">Click [ Submit Solution ] to evaluate against hidden test cases.</p>
                        )
                      )}
                    </div>

                    {/* SEPARATE RUN & SUBMIT BUTTONS */}
                    <div className="flex items-center justify-between gap-3 pt-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleSelectCodingQuestion(Math.max(0, activeCodingIdx - 1))}
                          disabled={activeCodingIdx === 0}
                          className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs disabled:opacity-40 cursor-pointer"
                        >
                          Previous
                        </button>
                        <button
                          onClick={() => handleSelectCodingQuestion(Math.min(codingQuestions.length - 1, activeCodingIdx + 1))}
                          disabled={activeCodingIdx === codingQuestions.length - 1}
                          className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs disabled:opacity-40 cursor-pointer"
                        >
                          Next
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        {/* RUN BUTTON (Sample test compile only, no scoring) */}
                        <button
                          onClick={handleRunCode}
                          disabled={isRunningCode || isEvaluatingCode}
                          className="px-5 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/40 font-bold text-xs flex items-center gap-2 shadow-xs transition-apple cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          <span>{isRunningCode ? 'Running...' : 'Run Code'}</span>
                        </button>

                        {/* SUBMIT SOLUTION BUTTON (Hidden test evaluation, scores problem) */}
                        <button
                          onClick={handleSubmitCodingSolution}
                          disabled={isRunningCode || isEvaluatingCode}
                          className="px-6 py-2.5 rounded-2xl bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-black text-xs flex items-center gap-2 shadow-md transition-apple cursor-pointer"
                        >
                          <Sparkles className="w-4 h-4 fill-current" />
                          <span>{isEvaluatingCode ? 'Evaluating...' : 'Submit Solution'}</span>
                        </button>
                      </div>
                    </div>

                  </div>

                </div>

              </div>

            </div>
          )}

          {/* FINAL CODING SESSION COMPLETE SCREEN */}
          {isCodingSessionComplete && (
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white p-8 rounded-3xl border border-blue-100 shadow-md space-y-6"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 uppercase">
                    Challenge Set Complete
                  </span>
                  <h2 className="text-2xl font-extrabold text-[#0c1e3d] mt-1">Coding Session Scorecard</h2>
                </div>

                <button
                  onClick={() => {
                    console.log('[PracticePage] "Start New Challenge Set" button clicked from scorecard');
                    handleGenerateCodingSet();
                  }}
                  disabled={isGeneratingChallenge}
                  className="px-5 py-2.5 rounded-2xl bg-[#0c1e3d] text-white font-extrabold text-xs cursor-pointer hover:bg-blue-900 disabled:opacity-50"
                >
                  {isGeneratingChallenge ? 'Generating Challenge Set...' : 'Start New Challenge Set'}
                </button>
              </div>

              {/* Stats Summary Bar */}
              {(() => {
                const total = codingQuestions.length;
                const solvedCount = Object.values(codingQuestionStatus).filter((s) => s === 'solved').length;
                const attemptedCount = Object.values(codingQuestionStatus).filter((s) => s === 'attempted').length;
                const totalHints = Object.values(hintUsageMap).reduce((a, b) => a + b, 0);
                const scorePct = Math.round((solvedCount / total) * 100);

                return (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-center">
                      <div className="p-5 rounded-2xl bg-blue-50/60 border border-blue-100">
                        <span className="text-[10px] text-slate-400 font-bold block uppercase">Overall Accuracy</span>
                        <span className="text-2xl font-black text-blue-900">{scorePct}%</span>
                      </div>
                      <div className="p-5 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                        <span className="text-[10px] text-slate-400 font-bold block uppercase">Problems Solved</span>
                        <span className="text-2xl font-black text-emerald-700">{solvedCount} / {total}</span>
                      </div>
                      <div className="p-5 rounded-2xl bg-amber-50/60 border border-amber-100">
                        <span className="text-[10px] text-slate-400 font-bold block uppercase">Attempted / Partial</span>
                        <span className="text-2xl font-black text-amber-700">{attemptedCount}</span>
                      </div>
                      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200">
                        <span className="text-[10px] text-slate-400 font-bold block uppercase">Total Hints Used</span>
                        <span className="text-2xl font-black text-slate-700">{totalHints}</span>
                      </div>
                    </div>

                    {/* Detailed Per-Question Breakdown */}
                    <div className="space-y-3">
                      <h3 className="text-base font-extrabold text-[#0c1e3d]">Question Performance Breakdown</h3>
                      <div className="space-y-2">
                        {codingQuestions.map((q, idx) => {
                          const st = codingQuestionStatus[idx] || 'unattempted';
                          const evalRes = evalResultsMap[idx];
                          const hintsUsed = hintUsageMap[idx] || 0;

                          return (
                            <div key={q.id || idx} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                              <div className="flex items-center gap-3">
                                <span className={`w-7 h-7 rounded-xl font-bold flex items-center justify-center text-xs ${
                                  st === 'solved' ? 'bg-emerald-500 text-white' : st === 'attempted' ? 'bg-amber-500 text-white' : 'bg-slate-300 text-slate-700'
                                }`}>
                                  {idx + 1}
                                </span>
                                <div>
                                  <h4 className="font-extrabold text-[#0c1e3d] text-sm">{q.title}</h4>
                                  <span className="text-[11px] text-slate-500 font-medium">
                                    Topic: {q.topic || selectedTopic} • Difficulty: {q.difficulty} • Hints: {hintsUsed}/3
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <span className={`px-3 py-1 rounded-full text-xs font-black border ${
                                  st === 'solved' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                                  st === 'attempted' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                  'bg-slate-100 text-slate-500 border-slate-200'
                                }`}>
                                  {st.toUpperCase()}
                                </span>

                                {evalRes && (
                                  <span className="font-bold text-blue-900 text-xs">
                                    Score: {evalRes.score}%
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          )}

        </div>
      )}

      {/* ========================================================================= */}
      {/* MODULE 2 — AI MCQ ASSESSMENT */}
      {/* ========================================================================= */}
      {activeSection === 'mcqs' && (
        <div className="space-y-6">

          {/* SETUP CONTROLS PANEL (Hidden during test) */}
          {!isMCQActive && !isMCQSubmitted && (
            <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-base font-extrabold text-[#0c1e3d] flex items-center gap-2">
                  <HelpCircle className="w-5 h-5 text-blue-600" />
                  MCQ Assessment Setup
                </h2>
                <span className="text-xs font-bold text-blue-600">
                  Est. Completion Time: {mcqQuestionCount * 1} Mins
                </span>
              </div>

              {mcqErrorMsg && (
                <div className="bg-rose-50 border border-rose-200 text-rose-800 p-4 rounded-2xl text-xs flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{mcqErrorMsg}</span>
                  </div>
                  <button
                    onClick={handleGenerateMCQ}
                    disabled={isGeneratingMCQ}
                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    Try Again
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Topic</label>
                  <select
                    value={mcqTopic}
                    onChange={(e) => {
                      setMcqTopic(e.target.value);
                      setMcqCustomTopic("");
                    }}
                    className="w-full p-2.5 rounded-2xl border border-slate-200 text-xs font-bold bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {CS_TOPICS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Custom Topic (Optional)</label>
                  <input
                    type="text"
                    value={mcqCustomTopic}
                    onChange={(e) => setMcqCustomTopic(e.target.value)}
                    placeholder="e.g. Memory Management"
                    className="w-full p-2.5 rounded-2xl border border-slate-200 text-xs font-bold bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Programming Language</label>
                  <select
                    value={mcqLanguage}
                    onChange={(e) => setMcqLanguage(e.target.value)}
                    className="w-full p-2.5 rounded-2xl border border-slate-200 text-xs font-bold bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {PROGRAMMING_LANGUAGES.map((lang) => (
                      <option key={lang} value={lang}>{lang}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Difficulty</label>
                  <select
                    value={mcqDifficulty}
                    onChange={(e) => setMcqDifficulty(e.target.value)}
                    className="w-full p-2.5 rounded-2xl border border-slate-200 text-xs font-bold bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pt-2">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700">Number of Questions</label>
                  <select
                    value={mcqQuestionCount}
                    onChange={(e) => setMcqQuestionCount(Number(e.target.value))}
                    className="w-full p-2.5 rounded-2xl border border-slate-200 text-xs font-bold bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value={1}>1 Question</option>
                    <option value={3}>3 Questions</option>
                    <option value={5}>5 Questions</option>
                    <option value={10}>10 Questions</option>
                    <option value={15}>15 Questions</option>
                    <option value={20}>20 Questions</option>
                  </select>
                </div>

                <div className="flex items-end justify-end">
                  <button
                    onClick={handleGenerateMCQ}
                    disabled={isGeneratingMCQ}
                    className="w-full sm:w-auto px-8 py-3 bg-[#0c1e3d] hover:bg-blue-900 text-white rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 shadow-md transition-apple cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4 text-cyan-300 animate-pulse" />
                    <span>{isGeneratingMCQ ? 'Generating Assessment...' : 'Generate Challenge'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ACTIVE MCQ TEST MODE */}
          {isMCQActive && mcqQuestions.length > 0 && !isMCQSubmitted && (
            <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm space-y-6">

              {/* TEST HEADER & TIMER */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-100 pb-4 gap-3">
                <div className="flex items-center gap-3">
                  <span className="px-3 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-900">
                    Question {currentMCQIdx + 1} of {mcqQuestions.length}
                  </span>
                  <span className="text-xs text-slate-500 font-bold">
                    Language: {mcqLanguage}
                  </span>
                </div>

                {/* Question Map Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto max-w-full">
                  {mcqQuestions.map((_, i) => {
                    const isAnswered = selectedAnswersMap[i] !== undefined;
                    const isActive = i === currentMCQIdx;
                    return (
                      <button
                        key={i}
                        onClick={() => setCurrentMCQIdx(i)}
                        className={`w-7 h-7 rounded-xl text-xs font-extrabold flex items-center justify-center transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#0c1e3d] text-cyan-300 ring-2 ring-cyan-400 shadow-sm'
                            : isAnswered
                            ? 'bg-blue-100 text-blue-900 border border-blue-300'
                            : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                        }`}
                      >
                        {i + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Countdown Timer */}
                <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-extrabold border border-slate-200">
                  <Clock className="w-3.5 h-3.5 text-blue-600" />
                  <span>Time Remaining: {formatTimer(timerSeconds)}</span>
                </div>
              </div>

              {/* Active Question */}
              {mcqQuestions[currentMCQIdx] && (
                <div className="space-y-4">
                  <h3 className="text-base font-extrabold text-[#0c1e3d] leading-snug">
                    {mcqQuestions[currentMCQIdx].question}
                  </h3>

                  {mcqQuestions[currentMCQIdx].codeSnippet && (
                    <pre className="p-4 rounded-2xl bg-slate-900 text-cyan-200 font-mono text-xs overflow-x-auto">
                      <code>{mcqQuestions[currentMCQIdx].codeSnippet}</code>
                    </pre>
                  )}

                  {/* Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {mcqQuestions[currentMCQIdx].options.map((opt, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleSelectMCQOption(idx)}
                        className={`p-4 rounded-2xl border text-xs font-bold text-left transition-all cursor-pointer flex items-center justify-between ${
                          selectedAnswersMap[currentMCQIdx] === idx
                            ? 'bg-[#0c1e3d] text-white border-[#0c1e3d] shadow-sm'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50/60'
                        }`}
                      >
                        <span>{opt}</span>
                        {selectedAnswersMap[currentMCQIdx] === idx && (
                          <Check className="w-4 h-4 text-cyan-300 shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Navigation Controls */}
              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <button
                  onClick={() => setCurrentMCQIdx((prev) => Math.max(0, prev - 1))}
                  disabled={currentMCQIdx === 0}
                  className="px-4 py-2 rounded-2xl bg-slate-100 text-slate-600 font-bold text-xs disabled:opacity-50 cursor-pointer"
                >
                  Previous
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowMCQExitModal(true)}
                    className="px-4 py-2 rounded-2xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 font-bold text-xs cursor-pointer"
                  >
                    Cancel Test
                  </button>

                  {currentMCQIdx < mcqQuestions.length - 1 ? (
                    <button
                      onClick={() => setCurrentMCQIdx((prev) => Math.min(mcqQuestions.length - 1, prev + 1))}
                      className="px-5 py-2.5 rounded-2xl bg-[#0c1e3d] text-white font-extrabold text-xs cursor-pointer shadow-xs"
                    >
                      Next Question
                    </button>
                  ) : (
                    <button
                      onClick={handleRequestMCQSubmit}
                      className="px-6 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs cursor-pointer shadow-md transition-apple"
                    >
                      Submit Assessment
                    </button>
                  )}
                </div>
              </div>

            </div>
          )}

          {/* MCQ RESULTS ANALYSIS CARD */}
          {isMCQSubmitted && mcqAnalysis && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              {/* Overall Score */}
              <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h2 className="text-base font-extrabold text-[#0c1e3d] flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-500" />
                    Assessment Result Analysis
                  </h2>
                  <div className="flex items-center gap-3">
                    <span className="text-lg font-black text-blue-900">
                      Overall Score: {mcqAnalysis.overallScore}
                    </span>
                    <button
                      onClick={() => {
                        setIsMCQActive(false);
                        setIsMCQSubmitted(false);
                        setMcqAnalysis(null);
                        setSelectedAnswersMap({});
                        setCurrentMCQIdx(0);
                        setMcqQuestions([]);
                        setTimerSeconds(0);
                      }}
                      className="px-4 py-2 rounded-2xl bg-[#0c1e3d] text-white text-xs font-extrabold cursor-pointer hover:bg-blue-900 shadow-xs"
                    >
                      Start New Assessment
                    </button>
                  </div>
                </div>

                {/* Topic-wise Performance & Accuracy */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 text-center">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Easy Questions</span>
                    <span className="text-base font-black text-emerald-700">
                      {mcqAnalysis.accuracyByDifficulty?.easy || '100%'}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 text-center">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Medium Questions</span>
                    <span className="text-base font-black text-blue-700">
                      {mcqAnalysis.accuracyByDifficulty?.medium || '80%'}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 text-center">
                    <span className="text-[10px] text-slate-400 font-bold block uppercase">Hard Questions</span>
                    <span className="text-base font-black text-amber-700">
                      {mcqAnalysis.accuracyByDifficulty?.hard || '60%'}
                    </span>
                  </div>
                </div>

                {/* Weak Topics */}
                {mcqAnalysis.weakTopics?.length > 0 && (
                  <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-100 text-xs">
                    <span className="font-extrabold text-rose-900 block mb-1">Concepts Needing Improvement:</span>
                    <div className="flex flex-wrap gap-2">
                      {mcqAnalysis.weakTopics.map((wt: string) => (
                        <span key={wt} className="px-3 py-1 rounded-full bg-white text-rose-800 font-bold border border-rose-200">
                          {wt}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* AI Educational Error Explanations */}
              <div className="bg-white p-6 rounded-3xl border border-blue-100 shadow-sm space-y-4">
                <h3 className="text-base font-extrabold text-[#0c1e3d]">AI Error Explanations & Solutions</h3>

                <div className="space-y-4">
                  {mcqAnalysis.aiErrorExplanations?.map((errExp: any, idx: number) => (
                    <div key={idx} className="p-5 rounded-3xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                        <span className="font-extrabold text-[#0c1e3d]">{errExp.questionText}</span>
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                          Incorrect
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900">
                          <strong>Your Answer:</strong> {errExp.yourAnswer}
                        </div>
                        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                          <strong>Correct Answer:</strong> {errExp.correctAnswer}
                        </div>
                      </div>

                      <div className="p-3 rounded-2xl bg-white border border-slate-200 text-slate-700 leading-relaxed">
                        <strong className="text-blue-900 block mb-0.5">Concept Explanation:</strong>
                        {errExp.conceptExplanation}
                      </div>

                      <div className="flex items-center justify-between text-slate-500 font-medium pt-1">
                        <span>Related Lesson: <strong>{errExp.relatedRoadmapLesson}</strong></span>
                        <button
                          onClick={() => setCurrentView('learn')}
                          className="px-3 py-1 rounded-xl bg-[#0c1e3d] text-white font-bold text-[11px] cursor-pointer"
                        >
                          Review Lesson
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Personalized Recommendations */}
              <div className="bg-gradient-to-r from-blue-50 to-cyan-50 p-6 rounded-3xl border border-blue-100 shadow-sm space-y-3">
                <h3 className="text-base font-extrabold text-[#0c1e3d]">Personalized Next Steps</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  {mcqAnalysis.recommendations?.suggestedResources?.map((res: any, idx: number) => (
                    <div key={idx} className="p-4 rounded-2xl bg-white border border-blue-100 flex flex-col justify-between space-y-2">
                      <span className="text-[10px] font-black text-blue-700 uppercase">{res.type}</span>
                      <h4 className="font-extrabold text-[#0c1e3d]">{res.title}</h4>
                      <button
                        onClick={() => setCurrentView(res.link as any || 'learn')}
                        className="w-full py-2 bg-[#0c1e3d] hover:bg-blue-900 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <span>Start Now</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>
          )}

        </div>
      )}

      {/* ========================================================================= */}
      {/* MODALS */}
      {/* ========================================================================= */}

      {/* Coding Exit Confirmation Modal */}
      {showCodingExitModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 border border-blue-100 shadow-xl">
            <h3 className="text-base font-extrabold text-[#0c1e3d]">Exit Active Coding Session?</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              You are currently in an active coding challenge session. Leaving now will reset your code progress for this set.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowCodingExitModal(false)}
                className="px-4 py-2 rounded-2xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Continue Challenge
              </button>
              <button
                onClick={handleConfirmExitCoding}
                className="px-4 py-2 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs cursor-pointer"
              >
                Exit Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MCQ Exit Confirmation Modal */}
      {showMCQExitModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 border border-blue-100 shadow-xl">
            <h3 className="text-base font-extrabold text-[#0c1e3d]">Cancel MCQ Assessment?</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              Are you sure you want to cancel the test? Your selected answers and remaining time will be discarded.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowMCQExitModal(false)}
                className="px-4 py-2 rounded-2xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Resume Test
              </button>
              <button
                onClick={handleConfirmExitMCQ}
                className="px-4 py-2 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs cursor-pointer"
              >
                Cancel Test
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MCQ Submit Warning Modal (Unanswered questions) */}
      {showMCQSubmitModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full space-y-4 border border-blue-100 shadow-xl">
            <h3 className="text-base font-extrabold text-[#0c1e3d]">Unanswered Questions Warning</h3>
            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              You have {mcqQuestions.length - Object.keys(selectedAnswersMap).length} unanswered question(s) out of {mcqQuestions.length}. Are you sure you want to submit your assessment now?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowMCQSubmitModal(false)}
                className="px-4 py-2 rounded-2xl bg-slate-100 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Review Questions
              </button>
              <button
                onClick={handlePerformMCQSubmit}
                className="px-4 py-2 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-xs cursor-pointer"
              >
                Submit Anyway
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOAST NOTIFICATION OVERLAY */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl shadow-xl border flex items-center gap-3 text-xs font-bold ${
              toastMessage.type === 'error'
                ? 'bg-rose-900 text-rose-100 border-rose-700'
                : 'bg-emerald-900 text-emerald-100 border-emerald-700'
            }`}
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{toastMessage.text}</span>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
};
