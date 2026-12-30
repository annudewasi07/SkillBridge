import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Clock,
  Mic,
  MicOff,
  Sparkles,
  Target,
  TrendingUp,
  Volume2,
  Bookmark,
  BookmarkCheck,
  RefreshCw,
  Lightbulb,
  Check,
  AlertTriangle,
  Flame,
  BarChart3,
  Users,
  MessageSquare,
  Send,
  History,
  RotateCcw,
  Zap,
  ShieldCheck,
  UserCheck
} from 'lucide-react';
import { motion } from 'framer-motion';
import {
  analyzeCommunicationOnServer,
  saveCommunicationSessionToServer,
} from '../services/api';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

// -------------------------------------------------------------
// 1. TOPIC & VOCABULARY DATA BANKS
// -------------------------------------------------------------

interface SpeakingTopic {
  id: string;
  topic: string;
  category: string;
  hints: [string, string, string];
}

const speakingTopics: SpeakingTopic[] = [
  {
    id: 't1',
    topic: 'Is AI replacing creativity?',
    category: 'Technology & Ethics',
    hints: [
      'Give a real-world example of AI vs human creative output',
      'Mention advantages (speed, scaling) and risks (homogenization, ownership)',
      'End with your opinion on the future role of human creators'
    ]
  },
  {
    id: 't2',
    topic: 'Should remote work be a permanent option for software engineers?',
    category: 'Workplace & Culture',
    hints: [
      'Share productivity, autonomy, and work-life balance impacts',
      'Discuss collaboration, onboarding, and team cohesion challenges',
      'Provide your final recommendation for modern engineering teams'
    ]
  },
  {
    id: 't3',
    topic: 'How do you explain technical trade-offs between Monolithic and Microservice Architectures?',
    category: 'System Design & Communication',
    hints: [
      'Define both concepts simply for non-technical stakeholders',
      'Compare initial speed of delivery vs long-term operational complexity',
      'Give a concrete scenario where microservices are worth the overhead'
    ]
  },
  {
    id: 't4',
    topic: 'How do you handle technical disagreements within an engineering team?',
    category: 'Leadership & Soft Skills',
    hints: [
      'Explain your approach to active listening and gathering empirical evidence',
      'Describe how to focus discussions on objective data rather than ego',
      'Share a realistic resolution strategy that keeps team velocity high'
    ]
  }
];

interface VocabWord {
  id: string;
  word: string;
  pos: string;
  pronunciation: string;
  def: string;
  example: string;
  workplace: string;
}

const dailyVocabBank: VocabWord[] = [
  {
    id: 'v1',
    word: 'Decoupled',
    pos: 'adjective',
    pronunciation: '/dɪˈkʌpəld/',
    def: 'Separated into independent parts so each can evolve or operate without depending on the others.',
    example: 'Microservices allow frontend and backend teams to build decoupled modules without blocking releases.',
    workplace: 'Use this to explain architecture clarity and modular code separation in design reviews.'
  },
  {
    id: 'v2',
    word: 'Idempotent',
    pos: 'adjective',
    pronunciation: '/aɪdɛmˈpoʊtənt/',
    def: 'Describes an operation that produces the exact same result no matter how many times it is executed.',
    example: 'Payment capture APIs must be idempotent so network retries never charge a customer twice.',
    workplace: 'Use this when discussing API safety, network retries, and data consistency.'
  },
  {
    id: 'v3',
    word: 'Resilience',
    pos: 'noun',
    pronunciation: '/rɪˈzɪliəns/',
    def: 'The capacity of a system or individual to recover quickly from failures, stress, or unexpected disruptions.',
    example: 'Adding health checks, circuit breakers, and automatic retries improves application resilience.',
    workplace: 'Great term for reliability discussions, post-mortems, and incident management.'
  },
  {
    id: 'v4',
    word: 'Asynchronous',
    pos: 'adjective',
    pronunciation: '/eɪˈsɪŋkrənəs/',
    def: 'Not occurring at the same time; executed independently without blocking other operations.',
    example: 'Delegating heavy email notifications to an asynchronous background worker keeps the main API fast.',
    workplace: 'Essential vocabulary for queues, background tasks, and high-performance design.'
  },
  {
    id: 'v5',
    word: 'Latency',
    pos: 'noun',
    pronunciation: '/ˈleɪtənsi/',
    def: 'The time delay experienced between initiating a request and receiving the response.',
    example: 'Implementing Redis caching reduced database query latency from 180ms to under 12ms.',
    workplace: 'Strong word for performance optimization, user experience, and SLA metric discussions.'
  }
];

const fillerWords = ['um', 'uh', 'like', 'basically', 'actually', 'you know', 'sort of', 'kind of'];

// -------------------------------------------------------------
// 2. AI PARTICIPANTS FOR GROUP DISCUSSION SIMULATOR
// -------------------------------------------------------------

interface AIParticipant {
  id: string;
  name: string;
  role: string;
  avatarBg: string;
  perspective: string;
}

const aiParticipants: AIParticipant[] = [
  {
    id: 'p1',
    name: 'Ananya Sharma',
    role: 'Pragmatic Tech Lead',
    avatarBg: 'bg-indigo-600',
    perspective: 'Focuses on team delivery velocity, developer bandwidth, and realistic product timelines.'
  },
  {
    id: 'p2',
    name: 'Rohan Verma',
    role: 'Security & Risk Auditor',
    avatarBg: 'bg-amber-600',
    perspective: 'Focuses on edge cases, security risks, technical debt, and potential system vulnerabilities.'
  },
  {
    id: 'p3',
    name: 'Priya Nair',
    role: 'AI & Innovation Strategist',
    avatarBg: 'bg-emerald-600',
    perspective: 'Focuses on modern AI tools, rapid prototyping, and future-proofing engineering workflows.'
  },
  {
    id: 'p4',
    name: 'Vikram Patel',
    role: 'Data-Driven Moderator',
    avatarBg: 'bg-blue-600',
    perspective: 'Focuses on empirical metrics, benchmarks, team consensus, and structured discussion flow.'
  }
];

