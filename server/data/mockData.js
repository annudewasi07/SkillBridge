// Rich Mock Data Store for SkillBridge AI (Employability OS)

const mockStudents = [
  {
    id: "std-001",
    name: "Aarav Sharma",
    email: "aarav.sharma@vit.ac.in",
    targetCareer: "Full Stack Developer",
    experienceLevel: "INTERMEDIATE",
    studyTimeMinutes: 120,
    employabilityScore: 78,
    streakDays: 14,
    weeklyHours: 18.5,
    collegeName: "Vellore Institute of Technology",
    branch: "Computer Science & Engineering",
    cgpa: 8.9,
    graduationYear: 2026,
    avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    
    // Breakdown Scores
    skillScore: 82,
    projectScore: 75,
    resumeScore: 80,
    interviewScore: 70,
    communicationScore: 85,
  },
  {
    id: "std-002",
    name: "Priya Patel",
    email: "priya.patel@iitb.ac.in",
    targetCareer: "AI Engineer",
    experienceLevel: "ADVANCED",
    studyTimeMinutes: 180,
    employabilityScore: 92,
    streakDays: 28,
    weeklyHours: 24.0,
    collegeName: "IIT Bombay",
    branch: "Data Science & AI",
    cgpa: 9.4,
    graduationYear: 2026,
    avatarUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
    
    skillScore: 95,
    projectScore: 90,
    resumeScore: 92,
    interviewScore: 88,
    communicationScore: 94,
  },
  {
    id: "std-003",
    name: "Rohan Verma",
    email: "rohan.v@srmist.edu.in",
    targetCareer: "DevOps Engineer",
    experienceLevel: "BEGINNER",
    studyTimeMinutes: 60,
    employabilityScore: 58,
    streakDays: 3,
    weeklyHours: 8.0,
    collegeName: "SRM Institute of Science and Tech",
    branch: "Information Technology",
    cgpa: 7.6,
    graduationYear: 2027,
    avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",

    skillScore: 55,
    projectScore: 50,
    resumeScore: 65,
    interviewScore: 58,
    communicationScore: 64,
  }
];

const mockSkills = [
  { id: "sk-1", name: "HTML5 & CSS3", category: "Frontend", progress: 100, target: 100 },
  { id: "sk-2", name: "JavaScript (ES6+)", category: "Frontend", progress: 85, target: 100 },
  { id: "sk-3", name: "React.js & Hooks", category: "Frontend", progress: 75, target: 100 },
  { id: "sk-4", name: "TypeScript", category: "Frontend", progress: 60, target: 100 },
  { id: "sk-5", name: "Node.js & Express", category: "Backend", progress: 65, target: 100 },
  { id: "sk-6", name: "PostgreSQL & Prisma", category: "Database", progress: 40, target: 100 },
  { id: "sk-7", name: "RESTful APIs", category: "Backend", progress: 80, target: 100 },
  { id: "sk-8", name: "Docker & Containers", category: "DevOps", progress: 25, target: 100 },
  { id: "sk-9", name: "Git & GitHub Actions", category: "DevOps", progress: 70, target: 100 },
  { id: "sk-10", name: "System Design", category: "Backend", progress: 30, target: 100 },
];

