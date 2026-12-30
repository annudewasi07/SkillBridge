import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { ProgressIndicator } from '../components/ui/ProgressIndicator';
import { InterestCard } from '../components/ui/InterestCard';
import { OptionCard } from '../components/ui/OptionCard';
import { GlassCard } from '../components/ui/GlassCard';
import { AnimatedBlobBackground } from '../components/ui/AnimatedBlobBackground';
import { 
  ArrowRight, 
  ArrowLeft, 
  Sparkles, 
  Briefcase, 
  Award, 
  Code2, 
  Brain, 
  BookOpen, 
  Target, 
  Mic2, 
  CheckCircle2,
  Check
} from 'lucide-react';

interface OnboardingPageProps {
  onCompleteOnboarding: () => void;
  onGoToLogin: () => void;
}

export const interestOptions = [
  { id: 'Full Stack Development', title: 'Full Stack Development', icon: '💻', desc: 'Frontend, Backend, MERN, Next.js & Database Architectures' },
  { id: 'DevOps & Cloud Native', title: 'DevOps & Cloud Native', icon: '☁️', desc: 'AWS, Docker, Kubernetes, CI/CD & Infrastructure as Code' },
  { id: 'Generative AI & LLMs', title: 'Generative AI & LLMs', icon: '🤖', desc: 'RAG Systems, Prompt Engineering, LangChain & OpenAI APIs' },
  { id: 'Machine Learning Engineering', title: 'Machine Learning Engineering', icon: '🧠', desc: 'PyTorch, TensorFlow, Scikit-learn & MLOps Pipelines' },
  { id: 'Data Engineering', title: 'Data Engineering', icon: '📊', desc: 'Apache Spark, Kafka, BigQuery, ETL & Snowflake' },
  { id: 'Cybersecurity & Ethical Hacking', title: 'Cybersecurity & Ethical Hacking', icon: '🔐', desc: 'Network Security, Penetration Testing & OWASP Top 10' },
  { id: 'Mobile App Development (Flutter / React Native)', title: 'Mobile App Dev (Flutter / React Native)', icon: '📱', desc: 'Cross-platform Mobile, Native APIs & App Store Publishing' },
  { id: 'Blockchain & Web3', title: 'Blockchain & Web3', icon: '🔗', desc: 'Solidity, Smart Contracts, Ethereum, EVM & dApps' },
  { id: 'System Design & Architecture', title: 'System Design & Architecture', icon: '🏛️', desc: 'Distributed Systems, Microservices, Scalability & Caching' },
  { id: 'Product Management', title: 'Product Management', icon: '🎯', desc: 'PRDs, Agile/Scrum, User Analytics & Feature Roadmaps' },
  { id: 'UI/UX & Design Systems', title: 'UI/UX & Design Systems', icon: '🎨', desc: 'Figma, Prototyping, Component Libraries & User Research' },
  { id: 'Quality Assurance & Automation Testing', title: 'QA & Automation Testing', icon: '🧪', desc: 'Selenium, Cypress, Playwright, Jest & API Test Automation' },
];

