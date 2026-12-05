/**
 * User Dashboard — 7even Homes
 * Per-user private dashboard with direct profile photo, credentials, security, and stays.
 */
import React, { useState, useEffect, useRef, useCallback } from 'react';
import Navbar from '@/components/layout/Navbar';
import BackButton from '@/components/ui/BackButton';
import Footer from '@/components/layout/Footer';
import { motion } from 'motion/react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CalendarDays, Search, Headphones, Building2, Clock, MapPin, CheckCircle2,
  Loader2, Camera, Upload, MessageSquare, Save, ShieldCheck, KeyRound,
  Eye, EyeOff, Trash2, Copy, Check, AlertCircle, Lock, ArrowRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { api, type User as AppUser } from '@/services/api';
import {
  CURRENCY_OPTIONS,
  type CurrencyCode,
  formatCurrency,
  useCurrency,
} from '@/lib/utils/currency';

interface UserBooking {
  id: string;
  propertyId: string;
  propertyTitle: string;
  neighborhood: string;
  image: string;
  status: 'active' | 'upcoming' | 'pending' | 'confirmed' | 'completed' | 'cancelled';
  paymentStatus: string;
  checkIn: string;
  checkOut: string;
  price: number;
}

interface CredentialForm {
  full_name: string;
  phone: string;
  avatar_url: string;
  bio: string;
  address: string;
  city: string;
  nationality: string;
  occupation: string;
  id_type: string;
  id_number: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
}

const EMPTY_FORM: CredentialForm = {
  full_name: '',
  phone: '',
  avatar_url: '',
  bio: '',
  address: '',
  city: '',
  nationality: '',
  occupation: '',
  id_type: '',
  id_number: '',
  emergency_contact_name: '',
  emergency_contact_phone: '',
};

const ID_TYPE_OPTIONS = [
  'National ID (NIN)',
  'International Passport',
  "Driver's Licence",
  "Voter's Card",
  'Corporate ID',
];

function userToForm(u: Partial<AppUser> | null): CredentialForm {
  return {
    full_name: u?.full_name || '',
    phone: u?.phone || '',
    avatar_url: u?.avatar_url || '',
    bio: u?.bio || '',
    address: u?.address || '',
    city: u?.city || '',
    nationality: u?.nationality || '',
    occupation: u?.occupation || '',
    id_type: u?.id_type || '',
    id_number: u?.id_number || '',
    emergency_contact_name: u?.emergency_contact_name || '',
    emergency_contact_phone: u?.emergency_contact_phone || '',
  };
}