interface GDMessage {
  id: string;
  sender: 'user' | string; // 'user' or AI Participant Name
  senderRole?: string;
  avatarBg?: string;
  text: string;
  timestamp: string;
}

interface GDSessionHistory {
  id: string;
  date: string;
  topic: string;
  turnsCount: number;
  participationScore: number;
  listeningScore: number;
  confidenceScore: number;
  persuasivenessScore: number;
  clarityScore: number;
  overallScore: number;
  strengths: string[];
  weaknesses: string[];
  improvements: string[];
}

const gdTopics = [
  'Will AI automation replace junior software engineers by 2030?',
  'Should tech companies enforce a mandatory 3-day office return policy?',
  'Is open-source software more secure than proprietary enterprise code?',
  'How should engineering teams balance technical debt refactoring with new product feature delivery?'
];

// -------------------------------------------------------------
// 3. SPEECH ANALYSIS & GD EVALUATION ENGINES
// -------------------------------------------------------------

const analyzeSpeechTranscript = (
  transcript: string,
  elapsedSeconds: number,
  topic: SpeakingTopic
) => {
  const words = transcript.trim().split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const normalizedText = transcript.toLowerCase();

  let fillerCount = 0;
  fillerWords.forEach((filler) => {
    const matches = normalizedText.match(new RegExp(`\\b${filler.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'gi'));
    if (matches) fillerCount += matches.length;
  });

  const uniqueWordsSet = new Set(words.map((w) => w.replace(/[^a-z0-9]/gi, '').toLowerCase()).filter((w) => w.length > 2));
  const uniqueWordsCount = uniqueWordsSet.size;
  const wordsPerMinute = Math.round((wordCount / Math.max(elapsedSeconds, 5)) * 60);

  const fluency = clamp(92 - fillerCount * 4 - (wordCount < 40 ? 15 : 0), 40, 98);
  const confidence = clamp(70 + Math.min(wordCount, 120) * 0.22 - fillerCount * 3, 45, 96);
  const vocabulary = clamp(60 + uniqueWordsCount * 0.8 + (wordCount > 60 ? 10 : 0), 45, 98);
  const clarity = clamp(75 + (transcript.includes('.') ? 10 : 0) - fillerCount * 3 + (wordsPerMinute >= 120 && wordsPerMinute <= 165 ? 8 : 0), 40, 96);
  const paceScore = clamp(70 + (wordsPerMinute >= 130 && wordsPerMinute <= 160 ? 25 : 0) - Math.abs(wordsPerMinute - 145) * 0.3, 40, 96);

  const overallScore = Math.round(
    fluency * 0.25 + confidence * 0.25 + vocabulary * 0.2 + clarity * 0.15 + paceScore * 0.15
  );

  const strengths: string[] = [];
  if (fluency >= 80) strengths.push('Smooth flow with minimal hesitations');
  if (confidence >= 80) strengths.push('Strong, assertive tone and engagement');
  if (vocabulary >= 78) strengths.push('Good vocabulary diversity and word choice');
  if (clarity >= 80) strengths.push('Clear sentence structure and idea segmentation');
  if (wordsPerMinute >= 125 && wordsPerMinute <= 165) strengths.push(`Optimal speaking pace (${wordsPerMinute} WPM)`);

  const weaknesses: string[] = [];
  if (fillerCount > 2) weaknesses.push(`Used ${fillerCount} filler words`);
  if (wordsPerMinute < 120) weaknesses.push(`Pace was slightly slow (${wordsPerMinute} WPM)`);
  if (uniqueWordsCount < 25) weaknesses.push('Low vocabulary diversity — repeat usage of simple terms');

  const suggestions: string[] = [
    'Replace filler words like "um" or "like" with natural 1-second pauses.',
    'Incorporate daily vocabulary words to enrich your speech.',
    'Follow the 3 speaking hints provided: Topic intro -> Trade-offs -> Opinion.'
  ];

  return {
    transcript: transcript || 'No transcript captured.',
    fluency,
    confidence,
    vocabulary,
    clarity,
    pace: paceScore,
    wordsPerMinute,
    overallScore,
    strengths,
    weaknesses,
    suggestions
  };
};

// Evaluate Group Discussion Performance
const evaluateGDSession = (messages: GDMessage[], topic: string): GDSessionHistory => {
  const userMessages = messages.filter((m) => m.sender === 'user');
  const userTurnCount = userMessages.length;
  const userText = userMessages.map((m) => m.text).join(' ');
  const userWords = userText.split(/\s+/).filter(Boolean);
  const wordCount = userWords.length;

  const participationScore = clamp(Math.round((userTurnCount / Math.max(messages.length / 3, 1)) * 50 + Math.min(wordCount, 150) * 0.35), 35, 96);
  
  // Check if user referenced AI arguments (Listening score)
  const referencedNames = aiParticipants.filter((p) => userText.toLowerCase().includes(p.name.split(' ')[0].toLowerCase()));
  const listeningScore = clamp(60 + referencedNames.length * 15 + (userTurnCount >= 2 ? 15 : 0), 40, 95);

  const confidenceScore = clamp(65 + Math.min(wordCount, 100) * 0.25 - (userText.includes('um') ? 8 : 0), 45, 96);
  const persuasivenessScore = clamp(58 + (userText.length > 120 ? 20 : 10) + (referencedNames.length ? 12 : 0), 40, 94);
  const clarityScore = clamp(70 + (userText.includes('.') ? 12 : 0) + (wordCount > 30 ? 10 : 0), 45, 95);

  const overallScore = Math.round(
    participationScore * 0.25 +
    listeningScore * 0.25 +
    confidenceScore * 0.2 +
    persuasivenessScore * 0.15 +
    clarityScore * 0.15
  );

  const strengths: string[] = [];
  if (userTurnCount >= 2) strengths.push('Active participation throughout discussion rounds');
  if (referencedNames.length > 0) strengths.push('Excellent listening skills — addressed other participants by name');
  if (wordCount >= 60) strengths.push('Well-developed arguments with clear supporting points');
  if (strengths.length === 0) strengths.push('Good initiation in joining the discussion group');

  const weaknesses: string[] = [];
  if (userTurnCount < 2) weaknesses.push('Low participation frequency — aim for at least 2-3 discussion entries');
  if (referencedNames.length === 0) weaknesses.push('Did not explicitly acknowledge or build upon points made by other participants');
  if (wordCount < 40) weaknesses.push('Arguments were brief; provide more concrete examples or metrics');

  const improvements: string[] = [
    'Acknowledge previous speakers (e.g. "I agree with Rohan’s point on risk, however...")',
    'Structure your points with clear data or real-world workplace examples',
    'Intervene early to establish strong communication leadership'
  ];

  return {
    id: `gd-${Date.now()}`,
    date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    topic,
    turnsCount: userTurnCount,
    participationScore,
    listeningScore,
    confidenceScore,
    persuasivenessScore,
    clarityScore,
    overallScore,
    strengths,
    weaknesses,
    improvements
  };
};

export const CommunicationLabPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'speaking' | 'gd' | 'vocab' | 'analytics'>('speaking');

  // -------------------------------------------------------------
  // SPEAKING PRACTICE STATE
  // -------------------------------------------------------------
  const [topicIndex, setTopicIndex] = useState(0);
  const currentTopic = speakingTopics[topicIndex];
  const [isRecordingSpeech, setIsRecordingSpeech] = useState(false);
  const [speechTimer, setSpeechTimer] = useState(120);
  const [speechText, setSpeechText] = useState('');
  const [speechAnalysis, setSpeechAnalysis] = useState<any>(null);

  // -------------------------------------------------------------
  // GROUP DISCUSSION SIMULATOR STATE
  // -------------------------------------------------------------
  const [gdTopicIndex, setGdTopicIndex] = useState(0);
  const currentGdTopic = gdTopics[gdTopicIndex];
  const [gdInput, setGdInput] = useState('');
  const [isListeningMic, setIsListeningMic] = useState(false);
  const [gdAnalysis, setGdAnalysis] = useState<GDSessionHistory | null>(null);

  const [gdMessages, setGdMessages] = useState<GDMessage[]>([
    {
      id: 'm1',
      sender: 'Vikram Patel',
      senderRole: 'Data-Driven Moderator',
      avatarBg: 'bg-blue-600',
      text: 'Welcome everyone. Today we are discussing: "Will AI automation replace junior software engineers by 2030?" Let us start with initial thoughts.',
      timestamp: 'Just now'
    },
    {
      id: 'm2',
      sender: 'Ananya Sharma',
      senderRole: 'Pragmatic Tech Lead',
      avatarBg: 'bg-indigo-600',
      text: 'I see AI tools boosting execution speed by 40%, but junior engineers are still crucial for context, domain logic, and learning real system design.',
      timestamp: 'Just now'
    },
    {
      id: 'm3',
      sender: 'Rohan Verma',
      senderRole: 'Security & Risk Auditor',
      avatarBg: 'bg-amber-600',
      text: 'AI code often introduces subtle security bugs and unverified dependencies. Without junior engineers learning code reviews, who will catch these risks in 5 years?',
      timestamp: 'Just now'
    }
  ]);

  // -------------------------------------------------------------
  // HISTORIES & PERSISTENCE
  // -------------------------------------------------------------
  const [practiceHistory, setPracticeHistory] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('pathfinder_comm_history');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: 's1', date: 'Session 1', topic: 'Remote Work Ethics', confidence: 70, fluency: 74, vocabulary: 68, score: 71 },
      { id: 's2', date: 'Session 2', topic: 'AI and Creativity', confidence: 76, fluency: 80, vocabulary: 74, score: 77 }
    ];
  });

  const [gdHistory, setGdHistory] = useState<GDSessionHistory[]>(() => {
    try {
      const saved = localStorage.getItem('pathfinder_gd_history');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('pathfinder_comm_history', JSON.stringify(practiceHistory));
    } catch {}
  }, [practiceHistory]);

  useEffect(() => {
    try {
      localStorage.setItem('pathfinder_gd_history', JSON.stringify(gdHistory));
    } catch {}
  }, [gdHistory]);

  // Saved Words State
  const [savedWordIds, setSavedWordIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('pathfinder_saved_words');
      if (saved) return JSON.parse(saved);
    } catch {}
    return ['v1', 'v3'];
  });

  useEffect(() => {
    try {
      localStorage.setItem('pathfinder_saved_words', JSON.stringify(savedWordIds));
    } catch {}
  }, [savedWordIds]);

  const [vocabFilter, setVocabFilter] = useState<'all' | 'saved'>('all');

  // Speech Recognition Refs
  const speechRecognitionRef = useRef<any>(null);
  const gdMicRecognitionRef = useRef<any>(null);

  // Timer Effect for 2-Min Speech
  useEffect(() => {
    let interval: any = null;
    if (isRecordingSpeech && speechTimer > 0) {
      interval = setInterval(() => setSpeechTimer((prev) => prev - 1), 1000);
    } else if (speechTimer === 0 && isRecordingSpeech) {
      stopSpeechPractice();
    }
    return () => clearInterval(interval);
  }, [isRecordingSpeech, speechTimer]);

  // -------------------------------------------------------------
  // HANDLERS: SPEAKING PRACTICE
  // -------------------------------------------------------------
  const handleNextTopic = () => {
    setTopicIndex((prev) => (prev + 1) % speakingTopics.length);
    setSpeechText('');
    setSpeechAnalysis(null);
    setSpeechTimer(120);
    if (isRecordingSpeech) stopSpeechPractice();
  };

  const startSpeechPractice = () => {
    setIsRecordingSpeech(true);
    setSpeechTimer(120);
    setSpeechText('');
    setSpeechAnalysis(null);

    const SpeechRecognitionCtor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognitionCtor) {
      try {
        const recognition = new SpeechRecognitionCtor();
        recognition.lang = 'en-US';
        recognition.interimResults = true;
        recognition.continuous = true;

        recognition.onresult = (event: any) => {
          let currentTranscript = '';
          for (let i = 0; i < event.results.length; i++) {
            currentTranscript += event.results[i][0].transcript + ' ';
          }
          setSpeechText(currentTranscript.trim());
        };

        speechRecognitionRef.current = recognition;
        recognition.start();
      } catch (err) {
        console.warn('Speech recognition failed:', err);
      }
    }
  };

  const stopSpeechPractice = () => {
    setIsRecordingSpeech(false);
    if (speechRecognitionRef.current) {
      try {
        speechRecognitionRef.current.stop();
      } catch {}
    }

    const elapsedSeconds = Math.max(5, 120 - speechTimer);
    const transcript = speechText.trim();
    if (!transcript) {
      setSpeechAnalysis({
        transcript: '',
        fluency: 0,
        confidence: 0,
        vocabulary: 0,
        clarity: 0,
        pace: 0,
        wordsPerMinute: 0,
        overallScore: 0,
        strengths: [],
        weaknesses: ['No speech or text was recorded. Speak into your microphone or type a response before finishing.'],
        suggestions: ['Enable your microphone or type your 2-minute response into the text box before analyzing.']
      });
      return;
    }

    const analysis = analyzeSpeechTranscript(transcript, elapsedSeconds, currentTopic);
    setSpeechAnalysis(analysis);

    setPracticeHistory((prev) => [
      ...prev,
      {
        id: `s-${Date.now()}`,
        date: `Session ${prev.length + 1}`,
        topic: currentTopic.topic,
        confidence: analysis.confidence,
        fluency: analysis.fluency,
        vocabulary: analysis.vocabulary,
        score: analysis.overallScore
      }
    ]);

    void analyzeCommunicationOnServer({
      topic: currentTopic.topic,
      transcript,
      elapsedSeconds
    });
  };

  // -------------------------------------------------------------
  // HANDLERS: GROUP DISCUSSION & MIC INPUT
  // -------------------------------------------------------------
  const startGdMicInput = () => {
    const SpeechRecognitionCtor = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognitionCtor) {
      alert('Speech recognition is not supported in this browser. You can type your response.');
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((r: any) => r[0].transcript)
          .join(' ');
        setGdInput(transcript);
      };

      recognition.onend = () => setIsListeningMic(false);

      gdMicRecognitionRef.current = recognition;
      recognition.start();
      setIsListeningMic(true);
    } catch (err) {
      console.warn('Mic start failed:', err);
      setIsListeningMic(false);
    }
  };

  const stopGdMicInput = () => {
    if (gdMicRecognitionRef.current) {
      try {
        gdMicRecognitionRef.current.stop();
      } catch {}
    }
    setIsListeningMic(false);
  };

  const handleSendGdTurn = () => {
    if (!gdInput.trim()) return;

    const userMessage: GDMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: gdInput.trim(),
      timestamp: 'Just now'
    };

    const nextMessages = [...gdMessages, userMessage];

    // Simulate 1 or 2 AI participant responses reacting to user's point
    const userLower = gdInput.toLowerCase();
    let respondent1 = aiParticipants[2]; // Priya (Innovator)
    let reply1Text = `I agree with that point! Integrating modern AI tools accelerates prototyping, allowing engineers to focus on higher-level system architecture.`;

    if (userLower.includes('risk') || userLower.includes('security') || userLower.includes('bug')) {
      respondent1 = aiParticipants[1]; // Rohan (Skeptic)
      reply1Text = `Precisely! As mentioned, security oversight and compliance are critical risks that AI generation cannot handle autonomously.`;
    } else if (userLower.includes('team') || userLower.includes('learning') || userLower.includes('junior')) {
      respondent1 = aiParticipants[0]; // Ananya (Pragmatist)
      reply1Text = `That aligns with our delivery realities. Junior engineers need hands-on mentorship to transition from writing syntax to designing resilient systems.`;
    }

    const aiResponse1: GDMessage = {
      id: `ai-${Date.now()}-1`,
      sender: respondent1.name,
      senderRole: respondent1.role,
      avatarBg: respondent1.avatarBg,
      text: reply1Text,
      timestamp: 'Just now'
    };

    // Add Moderator summary after 3 turns
    let aiResponse2: GDMessage | null = null;
    if (nextMessages.length % 2 === 0) {
      const moderator = aiParticipants[3]; // Vikram (Moderator)
      aiResponse2 = {
        id: `ai-${Date.now()}-2`,
        sender: moderator.name,
        senderRole: moderator.role,
        avatarBg: moderator.avatarBg,
        text: `Good discussion flow. We have covered productivity gains, risk factors, and team growth. Who has additional insights on long-term costs?`,
        timestamp: 'Just now'
      };
    }

    setGdMessages([...nextMessages, aiResponse1, ...(aiResponse2 ? [aiResponse2] : [])]);
    setGdInput('');
    if (isListeningMic) stopGdMicInput();
  };

  const handleEndGdSession = () => {
    const evaluation = evaluateGDSession(gdMessages, currentGdTopic);
    setGdAnalysis(evaluation);
    setGdHistory((prev) => [evaluation, ...prev]);
    void saveCommunicationSessionToServer({
      topic: `GD: ${currentGdTopic}`,
      overallScore: evaluation.overallScore,
      confidenceScore: evaluation.confidenceScore,
      fluencyScore: evaluation.participationScore,
      vocabularyScore: evaluation.listeningScore,
      clarityScore: evaluation.clarityScore,
      feedback: [...evaluation.strengths, ...evaluation.improvements]
    });
  };

  const handleResetGdSession = () => {
    setGdAnalysis(null);
    setGdTopicIndex((prev) => (prev + 1) % gdTopics.length);
    setGdMessages([
      {
        id: 'm1',
        sender: 'Vikram Patel',
        senderRole: 'Data-Driven Moderator',
        avatarBg: 'bg-blue-600',
        text: `Welcome to the new discussion session on: "${gdTopics[(gdTopicIndex + 1) % gdTopics.length]}". Who would like to present the opening argument?`,
        timestamp: 'Just now'
      }
    ]);
  };

  // -------------------------------------------------------------
  // VOCAB & ANALYTICS HELPERS
  // -------------------------------------------------------------
  const handleSpeakWord = (word: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(word);
      utterance.lang = 'en-US';
      utterance.rate = 0.9;
      window.speechSynthesis.speak(utterance);
    }
  };

  const toggleSaveWord = (id: string) => {
    setSavedWordIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
  };

  const overallCommScore = useMemo(() => {
    if (practiceHistory.length === 0) return 0;
    const sum = practiceHistory.reduce((acc, curr) => acc + curr.score, 0);
    return Math.round(sum / practiceHistory.length);
  }, [practiceHistory]);

  const chartData = useMemo(() => {
    return practiceHistory.slice(-7).map((session, idx) => ({
      session: session.date || `S${idx + 1}`,
      confidence: session.confidence,
      fluency: session.fluency,
      vocabulary: session.vocabulary,
      score: session.score
    }));
  }, [practiceHistory]);

  const hasEnoughDataForAnalytics = practiceHistory.length >= 3;

  const displayVocabList = useMemo(() => {
    if (vocabFilter === 'saved') return dailyVocabBank.filter((v) => savedWordIds.includes(v.id));
    return dailyVocabBank;
  }, [vocabFilter, savedWordIds]);

  return (
    <div className="space-y-6 pb-16">
      {/* Top Header Card: Communication Score & Progress */}
      <div className="bg-gradient-to-br from-white via-blue-50/50 to-indigo-50/30 p-6 lg:p-7 rounded-3xl border border-blue-200/80 shadow-xl shadow-blue-900/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-blue-400/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase bg-blue-100/70 text-blue-700 border border-blue-200/80 shadow-2xs">
              COMMUNICATION LAB
            </span>
            <h1 className="text-2xl lg:text-3xl font-black text-[#0F172A] tracking-tight font-sans">Group Discussion & Speech Lab</h1>
          </div>
          <p className="text-xs font-medium text-slate-500">
            Practice 2-minute speeches, participate in multi-AI participant group discussions, and track fluency trends.
          </p>
        </div>

        <div className="flex items-center gap-4 relative z-10 shrink-0">
          <div className="flex items-center gap-3 bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white px-5 py-3 rounded-2xl shadow-md shadow-blue-500/20 border border-blue-400/30">
            <Flame className="w-5 h-5 text-amber-300 fill-amber-300" />
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-wider text-blue-200">Overall Communication Score</p>
              <div className="flex items-baseline gap-1.5">
                <span className="text-xl font-black">{overallCommScore}</span>
                <span className="text-xs font-bold text-blue-200">/ 100</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-1.5 bg-slate-100/80 p-1.5 rounded-2xl border border-slate-200/80 max-w-2xl overflow-x-auto">
        {[
          { key: 'speaking', label: '2-Min Speech Practice', icon: Mic },
          { key: 'gd', label: 'GD Simulator', icon: Users },
          { key: 'vocab', label: 'Daily Vocabulary', icon: BookOpen },
          { key: 'analytics', label: 'Progress Analytics', icon: BarChart3 }
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-black transition-all duration-200 whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-r from-[#172554] via-[#1e3a8a] to-[#2563eb] text-white shadow-md shadow-blue-500/20 border border-blue-400/30 ring-1 ring-white/20'
                  : 'text-slate-600 hover:text-[#0F172A] hover:bg-white/60'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-cyan-300' : 'text-blue-600'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 2-MINUTE SPEAKING PRACTICE */}
      {activeTab === 'speaking' && (
        <div className="space-y-6">
          <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-slate-100 text-slate-600">
                  {currentTopic.category}
                </span>
                <h2 className="text-xl font-extrabold text-slate-900 mt-2">{currentTopic.topic}</h2>
              </div>

              <button
                onClick={handleNextTopic}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold transition-all"
                type="button"
              >
                <RefreshCw className="w-3.5 h-3.5 text-indigo-600" />
                <span>Generate Random Topic</span>
              </button>
            </div>

            {/* 3 Speaking Hints Section */}
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 space-y-3">
              <div className="flex items-center gap-2 text-indigo-900 font-extrabold text-xs uppercase tracking-wider">
                <Lightbulb className="w-4 h-4 text-indigo-600" />
                <span>3 Speaking Hints for Structure</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {currentTopic.hints.map((hint, idx) => (
                  <div key={idx} className="rounded-xl border border-indigo-200/80 bg-white p-3 space-y-1">
                    <span className="text-[10px] font-black text-indigo-600 uppercase tracking-wider">Hint #{idx + 1}</span>
                    <p className="text-xs font-semibold text-slate-700">{hint}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Timer & Mic Bar */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-2xl bg-slate-900 text-white">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-xl ${isRecordingSpeech ? 'bg-rose-500/20 text-rose-400 animate-pulse' : 'bg-slate-800 text-slate-400'}`}>
                  <Clock className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-extrabold tracking-wider text-slate-400">Remaining Time</p>
                  <p className="text-2xl font-black font-mono">
                    {Math.floor(speechTimer / 60)}:{String(speechTimer % 60).padStart(2, '0')}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto">
                {!isRecordingSpeech ? (
                  <button
                    onClick={startSpeechPractice}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold shadow-lg shadow-blue-500/25 transition-all"
                  >
                    <Mic className="w-4 h-4" />
                    <span>Start 2-Min Practice</span>
                  </button>
                ) : (
                  <button
                    onClick={stopSpeechPractice}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold shadow-lg shadow-rose-500/25 transition-all animate-bounce"
                  >
                    <MicOff className="w-4 h-4" />
                    <span>Stop & Analyze</span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Live Speech Transcript / Draft
                </label>
                <span className="text-[10px] text-slate-400 font-semibold">
                  {speechText.split(/\s+/).filter(Boolean).length} words
                </span>
              </div>
              <textarea
                value={speechText}
                onChange={(e) => setSpeechText(e.target.value)}
                rows={4}
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                placeholder="Speak into your microphone or type your speech notes here..."
              />
            </div>
          </div>

          {speechAnalysis && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="w-5 h-5 text-indigo-600" />
                    <h2 className="text-base font-extrabold text-slate-900">Speech Analysis Results</h2>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
                    Overall Score: {speechAnalysis.overallScore} / 100
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Fluency</p>
                    <p className="text-2xl font-black text-slate-900 mt-1">{speechAnalysis.fluency}%</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Confidence</p>
                    <p className="text-2xl font-black text-blue-600 mt-1">{speechAnalysis.confidence}%</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Vocabulary</p>
                    <p className="text-2xl font-black text-violet-600 mt-1">{speechAnalysis.vocabulary}%</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Clarity</p>
                    <p className="text-2xl font-black text-emerald-600 mt-1">{speechAnalysis.clarity}%</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Pace (WPM)</p>
                    <p className="text-2xl font-black text-indigo-600 mt-1">{speechAnalysis.wordsPerMinute}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-xs uppercase tracking-wider">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Strengths</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {speechAnalysis.strengths.map((item: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-amber-800 font-extrabold text-xs uppercase tracking-wider">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>Weaknesses</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {speechAnalysis.weaknesses.map((item: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-indigo-800 font-extrabold text-xs uppercase tracking-wider">
                      <Target className="w-4 h-4 text-indigo-600" />
                      <span>Improvement Suggestions</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {speechAnalysis.suggestions.map((item: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      )}

      {/* TAB 2: GROUP DISCUSSION SIMULATOR */}
      {activeTab === 'gd' && (
        <div className="space-y-6">
          {/* Discussion Header & AI Personas Banner */}
          <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-700">
                  INTERACTIVE AI GD SIMULATOR
                </span>
                <h2 className="text-xl font-extrabold text-slate-900 mt-2">{currentGdTopic}</h2>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetGdSession}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all"
                  type="button"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Next Topic</span>
                </button>
                <button
                  onClick={handleEndGdSession}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black shadow-md shadow-indigo-500/20 transition-all"
                  type="button"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>End Discussion & Analyze</span>
                </button>
              </div>
            </div>

            {/* AI Participants List (3-5 Personas with Different Opinions) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Simulated AI Participants (4 Differing Opinions)
                </span>
                <span className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                  <UserCheck className="w-3 h-3" /> All Personas Active
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {aiParticipants.map((participant) => (
                  <div key={participant.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-full ${participant.avatarBg} text-white flex items-center justify-center font-black text-xs shadow-sm`}>
                        {participant.name[0]}
                      </div>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">{participant.name}</p>
                        <p className="text-[10px] font-bold text-slate-500">{participant.role}</p>
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-snug pt-1 border-t border-slate-200/60">
                      {participant.perspective}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Discussion Feed (Live Chat Flow) */}
            <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
              {gdMessages.map((msg) => {
                const isUser = msg.sender === 'user';

                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 p-4 rounded-2xl border transition-all ${
                      isUser
                        ? 'border-indigo-200 bg-indigo-50/70 ml-4 sm:ml-12'
                        : 'border-slate-200 bg-slate-50 mr-4 sm:mr-12'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-full text-white flex items-center justify-center font-black text-xs shrink-0 shadow-sm ${
                        isUser ? 'bg-slate-900' : msg.avatarBg || 'bg-blue-600'
                      }`}
                    >
                      {isUser ? 'YOU' : msg.sender[0]}
                    </div>
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold text-slate-900">
                            {isUser ? 'Your Argument' : msg.sender}
                          </span>
                          {!isUser && msg.senderRole && (
                            <span className="px-2 py-0.5 rounded-full bg-slate-200/70 text-[9px] font-bold text-slate-600">
                              {msg.senderRole}
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-400 font-semibold">{msg.timestamp}</span>
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">{msg.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Input Bar (Microphone STT + Text Input + Send) */}
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  Speak or Type Your Argument
                </label>
                {isListeningMic && (
                  <span className="text-[10px] text-rose-600 font-black animate-pulse flex items-center gap-1">
                    <Mic className="w-3.5 h-3.5" /> Listening to your speech...
                  </span>
                )}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch gap-2">
                {/* Microphone Toggle Button */}
                <button
                  onClick={isListeningMic ? stopGdMicInput : startGdMicInput}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-2xl text-xs font-extrabold transition-all border shrink-0 ${
                    isListeningMic
                      ? 'border-rose-300 bg-rose-50 text-rose-700 animate-pulse ring-2 ring-rose-200'
                      : 'border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                  title="Click to speak instead of typing"
                  type="button"
                >
                  {isListeningMic ? <MicOff className="w-4 h-4 text-rose-600" /> : <Mic className="w-4 h-4 text-indigo-600" />}
                  <span>{isListeningMic ? 'Stop Mic' : 'Use Mic'}</span>
                </button>

                {/* Text Area */}
                <textarea
                  value={gdInput}
                  onChange={(e) => setGdInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      handleSendGdTurn();
                    }
                  }}
                  rows={2}
                  className="flex-1 p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-medium text-slate-800 focus:bg-white focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
                  placeholder="Type your point or speak using the mic... (e.g. 'I agree with Ananya, but Rohan's risk point needs attention')"
                />

                {/* Send Button */}
                <button
                  onClick={handleSendGdTurn}
                  disabled={!gdInput.trim()}
                  className="flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-md shadow-indigo-500/20 disabled:opacity-40 transition-all shrink-0"
                  type="button"
                >
                  <Send className="w-4 h-4" />
                  <span>Send</span>
                </button>
              </div>
            </div>
          </div>

          {/* End Discussion Analysis Modal / Report */}
          {gdAnalysis && (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-indigo-600" />
                    <h2 className="text-base font-extrabold text-slate-900">GD Session Evaluation Report</h2>
                  </div>
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black">
                    Overall GD Score: {gdAnalysis.overallScore} / 100
                  </span>
                </div>

                {/* 5 Core Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Participation</p>
                    <p className="text-2xl font-black text-slate-900 mt-1">{gdAnalysis.participationScore}%</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Listening</p>
                    <p className="text-2xl font-black text-blue-600 mt-1">{gdAnalysis.listeningScore}%</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Confidence</p>
                    <p className="text-2xl font-black text-violet-600 mt-1">{gdAnalysis.confidenceScore}%</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Persuasiveness</p>
                    <p className="text-2xl font-black text-emerald-600 mt-1">{gdAnalysis.persuasivenessScore}%</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                    <p className="text-[10px] font-extrabold uppercase text-slate-400 tracking-wider">Clarity</p>
                    <p className="text-2xl font-black text-indigo-600 mt-1">{gdAnalysis.clarityScore}%</p>
                  </div>
                </div>

                {/* Strengths, Weaknesses, Areas to Improve */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-xs uppercase tracking-wider">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Strengths</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {gdAnalysis.strengths.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-amber-800 font-extrabold text-xs uppercase tracking-wider">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      <span>Weaknesses</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {gdAnalysis.weaknesses.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-indigo-800 font-extrabold text-xs uppercase tracking-wider">
                      <Target className="w-4 h-4 text-indigo-600" />
                      <span>Areas to Improve</span>
                    </div>
                    <ul className="space-y-1.5 text-xs text-slate-700">
                      {gdAnalysis.improvements.map((item, idx) => (
                        <li key={idx} className="flex items-start gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 mt-1.5 shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* Persistent Discussion History Drawer / Card */}
          {gdHistory.length > 0 && (
            <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-indigo-600" />
                  <h3 className="text-sm font-extrabold text-slate-900">Saved GD Sessions History</h3>
                </div>
                <span className="text-xs text-slate-500 font-bold">{gdHistory.length} Sessions Saved</span>
              </div>

              <div className="space-y-3">
                {gdHistory.slice(0, 5).map((session) => (
                  <div key={session.id} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-extrabold text-slate-900">{session.topic}</span>
                        <span className="px-2 py-0.5 rounded-full bg-slate-200 text-[10px] font-bold text-slate-600">
                          {session.date}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 font-medium">
                        User Turns: {session.turnsCount} • Participation: {session.participationScore}% • Listening: {session.listeningScore}%
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-base font-black text-indigo-600">{session.overallScore} / 100</span>
                      <button
                        onClick={() => setGdAnalysis(session)}
                        className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-extrabold border border-indigo-200 transition-all"
                      >
                        View Analysis
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DAILY VOCABULARY */}
      {activeTab === 'vocab' && (
        <div className="space-y-6">
          <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-lg font-extrabold text-slate-900">Daily Workplace Vocabulary</h2>
                <p className="text-xs text-slate-500">Master 5 strategic words daily with native pronunciation and practical workplace context.</p>
              </div>

              <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                <button
                  onClick={() => setVocabFilter('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    vocabFilter === 'all' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  All Daily Words ({dailyVocabBank.length})
                </button>
                <button
                  onClick={() => setVocabFilter('saved')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                    vocabFilter === 'saved' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Saved Words ({savedWordIds.length})
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayVocabList.map((item) => {
                const isSaved = savedWordIds.includes(item.id);

                return (
                  <div key={item.id} className="glass-card p-5 rounded-3xl border border-slate-200/80 shadow-sm space-y-4 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 text-[10px] font-black uppercase">
                          {item.pos}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleSpeakWord(item.word)}
                            className="p-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-blue-600 transition-all"
                            title="Listen to pronunciation audio"
                            type="button"
                          >
                            <Volume2 className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => toggleSaveWord(item.id)}
                            className={`p-2 rounded-xl border transition-all ${
                              isSaved
                                ? 'border-amber-300 bg-amber-50 text-amber-600'
                                : 'border-slate-200 bg-slate-50 text-slate-400 hover:text-slate-700'
                            }`}
                            title={isSaved ? 'Word Saved' : 'Save Word'}
                            type="button"
                          >
                            {isSaved ? <BookmarkCheck className="w-4 h-4 fill-amber-500" /> : <Bookmark className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      <div>
                        <h3 className="text-xl font-extrabold text-slate-900">{item.word}</h3>
                        <p className="text-[11px] font-semibold text-slate-500 mt-0.5">{item.pronunciation}</p>
                      </div>

                      <div className="space-y-2 text-xs text-slate-700 leading-relaxed">
                        <p>
                          <span className="font-extrabold text-slate-900">Definition:</span> {item.def}
                        </p>
                        <p className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 italic">
                          <span className="font-extrabold not-italic text-indigo-700">Example:</span> "{item.example}"
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-600 font-medium">
                      <span className="font-extrabold text-slate-900">Workplace Usage:</span> {item.workplace}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PROGRESS ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="glass-card p-6 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-indigo-600" />
                <h2 className="text-base font-extrabold text-slate-900">Communication Progress Tracking</h2>
              </div>
              <span className="text-xs font-bold text-slate-500">
                {practiceHistory.length} Total Sessions
              </span>
            </div>

            {!hasEnoughDataForAnalytics ? (
              <div className="rounded-3xl border border-dashed border-indigo-200 bg-indigo-50/50 p-8 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-600 flex items-center justify-center mx-auto shadow-sm">
                  <BarChart3 className="w-6 h-6" />
                </div>
                <div className="space-y-1 max-w-md mx-auto">
                  <h3 className="text-lg font-extrabold text-slate-900">Complete 3 sessions to unlock analytics</h3>
                  <p className="text-xs text-slate-600">
                    Practice 2-minute speech challenges to build personalized analytics for Speaking Confidence, Fluency Trends, and Vocabulary Growth.
                  </p>
                </div>

                <div className="max-w-xs mx-auto space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-extrabold text-indigo-900">
                    <span>Session Progress</span>
                    <span>{practiceHistory.length} / 3 Completed</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-indigo-200 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                      style={{ width: `${(practiceHistory.length / 3) * 100}%` }}
                    />
                  </div>
                </div>

                <button
                  onClick={() => setActiveTab('speaking')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold shadow-md shadow-indigo-500/20"
                >
                  <Mic className="w-4 h-4" />
                  <span>Start Practice Session #{practiceHistory.length + 1}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Chart A: Speaking Confidence Trend */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Chart A</p>
                      <h3 className="text-sm font-extrabold text-slate-900">Speaking Confidence Trend (Last 7 Sessions)</h3>
                    </div>
                    <span className="text-xs font-black text-blue-600">
                      Latest: {chartData[chartData.length - 1]?.confidence}%
                    </span>
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="session" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <YAxis domain={[40, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          formatter={(val) => [`${val}%`, 'Confidence']}
                          contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                        />
                        <Line type="monotone" dataKey="confidence" stroke="#2563eb" strokeWidth={3} dot={{ r: 4, fill: '#2563eb' }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart B: Fluency Trend */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Chart B</p>
                      <h3 className="text-sm font-extrabold text-slate-900">Fluency Trend (Last 7 Sessions)</h3>
                    </div>
                    <span className="text-xs font-black text-emerald-600">
                      Latest: {chartData[chartData.length - 1]?.fluency}%
                    </span>
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="session" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <YAxis domain={[40, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          formatter={(val) => [`${val}%`, 'Fluency']}
                          contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                        />
                        <Line type="monotone" dataKey="fluency" stroke="#059669" strokeWidth={3} dot={{ r: 4, fill: '#059669' }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Chart C: Vocabulary Growth */}
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Chart C</p>
                      <h3 className="text-sm font-extrabold text-slate-900">Vocabulary Growth (Unique Words Over Time)</h3>
                    </div>
                    <span className="text-xs font-black text-violet-600">
                      Latest: {chartData[chartData.length - 1]?.vocabulary}%
                    </span>
                  </div>
                  <div className="h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 10, right: 15, left: -10, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="session" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <YAxis domain={[40, 100]} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          formatter={(val) => [`${val}%`, 'Vocabulary Score']}
                          contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
                        />
                        <Line type="monotone" dataKey="vocabulary" stroke="#7c3aed" strokeWidth={3} dot={{ r: 4, fill: '#7c3aed' }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
