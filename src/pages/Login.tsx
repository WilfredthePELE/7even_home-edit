import type {Variants} from 'motion/react';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import BackButton from '@/components/ui/BackButton';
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
  Sparkles,
  Shield,
  Building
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
    hidden: { opacity: 0, x: 20 },
    visible: { opacity: 1, x: 0, transition: { duration: 0.45, ease: 'easeOut' } },
    exit: { opacity: 0, x: -20, transition: { duration: 0.25 } }
  };

  return (
    <div className="min-h-screen bg-[#fafaf9] flex relative overflow-hidden font-sans">
      
      <div className="fixed top-6 right-6 z-[100] flex flex-col gap-3 pointer-events-none max-w-sm w-full">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
              className="pointer-events-auto w-full"
            >
              <div className={`p-4 rounded-xl shadow-2xl ${
                toast.type === 'success' 
                  ? 'bg-neutral-900 border border-neutral-800 text-white' 
                  : 'bg-red-50 border border-red-200 text-red-900'
              } flex items-start gap-3 relative overflow-hidden`}>
                {toast.type === 'success' ? (
                  <Check className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5 animate-bounce" />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="text-xs font-bold font-mono tracking-wider uppercase mb-1">
                    {toast.type === 'success' ? 'Notification' : 'Error Alert'}
                  </p>
                  <p className="text-xs font-medium leading-relaxed opacity-95">
                    {toast.message}
                  </p>
                </div>
                <button 
                  onClick={() => removeToast(toast.id)}
                  className="text-neutral-400 hover:text-neutral-100 transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
                <div className={`absolute bottom-0 left-0 h-1 bg-gradient-to-r ${
                  toast.type === 'success' ? 'from-orange-500 to-amber-400' : 'from-red-500 to-rose-400'
                } w-full`} />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="w-full grid grid-cols-1 lg:grid-cols-12 min-h-screen">
        
        <div className="hidden lg:flex lg:col-span-5 bg-[#0a0d14] relative flex-col justify-between p-12 overflow-hidden border-r border-neutral-900">
          
          <div className="absolute inset-0 z-0 opacity-15 pointer-events-none bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px]" />
          <div className="absolute -top-40 -left-40 w-[300px] h-[300px] bg-orange-500/10 rounded-full blur-[100px] pointer-events-none" />
          <div className="absolute -bottom-40 -right-40 w-[300px] h-[300px] bg-amber-500/10 rounded-full blur-[100px] pointer-events-none" />

          <div className="absolute inset-0 z-0 overflow-hidden select-none opacity-35">
            <img 
              src="/images/ph-penthouse-living.jpg"
              className="w-full h-full object-cover brightness-[0.45] saturate-[1.05] scale-105"
              alt="7even Homes Port Harcourt Architecture"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0a0d14] via-transparent to-[#0a0d14]/75 z-10" />
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-[#0a0d14] z-10" />
          </div>

          <div className="relative z-10 flex items-center gap-2">
            <Link to="/" className="flex items-center gap-2 group">
              <span className="text-xl font-black uppercase tracking-widest text-white leading-none">
                7even<span className="text-orange-500 font-serif italic lowercase font-light"> Homes</span>
              </span>
            </Link>
          </div>

          <div className="relative z-10 my-auto text-left max-w-sm">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.6 }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-orange-500/10 border border-orange-500/25 rounded-full mb-6">
                <Sparkles className="w-3.5 h-3.5 text-orange-400" />
                <span className="text-[10px] font-bold font-mono text-orange-400 uppercase tracking-widest">
                  Welcome
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-[1] mb-4">
                Your next stay starts here.
              </h2>
              <p className="text-xs sm:text-sm text-neutral-300 font-medium leading-relaxed opacity-85">
                Sign in to browse apartments, manage your bookings, and find the perfect shortlet in Port Harcourt.
              </p>
            </motion.div>
          </div>

          <div className="relative z-10 text-[9px] font-mono text-neutral-400 flex justify-between items-center opacity-70">
            <span>© {new Date().getFullYear()} 7even Homes</span>
            <div className="flex gap-4">
              <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
              <a href="#" className="hover:text-white transition-colors">Terms of Use</a>
            </div>
          </div>
        </div>

        <div className="col-span-1 lg:col-span-7 flex flex-col justify-center items-center p-6 sm:p-12 lg:p-20 relative">
          
          <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#000000_1px,transparent_1px)] [background-size:24px_24px] z-0" />
          
          <div className="lg:hidden mb-8 self-center">
            <Link to="/" className="flex items-center gap-2">
              <span className="text-xl font-black uppercase tracking-widest text-[#0a0d14]">
                7even<span className="text-orange-500 font-serif italic lowercase font-light"> Homes</span>
              </span>
            </Link>
          </div>

          <div className="w-full max-w-md relative z-10">
            
            <div className="mb-6 text-left">
              <Link 
                to="/" 
                className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-neutral-500 hover:text-orange-600 transition-colors group"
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
                  <div className="text-center sm:text-left mb-8">
                    <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight mb-2">
                      Welcome back
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-500 font-medium">
                      Sign in to your account to continue
                    </p>
                  </div>

                  <button
                    onClick={handleGoogleLogin}
                    disabled={isLoading}
                    type="button"
                    className="w-full py-3 px-4 border border-neutral-200 bg-white hover:bg-neutral-50 active:scale-[0.99] text-neutral-700 font-bold text-xs sm:text-sm flex items-center justify-center gap-3 rounded-xl transition-all shadow-sm focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-neutral-200"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path d="M21.35,11.1H12v2.7h5.38C17,15.17,15.13,16.5,12,16.5c-3.03,0-5.6-2.08-6.51-4.88a6.5,6.5,0,0,1,0-3.24C6.4,5.58,9,3.5,12,3.5c1.64,0,3.13.57,4.3,1.69l2-2A9.91,9.91,0,0,0,12,1C6.48,1,2,5.48,2,11s4.48,10,10,10c5.73,0,10.2-4.13,10.2-10A9,9,0,0,0,21.35,11.1Z" fill="#ea4335" />
                      <path d="M12,21a9.91,9.91,0,0,0,6.3,-2.19l-3-2.31c-.9.6-2.05.99-3.3.99-3.03,0-5.6-2.08-6.51-4.88l-3.07,2.3A10,10,0,0,0,12,21Z" fill="#34a853" />
                      <path d="M5.49,12.62a6.5,6.5,0,0,1,0-3.24l-3.07-2.3a10.09,10.09,0,0,0,0,7.84Z" fill="#fbbc05" />
                      <path d="M12,3.5c1.64,0,3.13.57,4.3,1.69l2-2A9.91,9.91,0,0,0,12,1,10,10,0,0,0,2.42,7.08l3.07,2.3C6.4,6.58,9,3.5,12,3.5Z" fill="#ea4335" />
                      <path d="M12,11.1v2.7h5.38a5.52,5.52,0,0,1-2.28,3.64l3,2.31c1.76-1.63,2.78-4,2.78-6.65a9,9,0,0,0-.25-1.9H12Z" fill="#4285f4" />
                    </svg>
                    Continue with Google
                  </button>

                  <div className="relative my-6 flex items-center justify-center">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-neutral-200"></div>
                    </div>
                    <span className="relative z-10 bg-[#fafaf9] px-4 text-[10px] font-black uppercase tracking-widest text-neutral-400">
                      or continue with email
                    </span>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-neutral-600 mb-2">
                        Email Address
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
                          <Mail className="w-4 h-4" />
                        </span>
                        <input
                          type="email"
                          placeholder="name@company.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className={`w-full h-12 pl-10 pr-4 bg-white border rounded-xl font-medium text-xs sm:text-sm placeholder-neutral-400 outline-none transition-all focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 ${
                            errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-neutral-200'
                          }`}
                        />
                      </div>
                      {errors.email && (
                        <p className="mt-1.5 text-xs text-red-500 font-medium flex items-center gap-1.5 animate-pulse">
                          <AlertCircle className="w-3.5 h-3.5" />
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="text-[10px] font-black uppercase tracking-widest text-neutral-600">
                          Password
                        </label>
                        <button
                          type="button"
                          onClick={() => setMode('forgot')}
                          className="text-[10px] sm:text-xs font-bold text-orange-600 hover:text-orange-500 transition-colors focus:outline-none"
                        >
                          Forgot Password?
                        </button>
                      </div>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
                          <Lock className="w-4 h-4" />
                        </span>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          placeholder="••••••••"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className={`w-full h-12 pl-10 pr-10 bg-white border rounded-xl font-medium text-xs sm:text-sm placeholder-neutral-400 outline-none transition-all focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 ${
                            errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-neutral-200'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-neutral-400 hover:text-neutral-700 transition-colors"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {errors.password && (
                        <p className="mt-1.5 text-xs text-red-500 font-medium flex items-center gap-1.5 animate-pulse">
                          <AlertCircle className="w-3.5 h-3.5" />
                          {errors.password}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between pb-2">
                      <label className="flex items-center gap-2 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-4.5 h-4.5 rounded text-orange-500 bg-white border-neutral-200 outline-none focus:ring-0 focus:ring-offset-0"
                        />
                        <span className="text-xs text-neutral-600 font-medium">
                          Remember my email
                        </span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-13 bg-[#0a0d14] hover:bg-orange-500 text-white font-black uppercase tracking-widest text-[11px] rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg active:scale-[0.98] outline-none disabled:bg-neutral-300 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Signing in...
                        </>
                      ) : (
                        <>
                          Sign In
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>

                  <p className="mt-8 text-center text-xs sm:text-sm text-neutral-500 font-medium">
                    Don't have an account?{' '}
                    <button
                      onClick={() => {
                        setErrors({});
                        setMode('signup');
                      }}
                      className="text-orange-600 hover:text-orange-500 font-bold transition-colors focus:outline-none"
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
                  <div className="text-center sm:text-left mb-8">
                    <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight mb-2">
                      Create your account
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-500 font-medium">
                      Join 7even Homes and start exploring
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-neutral-600 mb-2">
                        Full Name
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
                          <User className="w-4 h-4" />
                        </span>
                        <input
                          type="text"
                          placeholder="John Doe"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className={`w-full h-12 pl-10 pr-4 bg-white border rounded-xl font-medium text-xs sm:text-sm placeholder-neutral-400 outline-none transition-all focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 ${
                            errors.name ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-neutral-200'
                          }`}
                        />
                      </div>
                      {errors.name && (
                        <p className="mt-1.5 text-xs text-red-500 font-medium flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5" />
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-neutral-600 mb-2">
                        Email Address
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
                          <Mail className="w-4 h-4" />
                        </span>
                        <input
                          type="email"
                          placeholder="name@company.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className={`w-full h-12 pl-10 pr-4 bg-white border rounded-xl font-medium text-xs sm:text-sm placeholder-neutral-400 outline-none transition-all focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 ${
                            errors.email ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-neutral-200'
                          }`}
                        />
                      </div>
                      {errors.email && (
                        <p className="mt-1.5 text-xs text-red-500 font-medium flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5" />
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-neutral-600 mb-2">
                        Password
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
                          <Lock className="w-4 h-4" />
                        </span>
                        <input
                          type={showPassword ? 'text' : 'password'}
                          placeholder="Min. 6 characters"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className={`w-full h-12 pl-10 pr-10 bg-white border rounded-xl font-medium text-xs sm:text-sm placeholder-neutral-400 outline-none transition-all focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500 ${
                            errors.password ? 'border-red-500 focus:border-red-500 focus:ring-red-500' : 'border-neutral-200'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-neutral-400 hover:text-neutral-700 transition-colors"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      {errors.password && (
                        <p className="mt-1.5 text-xs text-red-500 font-medium flex items-center gap-1.5">
                          <AlertCircle className="w-3.5 h-3.5" />
                          {errors.password}
                        </p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-13 bg-[#0a0d14] hover:bg-orange-500 text-white font-black uppercase tracking-widest text-[11px] rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg active:scale-[0.98] outline-none disabled:bg-neutral-300 disabled:cursor-not-allowed cursor-pointer"
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Creating account...
                        </>
                      ) : (
                        <>
                          Create Account
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>

                  <p className="mt-8 text-center text-xs sm:text-sm text-neutral-500 font-medium">
                    Already have an account?{' '}
                    <button
                      onClick={() => {
                        setErrors({});
                        setMode('signin');
                      }}
                      className="text-orange-600 hover:text-orange-500 font-bold transition-colors focus:outline-none"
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
                  <div className="text-center sm:text-left mb-8">
                    <h1 className="text-2xl sm:text-3xl font-black text-neutral-900 tracking-tight mb-2">
                      Reset your password
                    </h1>
                    <p className="text-xs sm:text-sm text-neutral-500 font-medium">
                      Enter your email and we'll send you reset instructions
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-widest text-neutral-600 mb-2">
                        Email Address
                      </label>
                      <div className="relative">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-neutral-400">
                          <Mail className="w-4 h-4" />
                        </span>
                        <input
                          type="email"
                          placeholder="name@company.com"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="w-full h-12 pl-10 pr-4 bg-white border border-neutral-200 rounded-xl font-medium text-xs sm:text-sm placeholder-neutral-400 outline-none transition-all focus:bg-white focus:border-orange-500 focus:ring-1 focus:ring-orange-500"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full h-13 bg-[#0a0d14] hover:bg-orange-500 text-white font-black uppercase tracking-widest text-[11px] rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg active:scale-[0.98] outline-none disabled:bg-neutral-300 disabled:cursor-not-allowed"
                    >
                      {isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          Send Reset Link
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </form>

                  <p className="mt-8 text-center text-xs sm:text-sm text-neutral-500 font-medium">
                    Remember your password?{' '}
                    <button
                      onClick={() => {
                        setErrors({});
                        setMode('signin');
                      }}
                      className="text-orange-600 hover:text-orange-500 font-bold transition-colors focus:outline-none"
                    >
                      Sign In
                    </button>
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