export default function UserDashboard() {
  const { userId: routeUserId } = useParams<{ userId?: string }>();
  const navigate = useNavigate();

  const [currency, setCurrency] = useCurrency();
  const [currencySaved, setCurrencySaved] = useState(false);
  const [isAuthed, setIsAuthed] = useState<boolean>(() => api.isLoggedIn());
  const [user, setUser] = useState<AppUser | null>(() => api.getStoredUser());
  const [bookings, setBookings] = useState<UserBooking[]>([]);
  const [activePaidConvs, setActivePaidConvs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [accessNotice, setAccessNotice] = useState('');

  const [profileForm, setProfileForm] = useState<CredentialForm>(() => userToForm(api.getStoredUser()));
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaved, setPasswordSaved] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);

  const loadDashboardData = useCallback(async () => {
    const loggedIn = api.isLoggedIn();
    setIsAuthed(loggedIn);
    if (!loggedIn) {
      setUser(null);
      setBookings([]);
      setActivePaidConvs(0);
      setProfileForm(EMPTY_FORM);
      setLoading(false);
      return;
    }

    setLoading(true);
    setPageError('');
    try {
      const { user: fetchedUser } = await api.getMyProfile();
      if (fetchedUser) {
        setUser(fetchedUser);
        setProfileForm(userToForm(fetchedUser));
        setAvatarFailed(false);
        localStorage.setItem('7even_user', JSON.stringify(fetchedUser));

        if (!routeUserId && fetchedUser.id) {
          navigate(`/dashboard/${encodeURIComponent(fetchedUser.id)}`, { replace: true });
        } else if (routeUserId && fetchedUser.id && routeUserId !== fetchedUser.id) {
          setAccessNotice('You were redirected to your own private dashboard.');
          navigate(`/dashboard/${encodeURIComponent(fetchedUser.id)}`, { replace: true });
        }
      }
    } catch (err: any) {
      const stored = api.getStoredUser();
      if (stored) {
        setUser(stored);
        setProfileForm(userToForm(stored));
      } else {
        setPageError(err?.message || 'Your profile could not load. Please refresh to retry.');
      }
    }

    try {
      const data = await api.getBookings();
      if (Array.isArray(data.bookings)) {
        const mapped = data.bookings.slice(0, 6).map((b: any) => {
          const prop = b.properties;
          let images: string[] = [];
          try {
            images = Array.isArray(prop?.images) ? prop.images : JSON.parse(prop?.images || '[]');
          } catch {
            images = [];
          }
          return {
            id: b.id,
            propertyId: b.property_id,
            propertyTitle: prop?.title || b.property_name || 'Shortlet Residence',
            neighborhood: prop?.neighborhood || '',
            image: images[0] || '/images/ph-penthouse-living.jpg',
            status: (b.status || 'pending').toLowerCase(),
            paymentStatus: (b.payment_status || 'unpaid').toLowerCase(),
            checkIn: b.check_in_date || b.created_at?.split('T')[0] || '—',
            checkOut: b.check_out_date || '—',
            price: Number(b.total_amount || b.price || 0),
          } as UserBooking;
        });
        setBookings(mapped);
      }
    } catch {
      setPageError((prev) => prev || 'Your bookings could not load right now.');
    }

    api.getMessengerConversations()
      .then((m) => setActivePaidConvs(Array.isArray(m.conversations) ? m.conversations.length : 0))
      .catch(() => setActivePaidConvs(0))
      .finally(() => setLoading(false));
  }, [navigate, routeUserId]);

  useEffect(() => {
    void loadDashboardData();
  }, [loadDashboardData]);

  useEffect(() => {
    const onAuthChange = () => {
      const loggedIn = api.isLoggedIn();
      setIsAuthed(loggedIn);
      if (!loggedIn) {
        setUser(null);
        setBookings([]);
        setActivePaidConvs(0);
        setProfileForm(EMPTY_FORM);
      } else {
        const stored = api.getStoredUser();
        if (stored) {
          setUser(stored);
          setAvatarFailed(false);
        }
      }
    };
    window.addEventListener('7even-auth', onAuthChange);
    return () => window.removeEventListener('7even-auth', onAuthChange);
  }, []);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.full_name.trim()) {
      setPageError('Please enter your full name.');
      return;
    }
    setSavingProfile(true);
    setProfileSaved(false);
    setPageError('');
    try {
      const { user: updated } = await api.updateMyProfile({
        full_name: profileForm.full_name,
        phone: profileForm.phone,
        bio: profileForm.bio,
        city: profileForm.city,
        nationality: profileForm.nationality,
        occupation: profileForm.occupation,
        id_type: profileForm.id_type,
        id_number: profileForm.id_number,
        emergency_contact_name: profileForm.emergency_contact_name,
        emergency_contact_phone: profileForm.emergency_contact_phone,
      });
      if (updated?.id) {
        localStorage.setItem(`7even_onboarding_done_${updated.id}`, '1');
      }
      setUser(updated);
      setProfileForm(userToForm(updated));
      setAvatarFailed(false);
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 3000);
    } catch (err: any) {
      setPageError(err?.message || 'Your changes could not be saved.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setPageError('');
    setProfileSaved(false);
    const previousAvatar = profileForm.avatar_url;
    try {
      const { urls } = await api.uploadImages([file]);
      const url = urls[0];
      if (!url) throw new Error('No image URL returned');
      setProfileForm((prev) => ({ ...prev, avatar_url: url }));
      setAvatarFailed(false);
      const { user: updated } = await api.updateMyProfile({ avatar_url: url });
      setUser(updated);
      setProfileForm(userToForm(updated));
      setProfileSaved(true);
      setTimeout(() => setProfileSaved(false), 2500);
    } catch (err: any) {
      setProfileForm((prev) => ({ ...prev, avatar_url: previousAvatar }));
      setPageError(err?.message ? `Photo upload failed: ${err.message}` : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const removePhoto = async () => {
    setUploadingPhoto(true);
    setPageError('');
    try {
      const { user: updated } = await api.updateMyProfile({ avatar_url: '' });
      setUser(updated);
      setProfileForm(userToForm(updated));
      setAvatarFailed(false);
    } catch (err: any) {
      setPageError(err?.message || 'Could not remove profile picture.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSaved(false);
    if (!currentPassword) {
      setPasswordError('Enter your current password.');
      return;
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      setPasswordError('New password must be between 8 and 128 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }
    setSavingPassword(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordSaved(true);
      setTimeout(() => setPasswordSaved(false), 3000);
    } catch (err: any) {
      setPasswordError(err?.message || 'Could not update password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const copyPersonalUrl = () => {
    if (!user?.id) return;
    const shareUrl = `${window.location.origin}/dashboard/${encodeURIComponent(user.id)}`;
    navigator.clipboard?.writeText(shareUrl).then(() => {
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    }).catch(() => {});
  };

  const displayName = user?.full_name || profileForm.full_name || user?.email?.split('@')[0] || 'My Account';
  const activeAvatar = profileForm.avatar_url || user?.avatar_url || '';
  const showDirectImage = Boolean(activeAvatar && !avatarFailed);
  const avatarInitial = displayName.charAt(0).toUpperCase();

  const completedCredentialsCount = [
    profileForm.full_name,
    profileForm.phone,
    activeAvatar,
    profileForm.id_type,
    profileForm.id_number,
    profileForm.emergency_contact_name,
  ].filter((v) => String(v || '').trim().length > 0).length;

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-900 border-amber-200',
    confirmed: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    active: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    upcoming: 'bg-amber-50 text-amber-900 border-amber-200',
    completed: 'bg-slate-100 text-slate-800 border-slate-200',
    cancelled: 'bg-red-50 text-red-800 border-red-200',
  };

  if (!isAuthed) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-[#FDFDFC] pt-24 sm:pt-32 pb-16 px-4 sm:px-6">
          <div className="max-w-lg mx-auto bg-white rounded-3xl border border-gray-200 p-8 sm:p-10 text-center shadow-sm">
            <div className="w-14 h-14 rounded-2xl bg-[#FDF2F4] border border-[#F5D0D8] flex items-center justify-center mx-auto mb-5 text-[#7B1E32]">
              <Lock size={24} />
            </div>
            <h1 className="font-heading text-2xl font-bold text-[#0A0A0A] mb-2">
              Sign in to your personal dashboard
            </h1>
            <p className="text-sm text-gray-600 leading-relaxed mb-7">
              Every 7even Homes member gets a dedicated dashboard to upload a profile picture, save verification credentials, and manage daily shortlet stays.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link
                to={`/login?returnTo=${encodeURIComponent('/dashboard')}`}
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-sm font-semibold transition-colors"
              >
                <span>Sign In / Sign Up</span>
                <ArrowRight size={15} />
              </Link>
              <Link
                to="/search"
                className="inline-flex items-center justify-center h-11 px-6 rounded-xl border border-gray-200 hover:bg-gray-50 text-sm font-semibold text-gray-800 transition-colors"
              >
                Browse Shortlets
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="min-h-screen bg-[#FDFDFC]"
      >
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-28 pb-16">
          <BackButton className="mb-5" />

          {accessNotice && (
            <div role="status" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              {accessNotice}
            </div>
          )}

          {pageError && (
            <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex items-center gap-2">
              <AlertCircle size={16} className="shrink-0" />
              <span>{pageError}</span>
            </div>
          )}

          {/* Direct Profile Hero Header */}
          <section className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 mb-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#FDF2F4] border border-[#F5D0D8] flex items-center justify-center overflow-hidden text-[#7B1E32] font-heading font-bold text-2xl">
                    {showDirectImage ? (
                      <img
                        src={activeAvatar}
                        alt={`${displayName} profile photo`}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{avatarInitial}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Upload profile photo"
                    onClick={() => photoInputRef.current?.click()}
                    disabled={uploadingPhoto}
                    className="absolute -bottom-1.5 -right-1.5 w-9 h-9 bg-[#7B1E32] hover:bg-[#9B2C44] rounded-full flex items-center justify-center text-white shadow-md cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {uploadingPhoto ? <Loader2 size={14} className="animate-spin" /> : <Camera size={14} />}
                  </button>
                </div>

                <div className="min-w-0">
                  <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A] truncate">
                    {displayName}
                  </h1>
                  <p className="text-sm text-gray-600 mt-1 truncate">
                    {user?.email || 'Member account'}
                    {user?.role ? ` · ${user.role === 'admin' ? 'Administrator' : user.role === 'host' ? 'Host Member' : 'Guest Member'}` : ''}
                    {user?.created_at && Number.isFinite(new Date(user.created_at).getFullYear())
                      ? ` · Member since ${new Date(user.created_at).getFullYear()}`
                      : ''}
                  </p>
                  {user?.id && (
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-600 tabular-nums">
                      <span>Workspace ID: {user.id.slice(0, 12)}</span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={copyPersonalUrl}
                        className="inline-flex items-center gap-1 font-semibold text-[#7B1E32] hover:underline cursor-pointer"
                      >
                        {copiedId ? <Check size={12} /> : <Copy size={12} />}
                        <span>{copiedId ? 'Copied dashboard link' : 'Copy personal dashboard link'}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                {user?.role === 'host' || user?.role === 'admin' ? (
                  <Link
                    to="/host/dashboard"
                    className="inline-flex items-center justify-center h-11 px-5 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-xs font-semibold text-[#0A0A0A] transition-colors whitespace-nowrap"
                  >
                    Host Workspace
                  </Link>
                ) : null}
                {user?.role === 'admin' && (
                  <Link
                    to="/admin/dashboard"
                    className="inline-flex items-center justify-center h-11 px-5 rounded-xl border border-[#F5D0D8] bg-[#FDF2F4] hover:bg-rose-100 text-xs font-semibold text-[#7B1E32] transition-colors whitespace-nowrap"
                  >
                    Admin Panel
                  </Link>
                )}
                <Link
                  to="/search"
                  className="inline-flex items-center justify-center gap-2 h-11 px-5 bg-[#7B1E32] hover:bg-[#9B2C44] text-white font-semibold text-xs rounded-xl transition-colors whitespace-nowrap"
                >
                  <Search size={14} />
                  <span>Browse Shortlets</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Summary Row */}
          <section aria-label="Account summary" className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
            <Link
              to="/bookings"
              className="bg-white p-5 rounded-2xl border border-gray-200 hover:border-gray-300 transition-colors flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs font-semibold text-gray-600">Confirmed & active stays</p>
                <p className="text-2xl font-bold text-[#0A0A0A] mt-1 tabular-nums">
                  {bookings.filter((b) => b.status === 'active' || b.status === 'confirmed').length}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-[#FDF2F4] text-[#7B1E32] flex items-center justify-center shrink-0">
                <CalendarDays size={20} />
              </div>
            </Link>

            <div className="bg-white p-5 rounded-2xl border border-gray-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-gray-600">Credentials completed</p>
                <p className="text-2xl font-bold text-[#0A0A0A] mt-1 tabular-nums">
                  {completedCredentialsCount} / 6
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {completedCredentialsCount === 6
                    ? 'All guest details saved'
                    : 'Update remaining details below'}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                <ShieldCheck size={20} />
              </div>
            </div>

            <Link
              to={activePaidConvs > 0 ? '/messages' : '/support'}
              className="bg-white p-5 rounded-2xl border border-gray-200 hover:border-gray-300 transition-colors flex items-center justify-between gap-4"
            >
              <div>
                <p className="text-xs font-semibold text-gray-600">
                  {activePaidConvs > 0 ? 'Active rep chats' : 'Guest support'}
                </p>
                <p className="text-2xl font-bold text-[#0A0A0A] mt-1 tabular-nums">
                  {activePaidConvs > 0 ? activePaidConvs : '24/7'}
                </p>
              </div>
              <div className="w-11 h-11 rounded-xl bg-gray-100 text-gray-700 flex items-center justify-center shrink-0">
                {activePaidConvs > 0 ? <MessageSquare size={20} /> : <Headphones size={20} />}
              </div>
            </Link>
          </section>

          {/* Main Workspace Grid: Left Credentials & Picture, Right Password & Stays */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Profile Photo + Credentials Form */}
            <section className="lg:col-span-7 bg-white rounded-3xl border border-gray-200 p-6 sm:p-8">
              <div className="border-b border-gray-100 pb-5 mb-6">
                <h2 className="font-heading text-xl font-bold text-[#0A0A0A]">
                  Personal Profile &amp; Verification Credentials
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  Upload your picture as your direct profile photo and save your guest verification details for faster check-in.
                </p>
              </div>

              {/* Direct Profile Picture Uploader */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 mb-6 border-b border-gray-100">
                <div className="w-20 h-20 rounded-2xl bg-[#FDF2F4] border border-[#F5D0D8] flex items-center justify-center overflow-hidden text-[#7B1E32] font-heading font-bold text-2xl shrink-0">
                  {showDirectImage ? (
                    <img
                      src={activeAvatar}
                      alt={`${displayName} profile preview`}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{avatarInitial}</span>
                  )}
                </div>

                <div className="flex-1 space-y-2.5">
                  <p className="text-sm font-semibold text-[#0A0A0A]">Direct Profile Picture</p>
                  <p className="text-xs text-gray-600">
                    JPEG, PNG, WebP, or GIF up to 4 MB. Applying a photo updates your header avatar immediately.
                  </p>
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <input
                      ref={photoInputRef}
                      id="dashboard-photo-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => photoInputRef.current?.click()}
                      disabled={uploadingPhoto}
                      className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {uploadingPhoto ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                      <span>{uploadingPhoto ? 'Uploading…' : 'Upload Picture'}</span>
                    </button>

                    {activeAvatar && (
                      <button
                        type="button"
                        onClick={removePhoto}
                        disabled={uploadingPhoto}
                        className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-gray-200 hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-xs font-semibold text-gray-700 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 size={13} />
                        <span>Remove Photo</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <form onSubmit={saveProfile} className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="cred-full-name" className="block text-xs font-semibold text-gray-700">
                      Full Legal Name
                    </label>
                    <input
                      id="cred-full-name"
                      autoComplete="name"
                      required
                      value={profileForm.full_name}
                      onChange={(e) => setProfileForm({ ...profileForm, full_name: e.target.value })}
                      placeholder="Your full name"
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="cred-phone" className="block text-xs font-semibold text-gray-700">
                      Phone / WhatsApp Number
                    </label>
                    <input
                      id="cred-phone"
                      type="tel"
                      autoComplete="tel"
                      value={profileForm.phone}
                      onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                      placeholder="+234 800 000 0000"
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="cred-email" className="block text-xs font-semibold text-gray-700">
                      Account Email (verified)
                    </label>
                    <input
                      id="cred-email"
                      type="email"
                      value={user?.email || ''}
                      readOnly
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-gray-50 text-sm text-gray-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="cred-occupation" className="block text-xs font-semibold text-gray-700">
                      Occupation / Company
                    </label>
                    <input
                      id="cred-occupation"
                      value={profileForm.occupation}
                      onChange={(e) => setProfileForm({ ...profileForm, occupation: e.target.value })}
                      placeholder="e.g. Energy Consultant"
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="cred-city" className="block text-xs font-semibold text-gray-700">
                      City
                    </label>
                    <input
                      id="cred-city"
                      value={profileForm.city}
                      onChange={(e) => setProfileForm({ ...profileForm, city: e.target.value })}
                      placeholder="Port Harcourt"
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32]"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="cred-nationality" className="block text-xs font-semibold text-gray-700">
                      Nationality / Country
                    </label>
                    <input
                      id="cred-nationality"
                      value={profileForm.nationality}
                      onChange={(e) => setProfileForm({ ...profileForm, nationality: e.target.value })}
                      placeholder="Nigeria"
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32]"
                    />
                  </div>

                </div>

                {/* Government ID & Emergency Credentials */}
                <div className="pt-5 border-t border-gray-100">
                  <h3 className="font-heading text-base font-bold text-[#0A0A0A] mb-1">
                    Identity &amp; Emergency Credentials
                  </h3>
                  <p className="text-xs text-gray-600 mb-4">
                    Stored privately on your member account to streamline shortlet check-in verification.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="cred-id-type" className="block text-xs font-semibold text-gray-700">
                        Identification Document Type
                      </label>
                      <select
                        id="cred-id-type"
                        value={profileForm.id_type}
                        onChange={(e) => setProfileForm({ ...profileForm, id_type: e.target.value })}
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32]"
                      >
                        <option value="">Select ID document</option>
                        {ID_TYPE_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>{opt}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="cred-id-number" className="block text-xs font-semibold text-gray-700">
                        ID / Passport Number
                      </label>
                      <input
                        id="cred-id-number"
                        value={profileForm.id_number}
                        onChange={(e) => setProfileForm({ ...profileForm, id_number: e.target.value })}
                        placeholder="Enter ID reference number"
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-[#0A0A0A] tabular-nums focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="cred-emg-name" className="block text-xs font-semibold text-gray-700">
                        Emergency Contact Name
                      </label>
                      <input
                        id="cred-emg-name"
                        value={profileForm.emergency_contact_name}
                        onChange={(e) => setProfileForm({ ...profileForm, emergency_contact_name: e.target.value })}
                        placeholder="Next of kin / contact person"
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="cred-emg-phone" className="block text-xs font-semibold text-gray-700">
                        Emergency Contact Phone
                      </label>
                      <input
                        id="cred-emg-phone"
                        type="tel"
                        value={profileForm.emergency_contact_phone}
                        onChange={(e) => setProfileForm({ ...profileForm, emergency_contact_phone: e.target.value })}
                        placeholder="+234 800 000 0000"
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32]"
                      />
                    </div>

                    <div className="space-y-1.5 sm:col-span-2">
                      <label htmlFor="cred-bio" className="block text-xs font-semibold text-gray-700">
                        About You / Check-In Preferences
                      </label>
                      <textarea
                        id="cred-bio"
                        rows={3}
                        value={profileForm.bio}
                        onChange={(e) => setProfileForm({ ...profileForm, bio: e.target.value })}
                        placeholder="Share arrival preferences or a short introduction for apartment representatives…"
                        className="w-full p-3.5 rounded-xl border border-gray-200 bg-white text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32] resize-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="h-11 px-6 bg-[#7B1E32] hover:bg-[#9B2C44] text-white font-semibold text-xs rounded-xl transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {savingProfile ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                    <span>{savingProfile ? 'Saving…' : 'Save Credentials & Profile'}</span>
                  </button>

                  {profileSaved && (
                    <span role="status" className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
                      <CheckCircle2 size={14} />
                      <span>Profile &amp; credentials saved</span>
                    </span>
                  )}
                </div>
              </form>
            </section>

            {/* Right Column: User Preferences + Password Security + My Stays */}
            <div className="lg:col-span-5 space-y-8">
              {/* Currency & Display Settings */}
              <section className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-[#0A0A0A]">
                      Display Currency Settings
                    </h2>
                    <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                      Base plans are priced in Nigerian Naira (₦). Choose your preferred currency for viewing rates across 7even Homes.
                    </p>
                  </div>
                  {currencySaved && (
                    <span role="status" className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1 shrink-0">
                      <CheckCircle2 size={14} />
                      <span>Saved</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Preferred display currency">
                  {CURRENCY_OPTIONS.map((opt) => {
                    const active = currency === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setCurrency(opt.code as CurrencyCode);
                          setCurrencySaved(true);
                          setTimeout(() => setCurrencySaved(false), 2000);
                        }}
                        className={cn(
                          'p-3 rounded-2xl border text-left transition-all cursor-pointer min-h-[68px] flex flex-col justify-between',
                          active
                            ? 'bg-[#FDF2F4] border-[#7B1E32] text-[#7B1E32] shadow-xs'
                            : 'bg-white border-gray-200 hover:border-gray-300 text-[#0A0A0A]'
                        )}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-base font-bold">{opt.symbol}</span>
                          <span className="text-xs font-bold">{opt.code}</span>
                        </div>
                        <span className="text-[11px] text-gray-600 truncate mt-1">
                          {opt.code === 'NGN' ? 'Base plan' : opt.label.split(' ')[0]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Account Security Credentials */}
              <section className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-[#FDF2F4] text-[#7B1E32] flex items-center justify-center shrink-0">
                    <KeyRound size={18} />
                  </div>
                  <div>
                    <h2 className="font-heading text-lg font-bold text-[#0A0A0A]">Password &amp; Security</h2>
                    <p className="text-xs text-gray-600">Update your sign-in password</p>
                  </div>
                </div>

                {user?.has_password === false ? (
                  <p className="text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-xl p-4 leading-relaxed">
                    Your account signs in with Google. Password updates are managed directly through your Google account.
                  </p>
                ) : (
                  <form onSubmit={handlePasswordChange} className="space-y-4">
                    {passwordError && (
                      <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                        {passwordError}
                      </p>
                    )}

                    <div className="space-y-1.5">
                      <label htmlFor="sec-current-pw" className="block text-xs font-semibold text-gray-700">
                        Current Password
                      </label>
                      <div className="relative">
                        <input
                          id="sec-current-pw"
                          type={showPasswords ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          placeholder="Enter current password"
                          className="w-full h-11 pl-3.5 pr-11 rounded-xl border border-gray-200 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32]"
                        />
                        <button
                          type="button"
                          aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                          onClick={() => setShowPasswords((v) => !v)}
                          className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-gray-600 hover:text-[#0A0A0A] cursor-pointer"
                        >
                          {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="sec-new-pw" className="block text-xs font-semibold text-gray-700">
                        New Password (8+ characters)
                      </label>
                      <input
                        id="sec-new-pw"
                        type={showPasswords ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Create a strong password"
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="sec-confirm-pw" className="block text-xs font-semibold text-gray-700">
                        Confirm New Password
                      </label>
                      <input
                        id="sec-confirm-pw"
                        type={showPasswords ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter new password"
                        className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-sm text-[#0A0A0A] focus:outline-none focus:border-[#7B1E32] focus:ring-1 focus:ring-[#7B1E32]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <button
                        type="submit"
                        disabled={savingPassword}
                        className="h-11 px-5 rounded-xl bg-[#0A0A0A] hover:bg-neutral-800 text-white text-xs font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
                      >
                        {savingPassword ? <Loader2 size={14} className="animate-spin" /> : <KeyRound size={14} />}
                        <span>{savingPassword ? 'Updating…' : 'Update Password'}</span>
                      </button>

                      {passwordSaved && (
                        <span role="status" className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
                          <CheckCircle2 size={14} />
                          <span>Password updated</span>
                        </span>
                      )}
                    </div>
                  </form>
                )}
              </section>

              {/* Recent Shortlet Stays */}
              <section className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8">
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-[#0A0A0A]">My Shortlet Stays</h2>
                    <p className="text-xs text-gray-600 mt-0.5">Recent daily reservations</p>
                  </div>
                  <Link
                    to="/bookings"
                    className="text-xs font-semibold text-[#7B1E32] hover:underline whitespace-nowrap"
                  >
                    View all →
                  </Link>
                </div>

                {loading ? (
                  <div className="py-10 text-center">
                    <Loader2 className="animate-spin text-[#7B1E32] mx-auto mb-2" size={22} />
                    <p className="text-xs text-gray-600">Loading your stays…</p>
                  </div>
                ) : bookings.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-200 py-10 px-6 text-center">
                    <Building2 size={24} className="text-gray-400 mx-auto mb-2" />
                    <h3 className="text-sm font-bold text-[#0A0A0A] mb-1">No stays booked yet</h3>
                    <p className="text-xs text-gray-600 mb-5">
                      Explore verified Port Harcourt shortlets available per day.
                    </p>
                    <Link
                      to="/search"
                      className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-xs font-semibold transition-colors"
                    >
                      <Search size={13} />
                      <span>Explore Shortlets</span>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {bookings.map((booking) => {
                      const isPaidActive =
                        booking.paymentStatus === 'paid' && ['confirmed', 'active'].includes(booking.status);
                      return (
                        <div
                          key={booking.id}
                          className="rounded-2xl border border-gray-200 p-3.5 flex items-center gap-3.5 hover:border-gray-300 transition-colors"
                        >
                          <Link
                            to={`/listing/${booking.propertyId}`}
                            className="w-16 h-16 rounded-xl overflow-hidden bg-gray-100 shrink-0 block"
                          >
                            <img
                              src={booking.image}
                              alt={booking.propertyTitle}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </Link>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-sm font-bold text-[#0A0A0A] truncate">
                                <Link to={`/listing/${booking.propertyId}`} className="hover:text-[#7B1E32]">
                                  {booking.propertyTitle}
                                </Link>
                              </h3>
                              <span className={cn(
                                'px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap shrink-0',
                                statusColors[booking.status] || 'bg-gray-50 text-gray-700 border-gray-200'
                              )}>
                                {booking.status}
                              </span>
                            </div>
                            <p className="text-xs text-gray-600 mt-1 flex items-center gap-1.5 tabular-nums truncate">
                              <Clock size={11} className="shrink-0" />
                              <span>{booking.checkIn} → {booking.checkOut}</span>
                              {booking.neighborhood && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <MapPin size={11} className="shrink-0" />
                                  <span className="truncate">{booking.neighborhood}</span>
                                </>
                              )}
                            </p>
                            <div className="flex items-center justify-between gap-2 mt-2 text-xs">
                              <span className="font-bold text-[#0A0A0A] tabular-nums">
                                {formatCurrency(booking.price)}
                              </span>
                              <div className="flex items-center gap-3">
                                {isPaidActive && (
                                  <Link
                                    to={`/messages?bookingId=${encodeURIComponent(booking.id)}`}
                                    className="font-semibold text-[#7B1E32] hover:underline inline-flex items-center gap-1"
                                  >
                                    <MessageSquare size={12} />
                                    <span>Message Rep</span>
                                  </Link>
                                )}
                                <Link to={`/listing/${booking.propertyId}`} className="font-semibold text-gray-700 hover:text-[#7B1E32]">
                                  View →
                                </Link>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </div>
          </div>
        </main>
        <Footer />
      </motion.div>
    </>
  );
}
