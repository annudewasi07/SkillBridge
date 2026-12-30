import React, { useEffect, useMemo, useState } from 'react';
import { Resource } from '../types';
import { ExternalLink, Bookmark, Search, CheckCircle2, Layers, Sparkles, Briefcase } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LEARNING_MODULE_RESOURCES, LEARNING_SKILL_COUNT } from '../data/learningModules';
import { AILearningSearch } from '../components/learn/AILearningSearch';
import { getLearningModuleProgress, saveLearningModuleProgress } from '../services/api';

interface ExtendedResource extends Resource {
  imageUrl: string;
  progressPercentage?: number;
  roadmapSkill?: string;
  targetRole: string;
  targetRoles?: string[];
  skills?: string[];
  moduleLabel?: string;
  learningOutcome?: string;
}

export const TARGET_ROLE_TRACKS = [
  "All Target Roles",
  "Frontend Development",
  "Backend Development",
  "Full Stack Development",
  "AI / Machine Learning",
  "Generative AI & LLMs",
  "Data Engineering",
  "DevOps & Cloud",
  "Cybersecurity",
  "Mobile App Development",
  "Blockchain & Web3",
  "Data Science & Analytics",
  "Software Testing / QA",
  "UI/UX & Product Development",
  "Database Engineering",
  "System Design",
  "Programming & DSA",
  "Software Engineer",
  "Frontend Developer",
  "Backend Developer",
  "Full Stack Developer",
  "Data Analyst",
  "Data Scientist",
  "AI / Machine Learning Engineer",
  "DevOps / Cloud Engineer",
  "QA / Automation Engineer",
  "Cybersecurity Engineer"
];

const ROLE_RELATED_TRACKS: Record<string, string[]> = {
  'Software Engineer': ['Programming & DSA', 'System Design', 'Database Engineering', 'Full Stack Development'],
  'Frontend Developer': ['Frontend Development', 'UI/UX & Product Development', 'Programming & DSA'],
  'Backend Developer': ['Backend Development', 'Database Engineering', 'System Design', 'DevOps & Cloud', 'Programming & DSA'],
  'Full Stack Developer': ['Full Stack Development', 'Frontend Development', 'Backend Development', 'Database Engineering', 'System Design'],
  'Data Analyst': ['Data Science & Analytics', 'Database Engineering'],
  'Data Scientist': ['Data Science & Analytics', 'AI / Machine Learning', 'Generative AI & LLMs'],
  'AI / Machine Learning Engineer': ['AI / Machine Learning', 'Generative AI & LLMs', 'Data Engineering', 'DevOps & Cloud', 'Backend Development'],
  'DevOps / Cloud Engineer': ['DevOps & Cloud', 'Cybersecurity', 'Programming & DSA'],
  'QA / Automation Engineer': ['Software Testing / QA', 'Frontend Development', 'Backend Development', 'DevOps & Cloud', 'Programming & DSA'],
  'Cybersecurity Engineer': ['Cybersecurity', 'DevOps & Cloud', 'Programming & DSA'],
};

const svgText = (value: string) => value.replace(/[&<>"']/g, (char) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;'
}[char] || char));

