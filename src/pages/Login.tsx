/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Mail,
  Lock,
  User,
  ArrowRight,
  ArrowUpRight,
  Eye,
  EyeOff,
  Check,
  Loader2,
  ArrowLeft,
  AlertCircle,
  X,
} from 'lucide-react';
import { api } from '@/services/api';
import { supabase } from '@/lib/supabase';

interface Toast {
  id: string;
  type: 'success' | 'error';
  message: string;
}

export default function Login() {
  const navigate = useNavigate();

  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleConnecting, setIsGoogleConnecting] = useState(false);
  const [googleExternalUrl, setGoogleExternalUrl] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  useEffect(() => {
    const savedEmail = localStorage.getItem('remembered_email');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }

    // Surface any OAuth error returned in query/hash parameters
    const searchParams = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const oauthErr =
      searchParams.get('error_description') ||
      hashParams.get('error_description') ||
      searchParams.get('error') ||
      hashParams.get('error');
    if (oauthErr) {
      showToast(oauthErr.replace(/\+/g, ' '), 'error');
    }
  }, []);

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!email) {
      newErrors.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Please provide a valid email';
    }

    if (mode !== 'forgot') {
      if (!password) {
        newErrors.password = 'Password is required';
      } else if (mode === 'signup' && password.length < 8) {
        newErrors.password = 'Password must be at least 8 characters';
      }
    }

    if (mode === 'signup' && !name.trim()) {
      newErrors.name = 'Full name is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getReturnTarget = () => {
    const target = new URLSearchParams(window.location.search).get('returnTo');
    return target?.startsWith('/') && !target.startsWith('//') ? target : '/';
  };

  const switchMode = (nextMode: 'signin' | 'signup' | 'forgot') => {
    setErrors({});
    setGoogleExternalUrl(null);
    setMode(nextMode);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || isGoogleConnecting) return;

    if (!validateForm()) {
      showToast('Please review the highlighted fields.', 'error');
      return;
    }

    setIsLoading(true);
    try {
      if (mode === 'signin') {
        await api.login(email, password);
        if (rememberMe) {
          localStorage.setItem('remembered_email', email);
        } else {
          localStorage.removeItem('remembered_email');
        }
        showToast('Welcome back to 7even Homes.', 'success');
        setTimeout(() => navigate(getReturnTarget()), 700);
      } else if (mode === 'signup') {
        await api.register(email, password, name.trim());
        showToast('Your account is ready.', 'success');
        const explicitReturn = new URLSearchParams(window.location.search).get('returnTo');
        setTimeout(
          () => navigate(explicitReturn ? getReturnTarget() : '/onboarding'),
          700
        );
      } else if (mode === 'forgot') {
        showToast('Password reset links are currently issued via Support.', 'error');
        setMode('signin');
      }
    } catch (error: any) {
      console.error(error);
      let errMsg = 'Authentication failed. Please try again.';
      if (error.message?.includes('Invalid') || error.message?.includes('invalid')) {
        errMsg = 'Invalid email address or password.';
      } else if (error.message?.includes('already exists') || error.message?.includes('already')) {
        errMsg = 'An account with this email already exists.';
      } else if (error.message?.includes('Google Sign-In')) {
        errMsg = 'This account uses Google Sign-In. Please continue with Google below.';
      }
      showToast(errMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isLoading || isGoogleConnecting) return;
    setIsGoogleConnecting(true);
    setGoogleExternalUrl(null);
    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/login`,
          skipBrowserRedirect: true,
        },
      });
      if (error || !data?.url) {
        throw error || new Error('Google sign-in URL could not be generated.');
      }

      const inIframe = (() => {
        try {
          return window.self !== window.top;
        } catch {
          return true;
        }
      })();

      if (!inIframe) {
        window.location.assign(data.url);
        return;
      }

      // Google blocks rendering accounts.google.com inside embedded iframes (403).
      // Provide a direct top-window/new-tab handoff link so the flow never hits an in-frame 403.
      setGoogleExternalUrl(data.url);
      setIsGoogleConnecting(false);
    } catch (error: any) {
      console.error(error);
      showToast(error?.message || 'Google sign-in is unavailable right now.', 'error');
      setIsGoogleConnecting(false);
    }
  };

  // Finalize Google OAuth: exchange verified Supabase session for application JWT
  useEffect(() => {
    let active = true;
    let handled = false;

    const finalize = async (session: any) => {
      const accessToken = session?.access_token;
      if (!accessToken || handled) return;
      handled = true;
      if (active) setIsGoogleConnecting(true);
      try {
        const authData = await api.googleAuth(accessToken);
        if (active) {
          showToast('Signed in with Google.', 'success');
          const explicitReturn = new URLSearchParams(window.location.search).get('returnTo');
          const u = authData?.user;
          const needsOnboarding =
            !explicitReturn &&
            u &&
            u.role === 'user' &&
            !u.phone &&
            !u.id_type &&
            !localStorage.getItem(`7even_onboarding_done_${u.id}`);
          setTimeout(
            () => navigate(needsOnboarding ? '/onboarding' : getReturnTarget()),
            500
          );
        }
      } catch (e) {
        handled = false;
        console.error('Google session finalize failed:', e);
        if (active) {
          showToast('Could not complete Google sign-in. Please try again.', 'error');
          setIsGoogleConnecting(false);
        }
      }
    };

    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) finalize(data.session);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) finalize(session);
    });

    return () => {
      active = false;
      try {
        data.subscription?.unsubscribe();
      } catch {
        /* ignore cleanup errors */
      }
    };
  }, []);

  const formMotion = {
    hidden: { opacity: 0, y: 8 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] as const } },
    exit: { opacity: 0, y: -6, transition: { duration: 0.14 } },
  };

  const renderGoogleButton = () => (
    <div className="space-y-3">
      <button
        onClick={handleGoogleLogin}
        disabled={isLoading || isGoogleConnecting}
        type="button"
        className="w-full min-h-[48px] px-5 py-2.5 rounded-full border border-neutral-300 bg-white hover:bg-neutral-50 hover:border-[#7B1E32]/50 active:scale-[0.99] text-[#0A0A0A] font-semibold text-sm flex items-center justify-center gap-3 transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed shadow-xs"
      >
        {isGoogleConnecting ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin text-[#7B1E32]" />
            <span>Connecting with Google...</span>
          </>
        ) : (
          <>
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M21.35,11.1H12v2.7h5.38C17,15.17,15.13,16.5,12,16.5c-3.03,0-5.6-2.08-6.51-4.88a6.5,6.5,0,0,1,0-3.24C6.4,5.58,9,3.5,12,3.5c1.64,0,3.13.57,4.3,1.69l2-2A9.91,9.91,0,0,0,12,1C6.48,1,2,5.48,2,11s4.48,10,10,10c5.73,0,10.2-4.13,10.2-10A9,9,0,0,0,21.35,11.1Z" fill="#ea4335" />
              <path d="M12,21a9.91,9.91,0,0,0,6.3,-2.19l-3-2.31c-.9.6-2.05.99-3.3.99-3.03,0-5.6-2.08-6.51-4.88l-3.07,2.3A10,10,0,0,0,12,21Z" fill="#34a853" />
              <path d="M5.49,12.62a6.5,6.5,0,0,1,0-3.24l-3.07-2.3a10.09,10.09,0,0,0,0,7.84Z" fill="#fbbc05" />
              <path d="M12,3.5c1.64,0,3.13.57,4.3,1.69l2-2A9.91,9.91,0,0,0,12,1,10,10,0,0,0,2.42,7.08l3.07,2.3C6.4,6.58,9,3.5,12,3.5Z" fill="#ea4335" />
              <path d="M12,11.1v2.7h5.38a5.52,5.52,0,0,1-2.28,3.64l3,2.31c1.76-1.63,2.78-4,2.78-6.65a9,9,0,0,0-.25-1.9H12Z" fill="#4285f4" />
            </svg>
            <span>Continue with Google</span>
          </>
        )}
      </button>

      {googleExternalUrl && (
        <div className="p-3.5 rounded-2xl bg-amber-50/90 border border-amber-200 text-xs text-neutral-800 space-y-2.5 text-center">
          <p className="leading-relaxed">
            Google sign-in opens in a new browser tab when viewing inside an embedded preview.
          </p>
          <a
            href={googleExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 w-full min-h-[40px] px-4 py-2 rounded-full bg-[#7B1E32] hover:bg-[#61010C] text-white font-semibold transition-colors"
          >
            <span>Open Google Sign-In</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-[100dvh] relative bg-[#FDFDFC] flex flex-col items-center justify-center sm:py-8 sm:px-4 font-sans text-[#0A0A0A] overflow-x-clip">
      {/* Subtle Afrocentric line-art backdrop across desktop surround */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none fixed inset-0 bg-[url('/assets/aistudio/image_f4639714.png')] bg-repeat bg-[length:340px_auto] sm:bg-[length:440px_auto] opacity-[0.22] mix-blend-multiply"
      />

      {/* Toast Notifications */}
      <div className="fixed top-4 inset-x-4 sm:inset-x-auto sm:top-6 sm:right-6 z-[100] flex flex-col gap-3 pointer-events-none sm:max-w-sm sm:w-full">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.15 } }}
              className="pointer-events-auto w-full"
            >
              <div
                className={`p-4 rounded-xl shadow-xl border flex items-start gap-3 ${
                  toast.type === 'success'
                    ? 'bg-[#0A0A0A] border-neutral-800 text-white'
                    : 'bg-white border-red-200 text-red-950'
                }`}
              >
                {toast.type === 'success' ? (
                  <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                )}
                <p className="flex-1 text-xs font-medium leading-relaxed">{toast.message}</p>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => removeToast(toast.id)}
                  className="text-neutral-400 hover:text-neutral-200 transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Main Centered Afrocentric Art Panel */}
      <div className="relative z-10 w-full max-w-[540px] flex flex-col">
        {/* Compact navigation bar above the artwork */}
        <div className="flex items-center justify-between px-4 sm:px-1 py-2.5">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-full bg-white/90 border border-neutral-200 hover:border-[#7B1E32]/40 text-xs font-semibold text-[#0A0A0A] transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#7B1E32]" />
            <span>Back to Home</span>
          </Link>
          <Link
            to="/"
            className="font-heading text-xl font-extrabold tracking-tight text-[#7B1E32] hover:text-[#61010C] transition-colors whitespace-nowrap shrink-0"
          >
            7even
          </Link>
        </div>

        <main className="w-full bg-white sm:rounded-3xl sm:border sm:border-neutral-200/90 sm:shadow-xl overflow-hidden flex flex-col">
          {/* Top African Dancers & Geometric Header Artwork */}
          <div className="relative w-full aspect-[941/510] bg-white overflow-hidden select-none">
            <img
              src="/assets/aistudio/Afrocentric_Tribal_Login_Screen_360e21f3.png"
              alt="Afrocentric dancers and geometric tribal artwork"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-white to-transparent"
            />
          </div>

          {/* Center Interactive Auth Form */}
          <div className="relative px-6 sm:px-12 pt-2 pb-8 sm:pb-10 bg-white">
            <AnimatePresence mode="wait">
              {mode === 'signin' && (
                <motion.div
                  key="signin-form"
                  variants={formMotion}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <div className="text-center mb-6">
                    <h1 className="font-heading text-2xl font-bold text-[#0A0A0A] tracking-tight">
                      Welcome back
                    </h1>
                    <p className="text-sm text-neutral-500 mt-1">
                      Sign in to your 7even Homes account
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="login-email" className="sr-only">
                        Email address
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#7B1E32]">
                          <Mail className="w-4 h-4" />
                        </span>
                        <input
                          id="login-email"
                          type="email"
                          autoComplete="email"
                          placeholder="Email address"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                          }}
                          className={`w-full h-12 rounded-full border-[1.5px] bg-white pl-11 pr-5 text-base sm:text-sm text-[#0A0A0A] placeholder:text-neutral-400 outline-none transition-all focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15 ${
                            errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15' : 'border-[#7B1E32]/75'
                          }`}
                        />
                      </div>
                      {errors.email && (
                        <p className="mt-1.5 pl-4 text-xs text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="login-password" className="sr-only">
                        Password
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#7B1E32]">
                          <Lock className="w-4 h-4" />
                        </span>
                        <input
                          id="login-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder="Password"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                          }}
                          className={`w-full h-12 rounded-full border-[1.5px] bg-white pl-11 pr-12 text-base sm:text-sm text-[#0A0A0A] placeholder:text-neutral-400 outline-none transition-all focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15 ${
                            errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15' : 'border-[#7B1E32]/75'
                          }`}
                        />
                        <button
                          type="button"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 flex items-center justify-center w-12 text-[#7B1E32] hover:text-[#61010C] transition-colors cursor-pointer"
                        >
                          {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </button>
                      </div>
                      {errors.password && (
                        <p className="mt-1.5 pl-4 text-xs text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          {errors.password}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between px-1">
                      <label className="inline-flex items-center gap-2.5 cursor-pointer select-none min-h-[36px]">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="sr-only peer"
                        />
                        <span
                          aria-hidden="true"
                          className={`w-[18px] h-[18px] rounded-[4px] border-[1.5px] flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#7B1E32]/30 ${
                            rememberMe
                              ? 'bg-[#7B1E32] border-[#7B1E32] text-white'
                              : 'bg-white border-[#7B1E32]/70 text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                        <span className="text-xs font-medium text-neutral-600">Remember me</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => switchMode('forgot')}
                        className="text-xs font-semibold text-[#7B1E32] hover:text-[#61010C] transition-colors cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading || isGoogleConnecting}
                      className="w-full min-h-[48px] px-6 py-3 rounded-full bg-gradient-to-r from-[#6B0F1A] via-[#7B1E32] to-[#5E0B18] hover:from-[#7B1E32] hover:to-[#61010C] text-white font-heading font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#7B1E32]/25 active:scale-[0.99] transition-all disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Signing in...</span>
                        </>
                      ) : (
                        <>
                          <span>Sign In</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>

                  <div className="relative flex items-center my-5">
                    <div className="flex-grow border-t border-neutral-200" />
                    <span className="px-3 text-xs text-neutral-500">or</span>
                    <div className="flex-grow border-t border-neutral-200" />
                  </div>

                  {renderGoogleButton()}

                  <p className="mt-6 text-center text-sm text-neutral-600">
                    Don&apos;t have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signup')}
                      className="font-semibold text-[#7B1E32] hover:text-[#61010C] transition-colors cursor-pointer"
                    >
                      Sign Up
                    </button>
                  </p>
                </motion.div>
              )}

              {mode === 'signup' && (
                <motion.div
                  key="signup-form"
                  variants={formMotion}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <div className="text-center mb-6">
                    <h1 className="font-heading text-2xl font-bold text-[#0A0A0A] tracking-tight">
                      Create account
                    </h1>
                    <p className="text-sm text-neutral-500 mt-1">
                      Join 7even Homes for daily Port Harcourt stays
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="signup-name" className="sr-only">
                        Full name
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#7B1E32]">
                          <User className="w-4 h-4" />
                        </span>
                        <input
                          id="signup-name"
                          type="text"
                          autoComplete="name"
                          placeholder="Full name"
                          value={name}
                          onChange={(e) => {
                            setName(e.target.value);
                            if (errors.name) setErrors((prev) => ({ ...prev, name: '' }));
                          }}
                          className={`w-full h-12 rounded-full border-[1.5px] bg-white pl-11 pr-5 text-base sm:text-sm text-[#0A0A0A] placeholder:text-neutral-400 outline-none transition-all focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15 ${
                            errors.name ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15' : 'border-[#7B1E32]/75'
                          }`}
                        />
                      </div>
                      {errors.name && (
                        <p className="mt-1.5 pl-4 text-xs text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="signup-email" className="sr-only">
                        Email address
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#7B1E32]">
                          <Mail className="w-4 h-4" />
                        </span>
                        <input
                          id="signup-email"
                          type="email"
                          autoComplete="email"
                          placeholder="Email address"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                          }}
                          className={`w-full h-12 rounded-full border-[1.5px] bg-white pl-11 pr-5 text-base sm:text-sm text-[#0A0A0A] placeholder:text-neutral-400 outline-none transition-all focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15 ${
                            errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15' : 'border-[#7B1E32]/75'
                          }`}
                        />
                      </div>
                      {errors.email && (
                        <p className="mt-1.5 pl-4 text-xs text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="signup-password" className="sr-only">
                        Password
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#7B1E32]">
                          <Lock className="w-4 h-4" />
                        </span>
                        <input
                          id="signup-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="new-password"
                          placeholder="Password (min. 8 characters)"
                          value={password}
                          onChange={(e) => {
                            setPassword(e.target.value);
                            if (errors.password) setErrors((prev) => ({ ...prev, password: '' }));
                          }}
                          className={`w-full h-12 rounded-full border-[1.5px] bg-white pl-11 pr-12 text-base sm:text-sm text-[#0A0A0A] placeholder:text-neutral-400 outline-none transition-all focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15 ${
                            errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15' : 'border-[#7B1E32]/75'
                          }`}
                        />
                        <button
                          type="button"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 flex items-center justify-center w-12 text-[#7B1E32] hover:text-[#61010C] transition-colors cursor-pointer"
                        >
                          {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                        </button>
                      </div>
                      {errors.password && (
                        <p className="mt-1.5 pl-4 text-xs text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          {errors.password}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading || isGoogleConnecting}
                      className="w-full min-h-[48px] px-6 py-3 rounded-full bg-gradient-to-r from-[#6B0F1A] via-[#7B1E32] to-[#5E0B18] hover:from-[#7B1E32] hover:to-[#61010C] text-white font-heading font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#7B1E32]/25 active:scale-[0.99] transition-all disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Creating account...</span>
                        </>
                      ) : (
                        <>
                          <span>Create Account</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>

                  <div className="relative flex items-center my-5">
                    <div className="flex-grow border-t border-neutral-200" />
                    <span className="px-3 text-xs text-neutral-500">or</span>
                    <div className="flex-grow border-t border-neutral-200" />
                  </div>

                  {renderGoogleButton()}

                  <p className="mt-6 text-center text-sm text-neutral-600">
                    Already have an account?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className="font-semibold text-[#7B1E32] hover:text-[#61010C] transition-colors cursor-pointer"
                    >
                      Sign In
                    </button>
                  </p>
                </motion.div>
              )}

              {mode === 'forgot' && (
                <motion.div
                  key="forgot-form"
                  variants={formMotion}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                >
                  <div className="text-center mb-6">
                    <h1 className="font-heading text-2xl font-bold text-[#0A0A0A] tracking-tight">
                      Reset password
                    </h1>
                    <p className="text-sm text-neutral-500 mt-1">
                      Enter your email address and we will help recover your account
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label htmlFor="forgot-email" className="sr-only">
                        Email address
                      </label>
                      <div className="relative">
                        <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#7B1E32]">
                          <Mail className="w-4 h-4" />
                        </span>
                        <input
                          id="forgot-email"
                          type="email"
                          autoComplete="email"
                          placeholder="Email address"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
                          }}
                          className={`w-full h-12 rounded-full border-[1.5px] bg-white pl-11 pr-5 text-base sm:text-sm text-[#0A0A0A] placeholder:text-neutral-400 outline-none transition-all focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15 ${
                            errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/15' : 'border-[#7B1E32]/75'
                          }`}
                        />
                      </div>
                      {errors.email && (
                        <p className="mt-1.5 pl-4 text-xs text-red-600 flex items-center gap-1">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full min-h-[48px] px-6 py-3 rounded-full bg-gradient-to-r from-[#6B0F1A] via-[#7B1E32] to-[#5E0B18] hover:from-[#7B1E32] hover:to-[#61010C] text-white font-heading font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#7B1E32]/25 active:scale-[0.99] transition-all disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <span>Request Recovery</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>

                  <p className="mt-6 text-center text-sm text-neutral-600">
                    Remembered your password?{' '}
                    <button
                      type="button"
                      onClick={() => switchMode('signin')}
                      className="font-semibold text-[#7B1E32] hover:text-[#61010C] transition-colors cursor-pointer"
                    >
                      Back to Sign In
                    </button>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