const mockRoadmapStages = [
  {
    id: "stage-1",
    order: 1,
    title: "1. Foundation & CS Core",
    duration: "2 Weeks",
    description: "Master Data Structures, Algorithms, Complexity analysis, and Object Oriented Design principles.",
    whyNext: "Builds algorithmic problem solving needed for coding interviews and technical assessments.",
    isCompleted: true,
    resources: [
      { id: "res-101", title: "Visualizing Data Structures & Algorithms", platform: "FreeCodeCamp", type: "Video", url: "https://www.youtube.com/watch?v=RBSGKlAvoiM", duration: "3h 45m", difficulty: "Beginner" },
      { id: "res-102", title: "NeetCode 150 Roadmap Guide", platform: "Interactive Docs", type: "Docs", url: "https://neetcode.io/roadmap", duration: "10h", difficulty: "Intermediate" }
    ]
  },
  {
    id: "stage-2",
    order: 2,
    title: "2. Modern Frontend Mastery",
    duration: "3 Weeks",
    description: "Deep dive into React 18, State Management, Custom Hooks, Tailwind CSS, and Framer Motion.",
    whyNext: "Frontend skills empower you to build production-grade web applications for portfolio showcase.",
    isCompleted: true,
    resources: [
      { id: "res-201", title: "React Official Docs - Thinking in React", platform: "React Docs", type: "Docs", url: "https://react.dev/learn", duration: "5h", difficulty: "Beginner" },
      { id: "res-202", title: "Full React & TypeScript Masterclass", platform: "YouTube", type: "Video", url: "https://www.youtube.com/watch?v=SqcY0GlETPk", duration: "4h 20m", difficulty: "Intermediate" }
    ]
  },
  {
    id: "stage-3",
    order: 3,
    title: "3. Scalable Backend & APIs",
    duration: "3 Weeks",
    description: "Build asynchronous Express APIs, JWT Authentication, Rate Limiting, and OpenAPI Documentation.",
    whyNext: "Backend expertise enables you to design secure server systems handling real user traffic.",
    isCompleted: false,
    resources: [
      { id: "res-301", title: "Express.js Production Architecture Best Practices", platform: "Nodejs.org", type: "Article", url: "https://expressjs.com/", duration: "2h", difficulty: "Intermediate" },
      { id: "res-302", title: "Node.js Microservices Crash Course", platform: "YouTube", type: "Video", url: "https://www.youtube.com/watch?v=01sAkU_ulXc", duration: "3h 10m", difficulty: "Advanced" }
    ]
  },
  {
    id: "stage-4",
    order: 4,
    title: "4. Database Architecture & ORMs",
    duration: "2 Weeks",
    description: "Design relational Schemas, Indexing, Transactions, Prisma ORM, and PostgreSQL Query Optimization.",
    whyNext: "Efficient data persistence is required for all enterprise backend applications.",
    isCompleted: false,
    resources: [
      { id: "res-401", title: "Prisma ORM Getting Started Guide", platform: "Prisma Docs", type: "Docs", url: "https://www.prisma.io/docs", duration: "3h", difficulty: "Beginner" }
    ]
  },
  {
    id: "stage-5",
    order: 5,
    title: "5. DevOps & Cloud Deployment",
    duration: "2 Weeks",
    description: "Containerize applications using Docker, setup CI/CD pipelines, and deploy on Vercel & AWS EC2.",
    whyNext: "Recruiters look for candidates who can take code from local development to cloud production.",
    isCompleted: false,
    resources: [
      { id: "res-501", title: "Docker Containerization Handbook", platform: "Docker Docs", type: "Docs", url: "https://docs.docker.com/get-started/", duration: "4h", difficulty: "Intermediate" }
    ]
  },
  {
    id: "stage-6",
    order: 6,
    title: "6. Capstone Projects & GitHub Portfolio",
    duration: "3 Weeks",
    description: "Build 2 full-stack capstones with clean code, README documentation, unit tests, and live URLs.",
    whyNext: "Verified github projects increase candidate shortlist rates by 3.5x during recruiter screen.",
    isCompleted: false,
    resources: []
  },
  {
    id: "stage-7",
    order: 7,
    title: "7. ATS Resume Optimization",
    duration: "1 Week",
    description: "Format resume with action verbs, quantifiable achievements, ATS keyword alignment, and 1-page design.",
    whyNext: "Ensures your application passes initial ATS filters with 85%+ score.",
    isCompleted: false,
    resources: []
  },
  {
    id: "stage-8",
    order: 8,
    title: "8. AI Mock Interview & Communication Lab",
    duration: "2 Weeks",
    description: "Practice HR, Technical, and STAR-behavioral interviews with real-time AI voice evaluation.",
    whyNext: "Boosts interview confidence and articulation under pressure.",
    isCompleted: false,
    resources: []
  },
  {
    id: "stage-9",
    order: 9,
    title: "9. Placement Ready & Recruiter Discovery",
    duration: "Continuous",
    description: "Verified profile badge unlocked. Direct application to top company hiring drives.",
    whyNext: "You are fully qualified for Tier-1 technology companies!",
    isCompleted: false,
    resources: []
  }
];