const createModuleCover = (resource: Pick<ExtendedResource, 'id' | 'title' | 'type' | 'roadmapSkill' | 'targetRole' | 'moduleLabel'>) => {
  const palettes = [
    ['#101d43', '#2563eb', '#40d9f2'], ['#182033', '#7c3aed', '#c4b5fd'],
    ['#102b2b', '#0f9f8f', '#a3f3d0'], ['#351b2f', '#db2777', '#f9a8d4'],
    ['#25203b', '#ea580c', '#fbbf24'], ['#10263a', '#0284c7', '#67e8f9'],
    ['#302113', '#ca8a04', '#fde68a'], ['#24273b', '#4f46e5', '#a5b4fc']
  ];
  const hash = Array.from(resource.id).reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 17);
  const [base, accent, highlight] = palettes[hash % palettes.length];
  const track = `${resource.roadmapSkill || ''} ${resource.targetRole || ''}`.toLowerCase();
  const motif = /security|crypt|siem|hacking|owasp/.test(track) ? 'shield'
    : /data|sql|database|spark|tableau|power bi|pandas|statistics/.test(track) ? 'data'
      : /ai|machine learning|llm|transform|rag|vector|neural|pytorch|tensorflow/.test(track) ? 'network'
        : /mobile|flutter|react native/.test(track) ? 'device'
          : /design|ux|figma|product/.test(track) ? 'design'
            : /cloud|docker|kubernetes|linux|terraform|devops|cicd/.test(track) ? 'cloud'
              : /system design|distributed|microservice/.test(track) ? 'architecture'
                : /testing|jest|selenium|playwright|api/.test(track) ? 'testing'
                  : 'code';
  const motifMarkup: Record<string, string> = {
    shield: `<path d="M465 84 525 106v49c0 48-32 80-60 96-28-16-60-48-60-96v-49z" fill="none" stroke="${highlight}" stroke-width="5"/><path d="m438 155 18 18 37-42" fill="none" stroke="${highlight}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
    data: `<path d="M423 213V161h22v52m15 0V126h22v87m15 0V94h22v119" fill="none" stroke="${highlight}" stroke-width="7" stroke-linecap="round"/><path d="M414 224h96" stroke="${highlight}" stroke-width="4" stroke-linecap="round"/>`,
    network: `<g fill="${accent}" stroke="${highlight}" stroke-width="4"><path d="m452 111 51 35-17 60-66-3-17-59z"/><circle cx="452" cy="111" r="10"/><circle cx="503" cy="146" r="10"/><circle cx="486" cy="206" r="10"/><circle cx="420" cy="203" r="10"/><circle cx="403" cy="144" r="10"/></g>`,
    device: `<rect x="425" y="82" width="91" height="151" rx="17" fill="none" stroke="${highlight}" stroke-width="5"/><path d="M440 105h61v100h-61z" fill="${accent}" opacity=".45"/><circle cx="470" cy="219" r="4" fill="${highlight}"/>`,
    design: `<rect x="413" y="104" width="77" height="77" rx="20" fill="${accent}" opacity=".9"/><circle cx="489" cy="174" r="40" fill="none" stroke="${highlight}" stroke-width="5"/><path d="m451 205 67-96" stroke="${highlight}" stroke-width="5" stroke-linecap="round"/>`,
    cloud: `<path d="M418 181h98a28 28 0 0 0 0-56 43 43 0 0 0-82-9 34 34 0 0 0-16 65z" fill="${accent}" opacity=".55" stroke="${highlight}" stroke-width="4"/><path d="M467 181v37m-27-17 27 17 27-17" fill="none" stroke="${highlight}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
    architecture: `<rect x="411" y="94" width="54" height="39" rx="9" fill="${accent}"/><rect x="489" y="94" width="54" height="39" rx="9" fill="${accent}"/><rect x="450" y="190" width="54" height="39" rx="9" fill="${accent}"/><path d="M438 134v24h39v30m39-54v24h-39" fill="none" stroke="${highlight}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
    testing: `<rect x="412" y="93" width="132" height="133" rx="17" fill="none" stroke="${highlight}" stroke-width="5"/><path d="m435 157 18 18 36-43m-53 65h81" fill="none" stroke="${highlight}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`,
    code: `<rect x="409" y="99" width="140" height="105" rx="17" fill="${accent}" opacity=".45" stroke="${highlight}" stroke-width="4"/><path d="m456 133-22 19 22 19m45-38 22 19-22 19m-12-46-17 54" fill="none" stroke="${highlight}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`
  };
  const title = resource.title.length > 34 ? `${resource.title.slice(0, 32)}…` : resource.title;
  const moduleNumber = resource.id.match(/-(\d+)$/)?.[1] || '01';
  const label = resource.moduleLabel || `${resource.type} MODULE`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="340" viewBox="0 0 600 340">
    <defs><linearGradient id="bg${hash}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${base}"/><stop offset="1" stop-color="${accent}"/></linearGradient><pattern id="grid${hash}" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0v28" fill="none" stroke="#fff" stroke-opacity=".08"/></pattern></defs>
    <rect width="600" height="340" rx="24" fill="url(#bg${hash})"/><rect width="600" height="340" rx="24" fill="url(#grid${hash})"/>
    <circle cx="553" cy="40" r="115" fill="${highlight}" opacity=".12"/><circle cx="343" cy="332" r="142" fill="#fff" opacity=".045"/>
    <rect x="30" y="29" width="540" height="282" rx="22" fill="#071326" fill-opacity=".24" stroke="#fff" stroke-opacity=".14"/>
    <text x="56" y="70" fill="${highlight}" font-family="Inter,Arial,sans-serif" font-size="12" font-weight="700" letter-spacing="2.5">SKILLBRIDGE  /  ${svgText(label.toUpperCase())}</text>
    <text x="56" y="117" fill="#fff" fill-opacity=".65" font-family="Inter,Arial,sans-serif" font-size="13" font-weight="700">SKILL PATH  ·  MODULE ${svgText(moduleNumber.padStart(2, '0'))}</text>
    <text x="56" y="163" fill="#fff" font-family="Inter,Arial,sans-serif" font-size="25" font-weight="800">${svgText(title)}</text>
    <path d="M56 184h255" stroke="${highlight}" stroke-opacity=".8" stroke-width="3" stroke-linecap="round"/>
    <text x="56" y="220" fill="#fff" fill-opacity=".72" font-family="Inter,Arial,sans-serif" font-size="13">${svgText(resource.roadmapSkill || resource.targetRole)}</text>
    <g opacity=".96">${motifMarkup[motif]}</g>
    <circle cx="538" cy="274" r="5" fill="${highlight}"/><circle cx="518" cy="274" r="5" fill="${highlight}" opacity=".55"/><circle cx="498" cy="274" r="5" fill="${highlight}" opacity=".3"/>
  </svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