export const interestMappings: Record<string, { skills: string[]; career: string; icon: string }> = {
  'Full Stack Development': { skills: ['React', 'Node.js', 'TypeScript', 'PostgreSQL', 'DSA'], career: 'Full Stack Developer', icon: '💻' },
  'DevOps & Cloud Native': { skills: ['AWS', 'Docker', 'Kubernetes', 'Terraform', 'Linux'], career: 'DevOps Engineer', icon: '☁️' },
  'Generative AI & LLMs': { skills: ['Python', 'LangChain', 'OpenAI API', 'Vector DBs', 'RAG'], career: 'AI Engineer', icon: '🤖' },
  'Machine Learning Engineering': { skills: ['Python', 'PyTorch', 'Scikit-learn', 'MLOps', 'Pandas'], career: 'ML Engineer', icon: '🧠' },
  'Data Engineering': { skills: ['Python', 'SQL', 'Apache Spark', 'Kafka', 'ETL'], career: 'Data Engineer', icon: '📊' },
  'Cybersecurity & Ethical Hacking': { skills: ['Linux', 'Networking', 'Wireshark', 'Metasploit', 'Python'], career: 'Security Analyst', icon: '🔐' },
  'Mobile App Development (Flutter / React Native)': { skills: ['Flutter', 'Dart', 'React Native', 'TypeScript', 'Firebase'], career: 'Mobile Developer', icon: '📱' },
  'Blockchain & Web3': { skills: ['Solidity', 'Ethereum', 'Web3.js', 'Smart Contracts', 'Rust'], career: 'Blockchain Engineer', icon: '🔗' },
  'System Design & Architecture': { skills: ['Distributed Systems', 'Redis', 'Kafka', 'Load Balancing', 'Microservices'], career: 'System Architect', icon: '🏛️' },
  'Product Management': { skills: ['Agile', 'Jira', 'User Research', 'Product Analytics', 'Wireframing'], career: 'Product Manager', icon: '🎯' },
  'UI/UX & Design Systems': { skills: ['Figma', 'Design Tokens', 'User Research', 'Tailwind', 'Prototyping'], career: 'Product Designer', icon: '🎨' },
  'Quality Assurance & Automation Testing': { skills: ['Selenium', 'Cypress', 'Playwright', 'Jest', 'Postman'], career: 'QA Automation Engineer', icon: '🧪' },
};