const mockProjects = [
  {
    id: "proj-1",
    title: "Simple Calculator App",
    level: "Beginner",
    description: "Responsive web calculator with dark mode theme and keyboard accessibility.",
    skills: ["HTML", "CSS", "JavaScript"],
    techStack: ["React", "Tailwind CSS"],
    githubTree: `src/\n├── components/\n│   ├── Display.tsx\n│   └── ButtonKeypad.tsx\n├── hooks/\n│   └── useCalculator.ts\n├── App.tsx\n└── index.css`,
    milestones: [
      "Setup CSS Grid layout for keypad",
      "Implement calculation expression parser",
      "Add keyboard event listeners",
      "Deploy live on Vercel"
    ]
  },
  {
    id: "proj-2",
    title: "Smart Task & Todo Manager",
    level: "Beginner",
    description: "Task management app with drag-and-drop kanban status, local storage persistence, and tags.",
    skills: ["React", "TypeScript", "Local Storage"],
    techStack: ["React", "Framer Motion", "Tailwind CSS"],
    githubTree: `src/\n├── components/\n│   ├── KanbanColumn.tsx\n│   └── TaskCard.tsx\n├── context/\n│   └── TaskContext.tsx\n├── App.tsx\n└── main.tsx`,
    milestones: [
      "Build drag-and-drop interaction",
      "Implement filtering by status and tag",
      "Add animations for task deletion"
    ]
  },
  {
    id: "proj-3",
    title: "Weather Intelligence Dashboard",
    level: "Intermediate",
    description: "Real-time weather forecast web app integrating OpenWeatherMap API, geolocator, and interactive charts.",
    skills: ["API Integration", "Recharts", "Asynchronous JS"],
    techStack: ["React", "TypeScript", "Recharts", "Lucide React"],
    githubTree: `src/\n├── api/\n│   └── weatherClient.ts\n├── components/\n│   ├── ForecastChart.tsx\n│   └── SearchBar.tsx\n├── App.tsx\n└── main.tsx`,
    milestones: [
      "Fetch 7-day weather forecast API",
      "Display temperature trend chart",
      "Add geolocation browser lookup",
      "Implement caching strategy"
    ]
  },
  {
    id: "proj-4",
    title: "Realtime Team Chat Platform",
    level: "Intermediate",
    description: "Slack-inspired messaging workspace app with channel rooms, direct messages, and online presence.",
    skills: ["WebSockets", "Node.js", "Express", "React"],
    techStack: ["Socket.io", "Express", "React", "Prisma"],
    githubTree: `server/\n├── sockets/\n│   └── chatHandler.js\nclient/\n├── components/\n│   └── ChatBox.tsx`,
    milestones: [
      "Setup Socket.io bidirectional connection",
      "Persist chat history in PostgreSQL",
      "Implement active user indicator badges"
    ]
  },
  {
    id: "proj-5",
    title: "SkillBridge AI Employability Platform",
    level: "Advanced",
    description: "Production AI Employability Operating System with skill gap analysis, adaptive roadmap, ATS builder, and AI interviewer.",
    skills: ["Full Stack", "AI API", "PostgreSQL", "System Architecture"],
    techStack: ["React", "TypeScript", "Express", "Prisma", "Gemini API", "Tailwind CSS"],
    githubTree: `client/\n├── pages/\n│   ├── Dashboard.tsx\n│   ├── MockInterview.tsx\nserver/\n├── services/\n│   └── aiService.js`,
    milestones: [
      "Design multi-role database schema",
      "Integrate Gemini AI evaluation engine",
      "Build ATS resume analyzer and builder",
      "Implement recruiter skill search"
    ]
  }
];