const LEGACY_DEMO_PROGRESS: Record<string, number> = {
  'res-1': 75, 'res-2': 60, 'res-3': 88, 'res-4': 40, 'res-5': 30,
  'res-6': 20, 'res-7': 50, 'res-8': 35, 'res-9': 65, 'res-10': 45
};

function loadScopedJson<T>(scopedKey: string, legacyKey: string, fallback: T): T {
  try {
    const scopedValue = localStorage.getItem(scopedKey);
    if (scopedValue) return JSON.parse(scopedValue) as T;

    const legacyValue = localStorage.getItem(legacyKey);
    if (!legacyValue) return fallback;
    const parsed = JSON.parse(legacyValue);
    localStorage.setItem(scopedKey, JSON.stringify(parsed));
    localStorage.removeItem(legacyKey);
    return parsed as T;
  } catch {
    return fallback;
  }
}

export const LearnPage: React.FC = () => {
  const { student } = useAuth();
  const accountKey = student?.id || student?.email || 'guest';
  const bookmarksStorageKey = `pathfinder_learning_bookmarks_${accountKey}`;
  const progressStorageKey = `pathfinder_course_progress_${accountKey}`;
  const [activeTab, setActiveTab] = useState<'All' | 'Courses' | 'Docs' | 'Videos' | 'Playlists' | 'Articles'>('All');
  const [searchTerm, setSearchTerm] = useState(() => {
    try {
      return localStorage.getItem('pathfinder_target_course') || '';
    } catch {
      return '';
    }
  });
  const [selectedRole, setSelectedRole] = useState<string>(() => {
    try {
      const requestedSkill = localStorage.getItem('pathfinder_target_course');
      return !requestedSkill && TARGET_ROLE_TRACKS.includes(student?.targetCareer || '')
        ? student?.targetCareer || 'All Target Roles'
        : 'All Target Roles';
    } catch {
      return 'All Target Roles';
    }
  });

  const [bookmarks, setBookmarks] = useState<string[]>(() => {
    const saved = loadScopedJson<string[]>(bookmarksStorageKey, 'pathfinder_learning_bookmarks', []);
    const oldDemoBookmarks = ['res-1', 'res-3', 'res-7', 'res-10'];
    return oldDemoBookmarks.every((id) => saved.includes(id)) && saved.length === oldDemoBookmarks.length ? [] : saved;
  });

  const [courseProgress, setCourseProgress] = useState<Record<string, number>>(() => {
    const saved = loadScopedJson<Record<string, number>>(progressStorageKey, 'pathfinder_course_progress', {});
    return Object.fromEntries(Object.entries(saved)
      .filter(([id, progress]) => Number.isFinite(progress) && progress >= 0 && progress <= 100 && LEGACY_DEMO_PROGRESS[id] !== progress)
      .map(([id, progress]) => [id, Math.round(progress)]));
  });
  const [progressSyncStatus, setProgressSyncStatus] = useState<'loading' | 'synced' | 'local'>('loading');

  useEffect(() => {
    let active = true;
    getLearningModuleProgress().then((response) => {
      if (!active) return;
      if (response?.success && response.progress) {
        setCourseProgress((current) => ({ ...current, ...response.progress }));
        setProgressSyncStatus('synced');
      } else {
        setProgressSyncStatus('local');
      }
    }).catch(() => {
      if (active) setProgressSyncStatus('local');
    });
    return () => { active = false; };
  }, [student?.id]);

  useEffect(() => {
    try {
      localStorage.setItem(bookmarksStorageKey, JSON.stringify(bookmarks));
    } catch {}
  }, [bookmarks, bookmarksStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(progressStorageKey, JSON.stringify(courseProgress));
    } catch {}
  }, [courseProgress, progressStorageKey]);

  const handleSetProgress = (id: string, progress: number) => {
    const nextProgress = Math.min(100, Math.max(0, Math.round(progress)));
    setCourseProgress((current) => ({ ...current, [id]: nextProgress }));
    setProgressSyncStatus('local');
    if (student?.id) {
      saveLearningModuleProgress(id, nextProgress).then((response) => {
        setProgressSyncStatus(response?.success ? 'synced' : 'local');
      }).catch(() => setProgressSyncStatus('local'));
    }
  };

  const handleOpenResource = (id: string, currentProgress: number) => {
    if (currentProgress === 0) handleSetProgress(id, 10);
  };

  const initialResources: ExtendedResource[] = [
    // FRONTEND DEVELOPMENT
    {
      id: 'res-1',
      title: 'React 18 & Hooks Complete Handbook',
      platform: 'React Official Docs',
      type: 'Docs',
      url: 'https://react.dev/learn',
      duration: '6 Hours',
      difficulty: 'Beginner',
      imageUrl: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'React 18',
      targetRole: 'Frontend Development',
      skills: ['React', 'JavaScript', 'JSX', 'Hooks']
    },
    {
      id: 'res-11',
      title: 'JavaScript ES6+ Deep Dive & Modern Async Architecture',
      platform: 'JavaScript.info',
      type: 'Article',
      url: 'https://javascript.info/',
      duration: '10 Hours',
      difficulty: 'Intermediate',
      imageUrl: 'https://images.unsplash.com/photo-1579468118864-1b9ea3c0db4a?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'JavaScript',
      targetRole: 'Frontend Development',
      skills: ['JavaScript', 'Promises', 'Async/Await', 'DOM']
    },
    {
      id: 'res-12',
      title: 'TypeScript 5.0 Production Architecture Guide',
      platform: 'TypeScript Official Docs',
      type: 'Docs',
      url: 'https://www.typescriptlang.org/docs/',
      duration: '8 Hours',
      difficulty: 'Intermediate',
      imageUrl: 'https://images.unsplash.com/photo-1516116211223-4258d6958be3?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'TypeScript',
      targetRole: 'Frontend Development',
      skills: ['TypeScript', 'Generics', 'Type Guards']
    },

    // BACKEND DEVELOPMENT
    {
      id: 'res-2',
      title: 'Full Stack Node.js & Express Microservices',
      platform: 'freeCodeCamp',
      type: 'Course',
      url: 'https://www.freecodecamp.org/news/build-a-node-js-and-express-js-api/',
      duration: '12 Hours',
      difficulty: 'Intermediate',
      imageUrl: 'https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'Node.js',
      targetRole: 'Backend Development',
      skills: ['Node.js', 'Express', 'REST API', 'Backend']
    },
    {
      id: 'res-13',
      title: 'Java Spring Boot 3 & Enterprise Microservices',
      platform: 'Spring Official Guides',
      type: 'Course',
      url: 'https://spring.io/guides',
      duration: '16 Hours',
      difficulty: 'Advanced',
      imageUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'Java Spring Boot',
      targetRole: 'Backend Development',
      skills: ['Java', 'Spring Boot', 'REST APIs', 'Spring Security']
    },

    // PROGRAMMING & DSA
    {
      id: 'res-3',
      title: 'NeetCode 150 Data Structures & Algorithms',
      platform: 'NeetCode',
      type: 'Video',
      url: 'https://neetcode.io/practice/practice/neetcode150',
      duration: '10 Hours',
      difficulty: 'Intermediate',
      imageUrl: 'https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'Algorithms',
      targetRole: 'Programming & DSA',
      skills: ['Data Structures', 'Algorithms', 'LeetCode']
    },
    {
      id: 'res-7',
      title: 'Java DSA & Algorithmic Problem Solving',
      platform: 'Kunal Kushwaha / YouTube',
      type: 'Course',
      url: 'https://www.youtube.com/@KunalKushwaha',
      duration: '18 Hours',
      difficulty: 'Intermediate',
      imageUrl: 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'Java DSA',
      targetRole: 'Programming & DSA',
      skills: ['Java', 'Algorithms', 'Recursion', 'Trees']
    },
    {
      id: 'res-10',
      title: 'Git & GitHub Mastery Handbook',
      platform: 'Pro Git / GitHub Docs',
      type: 'Course',
      url: 'https://git-scm.com/doc',
      duration: '6 Hours',
      difficulty: 'Beginner',
      imageUrl: 'https://images.unsplash.com/photo-1556075798-4825dfaaf498?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'Git & GitHub',
      targetRole: 'Full Stack Development',
      skills: ['Git', 'GitHub', 'Version Control']
    },

    // DATABASE ENGINEERING
    {
      id: 'res-4',
      title: 'PostgreSQL Query Optimization & Prisma ORM',
      platform: 'Prisma Docs',
      type: 'Docs',
      url: 'https://www.prisma.io/docs',
      duration: '4 Hours',
      difficulty: 'Advanced',
      imageUrl: 'https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'PostgreSQL',
      targetRole: 'Database Engineering',
      skills: ['PostgreSQL', 'SQL', 'Prisma', 'Indexing']
    },

    // DEVOPS & CLOUD
    {
      id: 'res-5',
      title: 'Docker Containerization & Kubernetes Mastery',
      platform: 'Docker Docs',
      type: 'Playlist',
      url: 'https://docs.docker.com/get-started/',
      duration: '8 Hours',
      difficulty: 'Advanced',
      imageUrl: 'https://images.unsplash.com/photo-1618401471353-b98afee0b2eb?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'Docker',
      targetRole: 'DevOps & Cloud',
      skills: ['Docker', 'Kubernetes', 'CI/CD', 'Containers']
    },
    {
      id: 'res-14',
      title: 'AWS Cloud Solutions Architect Foundations',
      platform: 'AWS Training',
      type: 'Course',
      url: 'https://aws.amazon.com/getting-started/',
      duration: '14 Hours',
      difficulty: 'Intermediate',
      imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'AWS',
      targetRole: 'DevOps & Cloud',
      skills: ['AWS', 'Cloud Computing', 'S3', 'EC2']
    },

    // SYSTEM DESIGN
    {
      id: 'res-6',
      title: 'System Design Primer & Distributed Caching',
      platform: 'GitHub Guide',
      type: 'Article',
      url: 'https://github.com/donnemartin/system-design-primer',
      duration: '5 Hours',
      difficulty: 'Advanced',
      imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'System Design',
      targetRole: 'System Design',
      skills: ['System Design', 'Caching', 'Load Balancers']
    },
    {
      id: 'res-9',
      title: 'System Design Fundamentals & Scalability',
      platform: 'ByteByteGo',
      type: 'Course',
      url: 'https://bytebytego.com/',
      duration: '8 Hours',
      difficulty: 'Intermediate',
      imageUrl: 'https://images.unsplash.com/photo-1607799279861-4dd421887fb3?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'System Design',
      targetRole: 'System Design',
      skills: ['Scalability', 'Microservices', 'Distributed Systems']
    },

    // AI & MACHINE LEARNING
    {
      id: 'res-8',
      title: 'Python for AI and Machine Learning',
      platform: 'freeCodeCamp',
      type: 'Course',
      url: 'https://www.freecodecamp.org/news/tag/python/',
      duration: '12 Hours',
      difficulty: 'Beginner',
      imageUrl: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'Python',
      targetRole: 'AI / Machine Learning',
      skills: ['Python', 'NumPy', 'Pandas', 'Machine Learning']
    },
    {
      id: 'res-15',
      title: 'PyTorch Deep Learning & Neural Networks',
      platform: 'PyTorch Official Tutorials',
      type: 'Docs',
      url: 'https://pytorch.org/tutorials/',
      duration: '15 Hours',
      difficulty: 'Advanced',
      imageUrl: 'https://images.unsplash.com/photo-1555949963-ff9fe0c870eb?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'PyTorch',
      targetRole: 'AI / Machine Learning',
      skills: ['PyTorch', 'Neural Networks', 'Deep Learning']
    },

    // GENERATIVE AI & LLMs
    {
      id: 'res-16',
      title: 'LangChain & RAG Vector Search Applications',
      platform: 'LangChain Docs',
      type: 'Docs',
      url: 'https://python.langchain.com/',
      duration: '10 Hours',
      difficulty: 'Intermediate',
      imageUrl: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'LangChain',
      targetRole: 'Generative AI & LLMs',
      skills: ['Generative AI', 'LLMs', 'LangChain', 'RAG']
    },

    // CYBERSECURITY
    {
      id: 'res-17',
      title: 'Web Security & OWASP Top 10 Defense',
      platform: 'OWASP Official',
      type: 'Docs',
      url: 'https://owasp.org/www-project-top-ten/',
      duration: '7 Hours',
      difficulty: 'Intermediate',
      imageUrl: 'https://images.unsplash.com/photo-1563986768609-322da13575f3?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'Web Security',
      targetRole: 'Cybersecurity',
      skills: ['Cybersecurity', 'OWASP', 'XSS', 'SQLi']
    },

    // MOBILE APP DEVELOPMENT
    {
      id: 'res-18',
      title: 'Flutter & Dart Cross-Platform App Development',
      platform: 'Flutter Docs',
      type: 'Docs',
      url: 'https://docs.flutter.dev/',
      duration: '14 Hours',
      difficulty: 'Intermediate',
      imageUrl: 'https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'Flutter',
      targetRole: 'Mobile App Development',
      skills: ['Flutter', 'Dart', 'Mobile Apps', 'Cross-Platform']
    },

    // DATA ENGINEERING
    {
      id: 'res-19',
      title: 'Apache Spark & Big Data Pipelines',
      platform: 'Apache Spark Docs',
      type: 'Docs',
      url: 'https://spark.apache.org/docs/latest/',
      duration: '12 Hours',
      difficulty: 'Advanced',
      imageUrl: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=600&auto=format&fit=crop&q=80',
      roadmapSkill: 'Spark',
      targetRole: 'Data Engineering',
      skills: ['Data Engineering', 'Spark', 'ETL', 'Big Data']
    }
  ];

  const resources: ExtendedResource[] = useMemo(() => {
    const starterResources = initialResources.map(res => ({
      ...res,
      imageUrl: createModuleCover(res),
      progressPercentage: courseProgress[res.id] ?? 0
    }));
    const skillModules: ExtendedResource[] = LEARNING_MODULE_RESOURCES.map(res => ({
      ...res,
      imageUrl: createModuleCover(res),
      progressPercentage: courseProgress[res.id] ?? 0
    }));
    return [...starterResources, ...skillModules];
  }, [courseProgress]);
  const completedModulesCount = resources.filter((resource) => (courseProgress[resource.id] ?? 0) === 100).length;
  const startedModulesCount = resources.filter((resource) => {
    const progress = courseProgress[resource.id] ?? 0;
    return progress > 0 && progress < 100;
  }).length;

  const toggleBookmark = (id: string) => {
    setBookmarks((prev) => (prev.includes(id) ? prev.filter((b) => b !== id) : [...prev, id]));
  };

  const filteredResources = useMemo(() => {
    return resources.filter((res) => {
      const typeLower = res.type.toLowerCase();
      const tabLower = activeTab.toLowerCase();
      const tabSingular = tabLower.replace(/s$/, '');

      const matchesTab =
        activeTab === 'All' ||
        typeLower === tabLower ||
        typeLower === tabSingular ||
        `${typeLower}s` === tabLower;

      const relatedTracks = ROLE_RELATED_TRACKS[selectedRole] || [];
      const matchesRole = selectedRole === "All Target Roles" ||
        res.targetRole.toLowerCase() === selectedRole.toLowerCase() ||
        Boolean(res.targetRoles?.some((role) => role.toLowerCase() === selectedRole.toLowerCase())) ||
        relatedTracks.some((track) => track.toLowerCase() === res.targetRole.toLowerCase());

      const searchableText = [
        res.title,
        res.platform,
        res.difficulty,
        res.targetRole,
        ...(res.targetRoles || []),
        res.type,
        res.roadmapSkill || '',
        res.moduleLabel || '',
        res.learningOutcome || '',
        ...(res.skills || [])
      ].join(' ').toLowerCase().replace(/[^a-z0-9]+/g, ' ');
      const searchTokens = searchTerm.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().split(/\s+/).filter(Boolean);
      const matchesSearch = searchTokens.every((token) => searchableText.includes(token));

      return matchesTab && matchesRole && matchesSearch;
    });
  }, [resources, activeTab, selectedRole, searchTerm]);

  return (
    <div className="space-y-6 pb-12 w-full font-sans text-slate-800">

      {/* Header & Controls */}
      <div className="glass-card p-6 rounded-3xl border border-blue-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-gradient-to-r from-white via-blue-50/40 to-cyan-50/30">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-800">
              LEARNING MODULES & COURSES
            </span>
            <h1 className="text-2xl font-extrabold text-[#0c1e3d] tracking-tight">Curated Courses & Learning Resources</h1>
          </div>
          <p className="text-xs text-slate-500">
            Curated lessons and practice for <strong className="text-blue-600 font-bold">{student?.targetCareer || 'your target role'}</strong>, plus a library for every major skill track.
          </p>
        </div>

        <div className="flex shrink-0 items-start gap-2.5 rounded-2xl border border-blue-100 bg-white px-4 py-3 text-xs font-bold text-slate-600 shadow-sm">
          <Layers className="mt-0.5 h-4 w-4 text-blue-600" />
          <div>
            <span><strong className="text-blue-800">{resources.length}</strong> modules across <strong className="text-blue-800">{LEARNING_SKILL_COUNT}</strong> skills</span>
            <p className="mt-1 text-[10px] font-semibold text-slate-400">{completedModulesCount} complete · {startedModulesCount} in progress · {progressSyncStatus === 'loading' ? 'loading progress' : progressSyncStatus === 'synced' ? 'saved to your account' : 'saved on this device'}</p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search courses, platform, skills..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-blue-200 rounded-2xl text-xs font-medium text-[#0c1e3d] focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-apple"
            />
          </div>
          {searchTerm && (
            <button
              onClick={() => {
                setSearchTerm('');
                try { localStorage.removeItem('pathfinder_target_course'); } catch {}
              }}
              className="px-3 py-2.5 bg-slate-100 text-xs font-bold text-slate-600 rounded-xl hover:bg-slate-200 cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      <AILearningSearch modules={resources} targetRole={student?.targetCareer || ''} />

      {/* Filters Toolbar: Target Role & Resource Type */}
      <div className="bg-white p-4 rounded-3xl border border-blue-100 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        
        {/* Target Role Selector */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Briefcase className="w-4 h-4 text-blue-600 shrink-0" />
          <span className="text-xs font-bold text-slate-700 shrink-0">Target Track:</span>
          <select
            value={selectedRole}
            onChange={(e) => setSelectedRole(e.target.value)}
            className="p-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50 text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {TARGET_ROLE_TRACKS.map((role) => (
              <option key={role} value={role}>{role}</option>
            ))}
          </select>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none max-w-full">
          {(['All', 'Courses', 'Docs', 'Videos', 'Playlists', 'Articles'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all border shrink-0 cursor-pointer ${
                activeTab === tab
                  ? 'bg-[#0c1e3d] text-white border-[#0c1e3d] shadow-xs'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-blue-50/60'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <span className="shrink-0 text-xs font-bold text-slate-400">{filteredResources.length} modules shown</span>

      </div>

      {/* Resource Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredResources.map((res) => {
          const isBookmarked = bookmarks.includes(res.id);

          return (
            <div
              key={res.id}
              className="bg-white rounded-3xl border border-blue-100 shadow-sm hover:shadow-lg transition-all overflow-hidden flex flex-col justify-between group"
            >
              {/* Top Course Thumbnail */}
              <div className="relative h-44 w-full overflow-hidden bg-slate-100">
                <img
                  src={res.imageUrl}
                  alt={res.title}
                  onError={(e) => {
                    e.currentTarget.src = 'https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=600&auto=format&fit=crop&q=80';
                  }}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute top-3 left-3 bg-[#0c1e3d]/85 backdrop-blur-md text-white text-[10px] font-extrabold px-2.5 py-1 rounded-full border border-white/20">
                  {res.platform}
                </div>

                {/* Roadmap Sync Badge */}
                {res.roadmapSkill && (
                  <div className="absolute bottom-3 left-3 bg-blue-600/90 backdrop-blur-md text-white text-[10px] font-bold px-2.5 py-1 rounded-full border border-white/20 flex items-center gap-1 shadow-xs">
                    <Sparkles className="w-3 h-3 text-cyan-300" />
                    <span>Roadmap Synced ✓</span>
                  </div>
                )}

                <button
                  onClick={() => toggleBookmark(res.id)}
                  className="absolute top-3 right-3 p-2 rounded-full bg-white/90 backdrop-blur-md hover:bg-white text-slate-600 hover:text-amber-500 shadow-sm transition-all cursor-pointer"
                  title={isBookmarked ? 'Bookmarked' : 'Bookmark Course'}
                  type="button"
                >
                  <Bookmark className={`w-4 h-4 ${isBookmarked ? 'text-amber-500 fill-amber-500' : ''}`} />
                </button>
              </div>

              {/* Card Content Body */}
              <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-100">
                      {res.targetRole}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-sm text-[#0c1e3d] leading-snug group-hover:text-blue-600 transition-colors">
                    {res.title}
                  </h3>
                  {res.moduleLabel && <span className="mt-2 inline-flex rounded-full bg-cyan-50 px-2.5 py-1 text-[10px] font-extrabold text-cyan-800">{res.moduleLabel}</span>}
                  {res.learningOutcome && <p className="mt-2 text-xs leading-relaxed text-slate-500">{res.learningOutcome}</p>}
                  <div className="flex items-center justify-between text-xs text-slate-500 font-medium mt-2">
                    <span>Duration: {res.duration}</span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-md text-[10px] ${
                        res.difficulty === 'Beginner'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : res.difficulty === 'Intermediate'
                          ? 'bg-blue-50 text-blue-700 border border-blue-200'
                          : 'bg-purple-50 text-purple-700 border border-purple-200'
                      }`}
                    >
                      {res.difficulty}
                    </span>
                  </div>
                </div>

                {/* Progress and completion tracking */}
                <div className="pt-2 border-t border-slate-100 space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                      <span>Learning progress</span>
                      <span className={res.progressPercentage === 100 ? 'font-black text-emerald-700' : res.progressPercentage ? 'font-black text-blue-700' : 'font-semibold text-slate-400'}>
                        {res.progressPercentage === 100 ? 'Completed' : res.progressPercentage ? 'In progress' : 'Not started'}
                      </span>
                    </div>

                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                      <div
                        className={`${res.progressPercentage === 100 ? 'bg-emerald-500' : 'bg-blue-600'} h-full rounded-full transition-all duration-500`}
                        style={{ width: `${Math.min(100, Math.max(0, res.progressPercentage || 0))}%` }}
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleSetProgress(res.id, res.progressPercentage === 100 ? 0 : 100)}
                    aria-pressed={res.progressPercentage === 100}
                    className={`w-full rounded-xl border px-3 py-2 text-xs font-extrabold transition ${res.progressPercentage === 100 ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100' : 'border-blue-200 bg-blue-50 text-blue-800 hover:bg-blue-100'}`}
                  >
                    {res.progressPercentage === 100 ? <><CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5" />Completed · undo</> : 'Mark module complete'}
                  </button>

                  <a
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => handleOpenResource(res.id, res.progressPercentage || 0)}
                    className="w-full py-2.5 bg-[#0c1e3d] hover:bg-blue-900 text-white rounded-2xl font-bold text-xs flex items-center justify-center gap-2 shadow-2xs transition-all cursor-pointer"
                  >
                    <span>Open Resource</span>
                    <ExternalLink className="w-3.5 h-3.5 text-cyan-300" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredResources.length === 0 && (
        <div className="p-8 text-center bg-white rounded-3xl border border-dashed border-slate-200 text-slate-500 text-xs font-semibold">
          No resources found for "{searchTerm}" in track "{selectedRole}". Try adjusting your filters.
        </div>
      )}
    </div>
  );
};
