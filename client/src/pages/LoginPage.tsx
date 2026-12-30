import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../services/api';
import { UserRole } from '../types';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  CheckCircle2, 
  ArrowRight,
  User as UserIcon,
  X,
  KeyRound,
  MailCheck,
  AlertCircle
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const { login, signup } = useAuth();

  const [isSignUp, setIsSignUp] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState<UserRole>('STUDENT');
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Forgot Password Modal State
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [isResetSending, setIsResetSending] = useState(false);
  const [isResetSent, setIsResetSent] = useState(false);

  // Password strength calculation for signup
  const getPasswordStrength = (pass: string) => {
    if (pass.length === 0) return { score: 0, label: '', color: 'bg-slate-700' };
    if (pass.length < 6) return { score: 1, label: 'Weak', color: 'bg-rose-500' };
    if (pass.length < 10) return { score: 2, label: 'Medium', color: 'bg-amber-500' };
    return { score: 3, label: 'Strong', color: 'bg-emerald-500' };
  };

  const strength = getPasswordStrength(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    try {
      if (isSignUp) {
        await signup(fullName.trim(), email.trim(), password, 'STUDENT');
      } else {
        await login(email.trim(), password, selectedRole);
      }
      setIsSuccess(true);
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please check your details.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setIsResetSending(false);
    setIsResetSent(true);
  };

  // Real OAuth Redirect Handler for Google & GitHub
  const handleOAuthLogin = (provider: 'google' | 'github') => {
    setIsLoading(true);
    window.location.href = `${API_BASE}/auth/${provider}`;
  };

  return (
    <div className="relative min-h-screen bg-[#f0f7ff] flex items-center justify-center p-4 sm:p-6 lg:p-8 font-sans overflow-hidden">
      
      {/* Main Split Glassmorphism Card */}
      <div className="relative z-10 w-full max-w-5xl bg-white backdrop-blur-2xl rounded-3xl border border-blue-100 shadow-[0_30px_90px_rgba(37,99,235,0.08)] overflow-hidden grid grid-cols-1 lg:grid-cols-2 min-h-[640px]">
        
        {/* LEFT PANEL — Sign-in / Sign-up Form */}
        <div className="p-8 lg:p-12 flex flex-col justify-center bg-white border-b lg:border-b-0 lg:border-r border-blue-100">
          
          {/* Top Toggle between Sign In & Create Account */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#0c1e3d] tracking-tight">
                {isSignUp ? 'Create an Account' : 'Sign In'}
              </h2>
              <p className="text-xs text-[#3b5998] mt-1">{isSignUp ? 'Create a student account with email and password' : 'Select user role and enter credentials'}</p>
            </div>

            <div className="flex items-center bg-blue-50/80 p-1 rounded-2xl border border-blue-100">
              <button
                type="button"
                onClick={() => { setIsSignUp(false); setErrorMessage(null); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  !isSignUp ? 'bg-[#0c1e3d] text-white shadow-xs' : 'text-[#3b5998] hover:text-[#0c1e3d]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setIsSignUp(true); setErrorMessage(null); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  isSignUp ? 'bg-[#0c1e3d] text-white shadow-xs' : 'text-[#3b5998] hover:text-[#0c1e3d]'
                }`}
              >
                Sign Up
              </button>
            </div>
          </div>

          {/* User Role Pills */}
          {!isSignUp && <div className="mb-6">
            <label className="block text-[11px] font-bold text-[#0c1e3d] uppercase tracking-wider mb-2">
              Operating Role
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
              {(['STUDENT', 'RECRUITER', 'COLLEGE', 'MENTOR', 'ADMIN'] as UserRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => { setSelectedRole(r); setErrorMessage(null); }}
                  className={`py-2 px-1.5 rounded-xl text-[11px] font-bold transition-all border cursor-pointer ${
                    selectedRole === r
                      ? 'bg-blue-50 text-blue-700 border-blue-300 shadow-xs'
                      : 'bg-white text-[#3b5998] border-blue-100 hover:bg-blue-50/50 hover:text-[#0c1e3d]'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
            {selectedRole !== 'STUDENT' && (
              <p className="mt-2 text-[11px] text-[#3b5998]">
                Sign in with your provisioned {selectedRole.toLowerCase()} account credentials. Public Create Account registers Student accounts.
                {import.meta.env.DEV && (selectedRole === 'MENTOR' || selectedRole === 'RECRUITER')
                  ? ' Demo accounts available — see docs/demo/FACULTY_DEMO_LOGINS.md.'
                  : ''}
              </p>
            )}
          </div>}

          {/* Error Message Alert */}
          {errorMessage && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Login / Sign Up Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Full Name Field (Sign Up mode) */}
            {isSignUp && (
              <div>
                <label className="block text-xs font-medium text-[#0c1e3d] mb-1.5">Full Name</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-blue-50/30 border border-blue-100 rounded-2xl text-sm text-[#0c1e3d] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-apple"
                    placeholder="Alex Morgan"
                  />
                </div>
              </div>
            )}

            {/* Email Field */}
            <div>
              <label className="block text-xs font-medium text-[#0c1e3d] mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-blue-50/30 border border-blue-100 rounded-2xl text-sm text-[#0c1e3d] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-apple"
                  placeholder={
                    !isSignUp && selectedRole === 'MENTOR'
                      ? 'mentor@organization.org'
                      : !isSignUp && selectedRole === 'RECRUITER'
                      ? 'recruiter@company.com'
                      : !isSignUp && selectedRole === 'COLLEGE'
                      ? 'placement@university.edu'
                      : !isSignUp && selectedRole === 'ADMIN'
                      ? 'admin@skillbridge.ai'
                      : 'student@university.edu'
                  }
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label className="block text-xs font-medium text-[#0c1e3d] mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={isSignUp ? 8 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 bg-blue-50/30 border border-blue-100 rounded-2xl text-sm text-[#0c1e3d] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-apple"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3.5 text-slate-400 hover:text-[#0c1e3d]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password Strength Bar (Sign Up Mode) */}
              {isSignUp && password.length > 0 && (
                <div className="mt-2 space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-[#3b5998] font-semibold">
                    <span>Password Strength:</span>
                    <span className="text-blue-700 font-bold">{strength.label}</span>
                  </div>
                  <div className="w-full bg-blue-100 h-1.5 rounded-full overflow-hidden flex gap-1">
                    <div className={`h-full flex-1 rounded-full ${strength.score >= 1 ? strength.color : 'bg-blue-200'}`} />
                    <div className={`h-full flex-1 rounded-full ${strength.score >= 2 ? strength.color : 'bg-blue-200'}`} />
                    <div className={`h-full flex-1 rounded-full ${strength.score >= 3 ? strength.color : 'bg-blue-200'}`} />
                  </div>
                </div>
              )}
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 text-[#3b5998] cursor-pointer font-medium">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-blue-200 text-blue-600 focus:ring-blue-500"
                />
                Remember Me
              </label>

              {!isSignUp && (
                <button
                  type="button"
                  onClick={() => {
                    setResetEmail(email);
                    setIsResetSent(false);
                    setShowForgotPassword(true);
                  }}
                  className="text-blue-600 hover:underline font-semibold cursor-pointer"
                >
                  Forgot Password?
                </button>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || isSuccess}
              className="w-full py-3.5 bg-[#0c1e3d] hover:bg-blue-900 disabled:opacity-50 text-white rounded-2xl font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-apple cursor-pointer mt-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : isSuccess ? (
                <span className="flex items-center gap-2 text-blue-200">
                  <CheckCircle2 className="w-5 h-5" /> Authenticated!
                </span>
              ) : (
                <>
                  <span>{isSignUp ? 'Create SkillBridge Account' : 'Sign In to SkillBridge'}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

          </form>

          {/* REAL OAUTH SIGN-IN BUTTONS */}
          <div className="mt-6">
            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-blue-100" />
              <span className="flex-shrink mx-3 text-[#3b5998] text-xs font-semibold">Or continue with</span>
              <div className="flex-grow border-t border-blue-100" />
            </div>

            <div className="grid grid-cols-2 gap-3 mt-3">
              <button
                type="button"
                onClick={() => handleOAuthLogin('google')}
                className="flex items-center justify-center gap-2 py-2.5 px-4 bg-white hover:bg-blue-50/50 border border-blue-200 rounded-2xl text-xs font-semibold text-[#0c1e3d] transition-apple cursor-pointer shadow-2xs hover:border-blue-400"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                Google
              </button>
              <button
                type="button"
                onClick={() => handleOAuthLogin('github')}
                className="flex items-center justify-center gap-2 py-2.5 px-4 bg-white hover:bg-blue-50/50 border border-blue-200 rounded-2xl text-xs font-semibold text-[#0c1e3d] transition-apple cursor-pointer shadow-2xs hover:border-slate-400"
              >
                <svg className="w-4 h-4 fill-[#24292e]" viewBox="0 0 24 24">
                  <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
                </svg>
                GitHub
              </button>
            </div>
          </div>

          {/* Bottom Toggle Text */}
          <div className="mt-6 text-center text-xs text-[#3b5998]">
            {isSignUp ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button
              type="button"
              onClick={() => { setIsSignUp(!isSignUp); setErrorMessage(null); }}
              className="font-bold text-blue-600 hover:underline cursor-pointer"
            >
              {isSignUp ? 'Sign In' : 'Create Account'}
            </button>
          </div>

        </div>

        {/* RIGHT PANEL — Illustration Panel */}
        <div className="relative overflow-hidden bg-[#f4f9ff] min-h-[500px] flex items-center justify-center p-2">
          <img
            src="/blue_fox.png"
            alt="SkillBridge Learn Plan Grow Desk Illustration"
            className="w-full h-full object-contain object-center max-h-[600px] rounded-2xl"
          />
        </div>

      </div>

      {/* FORGOT PASSWORD MODAL */}
      <AnimatePresence>
        {showForgotPassword && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border border-blue-100 relative"
            >
              <button
                type="button"
                onClick={() => setShowForgotPassword(false)}
                className="absolute top-5 right-5 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center mb-4">
                <KeyRound className="w-6 h-6 text-blue-600" />
              </div>

              <h3 className="font-display text-xl font-bold text-[#0c1e3d]">Reset Your Password</h3>
              <p className="text-xs text-[#3b5998] mt-1 mb-6">
                Enter your SkillBridge account email address and we'll send you a password reset link.
              </p>

              {isResetSent ? (
                <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-center space-y-2">
                  <MailCheck className="w-8 h-8 text-amber-600 mx-auto" />
                  <p className="text-xs font-bold text-amber-900">Self-Service Reset Unavailable</p>
                  <p className="text-[11px] text-amber-800 leading-relaxed">
                    Automated password-reset email delivery is not configured on this server for <span className="font-semibold">{resetEmail}</span>. Please contact your institution administrator to reset credentials, or create a new Student account if registering for the first time.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowForgotPassword(false)}
                    className="mt-3 w-full py-2.5 rounded-xl bg-amber-700 text-white font-bold text-xs hover:bg-amber-800 transition-colors"
                  >
                    Return to Sign In
                  </button>
                </div>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[#0c1e3d] mb-1.5">Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        type="email"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        className="w-full pl-10 pr-4 py-3 bg-blue-50/30 border border-blue-100 rounded-2xl text-sm text-[#0c1e3d] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        placeholder="student@university.edu"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isResetSending}
                    className="w-full py-3 bg-[#0c1e3d] hover:bg-blue-900 text-white rounded-2xl font-bold text-xs shadow-md flex items-center justify-center gap-2"
                  >
                    {isResetSending ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      'Send Reset Instructions'
                    )}
                  </button>
                </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};
