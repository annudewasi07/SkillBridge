import React from 'react';
import { motion } from 'framer-motion';
import { 
  ChevronRight, 
  Sparkles, 
  Target, 
  Code2, 
  Bot, 
  Map, 
  FileCheck2, 
  Building2, 
  ArrowRight,
  ShieldCheck,
  Zap,
  GraduationCap
} from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
  onSignIn: () => void;
  onExploreFeatures?: () => void;
}

// ── Brand pills with inline SVG icons ───────────────────────────────────────
const BRANDS = [
  {
    name: 'Udemy',
    icon: (
      <svg viewBox="0 0 32 32" className="h-4 w-4 shrink-0" aria-hidden>
        <circle cx="16" cy="16" r="16" fill="#A435F0" />
        <text x="16" y="21" textAnchor="middle" fontSize="14" fontWeight="bold" fill="white" fontFamily="sans-serif">U</text>
      </svg>
    ),
  },
  {
    name: 'Khan Academy',
    icon: (
      <svg viewBox="0 0 32 32" className="h-4 w-4 shrink-0" aria-hidden>
        <circle cx="16" cy="16" r="16" fill="#14BF96" />
        <polygon points="16,8 22,24 10,24" fill="white" />
      </svg>
    ),
  },
  {
    name: 'Notion',
    icon: (
      <svg viewBox="0 0 32 32" className="h-4 w-4 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="6" fill="#fff" stroke="#e5e7eb" />
        <text x="16" y="22" textAnchor="middle" fontSize="16" fontWeight="900" fill="#111" fontFamily="serif">N</text>
      </svg>
    ),
  },
  {
    name: 'Figma',
    icon: (
      <svg viewBox="0 0 32 32" className="h-4 w-4 shrink-0" aria-hidden xmlns="http://www.w3.org/2000/svg">
        <rect x="8" y="2" width="8" height="8" rx="4" fill="#F24E1E" />
        <rect x="16" y="2" width="8" height="8" rx="4" fill="#FF7262" />
        <rect x="8" y="10" width="8" height="8" rx="4" fill="#A259FF" />
        <rect x="8" y="18" width="8" height="8" rx="4" fill="#0ACF83" />
        <circle cx="20" cy="14" r="4" fill="#1ABCFE" />
      </svg>
    ),
  },
  {
    name: 'GitHub',
    icon: (
      <svg viewBox="0 0 32 32" className="h-4 w-4 shrink-0" aria-hidden xmlns="http://www.w3.org/2000/svg">
        <circle cx="16" cy="16" r="16" fill="#1b1f23" />
        <path fill="white" d="M16 7C11 7 7 11.1 7 16.2c0 4.1 2.6 7.6 6.3 8.8.5.1.6-.2.6-.4v-1.5c-2.6.6-3.1-1.3-3.1-1.3-.4-1.1-1-1.4-1-1.4-.8-.6.1-.6.1-.6.9.1 1.4 1 1.4 1 .8 1.4 2.1 1 2.6.8.1-.6.3-1 .6-1.2-2-.2-4.1-1-4.1-4.6 0-1 .4-1.9 1-2.5-.1-.3-.4-1.2.1-2.5 0 0 .8-.3 2.7 1 .8-.2 1.6-.3 2.5-.3s1.7.1 2.5.3c1.9-1.3 2.7-1 2.7-1 .5 1.3.2 2.2.1 2.5.6.7 1 1.5 1 2.5 0 3.6-2.1 4.4-4.2 4.6.3.3.6.9.6 1.8v2.6c0 .2.1.5.6.4C22.4 23.8 25 20.3 25 16.2 25 11.1 21 7 16 7z" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    icon: (
      <svg viewBox="0 0 32 32" className="h-4 w-4 shrink-0" aria-hidden>
        <rect width="32" height="32" rx="6" fill="#0A66C2" />
        <text x="16" y="23" textAnchor="middle" fontSize="15" fontWeight="bold" fill="white" fontFamily="sans-serif">in</text>
      </svg>
    ),
  },
  {
    name: 'Google',
    icon: (
      <svg viewBox="0 0 32 32" className="h-4 w-4 shrink-0" aria-hidden xmlns="http://www.w3.org/2000/svg">
        <circle cx="16" cy="16" r="16" fill="white" stroke="#e5e7eb" />
        <path fill="#4285F4" d="M25.6 16.2c0-.6-.1-1.3-.2-1.9H16v3.6h5.4c-.2 1.2-.9 2.3-2 3v2.4h3.2c1.9-1.7 3-4.3 3-7.1z" />
        <path fill="#34A853" d="M16 26c2.7 0 4.9-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H7.1v2.5C8.8 23.9 12.2 26 16 26z" />
        <path fill="#FBBC04" d="M10.4 18c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V11.5H7.1C6.4 12.9 6 14.4 6 16s.4 3.1 1.1 4.5L10.4 18z" />
        <path fill="#EA4335" d="M16 9.9c1.5 0 2.8.5 3.8 1.5l2.8-2.8C20.9 6.9 18.7 6 16 6c-3.8 0-7.2 2.1-8.9 5.5l3.3 2.5C11.2 11.7 13.4 9.9 16 9.9z" />
      </svg>
    ),
  },
];

// Duplicate for seamless infinite loop
const MARQUEE_BRANDS = [...BRANDS, ...BRANDS];

// ── Graduation cap icon with yellow star accent ──────────────────────────────
const GradCapIcon = () => (
  <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-500 shadow-md shadow-blue-400/30">
    <svg viewBox="0 0 512 512" className="h-5 w-5 text-white" fill="currentColor" aria-hidden>
      <path d="M256 32L16 160l240 128 240-128L256 32zM112 245.3v112c0 35.3 64.5 64 144 64s144-28.7 144-64v-112L256 320 112 245.3z" />
      <path d="M448 192v192c0 17.7 14.3 32 32 32s32-14.3 32-32V192h-64z" />
    </svg>
    <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-amber-400 text-[7px] font-bold text-white shadow">★</span>
  </div>
);

// ── Small logo for floating nav pill ────────────────────────────────────────
const NavLogoIcon = () => (
  <div className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-500 shadow-sm">
    <svg viewBox="0 0 512 512" className="h-4 w-4 text-white" fill="currentColor" aria-hidden>
      <path d="M256 32L16 160l240 128 240-128L256 32zM112 245.3v112c0 35.3 64.5 64 144 64s144-28.7 144-64v-112L256 320 112 245.3z" />
      <path d="M448 192v192c0 17.7 14.3 32 32 32s32-14.3 32-32V192h-64z" />
    </svg>
    <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-amber-400 text-[5px] font-bold text-white">★</span>
  </div>
);

export const LandingPage: React.FC<LandingPageProps> = ({
  onGetStarted,
  onSignIn,
}) => {
  const landingVideoRef = React.useRef<HTMLVideoElement>(null);

  const handleLandingVideoLoadedMetadata = () => {
    if (landingVideoRef.current && landingVideoRef.current.currentTime < 3) {
      landingVideoRef.current.currentTime = 3;
    }
  };

  const handleLandingVideoTimeUpdate = () => {
    if (landingVideoRef.current && landingVideoRef.current.currentTime < 3) {
      landingVideoRef.current.currentTime = 3;
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#f0f7ff] px-3 sm:px-6 lg:px-8 py-6 space-y-12 sm:space-y-16">

      {/* ===== HERO SECTION ===== */}
      <section className="relative mx-auto flex min-h-[520px] md:min-h-[580px] lg:h-[600px] w-full max-w-[1400px] flex-col justify-between overflow-hidden rounded-[32px] sm:rounded-[44px] md:rounded-[48px] border border-blue-100/70 bg-white p-6 sm:p-10 md:p-14 shadow-[0_30px_90px_-20px_rgba(37,99,235,0.08)]">

        {/* Video background layer */}
        <div className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden rounded-[32px] sm:rounded-[44px] md:rounded-[48px]">
          <video
            ref={landingVideoRef}
            autoPlay
            loop
            muted
            playsInline
            onLoadedMetadata={handleLandingVideoLoadedMetadata}
            onTimeUpdate={handleLandingVideoTimeUpdate}
            className="h-full w-full scale-105 object-cover transition-transform duration-1000 opacity-90"
            src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260505_101331_74f9b798-3f00-4e86-8a01-377aa16ffeaa.mp4"
          />
        </div>

        {/* Soft white gradient overlay for text readability */}
        <div className="pointer-events-none absolute inset-0 z-[1] rounded-[32px] sm:rounded-[44px] md:rounded-[48px] bg-gradient-to-r from-white/90 via-white/60 to-transparent sm:from-white/80 sm:via-white/40" />

        {/* Hero Top Bar: Logo on left, Sign In button on right */}
        <div className="relative z-20 flex items-center justify-between w-full">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="flex items-center gap-2.5 cursor-pointer"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <GradCapIcon />
            <span className="text-[17px] font-extrabold tracking-tight">
              <span className="text-[#0c1e3d]">Path</span>
              <span className="bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">finder</span>
            </span>
          </motion.div>

          <motion.button
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            type="button"
            id="hero-top-signin-btn"
            onClick={onSignIn}
            className="rounded-full border border-blue-200/80 bg-white/90 px-5 py-2 text-xs font-bold text-[#0c1e3d] shadow-2xs backdrop-blur-md transition-all hover:bg-white hover:border-blue-300 hover:shadow-md cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          >
            Sign In
          </motion.button>
        </div>

        {/* Hero text content */}
        <div className="relative z-20 my-auto pt-6 pb-20 md:pb-16 max-w-xl">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <h1 className="font-display text-3xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.12] tracking-tight text-[#0c1e3d]">
              Your personal
              <br />
              skill roadmap starts here
            </h1>

            <p className="mt-4 sm:mt-5 max-w-md font-sans text-sm sm:text-base leading-relaxed text-[#3b5998]">
              SkillBridge is the educational platform that maps the exact skills
              you need, creates clear learning roadmaps, and helps students grow
              faster — from beginner to job-ready.
            </p>

            <div className="mt-6 sm:mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
              <motion.button
                type="button"
                id="hero-start-roadmap-btn"
                onClick={onGetStarted}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-[#0c1e3d] px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-blue-950/20 transition-all hover:bg-[#152a4d] focus:outline-none focus:ring-4 focus:ring-blue-300/40 cursor-pointer"
              >
                <span>Start Your Roadmap</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>

              <button
                type="button"
                id="hero-signin-btn"
                onClick={onSignIn}
                className="w-full sm:w-auto inline-flex items-center justify-center rounded-full bg-white/90 border border-blue-200 px-6 py-3.5 text-sm font-semibold text-[#0c1e3d] shadow-2xs transition-colors hover:bg-blue-50 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer"
              >
                Sign In
              </button>
            </div>
          </motion.div>
        </div>

        {/* Floating bottom pill navbar */}
        <div className="absolute bottom-6 left-1/2 z-30 -translate-x-1/2 w-auto max-w-[92vw]">
          <motion.nav
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2, ease: 'easeOut' }}
            className="flex items-center gap-1 sm:gap-2 rounded-full border border-blue-100/60 bg-white/95 px-2 py-1.5 shadow-[0_12px_35px_rgba(37,99,235,0.12)] backdrop-blur-2xl overflow-x-auto no-scrollbar"
          >
            {/* SkillBridge mini logo icon */}
            <div className="hidden sm:block pl-1">
              <NavLogoIcon />
            </div>

            {/* Features button */}
            <button
              type="button"
              onClick={() => scrollToSection('features')}
              className="px-2.5 sm:px-3 py-1.5 text-xs font-bold text-[#1e3a8a] transition-colors hover:text-[#0c1e3d] whitespace-nowrap cursor-pointer"
            >
              Features
            </button>

            {/* How It Works button */}
            <button
              type="button"
              onClick={() => scrollToSection('howitworks')}
              className="px-2.5 sm:px-3 py-1.5 text-xs font-bold text-[#1e3a8a] transition-colors hover:text-[#0c1e3d] whitespace-nowrap cursor-pointer"
            >
              How It Works
            </button>

            {/* About button */}
            <button
              type="button"
              onClick={() => scrollToSection('about')}
              className="px-2.5 sm:px-3 py-1.5 text-xs font-bold text-[#1e3a8a] transition-colors hover:text-[#0c1e3d] whitespace-nowrap cursor-pointer"
            >
              About
            </button>

            {/* Sign In button */}
            <button
              type="button"
              onClick={onSignIn}
              className="px-2.5 sm:px-3 py-1.5 text-xs font-bold text-[#1e3a8a] transition-colors hover:text-[#0c1e3d] whitespace-nowrap cursor-pointer"
            >
              Sign In
            </button>

            {/* Get Started pill */}
            <button
              id="nav-get-started"
              type="button"
              onClick={onGetStarted}
              className="ml-1 flex items-center gap-1 rounded-full border border-blue-100/80 bg-[#0c1e3d] px-4 sm:px-5 py-1.5 sm:py-2 text-xs font-bold text-white shadow-xs transition-all hover:bg-blue-900 cursor-pointer whitespace-nowrap"
            >
              <span>Get Started</span>
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.5} />
            </button>
          </motion.nav>
        </div>
      </section>

      {/* ===== LOGO MARQUEE SECTION ===== */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8, delay: 0.3 }}
        className="relative mx-auto max-w-[1400px] overflow-hidden py-2"
      >
        {/* Left edge fade mask */}
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 sm:w-24 bg-gradient-to-r from-[#f0f7ff] to-transparent" />
        {/* Right edge fade mask */}
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 sm:w-24 bg-gradient-to-l from-[#f0f7ff] to-transparent" />

        <div className="animate-marquee flex items-center">
          {MARQUEE_BRANDS.map((brand, index) => (
            <div
              key={`${brand.name}-${index}`}
              className="group relative mx-2.5 sm:mx-3 flex h-11 shrink-0 items-center gap-2 overflow-hidden rounded-full border border-blue-100/80 bg-white px-4 shadow-2xs transition-all duration-300 hover:border-blue-300 hover:shadow-md"
            >
              {/* Hover gradient wash */}
              <div className="absolute inset-0 scale-150 bg-gradient-to-br from-blue-500/10 to-cyan-400/10 opacity-0 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100" />
              {/* Brand icon */}
              <span className="relative z-10 flex shrink-0 items-center">{brand.icon}</span>
              {/* Brand name */}
              <span className="relative z-10 whitespace-nowrap text-xs sm:text-[13px] font-bold tracking-tight text-[#0c1e3d] transition-all duration-300 group-hover:text-blue-700">
                {brand.name}
              </span>
            </div>
          ))}
        </div>
      </motion.div>

      {/* ===== FEATURES SECTION ===== */}
      <section id="features" className="mx-auto max-w-[1400px] py-6 sm:py-10">
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12 space-y-3 px-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold bg-blue-100/80 text-blue-700 border border-blue-200">
            <Sparkles className="w-3.5 h-3.5 text-blue-600" />
            PLATFORM CAPABILITIES
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0c1e3d]">
            Powered by Next-Gen Employability AI
          </h2>
          <p className="text-xs sm:text-sm text-[#3b5998]">
            Everything students and recruiters need to bridge skill gaps, practice coding challenges, and accelerate hiring.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {[
            {
              icon: Target,
              title: 'Skill Gap Engine',
              desc: '4-signal evidence scoring based on Resume, Certifications, GitHub, and Quizzes with target company weights.',
            },
            {
              icon: Code2,
              title: 'Coding Playground',
              desc: 'LeetCode & HackerRank style 10-section question cards with non-blocking navigation and automated test cases.',
            },
            {
              icon: Bot,
              title: 'AI Mock Interview',
              desc: 'Real-time conversational technical interviews with instant feedback on confidence, clarity, and system design.',
            },
            {
              icon: Map,
              title: '20+ Dynamic Roadmaps',
              desc: 'Adaptive learning tracks including Full Stack, AI/ML, DevOps, and a dedicated Git & GitHub mastery module.',
            },
            {
              icon: FileCheck2,
              title: 'ATS Resume Analyzer',
              desc: 'Parser with keyword scoring, formatting optimization, and target job description compatibility metrics.',
            },
            {
              icon: Building2,
              title: 'Recruiter & College Hub',
              desc: 'Unified talent pipeline analytics for university placement officers and corporate recruiters.',
            },
          ].map((f, i) => {
            const IconComponent = f.icon;
            return (
              <motion.div
                key={f.title}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.08 }}
                className="p-6 sm:p-7 rounded-3xl bg-white border border-blue-100 shadow-[0_8px_25px_rgba(37,99,235,0.04)] hover:shadow-xl hover:border-blue-300 transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-4 group-hover:bg-[#0c1e3d] transition-colors">
                    <IconComponent className="w-6 h-6 text-blue-600 group-hover:text-white transition-colors" />
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#0c1e3d] mb-2">{f.title}</h3>
                  <p className="text-xs text-[#3b5998] leading-relaxed">{f.desc}</p>
                </div>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* ===== HOW IT WORKS SECTION ===== */}
      <section id="howitworks" className="mx-auto max-w-[1400px] py-8 sm:py-12 border-t border-blue-100/80">
        <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12 space-y-3 px-2">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-extrabold bg-blue-100/80 text-blue-700 border border-blue-200">
            HOW IT WORKS
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#0c1e3d]">
            4 Steps from Student to Job-Ready Professional
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {[
            { step: '01', title: 'Target Goal & Profile', desc: 'Select your target career or dream company and sync your resume/GitHub.' },
            { step: '02', title: 'AI Skill Analysis', desc: 'Get evidence-based skill gap breakdown with company-specific weights.' },
            { step: '03', title: 'Adaptive Learning', desc: 'Complete curated roadmap modules, coding challenges, and mock interviews.' },
            { step: '04', title: 'Recruiter Verified', desc: 'Earn your verified employability score and get directly matched with recruiters.' },
          ].map((s) => (
            <div key={s.step} className="p-6 sm:p-7 rounded-3xl bg-white border border-blue-100 shadow-[0_8px_25px_rgba(37,99,235,0.04)] hover:shadow-lg hover:border-blue-300 transition-all relative group flex flex-col justify-between">
              <div>
                <div className="w-10 h-10 rounded-2xl bg-blue-50 border border-blue-100 text-blue-700 font-mono font-bold text-sm flex items-center justify-center mb-4 group-hover:bg-[#0c1e3d] group-hover:text-white transition-colors">
                  {s.step}
                </div>
                <h3 className="font-display font-bold text-base text-[#0c1e3d] mb-2">{s.title}</h3>
                <p className="text-xs text-[#3b5998] leading-relaxed">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ===== ABOUT SKILLBRIDGE SECTION ===== */}
      <section id="about" className="mx-auto max-w-[1400px] py-10 sm:py-14 rounded-[32px] sm:rounded-[44px] bg-gradient-to-br from-[#0c1e3d] via-[#10274f] to-[#163567] text-white p-6 sm:p-10 lg:p-14 shadow-2xl relative overflow-hidden">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-7 space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30">
              ABOUT SKILLBRIDGE
            </span>
            <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
              Bridging the gap between academic learning and industry expectations.
            </h2>
            <p className="text-xs sm:text-sm text-blue-100/80 leading-relaxed max-w-2xl">
              SkillBridge combines machine learning, real-time code evaluation, and company-specific employability algorithms to give students a clear, actionable path to top tech placements.
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={onGetStarted}
                className="px-6 py-3 rounded-full bg-white text-[#0c1e3d] font-bold text-xs shadow-lg hover:bg-blue-50 transition-all cursor-pointer"
              >
                Join SkillBridge Today →
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3.5 sm:gap-4">
            {[
              { num: '82%', label: 'Avg Employability Index' },
              { num: '20+', label: 'Tech Skill Roadmaps' },
              { num: '500+', label: 'Hiring Partners' },
              { num: '50,000+', label: 'Active Students' },
            ].map((stat) => (
              <div key={stat.label} className="p-4 sm:p-5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/15">
                <span className="font-display text-2xl sm:text-3xl font-extrabold text-cyan-300 block">{stat.num}</span>
                <span className="text-[11px] sm:text-xs font-medium text-blue-200 mt-1 block">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <footer className="mx-auto max-w-[1400px] pt-10 pb-6 border-t border-blue-100">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
          <div className="flex items-center gap-2.5">
            <GradCapIcon />
            <span className="text-lg font-extrabold tracking-tight">
              <span className="text-[#0c1e3d]">Skill</span>
              <span className="bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">Bridge</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 sm:gap-6 text-xs font-semibold text-[#3b5998]">
            <button onClick={() => scrollToSection('features')} className="hover:text-[#0c1e3d] cursor-pointer">Features</button>
            <button onClick={() => scrollToSection('howitworks')} className="hover:text-[#0c1e3d] cursor-pointer">How It Works</button>
            <button onClick={() => scrollToSection('about')} className="hover:text-[#0c1e3d] cursor-pointer">About</button>
            <button onClick={onSignIn} className="hover:text-[#0c1e3d] cursor-pointer">Sign In</button>
            <button onClick={onGetStarted} className="hover:text-[#0c1e3d] cursor-pointer">Get Started</button>
          </div>

          <p className="text-xs text-slate-400">
            © {new Date().getFullYear()} SkillBridge AI Inc. All rights reserved.
          </p>
        </div>
      </footer>

    </main>
  );
};