const mockJobs = [
  {
    id: "job-101",
    title: "Frontend Developer Associate",
    company: "Nexus Technologies",
    location: "Bengaluru, KA (Hybrid)",
    type: "Full-time",
    salary: "₹8,00,000 - ₹12,00,000 / yr",
    description: "Looking for proactive React & TypeScript developers to build customer-facing web dashboards.",
    requiredSkills: ["React.js & Hooks", "TypeScript", "JavaScript (ES6+)", "HTML5 & CSS3"],
    minCgpa: 7.5,
    status: "OPEN",
    applicantsCount: 24,
    companyLogo: "⚡"
  },
  {
    id: "job-102",
    title: "Full Stack Engineer (Node + React)",
    company: "CloudScale Systems",
    location: "Remote / Hyderabad",
    type: "Full-time",
    salary: "₹12,00,000 - ₹18,00,000 / yr",
    description: "Join our cloud infrastructure team to develop high-throughput microservice APIs and React interfaces.",
    requiredSkills: ["React.js & Hooks", "Node.js & Express", "PostgreSQL & Prisma", "RESTful APIs"],
    minCgpa: 8.0,
    status: "OPEN",
    applicantsCount: 42,
    companyLogo: "☁️"
  },
  {
    id: "job-103",
    title: "AI Solutions Engineer Intern",
    company: "Cognitive AI Labs",
    location: "Gurugram, HR (On-site)",
    type: "Internship",
    salary: "₹35,000 / month",
    description: "Build LLM RAG pipelines, fine-tune models, and integrate Gemini/OpenAI API into client apps.",
    requiredSkills: ["TypeScript", "RESTful APIs", "Git & GitHub Actions"],
    minCgpa: 8.5,
    status: "OPEN",
    applicantsCount: 19,
    companyLogo: "🧠"
  }
];

const mockCollegeAnalytics = {
  collegeName: "Vellore Institute of Technology",
  placementReadyPercent: 78,
  totalStudents: 1450,
  placedStudents: 890,
  activeRecruiters: 64,
  avgSalary: "₹9.8 LPA",
  
  departmentData: [
    { name: "Computer Science", total: 450, ready: 380, percent: 84 },
    { name: "Information Tech", total: 320, ready: 250, percent: 78 },
    { name: "AI & Data Science", total: 280, ready: 240, percent: 85 },
    { name: "Electronics (ECE)", total: 250, ready: 170, percent: 68 },
    { name: "Electrical (EEE)", total: 150, ready: 90, percent: 60 },
  ],

  skillDistribution: [
    { name: "Frontend / Web", count: 520, fill: "#2563EB" },
    { name: "Backend / Node", count: 410, fill: "#1D4ED8" },
    { name: "Data Science & AI", count: 310, fill: "#0EA5E9" },
    { name: "DevOps & Cloud", count: 180, fill: "#06B6D4" },
    { name: "Cybersecurity", count: 120, fill: "#10B981" },
  ],

  monthlyPlacementTrend: [
    { month: "Jan", offers: 45 },
    { month: "Feb", offers: 85 },
    { month: "Mar", offers: 140 },
    { month: "Apr", offers: 210 },
    { month: "May", offers: 290 },
    { month: "Jun", offers: 360 },
    { month: "Jul", offers: 480 },
    { month: "Aug", offers: 560 }
  ]
};

const mockMentors = [
  {
    id: "mnt-1",
    name: "Dr. Rajesh Kumar",
    title: "Senior Principal Engineer",
    company: "Google India",
    expertise: ["Full Stack", "System Design", "Cloud Infrastructure"],
    rating: 4.9,
    assignedStudentsCount: 8,
    avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150&auto=format&fit=crop&q=80"
  },
  {
    id: "mnt-2",
    name: "Neha Sundaram",
    title: "Lead AI Researcher",
    company: "Microsoft Research",
    expertise: ["Machine Learning", "Python", "GenAI Services"],
    rating: 4.8,
    assignedStudentsCount: 6,
    avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80"
  }
];

module.exports = {
  mockStudents,
  mockSkills,
  mockRoadmapStages,
  mockProjects,
  mockJobs,
  mockCollegeAnalytics,
  mockMentors
};
