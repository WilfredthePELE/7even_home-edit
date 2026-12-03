/**
 * User Dashboard — 7even Homes
 * Shows bookings, profile info, and quick links for regular users
 */
import React, { useState, useEffect, useRef } from 'react';
import Navbar from '@/components/layout/Navbar';
import BackButton from '@/components/ui/BackButton';
import Footer from '@/components/layout/Footer';
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { 
  CalendarDays, Search, Headphones, User as UserIcon, 
  Building2, ArrowRight, Clock, MapPin, CheckCircle2,
  LogOut, Loader2, Star, Camera, Upload
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { PROPERTIES } from '@/lib/data';
import { api } from '@/services/api';
import { supabase } from '@/lib/supabase';
import { Save } from 'lucide-react';

interface UserInfo {
  name: string;
  email: string;
  avatar: string;
  memberSince: string;
}

interface UserBooking {
  id: string;
  propertyId: string;
  propertyTitle: string;
  neighborhood: string;
  image: string;
  status: 'active' | 'upcoming' | 'pending' | 'confirmed' | 'completed' | 'cancelled';
  checkIn: string;
  checkOut: string;
  price: number;
}

export default function UserDashboard() {
  const [user, setUser] = useState<UserInfo | null>(null);
  const [bookings, setBookings] = useState<UserBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError,setPageError]=useState('');
  const [profileForm, setProfileForm] = useState({ full_name: '', phone: '', avatar_url: '' });
  const [avatarPreview, setAvatarPreview] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Load profile from API (token may exist)
  useEffect(() => {
    const token = localStorage.getItem('7even_token');
    if (token) {
      api.getMyProfile().then(({ user: u }) => {
        setProfileForm({ full_name: u.full_name || '', phone: u.phone || '', avatar_url: u.avatar_url || '' });
        setAvatarPreview(u.avatar_url || '');
        setUser({ name: u.full_name || 'Guest', email: u.email || '', avatar: u.avatar_url || '', memberSince: u.created_at || '2026' });
      }).catch(()=>setPageError('Your profile could not load. Please refresh to retry.'));
    }
  }, []);

  const saveProfile = async () => {
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      const { user: u } = await api.updateMyProfile(profileForm);
      setUser(prev => ({ ...prev, name: u.full_name || prev?.name || 'Guest', avatar: u.avatar_url || prev?.avatar || '' }));
      setProfileSaved(true);
      setPageError('');
      setTimeout(() => setProfileSaved(false), 2500);
    } catch (e) {
      setPageError(e instanceof Error?e.message:'Your changes could not be saved.');
    } finally {
      setSavingProfile(false);
    }
  };

  // Upload display photo to Supabase
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const {urls}=await api.uploadImages([file]);
      const url=urls[0];
      setProfileForm(prev => ({ ...prev, avatar_url: url }));
      setAvatarPreview(url);
      setUser(prev => prev ? { ...prev, avatar: url } : prev);
    } catch (err: any) {
      alert('Photo upload failed: ' + err.message);
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  useEffect(() => {
    // Try to load user from localStorage (api.ts stores it)
    const raw = localStorage.getItem('7even_user');
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        setUser({
          name: parsed.full_name || parsed.name || 'Guest',
          email: parsed.email || '',
          avatar: parsed.avatar_url || '',
          memberSince: parsed.created_at || '2026'
        });
      } catch {
        setUser({ name: 'Guest', email: '', avatar: '', memberSince: '2026' });
      }
    } else {
      setUser({ name: 'Guest', email: '', avatar: '', memberSince: '2026' });
    }

    // Load bookings from API
    async function loadBookings() {
      try {
        const token = localStorage.getItem('7even_token');
        if (token) {
          const res = { ok: true, json: () => api.getBookings() };
          if (res.ok) {
            const data = await res.json();
            if (data.bookings) {
              // Map API bookings to our display format
              const mapped = data.bookings.slice(0, 6).map((b: any) => {
                const prop = b.properties;
                return {
                  id: b.id,
                  propertyId: b.property_id,
                  propertyTitle: prop?.title || b.property_name || 'Property',
                  neighborhood: prop?.neighborhood || '',
                  image: (Array.isArray(prop?.images)?prop.images:JSON.parse(prop?.images || '[]'))?.[0] || '/images/ph-penthouse-living.jpg',
                  status: (b.status || 'pending').toLowerCase(),
                  checkIn: b.check_in_date || b.created_at?.split('T')[0] || '—',
                  checkOut: b.check_out_date || '—',
                  price: b.total_amount || b.price || 0
                } as UserBooking;
              });
              setBookings(mapped);
            }
          }
        }
      } catch (e) {
        setPageError('Your bookings could not load. Please refresh to retry.');
      } finally {
        setLoading(false);
      }
    }
    loadBookings();
  }, []);

  const statusColors: Record<string, string> = {
    pending: 'bg-amber-50 text-amber-800 border-amber-200',
    confirmed: 'bg-blue-50 text-blue-800 border-blue-200',
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    upcoming: 'bg-amber-50 text-amber-700 border-amber-200',
    completed: 'bg-blue-50 text-blue-700 border-blue-200',
    cancelled: 'bg-red-50 text-red-700 border-red-200'
  };

  return (
    <>
      <Navbar />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="min-h-screen bg-[#FBFBF9]"
      >

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-28 pb-14 lg:pb-20">
        <BackButton className="mb-6" />
        {pageError&&<div role="alert" className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">{pageError}</div>}

        {/* Welcome Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-10 sm:mb-12 gap-5 sm:gap-6">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0 max-w-full">
            <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-rose-100 border-2 border-rose-200 flex items-center justify-center shrink-0">
              <UserIcon size={26} className="text-rose-900" />
            </div>
            <div className="min-w-0">
              <h1 className="font-heading text-2xl sm:text-4xl font-semibold tracking-tight mb-1 truncate">
                {user?.name || 'My Dashboard'}
              </h1>
              <p className="text-xs font-semibold tracking-wide text-gray-600 break-all sm:break-normal">
                {user?.email || 'Sign in to manage your bookings'} 
                {user?.memberSince && <span className="inline-block sm:ml-3">· Member since {new Date(user.memberSince).getFullYear() || '—'}</span>}
              </p>
            </div>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center gap-2 px-6 py-3 bg-rose-900 hover:bg-rose-700 text-white font-black  tracking-widest text-xs rounded-xl transition-all shadow-lg shadow-rose-100 active:scale-95"
          >
            <Search size={14} />
            Browse Properties
          </Link>
        </div>

        {/* Quick Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-14">
          {[
            { 
              label: 'Recent active stays', 
              value: bookings.filter(b => b.status === 'active' || b.status === 'confirmed').length.toString(), 
              icon: <CalendarDays className="text-rose-900" size={22} />,
              bg: 'bg-rose-50',
              href: '/bookings'
            },
            { 
              label: 'Find your next home', 
              value: 'Explore', 
              icon: <Building2 className="text-blue-500" size={22} />,
              bg: 'bg-blue-50',
              href: '/search'
            },
            { 
              label: 'Need a hand?', 
              value: 'Get help', 
              icon: <Headphones className="text-emerald-500" size={22} />,
              bg: 'bg-emerald-50',
              href: '/support'
            }
          ].map((stat, i) => (
            <Link
              key={i}
              to={stat.href}
              className="bg-white p-7 rounded-[2rem] border border-gray-100 shadow-sm flex items-center gap-5 hover:shadow-lg hover:border-gray-200 transition-all group"
            >
              <div className={`w-14 h-14 ${stat.bg} rounded-2xl flex items-center justify-center shrink-0`}>
                {stat.icon}
              </div>
              <div className="flex-1">
                <p className="text-xs font-semibold text-gray-600 mb-1">{stat.label}</p>
                <p className="text-3xl font-black tracking-tighter">{stat.value}</p>
              </div>
              <ArrowRight size={16} className="text-gray-300 group-hover:text-rose-900 group-hover:translate-x-1 transition-all" />
            </Link>
          ))}
        </div>

        {/* Bookings Section */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-8">
            <div>
              <span className="text-rose-900 font-bold  tracking-widest text-xs mb-1 block">Your Rentals</span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight ">My Bookings</h2>
            </div>
            <Link
              to="/bookings"
              className="text-xs font-bold  tracking-widest text-rose-900 hover:text-rose-900 border-b border-rose-200 pb-0.5 transition-all"
            >
              View All
            </Link>
          </div>

          {loading ? (
            <div className="py-16 text-center">
              <Loader2 className="animate-spin text-rose-900 mx-auto mb-3" size={24} />
              <p className="text-xs font-bold  tracking-widest text-gray-600">Loading bookings...</p>
            </div>
          ) : bookings.length === 0 ? (
            <div className="bg-white rounded-[2.5rem] border border-dashed border-gray-200 py-16 px-8 text-center">
              <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                <CalendarDays size={28} className="text-gray-300" />
              </div>
              <h3 className="text-lg font-black  tracking-tight mb-2">No Bookings Yet</h3>
              <p className="text-xs text-gray-600 font-medium max-w-xs mx-auto mb-6">
                Start by browsing our available properties in Port Harcourt.
              </p>
              <Link
                to="/search"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#0c0d12] hover:bg-neutral-800 text-white font-black  tracking-widest text-xs rounded-xl transition-all"
              >
                <Search size={14} />
                Explore Properties
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {bookings.map((booking) => {
                const prop = PROPERTIES.find(p => p.id === booking.propertyId);
                return (
                  <Link
                    key={booking.id}
                    to={`/listing/${booking.propertyId}`}
                    className="bg-white rounded-[2rem] border border-gray-100 shadow-sm overflow-hidden hover:shadow-lg hover:border-rose-200 transition-all group flex flex-col sm:flex-row"
                  >
                    <div className="w-full sm:w-[140px] h-[140px] shrink-0 overflow-hidden">
                      <img
                        src={booking.image}
                        alt={booking.propertyTitle}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h4 className="font-bold text-sm  tracking-tight leading-tight">{booking.propertyTitle}</h4>
                          <span className={cn(
                            "px-2.5 py-0.5 rounded-full text-xs font-black  tracking-widest border whitespace-nowrap",
                            statusColors[booking.status] || 'bg-gray-50 text-gray-600 border-gray-200'
                          )}>
                            {booking.status}
                          </span>
                        </div>
                        {booking.neighborhood && (
                          <p className="text-xs text-gray-600 font-bold  tracking-widest flex items-center gap-1 mb-2">
                            <MapPin size={10} className="text-rose-900" />
                            {booking.neighborhood}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-3 border-t border-gray-50 mt-2">
                        <span className="text-xs text-gray-600 font-medium flex items-center gap-1">
                          <Clock size={10} />
                          {booking.checkIn}
                        </span>
                        <span className="text-xs font-bold text-rose-900">View →</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Profile Settings */}
        <div className="mt-16 pt-10 border-t border-gray-100">
          <h3 className="text-xs font-black  tracking-widest text-gray-600 mb-6">Profile Settings</h3>
          <div className="bg-white rounded-[2rem] border border-gray-100 shadow-sm p-6 sm:p-8 max-w-2xl">
            <div className="flex items-center gap-4 mb-6">
              {avatarPreview ? (
                <div className="relative">
                  <img src={avatarPreview} alt="avatar" className="w-16 h-16 rounded-2xl object-cover border-2 border-rose-200" />
                  <button
                    aria-label="Choose profile photo" onClick={() => photoInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 w-10 h-10 bg-rose-900 rounded-full flex items-center justify-center text-white shadow-lg"
                  >
                    <Camera size={12} />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <div className="w-16 h-16 rounded-2xl bg-rose-100 border-2 border-rose-200 flex items-center justify-center">
                    <UserIcon size={28} className="text-rose-900" />
                  </div>
                  <button
                    aria-label="Choose profile photo" onClick={() => photoInputRef.current?.click()}
                    className="absolute -bottom-1 -right-1 w-10 h-10 bg-rose-900 rounded-full flex items-center justify-center text-white shadow-lg"
                  >
                    <Camera size={12} />
                  </button>
                </div>
              )}
              <div>
                <p className="font-black text-[#0c0d12]">Edit your details</p>
                <p className="text-xs text-gray-500 font-medium">Changes sync to the whole platform instantly.</p>
              </div>
            </div>

            {/* Hidden file input for photo upload */}
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />

            {/* Photo upload button */}
            <button
              aria-label="Choose profile photo" onClick={() => photoInputRef.current?.click()}
              disabled={uploadingPhoto}
              className="w-full h-12 mb-6 rounded-xl border-2 border-dashed border-gray-200 hover:border-rose-700 flex items-center justify-center gap-2 text-sm font-bold text-gray-500 hover:text-rose-900 transition-colors disabled:opacity-50"
            >
              {uploadingPhoto ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Upload size={16} />
              )}
              {uploadingPhoto ? 'Uploading...' : 'Upload Display Photo'}
</button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-black  tracking-widest text-gray-500">Full Name</label>
                <input aria-label="Full name" autoComplete="name" value={profileForm.full_name} onChange={e => setProfileForm({ ...profileForm, full_name: e.target.value })}
                  placeholder="Your name"
                  className="w-full h-11 px-4 rounded-xl border border-gray-200 text-base sm:text-sm font-medium focus:outline-none focus:border-rose-900 focus:ring-1 focus:ring-rose-900 transition-all" />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-black  tracking-widest text-gray-500">Phone Number</label>
                <input aria-label="Phone number" type="tel" autoComplete="tel" value={profileForm.phone} onChange={e => setProfileForm({ ...profileForm, phone: e.target.value })}
                  placeholder="+234 ..."
                  className="w-full h-11 px-4 rounded-xl border border-gray-200 text-base sm:text-sm font-medium focus:outline-none focus:border-rose-900 focus:ring-1 focus:ring-rose-900 transition-all" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-black  tracking-widest text-gray-500">Avatar URL</label>
                <input aria-label="Avatar URL" type="url" value={profileForm.avatar_url} onChange={e => { setProfileForm({ ...profileForm, avatar_url: e.target.value }); setAvatarPreview(e.target.value); }}
                  placeholder="https://... (image link)"
                  className="w-full h-11 px-4 rounded-xl border border-gray-200 text-base sm:text-sm font-medium focus:outline-none focus:border-rose-900 focus:ring-1 focus:ring-rose-900 transition-all" />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <label className="text-xs font-black  tracking-widest text-gray-500">Email (read-only)</label>
                <input aria-label="Email" value={user?.email || ''} readOnly
                  className="w-full h-11 px-4 rounded-xl border border-gray-100 bg-gray-50 text-base sm:text-sm font-medium text-gray-600" />
              </div>
            </div>

            <div className="flex items-center gap-3 mt-6">
              <button onClick={saveProfile} disabled={savingProfile}
                className="h-11 px-6 bg-[#0c0d12] hover:bg-rose-900 text-white font-black text-[11px]  tracking-wider rounded-xl transition-all flex items-center gap-2 shadow-lg active:scale-[0.97] cursor-pointer disabled:opacity-50">
                {savingProfile ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
              {profileSaved && (
                <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                  <CheckCircle2 size={14} /> Saved!
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="mt-16 pt-10 border-t border-gray-100">
          <h3 className="text-xs font-black  tracking-widest text-gray-600 mb-6">Quick Links</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Browse Listings', href: '/search', icon: Search },
              { label: 'My Bookings', href: '/bookings', icon: CalendarDays },
              { label: 'Help & Support', href: '/support', icon: Headphones },
              { label: 'Become a Host', href: '/become-host', icon: Building2 },
            ].map((link, i) => (
              <Link
                key={i}
                to={link.href}
                className="p-5 bg-white rounded-2xl border border-gray-100 hover:border-rose-900 hover:shadow-md transition-all group text-left"
              >
                <div className="w-10 h-10 rounded-xl bg-gray-50 group-hover:bg-rose-50 flex items-center justify-center mb-3 transition-colors">
                  <link.icon size={18} className="text-gray-600 group-hover:text-rose-900 transition-colors" />
                </div>
                <p className="text-xs font-bold  tracking-widest text-gray-700 group-hover:text-rose-900 transition-colors">
                  {link.label}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </motion.div>
    </>
  );
}
