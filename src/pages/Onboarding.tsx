/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  KeyRound,
  Loader2,
  MapPin,
  MessageSquare,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { api, type User as AppUser } from '@/services/api';

const ID_TYPE_OPTIONS = [
  'National ID (NIN)',
  'International Passport',
  "Driver's Licence",
  "Voter's Card",
  'Corporate ID',
];

const STAY_STYLE_OPTIONS = [
  {
    id: 'executive',
    title: 'Executive Work Trip',
    detail: 'High-speed Wi-Fi, 24/7 power & quiet workspace',
    note: 'Executive work stay — prioritizing reliable high-speed Wi-Fi, backup power, and quiet desk space.',
    icon: Briefcase,
  },
  {
    id: 'weekend',
    title: 'Weekend Getaway',
    detail: 'Terrace lounges, curated interiors & smooth late check-in',
    note: 'Weekend stay — flexible arrival coordination and serene residence ambience.',
    icon: Sparkles,
  },
  {
    id: 'extended',
    title: 'Extended Residence',
    detail: 'Full kitchen, laundry access & weekly housekeeping',
    note: 'Extended daily residence — full kitchen setup and regular housekeeping coordination.',
    icon: CalendarDays,
  },
] as const;

const DISTRICT_OPTIONS = [
  'Old GRA',
  'GRA Phase 2',
  'Peter Odili',
  'Woji',
] as const;

const STEPS = [
  {
    id: 1,
    slug: 'welcome',
    shortLabel: 'Welcome',
    title: 'Welcome to 7even Homes',
    kicker: 'Port Harcourt Daily Shortlets',
    subtitle: 'Serviced residences across Old GRA, Peter Odili, Woji, and GRA Phase 2 billed transparently per day.',
    video: '/videos/onboarding-welcome.mp4',
    poster: '/images/ph-penthouse-living.jpg',
    caption: 'Old GRA Penthouse Residence · Daily Shortlet',
    headline: 'Designed around effortless Port Harcourt stays.',
  },
  {
    id: 2,
    slug: 'profile',
    shortLabel: 'Profile',
    title: 'Set up your guest profile',
    kicker: 'Step 2 · Identity & Photo',
    subtitle: 'Upload your direct profile picture and contact details so apartment representatives recognize you on arrival.',
    video: '/videos/onboarding-profile.mp4',
    poster: '/images/ph-waterfront-villa.jpg',
    caption: 'Peter Odili Waterfront Suites · 24/7 Power & Security',
    headline: 'Personal arrival hospitality from the first tap.',
  },
  {
    id: 3,
    slug: 'credentials',
    shortLabel: 'Express ID',
    title: 'Express check-in credentials',
    kicker: 'Step 3 · Verification',
    subtitle: 'Save your identification document and emergency contact once for seamless check-ins across every daily booking.',
    video: '/videos/onboarding-credentials.mp4',
    poster: '/images/ph-bedroom-suite.jpg',
    caption: 'GRA Phase 2 Executive Suite · Keyless Entry',
    headline: 'Verify once, step straight into any residence.',
  },
  {
    id: 4,
    slug: 'ready',
    shortLabel: 'Ready',
    title: 'You are ready to book',
    kicker: 'Step 4 · Member Pass',
    subtitle: 'Your member space is configured. Browse available residences by day or open your personal dashboard.',
    video: '/videos/onboarding-ready.mp4',
    poster: '/images/ph-courtyard-terrace.jpg',
    caption: 'Woji & Old GRA Collection · Instant Quote',
    headline: 'Port Harcourt residences ready for your arrival.',
  },
] as const;

