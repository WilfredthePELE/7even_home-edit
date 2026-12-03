import type { Variants } from 'motion/react';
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
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const savedEmail = localStorage.getItem('remembered_email');
    if (savedEmail) {
      setEmail(savedEmail);
      setRememberMe(true);
    }
  }, []);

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
      } else if (mode==='signup' && password.length < 8) {
        newErrors.password = 'Password must be at least 8 characters';
      }
    }
    
    if (mode === 'signup' && !name) {
      newErrors.name = 'Full name is required';
    }
    
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    
    if (!validateForm()) {
      showToast('Please correct form errors.', 'error');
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
        
        showToast('Successfully signed in!', 'success');
        setTimeout(() => {const target=new URLSearchParams(window.location.search).get('returnTo');navigate(target?.startsWith('/')&&!target.startsWith('//')?target:'/');},1200);
        
      } else if (mode === 'signup') {
        await api.register(email, password, name);
        showToast('Account created successfully!', 'success');
        setTimeout(() => navigate('/'), 1200);
        
      } else if (mode === 'forgot') {
        showToast('Password reset is not yet available. Please contact support.', 'error');
        setMode('signin');
      }
    } catch (error: any) {
      console.error(error);
      let errMsg = 'Authentication failed. Please try again.';
      
      if (error.message?.includes('Invalid') || error.message?.includes('invalid')) {
        errMsg = 'Invalid email address or password.';
      } else if (error.message?.includes('already exists') || error.message?.includes('already')) {
        errMsg = 'An account with this email already exists.';
      }
      
      showToast(errMsg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/login` },
      });
      if (error) throw error;
      showToast('Redirecting to Google...', 'success');
    } catch (error: any) {
      console.error(error);
      showToast(error?.message || 'Google login failed. Check that the Google provider is enabled in Supabase.', 'error');
      setIsLoading(false);
    }
  };

  // Finalize Google OAuth: after redirect back, exchange Supabase session for our JWT
  useEffect(() => {
    let active = true;

    const finalize = async (sbUser: any) => {
      try {
        const identity = (sbUser.identities || []).find((i: any) => i.provider === 'google');
        const googleId = identity?.id || sbUser.id;
        const fullName = sbUser.user_metadata?.full_name || sbUser.user_metadata?.name || '';
        const avatar = sbUser.user_metadata?.avatar_url || sbUser.user_metadata?.picture || '';
        const data = await api.googleAuth((await supabase.auth.getSession()).data.session?.access_token || '');
        if (active) {
          showToast('Signed in with Google!', 'success');
          setTimeout(() => navigate('/'), 800);
        }
      } catch (e) {
        console.error('Google session finalize failed:', e);
        if (active) setIsLoading(false);
      }
    };

    // Check for an existing session (returned via URL hash after redirect)
    supabase.auth.getSession().then(({ data }) => {
      if (data.session?.user) finalize(data.session.user);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) finalize(session.user);
    });
    return () => {
      active = false;
      try { data.subscription?.unsubscribe(); } catch {}
    };
  }, []);

  const containerVariants: Variants = {
    hidden: { opacity: 0, y: 10 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease: 'easeOut' } },
    exit: { opacity: 0, y: -10, transition: { duration: 0.18 } },
  };

  return (
    <div className="min-h-[100dvh] bg-white flex flex-col md:grid md:grid-cols-12 relative overflow-x-clip font-sans text-neutral-900">
      {/* Toast Notifications */}
      <div className="fixed top-4 inset-x-4 sm:inset-x-auto sm:top-6 sm:right-6 z-[100] flex flex-col gap-3 pointer-events-none sm:max-w-sm sm:w-full">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              className="pointer-events-auto w-full"
            >
              <div
                className={`p-4 rounded-xl shadow-2xl ${
                  toast.type === 'success'
                    ? 'bg-neutral-900 border border-neutral-800 text-white'
                    : 'bg-red-50 border border-red-200 text-red-900'
                } flex items-start gap-3 relative overflow-hidden`}
              >
                {toast.type === 'success' ? (
                  <Check className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="text-xs font-bold font-heading tracking-wider uppercase mb-1">
                    {toast.type === 'success' ? 'Notification' : 'Error Alert'}
                  </p>
                  <p className="text-xs font-medium leading-relaxed opacity-95">
                    {toast.message}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => removeToast(toast.id)}
                  className="text-neutral-400 hover:text-neutral-100 transition-colors shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
                <div
                  className={`absolute bottom-0 left-0 h-1 bg-gradient-to-r ${
                    toast.type === 'success' ? 'from-[#8E0224] to-[#204B30]' : 'from-red-500 to-rose-400'
                  } w-full`}
                />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Mobile Top Discreet Back Link (top-right white margin so top-left motif & dancers stay unobstructed) */}
      <Link
        to="/"
        className="md:hidden fixed top-3 right-3 z-30 inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full bg-white/92 backdrop-blur-sm border border-[#8A1120]/20 text-[11px] font-bold tracking-wide text-[#7D121F] shadow-sm active:scale-95 transition-all"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Home
      </Link>

      {/* Mobile Top Afrocentric Artwork Slice (stops cleanly at y=495 before baked-in dummy UI) */}
      <div
        aria-hidden="true"
        className="md:hidden relative w-full shrink-0 overflow-hidden select-none pointer-events-none aspect-[941/495]"
      >
        <img
          src="/assets/aistudio/Afrocentric_Tribal_Login_Screen_360e21f3.png"
          referrerPolicy="no-referrer"
          alt=""
          className="w-full h-full object-cover object-top"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-white to-transparent" />
      </div>

      {/* Desktop / Tablet Left Gallery Artwork Panel */}
      <aside className="hidden md:flex md:col-span-6 xl:col-span-5 bg-white relative flex-col overflow-hidden border-r border-[#F3E4E7] select-none">
        {/* Top Dancers & Corner Tribal Ribbon */}
        <div aria-hidden="true" className="relative w-full shrink-0 overflow-hidden pointer-events-none aspect-[941/495] max-h-[42vh]">
          <img
            src="/assets/aistudio/Afrocentric_Tribal_Login_Screen_360e21f3.png"
            referrerPolicy="no-referrer"
            alt=""
            className="w-full h-full object-cover object-top"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-8 bg-gradient-to-t from-white to-transparent" />
        </div>

        {/* Center Editorial Brand Anchor */}
        <div className="flex-1 flex flex-col justify-center relative z-10 px-8 lg:px-12 pb-12 text-center max-w-md mx-auto">
          <Link to="/" className="inline-block group mb-2">
            <span className="font-heading text-2xl lg:text-3xl font-extrabold tracking-tight text-[#8A1120] leading-none">
              7even<span className="text-[#204B30] font-bold"> Homes</span>
            </span>
          </Link>
          <p className="text-sm lg:text-base text-[#5E474B] font-medium leading-relaxed">
            Your next stay starts here.
          </p>
        </div>
      </aside>

      {/* Main Form Column (shared single-instance DOM for mobile & desktop) */}
      <main className="flex-1 flex flex-col justify-start md:justify-center items-center px-6 pt-3 pb-10 md:col-span-6 xl:col-span-7 md:px-10 lg:px-16 xl:px-24 md:py-10 relative z-10 bg-white">
        <div className="w-full max-w-[390px] md:max-w-[420px]">
          {/* Desktop Back to Home Link */}
          <div className="hidden md:block mb-6 text-left">
            <Link
              to="/"
              className="inline-flex items-center gap-2 min-h-[44px] text-xs font-bold uppercase tracking-widest text-[#7D121F]/75 hover:text-[#8A1120] transition-colors group"
            >
              <ArrowLeft size={14} className="group-hover:-translate-x-1 transition-transform" />
              Back to Home
            </Link>
          </div>

          <AnimatePresence mode="wait">
            {mode === 'signin' && (
              <motion.div
                key="signin-form"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <div className="text-center md:text-left mb-3 md:mb-6">
                  <h1 className="hidden md:block font-heading text-3xl font-bold text-[#61010C] tracking-tight mb-1.5">
                    Welcome back
                  </h1>
                  <p className="text-xs md:text-sm text-[#6F585C] font-medium">
                    Sign in to your account to continue
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4">
                  <div>
                    <label htmlFor="login-email" className="sr-only">
                      Email Address
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#8A1120]">
                        <Mail className="w-[18px] h-[18px] stroke-[1.9]" />
                      </span>
                      <input
                        id="login-email"
                        type="email"
                        autoComplete="email"
                        placeholder="Email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`w-full h-12 rounded-full border-[1.5px] bg-white pl-12 pr-5 font-medium text-base md:text-[15px] text-neutral-900 placeholder:text-[#9E7F84] outline-none transition-all focus:border-[#61010C] focus:ring-2 focus:ring-[#8A1120]/15 ${
                          errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-[#8A1120]'
                        }`}
                      />
                    </div>
                    {errors.email && (
                      <p className="mt-1.5 pl-4 text-xs text-red-600 font-medium flex items-center gap-1.5">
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
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#8A1120]">
                        <Lock className="w-[18px] h-[18px] stroke-[1.9]" />
                      </span>
                      <input
                        id="login-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`w-full h-12 rounded-full border-[1.5px] bg-white pl-12 pr-12 font-medium text-base md:text-[15px] text-neutral-900 placeholder:text-[#9E7F84] outline-none transition-all focus:border-[#61010C] focus:ring-2 focus:ring-[#8A1120]/15 ${
                          errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-[#8A1120]'
                        }`}
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-1 flex items-center justify-center w-11 h-12 text-[#8A1120] hover:text-[#61010C] transition-colors cursor-pointer"
                      >
                        {showPassword ? <Eye className="w-[19px] h-[19px] stroke-[1.9]" /> : <EyeOff className="w-[19px] h-[19px] stroke-[1.9]" />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1.5 pl-4 text-xs text-red-600 font-medium flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {errors.password}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between px-1">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none min-h-[38px]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="sr-only peer"
                      />
                      <span
                        aria-hidden="true"
                        className={`w-[18px] h-[18px] rounded-[5px] border-[1.5px] flex items-center justify-center transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#8A1120]/35 ${
                          rememberMe
                            ? 'bg-[#8A1120] border-[#8A1120] text-white'
                            : 'bg-white border-[#8A1120] text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                      <span className="text-xs text-[#5E474B] font-medium">
                        Remember me
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        setErrors({});
                        setMode('forgot');
                      }}
                      className="min-h-[38px] px-1 text-xs font-semibold text-[#8A1120] hover:text-[#61010C] transition-colors cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-[50px] rounded-full bg-gradient-to-b from-[#8E0224] to-[#61010C] hover:from-[#9E052A] hover:to-[#700210] text-white font-heading font-bold tracking-wide text-sm flex items-center justify-center gap-2.5 shadow-[0_10px_24px_-6px_rgba(104,1,16,0.45)] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Signing in...
                      </>
                    ) : (
                      <>
                        Sign In
                        <ArrowRight className="w-[18px] h-[18px] stroke-[2.2]" />
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-3 md:mt-4">
                  <button
                    onClick={handleGoogleLogin}
                    disabled={isLoading}
                    type="button"
                    className="w-full h-11 rounded-full border-[1.5px] border-[#E6D4D7] bg-white hover:bg-[#FDF7F8] hover:border-[#8A1120]/45 active:scale-[0.98] text-neutral-800 font-semibold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                  >
                    <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path d="M21.35,11.1H12v2.7h5.38C17,15.17,15.13,16.5,12,16.5c-3.03,0-5.6-2.08-6.51-4.88a6.5,6.5,0,0,1,0-3.24C6.4,5.58,9,3.5,12,3.5c1.64,0,3.13.57,4.3,1.69l2-2A9.91,9.91,0,0,0,12,1C6.48,1,2,5.48,2,11s4.48,10,10,10c5.73,0,10.2-4.13,10.2-10A9,9,0,0,0,21.35,11.1Z" fill="#ea4335" />
                      <path d="M12,21a9.91,9.91,0,0,0,6.3,-2.19l-3-2.31c-.9.6-2.05.99-3.3.99-3.03,0-5.6-2.08-6.51-4.88l-3.07,2.3A10,10,0,0,0,12,21Z" fill="#34a853" />
                      <path d="M5.49,12.62a6.5,6.5,0,0,1,0-3.24l-3.07-2.3a10.09,10.09,0,0,0,0,7.84Z" fill="#fbbc05" />
                      <path d="M12,3.5c1.64,0,3.13.57,4.3,1.69l2-2A9.91,9.91,0,0,0,12,1,10,10,0,0,0,2.42,7.08l3.07,2.3C6.4,6.58,9,3.5,12,3.5Z" fill="#ea4335" />
                      <path d="M12,11.1v2.7h5.38a5.52,5.52,0,0,1-2.28,3.64l3,2.31c1.76-1.63,2.78-4,2.78-6.65a9,9,0,0,0-.25-1.9H12Z" fill="#4285f4" />
                    </svg>
                    Continue with Google
                  </button>
                </div>

                <p className="mt-3 md:mt-5 text-center text-xs sm:text-sm text-[#6F585C] font-medium">
                  Don&apos;t have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setErrors({});
                      setMode('signup');
                    }}
                    className="text-[#8A1120] hover:text-[#61010C] font-bold transition-colors cursor-pointer"
                  >
                    Sign Up
                  </button>
                </p>
              </motion.div>
            )}

            {mode === 'signup' && (
              <motion.div
                key="signup-form"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <div className="text-center md:text-left mb-3 md:mb-6">
                  <h1 className="font-heading text-xl md:text-3xl font-bold text-[#61010C] tracking-tight mb-1">
                    Create your account
                  </h1>
                  <p className="text-xs md:text-sm text-[#6F585C] font-medium">
                    Join 7even Homes and start exploring
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4">
                  <div>
                    <label htmlFor="signup-name" className="sr-only">
                      Full Name
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#8A1120]">
                        <User className="w-[18px] h-[18px] stroke-[1.9]" />
                      </span>
                      <input
                        id="signup-name"
                        type="text"
                        autoComplete="name"
                        placeholder="Full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className={`w-full h-12 rounded-full border-[1.5px] bg-white pl-12 pr-5 font-medium text-base md:text-[15px] text-neutral-900 placeholder:text-[#9E7F84] outline-none transition-all focus:border-[#61010C] focus:ring-2 focus:ring-[#8A1120]/15 ${
                          errors.name ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-[#8A1120]'
                        }`}
                      />
                    </div>
                    {errors.name && (
                      <p className="mt-1.5 pl-4 text-xs text-red-600 font-medium flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {errors.name}
                      </p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="signup-email" className="sr-only">
                      Email Address
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#8A1120]">
                        <Mail className="w-[18px] h-[18px] stroke-[1.9]" />
                      </span>
                      <input
                        id="signup-email"
                        type="email"
                        autoComplete="email"
                        placeholder="Email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`w-full h-12 rounded-full border-[1.5px] bg-white pl-12 pr-5 font-medium text-base md:text-[15px] text-neutral-900 placeholder:text-[#9E7F84] outline-none transition-all focus:border-[#61010C] focus:ring-2 focus:ring-[#8A1120]/15 ${
                          errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-[#8A1120]'
                        }`}
                      />
                    </div>
                    {errors.email && (
                      <p className="mt-1.5 pl-4 text-xs text-red-600 font-medium flex items-center gap-1.5">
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
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#8A1120]">
                        <Lock className="w-[18px] h-[18px] stroke-[1.9]" />
                      </span>
                      <input
                        id="signup-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Password (min. 8 characters)"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className={`w-full h-12 rounded-full border-[1.5px] bg-white pl-12 pr-12 font-medium text-base md:text-[15px] text-neutral-900 placeholder:text-[#9E7F84] outline-none transition-all focus:border-[#61010C] focus:ring-2 focus:ring-[#8A1120]/15 ${
                          errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-[#8A1120]'
                        }`}
                      />
                      <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute inset-y-0 right-1 flex items-center justify-center w-11 h-12 text-[#8A1120] hover:text-[#61010C] transition-colors cursor-pointer"
                      >
                        {showPassword ? <Eye className="w-[19px] h-[19px] stroke-[1.9]" /> : <EyeOff className="w-[19px] h-[19px] stroke-[1.9]" />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1.5 pl-4 text-xs text-red-600 font-medium flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {errors.password}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-[50px] rounded-full bg-gradient-to-b from-[#8E0224] to-[#61010C] hover:from-[#9E052A] hover:to-[#700210] text-white font-heading font-bold tracking-wide text-sm flex items-center justify-center gap-2.5 shadow-[0_10px_24px_-6px_rgba(104,1,16,0.45)] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Creating account...
                      </>
                    ) : (
                      <>
                        Create Account
                        <ArrowRight className="w-[18px] h-[18px] stroke-[2.2]" />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-3 md:mt-5 text-center text-xs sm:text-sm text-[#6F585C] font-medium">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setErrors({});
                      setMode('signin');
                    }}
                    className="text-[#8A1120] hover:text-[#61010C] font-bold transition-colors cursor-pointer"
                  >
                    Sign In
                  </button>
                </p>
              </motion.div>
            )}

            {mode === 'forgot' && (
              <motion.div
                key="forgot-form"
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                exit="exit"
              >
                <div className="text-center md:text-left mb-4 md:mb-6">
                  <h1 className="font-heading text-xl md:text-3xl font-bold text-[#61010C] tracking-tight mb-1">
                    Reset your password
                  </h1>
                  <p className="text-xs md:text-sm text-[#6F585C] font-medium">
                    Enter your email and we&apos;ll send reset instructions
                  </p>
                </div>

                <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4">
                  <div>
                    <label htmlFor="forgot-email" className="sr-only">
                      Email Address
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#8A1120]">
                        <Mail className="w-[18px] h-[18px] stroke-[1.9]" />
                      </span>
                      <input
                        id="forgot-email"
                        type="email"
                        autoComplete="email"
                        placeholder="Email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className={`w-full h-12 rounded-full border-[1.5px] bg-white pl-12 pr-5 font-medium text-base md:text-[15px] text-neutral-900 placeholder:text-[#9E7F84] outline-none transition-all focus:border-[#61010C] focus:ring-2 focus:ring-[#8A1120]/15 ${
                          errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' : 'border-[#8A1120]'
                        }`}
                      />
                    </div>
                    {errors.email && (
                      <p className="mt-1.5 pl-4 text-xs text-red-600 font-medium flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                        {errors.email}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full h-[50px] rounded-full bg-gradient-to-b from-[#8E0224] to-[#61010C] hover:from-[#9E052A] hover:to-[#700210] text-white font-heading font-bold tracking-wide text-sm flex items-center justify-center gap-2.5 shadow-[0_10px_24px_-6px_rgba(104,1,16,0.45)] active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                    {isLoading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <>
                        Send Reset Link
                        <ArrowRight className="w-[18px] h-[18px] stroke-[2.2]" />
                      </>
                    )}
                  </button>
                </form>

                <p className="mt-4 md:mt-6 text-center text-xs sm:text-sm text-[#6F585C] font-medium">
                  Remember your password?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setErrors({});
                      setMode('signin');
                    }}
                    className="text-[#8A1120] hover:text-[#61010C] font-bold transition-colors cursor-pointer"
                  >
                    Sign In
                  </button>
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}