export const OnboardingPage: React.FC<OnboardingPageProps> = ({
  onCompleteOnboarding,
  onGoToLogin,
}) => {
  const { updateStudentData } = useAuth();

  // Internal steps: 2 = Interests, 3 = Skill Level, 4 = Career Goal, 5 = AI Recommendations
  const [currentStep, setCurrentStep] = useState(2);

  // User selections
  const [selectedInterests, setSelectedInterests] = useState<string[]>(['Software Development', 'Artificial Intelligence']);
  const [skillLevel, setSkillLevel] = useState<string>('Intermediate');
  const [careerGoal, setCareerGoal] = useState<string>('Crack Placements');

  const toggleInterest = (id: string) => {
    setSelectedInterests((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleNext = () => {
    if (currentStep < 5) {
      setCurrentStep(currentStep + 1);
    } else {
      // Complete onboarding and move to login
      updateStudentData({
        targetCareer: interestMappings[selectedInterests[0]]?.career || 'Software Engineer',
      });
      onGoToLogin();
    }
  };

  const handleBack = () => {
    if (currentStep > 2) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#f0f7ff] text-[#0c1e3d] flex flex-col justify-between overflow-x-hidden font-sans">
      {/* Sticky Progress Indicator Bar */}
      <ProgressIndicator
        currentStep={currentStep}
        totalSteps={6}
        onStepClick={(step) => {
          if (step >= 2 && step <= 5) setCurrentStep(step);
          if (step === 6) onGoToLogin();
        }}
      />

      {/* Main Container — Expanded width for Interests page to utilize horizontal space */}
      <div className={`relative z-10 flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 flex flex-col justify-center transition-all ${
        currentStep === 2 ? 'max-w-6xl lg:max-w-7xl' : 'max-w-4xl'
      }`}>
        <AnimatePresence mode="wait">
          
          {/* PAGE 2 — WHAT ARE YOUR INTERESTS? */}
          {currentStep === 2 && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              <div className="text-center space-y-2">
                <span className="inline-block px-3.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  STEP 2 • PERSONALIZATION
                </span>
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0c1e3d]">
                  What are your interests?
                </h1>
                <p className="text-[#3b5998] text-sm sm:text-base max-w-lg mx-auto">
                  Select one or more areas to personalize your learning journey.
                </p>
              </div>

              {/* Interactive Interest Cards — Balanced 4-column responsive grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
                {interestOptions.map((opt) => (
                  <InterestCard
                    key={opt.id}
                    id={opt.id}
                    title={opt.title}
                    icon={opt.icon}
                    description={opt.desc}
                    isSelected={selectedInterests.includes(opt.id)}
                    onToggle={toggleInterest}
                  />
                ))}
              </div>

              {/* Bottom Action */}
              <div className="flex items-center justify-between pt-6 border-t border-blue-100">
                <div className="text-xs text-[#3b5998]">
                  {selectedInterests.length === 0 ? (
                    <span className="text-rose-500 font-semibold">Select at least 1 interest to continue</span>
                  ) : (
                    <span>{selectedInterests.length} interest(s) selected</span>
                  )}
                </div>

                <button
                  disabled={selectedInterests.length === 0}
                  onClick={handleNext}
                  className={`px-8 py-3.5 rounded-full font-bold text-sm flex items-center gap-2 shadow-md transition-apple ${
                    selectedInterests.length > 0
                      ? 'bg-[#0c1e3d] text-white hover:bg-blue-900 shadow-blue-500/10 cursor-pointer'
                      : 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                  }`}
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* PAGE 3 — SKILL LEVEL */}
          {currentStep === 3 && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              <div className="text-center space-y-2">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  STEP 3 • EXPERIENCE
                </span>
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0c1e3d]">
                  What's your current skill level?
                </h1>
                <p className="text-[#3b5998] text-sm sm:text-base max-w-md mx-auto">
                  SkillBridge AI will calibrate roadmap depth and course recommendations based on your selection.
                </p>
              </div>

              <div className="space-y-4">
                {[
                  { id: 'Beginner', title: 'Beginner', desc: 'Starting from scratch or learning basic syntax & fundamentals', badge: 'Level 1' },
                  { id: 'Intermediate', title: 'Intermediate', desc: 'Familiar with core concepts, built small projects & scripts', badge: 'Level 2' },
                  { id: 'Advanced', title: 'Advanced', desc: 'Proficient developer targeting Tier-1 placement & system design', badge: 'Level 3' },
                ].map((lvl) => (
                  <OptionCard
                    key={lvl.id}
                    id={lvl.id}
                    title={lvl.title}
                    description={lvl.desc}
                    badge={lvl.badge}
                    isSelected={skillLevel === lvl.id}
                    onSelect={setSkillLevel}
                  />
                ))}
              </div>

              {/* Navigation */}
              <div className="flex items-center justify-between pt-6 border-t border-blue-100">
                <button
                  onClick={handleBack}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-blue-50 text-[#0c1e3d] text-sm font-semibold border border-blue-200 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  onClick={handleNext}
                  className="px-8 py-3.5 rounded-full bg-[#0c1e3d] text-white font-bold text-sm flex items-center gap-2 shadow-md hover:bg-blue-900 transition-apple cursor-pointer"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* PAGE 4 — CAREER GOAL */}
          {currentStep === 4 && (
            <motion.div
              key="step4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              <div className="text-center space-y-2">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                  STEP 4 • GOAL ALIGNMENT
                </span>
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0c1e3d]">
                  What is your primary goal?
                </h1>
                <p className="text-[#3b5998] text-sm sm:text-base max-w-md mx-auto">
                  Select your main objective for the AI Employability OS.
                </p>
              </div>

              {/* Premium Goal Cards with Colorful Icon Containers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    id: 'Get an Internship',
                    title: 'Get an Internship',
                    icon: (
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-500/25">
                        <Briefcase className="w-5 h-5 text-white" />
                      </div>
                    )
                  },
                  {
                    id: 'Crack Placements',
                    title: 'Crack Placements',
                    icon: (
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-md shadow-amber-500/25">
                        <Award className="w-5 h-5 text-white" />
                      </div>
                    )
                  },
                  {
                    id: 'Build Projects',
                    title: 'Build Projects',
                    icon: (
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center text-white shadow-md shadow-cyan-500/25">
                        <Code2 className="w-5 h-5 text-white" />
                      </div>
                    )
                  },
                  {
                    id: 'Learn New Skills',
                    title: 'Learn New Skills',
                    icon: (
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/25">
                        <BookOpen className="w-5 h-5 text-white" />
                      </div>
                    )
                  },
                  {
                    id: 'Prepare for Interviews',
                    title: 'Prepare for Interviews',
                    icon: (
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-purple-500/25">
                        <Mic2 className="w-5 h-5 text-white" />
                      </div>
                    )
                  },
                ].map((g) => (
                  <OptionCard
                    key={g.id}
                    id={g.id}
                    title={g.title}
                    icon={g.icon}
                    isSelected={careerGoal === g.id}
                    onSelect={setCareerGoal}
                  />
                ))}
              </div>

              {/* Navigation */}
              <div className="flex items-center justify-between pt-6 border-t border-blue-100">
                <button
                  onClick={handleBack}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-blue-50 text-[#0c1e3d] text-sm font-semibold border border-blue-200 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>

                <button
                  onClick={handleNext}
                  className="px-8 py-3.5 rounded-full bg-[#0c1e3d] text-white font-bold text-sm flex items-center gap-2 shadow-md hover:bg-blue-900 transition-apple cursor-pointer"
                >
                  <span>Generate AI Roadmap ✨</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

          {/* PAGE 5 — AI RECOMMENDATIONS */}
          {currentStep === 5 && (
            <motion.div
              key="step5"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.4 }}
              className="space-y-8"
            >
              <div className="text-center space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-xs font-semibold">
                  <Sparkles className="w-4 h-4 text-blue-600 animate-pulse" />
                  <span>AI SKILL MATCH ENGINE</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0c1e3d]">
                  Your Personalized AI Career Roadmap
                </h1>
                <p className="text-[#3b5998] text-sm sm:text-base max-w-lg mx-auto">
                  Based on your selected interests, level ({skillLevel}), and goal ({careerGoal}), SkillBridge AI generated these tailored skill paths:
                </p>
              </div>

              {/* Recommendations Cards */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {selectedInterests.map((interestKey) => {
                  const mapping = interestMappings[interestKey] || {
                    skills: ['DSA', 'React', 'Git'],
                    career: 'Software Engineer',
                    icon: '💻',
                  };

                  return (
                    <GlassCard
                      key={interestKey}
                      hoverEffect={true}
                      glowColor="blue"
                      className="p-6 border-blue-100 bg-white"
                    >
                      {/* Top Row: Icon & Interest Name */}
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <span className="text-3xl">{mapping.icon}</span>
                          <div>
                            <h3 className="font-display font-bold text-lg text-[#0c1e3d]">{interestKey}</h3>
                            <span className="text-[11px] font-semibold text-blue-600 uppercase tracking-wider">
                              Target Role: {mapping.career}
                            </span>
                          </div>
                        </div>

                        {/* Match Progress Dots */}
                        <div className="flex items-center gap-1 bg-blue-50 px-2.5 py-1 rounded-full border border-blue-100">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <span
                              key={i}
                              className={`w-2 h-2 rounded-full ${
                                i < 4 ? 'bg-blue-600' : 'bg-slate-300'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Recommended Skills Badges */}
                      <div className="space-y-2 mb-4">
                        <span className="text-xs font-semibold text-[#3b5998] uppercase tracking-wider block">
                          Recommended Skill Stack:
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {mapping.skills.map((sk) => (
                            <span
                              key={sk}
                              className="px-3 py-1 rounded-xl bg-blue-50 text-[#0c1e3d] border border-blue-200 text-xs font-bold flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Suggested Career Role Badge */}
                      <div className="pt-3 border-t border-blue-100 flex items-center justify-between text-xs text-[#3b5998]">
                        <span>Career Readiness Match</span>
                        <span className="font-mono font-bold text-blue-700">94% Fit</span>
                      </div>
                    </GlassCard>
                  );
                })}
              </div>

              {/* Bottom Action CTA */}
              <div className="flex items-center justify-between pt-6 border-t border-blue-100">
                <button
                  onClick={handleBack}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white hover:bg-blue-50 text-[#0c1e3d] text-sm font-semibold border border-blue-200 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Modify Selections</span>
                </button>

                <button
                  onClick={handleNext}
                  className="px-9 py-4 rounded-full bg-[#0c1e3d] hover:bg-blue-900 text-white font-extrabold text-sm shadow-md transition-apple flex items-center gap-2 cursor-pointer"
                >
                  <span>Continue to Login</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
};