export default function Onboarding() {
  const navigate = useNavigate();
  const { step: stepParam } = useParams<{ step?: string }>();

  const parsedStep = (() => {
    const n = Number(stepParam);
    if (Number.isInteger(n) && n >= 1 && n <= 4) return n;
    return 1;
  })();

  const [step, setStep] = useState<number>(parsedStep);
  const [isAuthed, setIsAuthed] = useState<boolean>(() => api.isLoggedIn());
  const [user, setUser] = useState<AppUser | null>(() => api.getStoredUser());
  const [avatarFailed, setAvatarFailed] = useState(false);

  const [stayStyle, setStayStyle] = useState<string>('');
  const [preferredDistrict, setPreferredDistrict] = useState<string>('');
  const [autoBioSeed, setAutoBioSeed] = useState<string>('');

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    avatar_url: user?.avatar_url || '',
    city: user?.city || 'Port Harcourt',
    nationality: user?.nationality || 'Nigeria',
    occupation: user?.occupation || '',
    id_type: user?.id_type || '',
    id_number: user?.id_number || '',
    emergency_contact_name: user?.emergency_contact_name || '',
    emergency_contact_phone: user?.emergency_contact_phone || '',
    bio: user?.bio || '',
  });

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [isDraggingPhoto, setIsDraggingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');
  const photoInputRef = useRef<HTMLInputElement>(null);

  const desktopVideoRef = useRef<HTMLVideoElement>(null);
  const mobileVideoRef = useRef<HTMLVideoElement>(null);
  const [isVideoPlaying, setIsVideoPlaying] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [videoProgress, setVideoProgress] = useState<number>(0);

  useEffect(() => {
    setStep(parsedStep);
  }, [parsedStep]);

  useEffect(() => {
    const hydrateFromServer = () => {
      const authed = api.isLoggedIn();
      setIsAuthed(authed);
      if (!authed) return;
      api.getMyProfile()
        .then(({ user: me }) => {
          if (!me) return;
          setUser(me);
          localStorage.setItem('7even_user', JSON.stringify(me));
          setForm((prev) => ({
            full_name: prev.full_name || me.full_name || '',
            phone: prev.phone || me.phone || '',
            avatar_url: me.avatar_url || prev.avatar_url || '',
            city: prev.city || me.city || 'Port Harcourt',
            nationality: prev.nationality || me.nationality || 'Nigeria',
            occupation: prev.occupation || me.occupation || '',
            id_type: prev.id_type || me.id_type || '',
            id_number: prev.id_number || me.id_number || '',
            emergency_contact_name: prev.emergency_contact_name || me.emergency_contact_name || '',
            emergency_contact_phone: prev.emergency_contact_phone || me.emergency_contact_phone || '',
            bio: prev.bio || me.bio || '',
          }));
        })
        .catch(() => {});
    };

    hydrateFromServer();
    const onAuthChange = () => {
      const authed = api.isLoggedIn();
      setIsAuthed(authed);
      const stored = api.getStoredUser();
      if (stored) setUser(stored);
    };
    window.addEventListener('7even-auth', onAuthChange);
    return () => window.removeEventListener('7even-auth', onAuthChange);
  }, []);

  useEffect(() => {
    if (step === 4 && user?.id) {
      localStorage.setItem(`7even_onboarding_done_${user.id}`, '1');
    }
  }, [step, user?.id]);

  // Sync video playback when switching chapters
  useEffect(() => {
    setVideoProgress(0);
    const videos = [desktopVideoRef.current, mobileVideoRef.current].filter(Boolean) as HTMLVideoElement[];
    videos.forEach((video) => {
      video.load();
      if (isVideoPlaying) {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      }
    });
  }, [step]);

  const toggleVideoPlayback = () => {
    const nextPlaying = !isVideoPlaying;
    setIsVideoPlaying(nextPlaying);
    const videos = [desktopVideoRef.current, mobileVideoRef.current].filter(Boolean) as HTMLVideoElement[];
    videos.forEach((video) => {
      if (nextPlaying) {
        const p = video.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else {
        video.pause();
      }
    });
  };

  const handleVideoTimeUpdate = (e: React.SyntheticEvent<HTMLVideoElement>) => {
    const el = e.currentTarget;
    if (el.duration && Number.isFinite(el.duration) && el.duration > 0) {
      setVideoProgress(Math.min(100, Math.max(0, (el.currentTime / el.duration) * 100)));
    }
  };

  const syncPreferenceNote = (nextStyleId: string, nextDistrict: string) => {
    const styleObj = STAY_STYLE_OPTIONS.find((item) => item.id === nextStyleId);
    const parts: string[] = [];
    if (styleObj) parts.push(styleObj.note);
    if (nextDistrict) parts.push(`Preferred Port Harcourt neighborhood: ${nextDistrict}.`);
    const generated = parts.join(' ');
    setForm((prev) => {
      const current = prev.bio.trim();
      if (!current || current === autoBioSeed) {
        return { ...prev, bio: generated };
      }
      return prev;
    });
    setAutoBioSeed(generated);
  };

  const handleSelectStayStyle = (styleId: string) => {
    const nextStyle = stayStyle === styleId ? '' : styleId;
    setStayStyle(nextStyle);
    syncPreferenceNote(nextStyle, preferredDistrict);
  };

  const handleSelectDistrict = (district: string) => {
    const nextDistrict = preferredDistrict === district ? '' : district;
    setPreferredDistrict(nextDistrict);
    syncPreferenceNote(stayStyle, nextDistrict);
  };

  const goToStep = (next: number) => {
    const clamped = Math.min(4, Math.max(1, next));
    setError('');
    setSavedNotice('');
    setStep(clamped);
    navigate(clamped === 1 ? '/onboarding' : `/onboarding/${clamped}`);
  };

  const markOnboardingComplete = (targetPath: string) => {
    if (user?.id) {
      localStorage.setItem(`7even_onboarding_done_${user.id}`, '1');
    }
    navigate(targetPath);
  };

  const uploadAvatarFile = async (file: File) => {
    if (!isAuthed) {
      setError('Please sign in first to upload your profile picture.');
      return;
    }
    setUploadingPhoto(true);
    setError('');
    const previousAvatar = form.avatar_url;
    try {
      const { urls } = await api.uploadImages([file]);
      const url = urls[0];
      if (!url) throw new Error('No image URL returned');
      setForm((prev) => ({ ...prev, avatar_url: url }));
      setAvatarFailed(false);
      const { user: updated } = await api.updateMyProfile({ avatar_url: url });
      setUser(updated);
      setSavedNotice('Profile photo updated.');
      setTimeout(() => setSavedNotice(''), 2500);
    } catch (err: any) {
      setForm((prev) => ({ ...prev, avatar_url: previousAvatar }));
      setError(err?.message ? `Photo upload failed: ${err.message}` : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadAvatarFile(file);
    e.target.value = '';
  };

  const handlePhotoDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingPhoto(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please drop a JPEG, PNG, WebP, or GIF image.');
      return;
    }
    await uploadAvatarFile(file);
  };

  const removePhoto = async () => {
    if (!isAuthed) return;
    setUploadingPhoto(true);
    setError('');
    try {
      const { user: updated } = await api.updateMyProfile({ avatar_url: '' });
      setUser(updated);
      setForm((prev) => ({ ...prev, avatar_url: '' }));
      setAvatarFailed(false);
    } catch (err: any) {
      setError(err?.message || 'Could not remove photo.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const saveStepAndAdvance = async (e: React.FormEvent, nextStep: number) => {
    e.preventDefault();
    setError('');

    if (!isAuthed) {
      goToStep(nextStep);
      return;
    }

    if (step === 2 && !form.full_name.trim()) {
      setError('Please enter your full name to continue.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        full_name: form.full_name.trim(),
        phone: form.phone.trim(),
        city: form.city.trim(),
        nationality: form.nationality.trim(),
        occupation: form.occupation.trim(),
        id_type: form.id_type,
        id_number: form.id_number.trim(),
        emergency_contact_name: form.emergency_contact_name.trim(),
        emergency_contact_phone: form.emergency_contact_phone.trim(),
        bio: form.bio.trim(),
      };
      const { user: updated } = await api.updateMyProfile(payload);
      setUser(updated);
      if (nextStep === 4 && updated?.id) {
        localStorage.setItem(`7even_onboarding_done_${updated.id}`, '1');
      }
      goToStep(nextStep);
    } catch (err: any) {
      setError(err?.message || 'Could not save your details right now.');
    } finally {
      setSaving(false);
    }
  };

  const activeStep = STEPS[step - 1];
  const activeAvatar = form.avatar_url || user?.avatar_url || '';
  const showAvatar = Boolean(activeAvatar && !avatarFailed);
  const avatarInitial = (form.full_name || user?.full_name || user?.email || '7').charAt(0).toUpperCase();
  const dashboardHref = user?.id ? `/dashboard/${encodeURIComponent(user.id)}` : '/dashboard';
  const savedCredentialsCount = [
    form.full_name,
    form.phone,
    activeAvatar,
    form.id_type,
    form.id_number,
    form.emergency_contact_name,
  ].filter((v) => String(v || '').trim().length > 0).length;
  const readinessPct = Math.round((savedCredentialsCount / 6) * 100);
  const selectedStayLabel = STAY_STYLE_OPTIONS.find((item) => item.id === stayStyle)?.title;

  return (
    <div className="min-h-[100dvh] bg-[#FDFDFC] text-[#0A0A0A] font-sans flex flex-col lg:grid lg:grid-cols-12">
      {/* Left Cinema Video Showcase Column (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 relative bg-[#140409] overflow-hidden flex-col justify-between p-10 xl:p-12 select-none">
        <video
          ref={desktopVideoRef}
          key={activeStep.video}
          poster={activeStep.poster}
          autoPlay={isVideoPlaying}
          muted
          loop
          playsInline
          preload="auto"
          aria-label={`${activeStep.title} showcase film`}
          onTimeUpdate={handleVideoTimeUpdate}
          onPlay={() => setIsVideoPlaying(true)}
          onPause={() => setIsVideoPlaying(false)}
          className="absolute inset-0 w-full h-full object-cover"
        >
          <source src={activeStep.video} type="video/mp4" />
        </video>

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#140409]/94 via-[#140409]/35 to-[#140409]/60"
        />

        {/* Top Navigation Row */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <Link
            to="/"
            className="font-heading text-2xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            7even <span className="font-semibold text-white/85">Homes</span>
          </Link>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleVideoPlayback}
              aria-label={isVideoPlaying ? 'Pause showcase video' : 'Play showcase video'}
              className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              {isVideoPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={() => markOnboardingComplete('/search?type=short-term')}
              className="min-h-[40px] px-3.5 py-2 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-md border border-white/15 text-xs font-medium text-white/90 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Skip onboarding →
            </button>
          </div>
        </div>

        {/* Bottom Architectural Context + Chapter Scrubber */}
        <div className="relative z-10 space-y-5 max-w-md">
          <div className="space-y-2">
            <p className="text-xs font-medium text-white/80 tracking-wide tabular-nums">
              0{activeStep.id} / 04 · {activeStep.caption}
            </p>
            <h2 className="font-heading text-3xl font-bold text-white leading-[1.16] tracking-tight">
              {activeStep.headline}
            </h2>
          </div>

          {/* Live Video Progress Bar & Chapter Selector */}
          <div className="space-y-2.5">
            <div
              className="h-1 w-full rounded-full bg-white/20 overflow-hidden"
              role="progressbar"
              aria-label="Chapter video progress"
              aria-valuenow={Math.round(videoProgress)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="h-full bg-white transition-[width] duration-150 ease-linear"
                style={{ width: `${videoProgress}%` }}
              />
            </div>

            <div className="grid grid-cols-4 gap-2">
              {STEPS.map((s) => {
                const isCurrent = s.id === step;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goToStep(s.id)}
                    className={`min-h-[40px] px-2.5 py-2 rounded-xl text-left border transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-white/20 border-white/50 text-white backdrop-blur-md'
                        : 'bg-black/30 border-white/10 text-white/70 hover:text-white hover:bg-black/45'
                    }`}
                  >
                    <span className="block text-[10px] font-semibold tabular-nums opacity-80">0{s.id}</span>
                    <span className="block text-xs font-medium truncate">{s.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-white/15 grid grid-cols-3 gap-4 text-white">
            <div>
              <p className="font-heading text-lg font-bold tabular-nums">Per Day</p>
              <p className="text-xs text-white/70 mt-0.5">Transparent pricing</p>
            </div>
            <div>
              <p className="font-heading text-lg font-bold tabular-nums">1-Tap</p>
              <p className="text-xs text-white/70 mt-0.5">Rep messenger</p>
            </div>
            <div>
              <p className="font-heading text-lg font-bold tabular-nums">24/7</p>
              <p className="text-xs text-white/70 mt-0.5">Verified power</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Cinema Video Header */}
      <header className="lg:hidden relative h-56 sm:h-64 w-full bg-[#140409] overflow-hidden shrink-0">
        <video
          ref={mobileVideoRef}
          key={`mobile-${activeStep.video}`}
          poster={activeStep.poster}
          autoPlay={isVideoPlaying}
          muted
          loop
          playsInline
          preload="auto"
          aria-label={`${activeStep.title} showcase film`}
          onTimeUpdate={handleVideoTimeUpdate}
          className="absolute inset-0 w-full h-full object-cover"
        >
          <source src={activeStep.video} type="video/mp4" />
        </video>
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#140409]/92 via-[#140409]/40 to-[#140409]/50"
        />
        <div className="relative z-10 h-full flex flex-col justify-between p-5">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="font-heading text-xl font-extrabold text-white tracking-tight">
              7even <span className="font-semibold text-white/85">Homes</span>
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleVideoPlayback}
                aria-label={isVideoPlaying ? 'Pause showcase video' : 'Play showcase video'}
                className="w-10 h-10 rounded-full bg-black/45 hover:bg-black/65 backdrop-blur-md border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                {isVideoPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={() => markOnboardingComplete('/search?type=short-term')}
                className="min-h-[40px] px-3.5 py-2 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium text-white hover:bg-white/25 transition-colors cursor-pointer whitespace-nowrap"
              >
                Skip
              </button>
            </div>
          </div>
          <div className="space-y-2">
            <div>
              <p className="text-xs text-white/80 tabular-nums">
                0{activeStep.id} / 04 · {activeStep.caption}
              </p>
              <p className="font-heading text-lg font-bold text-white leading-snug">{activeStep.title}</p>
            </div>
            <div className="h-1 w-full rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-white transition-[width] duration-150 ease-linear"
                style={{ width: `${videoProgress}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Right Interactive Onboarding Workspace */}
      <main className="flex-1 lg:col-span-7 xl:col-span-7 flex flex-col justify-between px-5 py-8 sm:px-10 md:px-14 lg:py-12">
        <div className="w-full max-w-xl mx-auto">
          {/* Step Progress Bar & Interactive Step Selector */}
          <div className="mb-8">
            <div className="flex items-center justify-between gap-4 mb-3">
              <div className="flex items-center gap-2 text-xs font-medium text-neutral-600 tabular-nums">
                <span>Step {step} of 4</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#7B1E32] font-semibold">{activeStep.kicker}</span>
              </div>
              {step > 1 && (
                <button
                  type="button"
                  onClick={() => goToStep(step - 1)}
                  className="inline-flex items-center gap-1.5 min-h-[40px] px-2 text-xs font-semibold text-neutral-700 hover:text-[#7B1E32] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-4 gap-2" role="tablist" aria-label="Onboarding pages">
              {STEPS.map((s) => {
                const isDone = step > s.id;
                const isCurrent = step === s.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={isCurrent}
                    aria-label={`Page ${s.id}: ${s.title}`}
                    onClick={() => goToStep(s.id)}
                    className="py-2 cursor-pointer group focus:outline-none"
                  >
                    <span
                      className={`block h-2 rounded-full transition-colors ${
                        isCurrent
                          ? 'bg-[#7B1E32]'
                          : isDone
                          ? 'bg-[#7B1E32]/45 group-hover:bg-[#7B1E32]/75'
                          : 'bg-neutral-200 group-hover:bg-neutral-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div role="alert" className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-800">
              {error}
            </div>
          )}

          {savedNotice && (
            <div role="status" className="mb-6 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* PAGE 1: WELCOME & STAY STYLE */}
            {step === 1 && (
              <motion.section
                key="onboarding-page-1"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#0A0A0A] tracking-tight">
                    {activeStep.title}
                  </h1>
                  <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                    {activeStep.subtitle}
                  </p>
                </div>

                {/* Stay Style Personalization */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-neutral-800">
                      How are you planning to stay? <span className="font-normal text-neutral-500">(optional)</span>
                    </p>
                    {selectedStayLabel && (
                      <span className="text-xs font-medium text-[#7B1E32]">Tailored</span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {STAY_STYLE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const isSelected = stayStyle === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectStayStyle(opt.id)}
                          aria-pressed={isSelected}
                          className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'border-[#7B1E32] bg-[#FDF2F4] ring-1 ring-[#7B1E32]'
                              : 'border-neutral-200 bg-white hover:border-neutral-300'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span
                              className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                                isSelected ? 'bg-[#7B1E32] text-white' : 'bg-neutral-100 text-[#7B1E32]'
                              }`}
                            >
                              <Icon className="w-4 h-4" />
                            </span>
                            {isSelected && <Check className="w-4 h-4 text-[#7B1E32]" />}
                          </div>
                          <p className="font-heading text-xs font-bold text-[#0A0A0A]">{opt.title}</p>
                          <p className="text-[11px] text-neutral-600 mt-1 leading-snug">{opt.detail}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Preferred Port Harcourt District */}
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-neutral-800">
                    Preferred neighborhood <span className="font-normal text-neutral-500">(optional)</span>
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {DISTRICT_OPTIONS.map((district) => {
                      const active = preferredDistrict === district;
                      return (
                        <button
                          key={district}
                          type="button"
                          onClick={() => handleSelectDistrict(district)}
                          aria-pressed={active}
                          className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-[#7B1E32] bg-[#7B1E32] text-white'
                              : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300'
                          }`}
                        >
                          {district}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="divide-y divide-neutral-200 border-y border-neutral-200">
                  <div className="py-3.5 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#FDF2F4] text-[#7B1E32] flex items-center justify-center shrink-0 mt-0.5">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-heading text-sm font-bold text-[#0A0A0A]">
                        01. Verified Daily Shortlets
                      </h2>
                      <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 leading-relaxed">
                        Vetted penthouses, duplexes, and executive suites across Port Harcourt billed transparently per day in NGN, with USD or EUR display anytime.
                      </p>
                    </div>
                  </div>

                  <div className="py-3.5 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#FDF2F4] text-[#7B1E32] flex items-center justify-center shrink-0 mt-0.5">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-heading text-sm font-bold text-[#0A0A0A]">
                        02. Direct Apartment Representative Chat
                      </h2>
                      <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 leading-relaxed">
                        Once your Paystack stay payment confirms, direct messaging opens with your on-site representative until departure.
                      </p>
                    </div>
                  </div>

                  <div className="py-3.5 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-[#FDF2F4] text-[#7B1E32] flex items-center justify-center shrink-0 mt-0.5">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-heading text-sm font-bold text-[#0A0A0A]">
                        03. Personal Dashboard &amp; Express Check-In
                      </h2>
                      <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 leading-relaxed">
                        Save your direct profile photo and check-in credentials once in your private member account.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="min-h-[48px] px-6 py-3 rounded-xl bg-[#7B1E32] hover:bg-[#61010C] text-white font-heading font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Set Up Your Profile</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {!isAuthed && (
                    <Link
                      to="/login?returnTo=/onboarding/2"
                      className="min-h-[48px] px-5 py-3 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-sm font-semibold text-[#0A0A0A] inline-flex items-center justify-center transition-colors whitespace-nowrap shrink-0"
                    >
                      Sign In First
                    </Link>
                  )}
                </div>
              </motion.section>
            )}

            {/* PAGE 2: PROFILE & DIRECT PHOTO */}
            {step === 2 && (
              <motion.section
                key="onboarding-page-2"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="space-y-2 mb-6">
                  <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#0A0A0A] tracking-tight">
                    {activeStep.title}
                  </h1>
                  <p className="text-sm text-neutral-600 leading-relaxed">
                    {activeStep.subtitle}
                  </p>
                </div>

                {!isAuthed && (
                  <div className="mb-6 p-4 rounded-2xl bg-[#FDF2F4] border border-[#F5D0D8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-[#61010C] leading-relaxed">
                      Sign in or create an account so we can save your photo and profile details permanently.
                    </p>
                    <Link
                      to="/login?returnTo=/onboarding/2"
                      className="min-h-[40px] px-4 py-2 rounded-xl bg-[#7B1E32] hover:bg-[#61010C] text-white text-xs font-semibold inline-flex items-center justify-center shrink-0 transition-colors whitespace-nowrap"
                    >
                      Sign In / Create Account
                    </Link>
                  </div>
                )}

                <form onSubmit={(e) => saveStepAndAdvance(e, 3)} className="space-y-6">
                  {/* Direct Photo Upload with Drag & Drop */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingPhoto(true);
                    }}
                    onDragLeave={() => setIsDraggingPhoto(false)}
                    onDrop={handlePhotoDrop}
                    className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center gap-4 transition-colors ${
                      isDraggingPhoto
                        ? 'bg-[#FDF2F4] border-[#7B1E32] border-dashed'
                        : 'bg-white border-neutral-200'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-2xl bg-[#FDF2F4] border border-[#F5D0D8] flex items-center justify-center overflow-hidden text-[#7B1E32] font-heading font-bold text-xl shrink-0">
                      {showAvatar ? (
                        <img
                          src={activeAvatar}
                          alt="Profile preview"
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{avatarInitial}</span>
                      )}
                    </div>

                    <div className="flex-1 space-y-2">
                      <p className="text-sm font-semibold text-[#0A0A0A]">Direct Profile Picture</p>
                      <p className="text-xs text-neutral-600">
                        Drag and drop or select JPEG, PNG, WebP, or GIF up to 4 MB.
                      </p>
                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <input
                          ref={photoInputRef}
                          type="file"
                          accept="image/jpeg,image/png,image/webp,image/gif"
                          onChange={handlePhotoUpload}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          disabled={uploadingPhoto}
                          className="min-h-[40px] px-4 py-2 rounded-xl bg-[#7B1E32] hover:bg-[#61010C] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                        >
                          {uploadingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                          <span>{uploadingPhoto ? 'Uploading…' : showAvatar ? 'Change Photo' : 'Upload Picture'}</span>
                        </button>

                        {activeAvatar && isAuthed && (
                          <button
                            type="button"
                            onClick={removePhoto}
                            disabled={uploadingPhoto}
                            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-neutral-200 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-xs font-semibold text-neutral-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5 sm:col-span-2">
                      <label htmlFor="onb-name" className="block text-xs font-semibold text-neutral-700">
                        Full Legal Name
                      </label>
                      <input
                        id="onb-name"
                        autoComplete="name"
                        value={form.full_name}
                        onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                        placeholder="Adaeze Okafor"
                        className="w-full h-11 px-3.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="onb-phone" className="block text-xs font-semibold text-neutral-700">
                        Phone / WhatsApp Number
                      </label>
                      <input
                        id="onb-phone"
                        type="tel"
                        autoComplete="tel"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        placeholder="+234 800 000 0000"
                        className="w-full h-11 px-3.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="onb-occupation" className="block text-xs font-semibold text-neutral-700">
                        Occupation / Company
                      </label>
                      <input
                        id="onb-occupation"
                        value={form.occupation}
                        onChange={(e) => setForm({ ...form, occupation: e.target.value })}
                        placeholder="e.g. Energy Consultant"
                        className="w-full h-11 px-3.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="onb-city" className="block text-xs font-semibold text-neutral-700">
                        City
                      </label>
                      <input
                        id="onb-city"
                        value={form.city}
                        onChange={(e) => setForm({ ...form, city: e.target.value })}
                        placeholder="Port Harcourt"
                        className="w-full h-11 px-3.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="onb-nationality" className="block text-xs font-semibold text-neutral-700">
                        Nationality / Country
                      </label>
                      <input
                        id="onb-nationality"
                        value={form.nationality}
                        onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                        placeholder="Nigeria"
                        className="w-full h-11 px-3.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => goToStep(3)}
                      className="min-h-[44px] px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-[#0A0A0A] cursor-pointer text-center whitespace-nowrap"
                    >
                      Skip this step
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[48px] px-6 py-3 rounded-xl bg-[#7B1E32] hover:bg-[#61010C] text-white font-heading font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-55 whitespace-nowrap shrink-0"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Saving…</span>
                        </>
                      ) : (
                        <>
                          <span>{isAuthed ? 'Save & Continue' : 'Continue'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </motion.section>
            )}

            {/* PAGE 3: VERIFICATION CREDENTIALS */}
            {step === 3 && (
              <motion.section
                key="onboarding-page-3"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <div className="space-y-2 mb-5">
                  <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#0A0A0A] tracking-tight">
                    {activeStep.title}
                  </h1>
                  <p className="text-sm text-neutral-600 leading-relaxed">
                    {activeStep.subtitle}
                  </p>
                </div>

                {/* Live Express Check-In Readiness Bar */}
                <div className="mb-6 p-4 rounded-2xl bg-white border border-neutral-200 space-y-2">
                  <div className="flex items-center justify-between gap-3 text-xs">
                    <span className="font-semibold text-[#0A0A0A]">Express Check-In Readiness</span>
                    <span className="font-semibold text-[#7B1E32] tabular-nums">
                      {savedCredentialsCount} of 6 guest details saved
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className="h-full bg-[#7B1E32] rounded-full transition-[width] duration-300 ease-out"
                      style={{ width: `${readinessPct}%` }}
                    />
                  </div>
                </div>

                <form onSubmit={(e) => saveStepAndAdvance(e, 4)} className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="onb-id-type" className="block text-xs font-semibold text-neutral-700">
                        Identification Document Type
                      </label>
                      <select
                        id="onb-id-type"
                        value={form.id_type}
                        onChange={(e) => setForm({ ...form, id_type: e.target.value })}
                        className="w-full h-11 px-3.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15"
                      >
                        <option value="">Select ID document</option>
                        {ID_TYPE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="onb-id-number" className="block text-xs font-semibold text-neutral-700">
                        ID / Passport Number
                      </label>
                      <input
                        id="onb-id-number"
                        value={form.id_number}
                        onChange={(e) => setForm({ ...form, id_number: e.target.value })}
                        placeholder="Enter ID reference number"
                        className="w-full h-11 px-3.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#0A0A0A] tabular-nums focus:outline-none focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="onb-emg-name" className="block text-xs font-semibold text-neutral-700">
                        Emergency Contact Name
                      </label>
                      <input
                        id="onb-emg-name"
                        value={form.emergency_contact_name}
                        onChange={(e) => setForm({ ...form, emergency_contact_name: e.target.value })}
                        placeholder="Next of kin / contact person"
                        className="w-full h-11 px-3.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="onb-emg-phone" className="block text-xs font-semibold text-neutral-700">
                        Emergency Contact Phone
                      </label>
                      <input
                        id="onb-emg-phone"
                        type="tel"
                        value={form.emergency_contact_phone}
                        onChange={(e) => setForm({ ...form, emergency_contact_phone: e.target.value })}
                        placeholder="+234 800 000 0000"
                        className="w-full h-11 px-3.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15"
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <label htmlFor="onb-bio" className="block text-xs font-semibold text-neutral-700">
                        Check-In &amp; Stay Preferences
                      </label>
                      <textarea
                        id="onb-bio"
                        rows={3}
                        value={form.bio}
                        onChange={(e) => setForm({ ...form, bio: e.target.value })}
                        placeholder="Preferred check-in times, airport pickup notes, or stay preferences…"
                        className="w-full p-3.5 rounded-xl border border-neutral-300 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-2 focus:ring-[#7B1E32]/15 resize-none"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => goToStep(4)}
                      className="min-h-[44px] px-4 py-2 text-xs font-semibold text-neutral-600 hover:text-[#0A0A0A] cursor-pointer text-center whitespace-nowrap"
                    >
                      Finish later
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="min-h-[48px] px-6 py-3 rounded-xl bg-[#7B1E32] hover:bg-[#61010C] text-white font-heading font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-55 whitespace-nowrap shrink-0"
                    >
                      {saving ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Saving…</span>
                        </>
                      ) : (
                        <>
                          <span>{isAuthed ? 'Complete Onboarding' : 'Continue'}</span>
                          <ArrowRight className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </motion.section>
            )}

            {/* PAGE 4: READY TO EXPLORE */}
            {step === 4 && (
              <motion.section
                key="onboarding-page-4"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center mb-3">
                    <Check className="w-6 h-6" />
                  </div>
                  <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#0A0A0A] tracking-tight">
                    {activeStep.title}
                  </h1>
                  <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
                    {activeStep.subtitle}
                  </p>
                </div>

                {/* Member Pass Card */}
                <div className="p-5 rounded-2xl bg-white border border-neutral-200 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#FDF2F4] border border-[#F5D0D8] flex items-center justify-center overflow-hidden text-[#7B1E32] font-heading font-bold text-lg shrink-0">
                      {showAvatar ? (
                        <img
                          src={activeAvatar}
                          alt={form.full_name || 'Member photo'}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarFailed(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{avatarInitial}</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="font-heading text-base font-bold text-[#0A0A0A] truncate">
                        {form.full_name || user?.email?.split('@')[0] || '7even Homes Guest'}
                      </p>
                      <p className="text-xs text-neutral-600 mt-0.5 truncate tabular-nums">
                        {[
                          form.city || 'Port Harcourt',
                          `${savedCredentialsCount} of 6 guest details saved`,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    {savedCredentialsCount < 6 && (
                      <button
                        type="button"
                        onClick={() => goToStep(2)}
                        className="min-h-[40px] px-3 text-xs font-semibold text-[#7B1E32] hover:underline shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        Complete now
                      </button>
                    )}
                  </div>

                  {(selectedStayLabel || preferredDistrict) && (
                    <div className="pt-3 border-t border-neutral-100 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-600">
                      {selectedStayLabel && (
                        <span>
                          Stay style: <strong className="text-[#0A0A0A]">{selectedStayLabel}</strong>
                        </span>
                      )}
                      {preferredDistrict && (
                        <span>
                          Neighborhood: <strong className="text-[#0A0A0A]">{preferredDistrict}</strong>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Next Steps */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      markOnboardingComplete(
                        preferredDistrict
                          ? `/search?type=short-term&q=${encodeURIComponent(preferredDistrict)}`
                          : '/search?type=short-term'
                      )
                    }
                    className="min-h-[52px] px-5 py-3 rounded-xl bg-[#7B1E32] hover:bg-[#61010C] text-white font-heading font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer sm:col-span-2 whitespace-nowrap"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>
                      {preferredDistrict ? `Browse ${preferredDistrict} Shortlets` : 'Browse Daily Shortlets'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => markOnboardingComplete(isAuthed ? dashboardHref : '/login?returnTo=/dashboard')}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-[#0A0A0A] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <KeyRound className="w-4 h-4 text-[#7B1E32]" />
                    <span>{isAuthed ? 'Open My Dashboard' : 'Sign In / Create Account'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => markOnboardingComplete('/become-host')}
                    className="min-h-[48px] px-4 py-2.5 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-[#0A0A0A] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Camera className="w-4 h-4 text-[#7B1E32]" />
                    <span>List a Property</span>
                  </button>
                </div>
              </motion.section>
            )}
          </AnimatePresence>
        </div>

        {/* Quiet Footer Row */}
        <footer className="w-full max-w-xl mx-auto mt-10 pt-5 border-t border-neutral-200 flex flex-wrap items-center justify-between gap-3 text-xs text-neutral-500">
          <span>7even Homes · Port Harcourt Shortlets</span>
          <div className="flex items-center gap-4">
            <Link to="/" className="hover:text-[#0A0A0A] transition-colors">
              Home
            </Link>
            <Link to="/support" className="hover:text-[#0A0A0A] transition-colors">
              Support
            </Link>
          </div>
        </footer>
      </main>
    </div>
  );
}
