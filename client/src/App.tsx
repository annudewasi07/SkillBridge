import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { BottomNav } from './components/layout/BottomNav';

const SplashPage = React.lazy(() => import('./pages/SplashPage').then((module) => ({ default: module.SplashPage })));
const LandingPage = React.lazy(() => import('./pages/LandingPage').then((module) => ({ default: module.LandingPage })));
const OnboardingPage = React.lazy(() => import('./pages/OnboardingPage').then((module) => ({ default: module.OnboardingPage })));
const LoginPage = React.lazy(() => import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })));
const SignupPage = React.lazy(() => import('./pages/SignupPage').then((module) => ({ default: module.SignupPage })));
const HomePage = React.lazy(() => import('./pages/HomePage').then((module) => ({ default: module.HomePage })));
const StudentDashboard = React.lazy(() => import('./pages/StudentDashboard').then((module) => ({ default: module.StudentDashboard })));
const SkillGapPage = React.lazy(() => import('./pages/SkillGapPage').then((module) => ({ default: module.SkillGapPage })));
const RoadmapPage = React.lazy(() => import('./pages/RoadmapPage').then((module) => ({ default: module.RoadmapPage })));
const LearnPage = React.lazy(() => import('./pages/LearnPage').then((module) => ({ default: module.LearnPage })));
const PracticePage = React.lazy(() => import('./pages/PracticePage').then((module) => ({ default: module.PracticePage })));
const ProjectsPage = React.lazy(() => import('./pages/ProjectsPage').then((module) => ({ default: module.ProjectsPage })));
const CommunicationLabPage = React.lazy(() => import('./pages/CommunicationLabPage').then((module) => ({ default: module.CommunicationLabPage })));
const ResumeBuilderPage = React.lazy(() => import('./pages/ResumeBuilderPage').then((module) => ({ default: module.ResumeBuilderPage })));
const MockInterviewPage = React.lazy(() => import('./pages/MockInterviewPage').then((module) => ({ default: module.MockInterviewPage })));
const RecruiterDashboard = React.lazy(() => import('./pages/RecruiterDashboard').then((module) => ({ default: module.RecruiterDashboard })));
const RecruiterInterviewPipeline = React.lazy(() => import('./pages/RecruiterInterviewPipeline').then((module) => ({ default: module.RecruiterInterviewPipeline })));
const RecruiterAnalytics = React.lazy(() => import('./pages/RecruiterAnalytics').then((module) => ({ default: module.RecruiterAnalytics })));
const CollegeDashboard = React.lazy(() => import('./pages/CollegeDashboard').then((module) => ({ default: module.CollegeDashboard })));
const MentorPortal = React.lazy(() => import('./pages/MentorPortal').then((module) => ({ default: module.MentorPortal })));
const MentorConnectPage = React.lazy(() => import('./pages/MentorConnectPage').then((module) => ({ default: module.MentorConnectPage })));
const AdminPanel = React.lazy(() => import('./pages/AdminPanel').then((module) => ({ default: module.AdminPanel })));
const OpportunityForgePage = React.lazy(() => import('./pages/OpportunityForgePage').then((module) => ({ default: module.OpportunityForgePage })));
const InternshipFinderPage = React.lazy(() => import('./pages/InternshipFinderPage').then((module) => ({ default: module.InternshipFinderPage })));
const HackathonFinderPage = React.lazy(() => import('./pages/HackathonFinderPage').then((module) => ({ default: module.HackathonFinderPage })));
const OpenSourceNavigatorPage = React.lazy(() => import('./pages/OpenSourceNavigatorPage').then((module) => ({ default: module.OpenSourceNavigatorPage })));
const PublicProofPassport = React.lazy(() => import('./pages/PublicProofPassport').then((module) => ({ default: module.PublicProofPassport })));
const PublicProofReview = React.lazy(() => import('./pages/PublicProofReview').then((module) => ({ default: module.PublicProofReview })));

const PageLoading = () => (
  <div className="grid min-h-[50vh] place-items-center" role="status" aria-live="polite">
    <div className="flex items-center gap-3 rounded-2xl border border-blue-100 bg-white/90 px-5 py-4 text-sm font-semibold text-slate-600 shadow-sm">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
      Loading your SkillBridge workspace…
    </div>
  </div>
);

const AppContent: React.FC = () => {
  const { currentView, user, setCurrentView } = useAuth();
  const proofToken = new URLSearchParams(window.location.search).get('proof');
  const reviewToken = new URLSearchParams(window.location.search).get('review');

  if (proofToken) return <PublicProofPassport token={proofToken} />;
  if (reviewToken) return <PublicProofReview token={reviewToken} />;

  // 1. UNAUTHENTICATED PUBLIC FLOW (Render public landing / login views only when no user is authenticated)
  if (!user) {
    if (currentView === 'splash') {
      return <SplashPage onExplore={() => setCurrentView('landing')} />;
    }

    if (['landing', 'features', 'about', 'howitworks'].includes(currentView)) {
      return (
        <LandingPage
          onGetStarted={() => setCurrentView('onboarding')}
          onSignIn={() => setCurrentView('login')}
          onExploreFeatures={() => setCurrentView('onboarding')}
        />
      );
    }

    if (currentView === 'onboarding') {
      return (
        <OnboardingPage
          onCompleteOnboarding={() => setCurrentView('login')}
          onGoToLogin={() => setCurrentView('login')}
        />
      );
    }

    if (currentView === 'signup') {
      return <SignupPage />;
    }

    // Default unauthenticated view: Login or Landing
    if (currentView === 'login') {
      return <LoginPage />;
    }

    return (
      <LandingPage
        onGetStarted={() => setCurrentView('onboarding')}
        onSignIn={() => setCurrentView('login')}
        onExploreFeatures={() => setCurrentView('onboarding')}
      />
    );
  }

  // 3. AUTHENTICATED STUDENT / ROLE DASHBOARD APP FRAME
  const renderMainView = () => {
    const authRole = user?.role || 'STUDENT';

    // Strict Role Route Guards:
    if (authRole === 'STUDENT') {
      const studentAllowed = [
        'home',
        'dashboard',
        'skillgap',
        'roadmap',
        'learn',
        'practice',
        'projects',
        'communication',
        'resume',
        'mockinterview',
        'opportunity',
        'internships',
        'hackathons',
        'opensource',
        'mentor-connect',
      ];
      if (!studentAllowed.includes(currentView)) {
        return <StudentDashboard />;
      }
    } else if (authRole === 'RECRUITER') {
      const recruiterAllowed = ['recruiter', 'recruiter-interviews', 'recruiter-analytics'];
      if (!recruiterAllowed.includes(currentView)) {
        return <RecruiterDashboard />;
      }
    } else if (authRole === 'COLLEGE') {
      if (currentView !== 'college') {
        return <CollegeDashboard />;
      }
    } else if (authRole === 'MENTOR') {
      if (currentView !== 'mentor') {
        return <MentorPortal />;
      }
    }

    switch (currentView) {
      case 'home':
        return <HomePage />;
      case 'dashboard':
        return <StudentDashboard />;
      case 'skillgap':
        return <SkillGapPage />;
      case 'roadmap':
        return <RoadmapPage />;
      case 'learn':
        return <LearnPage />;
      case 'practice':
        return <PracticePage />;
      case 'projects':
        return <ProjectsPage />;
      case 'communication':
        return <CommunicationLabPage />;
      case 'resume':
        return <ResumeBuilderPage />;
      case 'mockinterview':
        return <MockInterviewPage />;
      case 'opportunity':
        return <OpportunityForgePage />;
      case 'internships':
        return <InternshipFinderPage />;
      case 'hackathons':
        return <HackathonFinderPage />;
      case 'opensource':
        return <OpenSourceNavigatorPage />;
      case 'mentor-connect':
        return <MentorConnectPage />;
      case 'recruiter':
        return <RecruiterDashboard />;
      case 'recruiter-interviews':
        return <RecruiterInterviewPipeline />;
      case 'recruiter-analytics':
        return <RecruiterAnalytics />;
      case 'college':
        return <CollegeDashboard />;
      case 'mentor':
        return <MentorPortal />;
      case 'admin':
        return <AdminPanel />;
      default:
        return authRole === 'RECRUITER'
          ? <RecruiterDashboard />
          : authRole === 'COLLEGE'
          ? <CollegeDashboard />
          : authRole === 'MENTOR'
          ? <MentorPortal />
          : authRole === 'ADMIN'
          ? <AdminPanel />
          : <StudentDashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-[#f0f7ff] text-[#0c1e3d] flex flex-col font-sans antialiased">
      <Navbar />
      <div className="flex-1 flex max-w-[1800px] w-full mx-auto px-4 sm:px-6 lg:px-8 pt-6 gap-6 items-start">
        <Sidebar />
        <main className="flex-1 min-w-0 transition-all duration-300">
          {renderMainView()}
        </main>
      </div>
      <BottomNav />
    </div>
  );
};

export function App() {
  return (
    <AuthProvider>
      <React.Suspense fallback={<PageLoading />}>
        <AppContent />
      </React.Suspense>
    </AuthProvider>
  );
}

export default App;
