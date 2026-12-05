/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useParams, Link, useNavigate } from 'react-router-dom';
import { Property } from '@/lib/data';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import {
  Wifi, Zap, Heart, Star, MapPin, Shield, Loader2,
  ArrowLeft, Share, HelpCircle, Car, Waves, Dumbbell, Wind, Check,
  Camera, Box, Compass, BedDouble, Bath, Maximize2, Calendar, Minus, Plus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency, useCurrency } from '@/lib/utils/currency';
import TourViewer from '@/components/tours/TourViewer';
import Recommendations from '@/components/ai/Recommendations';
import ListingReviewsSection from '@/components/listing/ListingReviewsSection';
import ListingLocationGuide from '@/components/listing/ListingLocationGuide';
import ListingHostAndRules from '@/components/listing/ListingHostAndRules';
import OwnerMessageBox from '@/components/listing/OwnerMessageBox';
import {
  StayCalendarSection,
  CheckInDatePopover,
  addDaysDateString,
  formatStayDate,
} from '@/components/booking/StayCalendarPicker';
import { getHostDisplayName } from '@/lib/listingExtras';
import { api } from '@/services/api';
import { cn } from '@/lib/utils';

function getSavedHomes(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem('7even_saved_homes') || '[]');
    return Array.isArray(raw) ? raw.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function parseStringList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed)) return parsed.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
    } catch {
      return [];
    }
  }
  return [];
}

function AmenityIcon({ label }: { label: string }) {
  const lower = label.toLowerCase();
  if (lower.includes('wifi')) return <Wifi size={17} className="text-[#7B1E32]" />;
  if (lower.includes('pool')) return <Waves size={17} className="text-[#7B1E32]" />;
  if (lower.includes('gym')) return <Dumbbell size={17} className="text-[#7B1E32]" />;
  if (lower.includes('park')) return <Car size={17} className="text-[#7B1E32]" />;
  if (lower.includes('ac') || lower.includes('air')) return <Wind size={17} className="text-[#7B1E32]" />;
  if (lower.includes('security')) return <Shield size={17} className="text-[#7B1E32]" />;
  if (lower.includes('generator') || lower.includes('power') || lower.includes('solar')) {
    return <Zap size={17} className="text-[#7B1E32]" />;
  }
  return <Check size={17} className="text-[#7B1E32]" />;
}

export default function ListingDetail() {
  useCurrency();
  const { id } = useParams();
  const navigate = useNavigate();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkInDate, setCheckInDate] = useState('');
  const [days, setDays] = useState(1);
  const [dateError, setDateError] = useState('');
  const [activePhoto, setActivePhoto] = useState<string | null>(null);
  const [viewerMode, setViewerMode] = useState<'tour' | 'photo' | 'panorama'>('tour');
  const [saved, setSaved] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    async function loadProperty() {
      if (!id) return;
      setLoading(true);
      setViewerMode('tour');
      setActivePhoto(null);
      try {
        const data = await api.getProperty(id);
        setProperty(data.property ? (data.property as Property) : null);
      } catch (error) {
        console.error('Error fetching property', error);
        setProperty(null);
      } finally {
        setLoading(false);
      }
    }
    loadProperty();
  }, [id]);

  useEffect(() => {
    const imgs = parseStringList(property?.images);
    if (imgs.length > 0) {
      setActivePhoto(imgs[0]);
    }
    if (property?.id) {
      setSaved(getSavedHomes().includes(property.id));
    }
  }, [property]);

  const toggleSave = () => {
    if (!property) return;
    try {
      const ids = getSavedHomes();
      const next = ids.includes(property.id)
        ? ids.filter((x) => x !== property.id)
        : [property.id, ...ids].slice(0, 500);
      localStorage.setItem('7even_saved_homes', JSON.stringify(next));
      setSaved(next.includes(property.id));
    } catch {
      /* ignore storage errors */
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2000);
    } catch {
      setShareCopied(false);
    }
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-[#FDFDFC] flex flex-col items-center justify-center text-center px-4 pt-16 pb-24">
          <Loader2 className="animate-spin text-[#7B1E32] mb-3" size={28} />
          <span className="text-sm font-semibold text-gray-600">Loading residence...</span>
        </div>
      </>
    );
  }

  if (!property) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen bg-[#FDFDFC] flex flex-col items-center justify-center text-center px-4 pt-16 pb-24">
          <h2 className="font-heading text-2xl font-semibold text-[#0A0A0A] mb-3">Property Not Found</h2>
          <Link to="/">
            <Button variant="outline" className="rounded-xl text-xs font-semibold">Back to Home</Button>
          </Link>
        </div>
      </>
    );
  }

  const handleBook = () => {
    if (!checkInDate) {
      setDateError('Please select a check-in date to continue.');
      return;
    }
    setDateError('');
    navigate(`/checkout/${id}?checkIn=${encodeURIComponent(checkInDate)}&days=${days}`);
  };

  const photos = parseStringList(property.images);
  const amenities = parseStringList(property.amenities).map((item) =>
    item.replace(/concierge(\s+service)?/gi, 'Guest Support')
  );
  const highlights = Array.isArray(property.highlights) ? property.highlights : [];
  const leadPhoto = activePhoto || photos[0] || '/images/ph-penthouse-living.jpg';
  const collageThumbs = photos.slice(1, 5);
  const hostName = getHostDisplayName(property);
  const ratingScore = (property.rating > 0 ? property.rating : 5.0).toFixed(1);
  const reviewCount = property.reviews > 0 ? property.reviews : 4;

  return (
    <>
      <Navbar />
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="min-h-screen bg-[#FDFDFC]"
      >

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-8 pt-20 sm:pt-28">
        {/* Top Back Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 sm:mb-4">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 min-h-[44px] pr-2 text-xs font-semibold text-gray-600 hover:text-[#7B1E32] transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            Back
          </button>
          <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500">
            <Link to="/" className="hover:text-[#0A0A0A]">Home</Link>
            <span>/</span>
            <span>{property.neighborhood}</span>
            <span>/</span>
            <span className="text-[#0A0A0A] font-medium truncate max-w-[220px]">{property.title}</span>
          </div>
          <span className="sm:hidden text-xs font-medium text-gray-500 truncate max-w-[180px]">
            {property.neighborhood}
          </span>
        </div>

        {/* Property Name ONLY before visualizations */}
        <div className="mb-4 sm:mb-5">
          <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-[#0A0A0A] leading-tight">
            {property.title}
          </h1>
        </div>

        {/* Media Showcase: Autonomous 3D Live Tour + Photos Collage + 360 Panoramas */}
        <section aria-label="Residence virtual tour and photos" className="mb-4 sm:mb-5">
          <div className="mb-3.5">
            <div className="grid grid-cols-3 sm:inline-flex items-center gap-1.5 sm:gap-2 p-1 sm:p-0 rounded-2xl sm:rounded-none bg-[#F8F7F4] sm:bg-transparent border sm:border-0 border-gray-200 w-full sm:w-auto">
              <button
                type="button"
                aria-pressed={viewerMode === 'tour'}
                onClick={() => setViewerMode('tour')}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 h-10 rounded-xl sm:rounded-full text-xs font-semibold transition-all duration-150 active:scale-[0.97] cursor-pointer whitespace-nowrap sm:border",
                  viewerMode === 'tour'
                    ? "bg-[#7B1E32] text-white sm:border-[#7B1E32] shadow-xs"
                    : "bg-transparent sm:bg-white sm:border-gray-200 text-gray-700 hover:bg-white sm:hover:bg-[#F8F7F4]"
                )}
              >
                <Box size={14} className="shrink-0" />
                <span className="sm:hidden">3D Tour</span>
                <span className="hidden sm:inline">3D Live Tour</span>
              </button>
              <button
                type="button"
                aria-pressed={viewerMode === 'photo'}
                onClick={() => setViewerMode('photo')}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 h-10 rounded-xl sm:rounded-full text-xs font-semibold transition-all duration-150 active:scale-[0.97] cursor-pointer whitespace-nowrap sm:border",
                  viewerMode === 'photo'
                    ? "bg-[#7B1E32] text-white sm:border-[#7B1E32] shadow-xs"
                    : "bg-transparent sm:bg-white sm:border-gray-200 text-gray-700 hover:bg-white sm:hover:bg-[#F8F7F4]"
                )}
              >
                <Camera size={14} className="shrink-0" />
                <span>Photos ({photos.length || 1})</span>
              </button>
              <button
                type="button"
                aria-pressed={viewerMode === 'panorama'}
                onClick={() => setViewerMode('panorama')}
                className={cn(
                  "inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 h-10 rounded-xl sm:rounded-full text-xs font-semibold transition-all duration-150 active:scale-[0.97] cursor-pointer whitespace-nowrap sm:border",
                  viewerMode === 'panorama'
                    ? "bg-[#7B1E32] text-white sm:border-[#7B1E32] shadow-xs"
                    : "bg-transparent sm:bg-white sm:border-gray-200 text-gray-700 hover:bg-white sm:hover:bg-[#F8F7F4]"
                )}
              >
                <Compass size={14} className="shrink-0" />
                <span className="sm:hidden">360° View</span>
                <span className="hidden sm:inline">Room Panoramas</span>
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={viewerMode}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            >
          {viewerMode === 'photo' ? (
            <>
              {collageThumbs.length >= 2 ? (
                <div className="relative grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-2.5 rounded-2xl overflow-hidden md:h-[460px] border border-gray-200 bg-gray-100">
                  <div className="md:col-span-2 md:row-span-2 relative aspect-[4/3] md:aspect-auto">
                    <img
                      key={leadPhoto}
                      src={leadPhoto}
                      alt={property.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover animate-fade-soft"
                    />
                  </div>
                  {collageThumbs.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePhoto(img)}
                      className={cn(
                        "hidden md:block relative overflow-hidden cursor-pointer focus-visible:outline-none",
                        leadPhoto === img && "ring-2 ring-inset ring-[#7B1E32]"
                      )}
                    >
                      <img
                        src={img}
                        alt={`${property.title} view ${idx + 2}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setViewerMode('tour')}
                    className="absolute bottom-3 right-3 sm:bottom-3.5 sm:right-3.5 inline-flex items-center gap-2 px-3 sm:px-4 h-9 sm:h-10 rounded-xl bg-white/95 hover:bg-white active:scale-95 text-[#0A0A0A] border border-gray-200 shadow-md text-[11px] sm:text-xs font-semibold cursor-pointer transition-all duration-150"
                  >
                    <Box size={14} className="text-[#7B1E32]" />
                    <span>Launch 3D Tour</span>
                  </button>
                </div>
              ) : (
                <div className="relative rounded-2xl overflow-hidden bg-gray-100 border border-gray-200 aspect-[4/3] sm:aspect-[16/9]">
                  <img
                    key={leadPhoto}
                    src={leadPhoto}
                    alt={property.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover animate-fade-soft"
                  />
                  <button
                    type="button"
                    onClick={() => setViewerMode('tour')}
                    className="absolute bottom-3 right-3 sm:bottom-3.5 sm:right-3.5 inline-flex items-center gap-2 px-3 sm:px-4 h-9 sm:h-10 rounded-xl bg-white/95 hover:bg-white active:scale-95 text-[#0A0A0A] border border-gray-200 shadow-md text-[11px] sm:text-xs font-semibold cursor-pointer transition-all duration-150"
                  >
                    <Box size={14} className="text-[#7B1E32]" />
                    <span>Launch 3D Tour</span>
                  </button>
                </div>
              )}

              {photos.length > 1 && (
                <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1 no-scrollbar scroll-touch md:hidden">
                  {photos.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setActivePhoto(img)}
                      className={cn(
                        "snap-start w-20 h-14 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer transition-all duration-150 active:scale-95",
                        leadPhoto === img ? "border-[#7B1E32]" : "border-gray-200"
                      )}
                    >
                      <img src={img} alt={`View ${idx + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <TourViewer
                propertyId={property.id}
                property={property}
                mode={viewerMode === 'panorama' ? 'panorama' : '3d'}
                hideModeBar
                onFallbackToPhotos={() => setViewerMode('panorama')}
              />

              {viewerMode === 'tour' && photos.length > 0 && (
                <div className="mt-3 flex items-center gap-2.5 overflow-x-auto no-scrollbar scroll-touch pb-1">
                  {photos.map((img, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => {
                        setActivePhoto(img);
                        setViewerMode('photo');
                      }}
                      aria-label={`Open photo ${idx + 1} of ${property.title}`}
                      className="snap-start group relative w-24 sm:w-28 h-16 sm:h-[72px] rounded-xl overflow-hidden border border-gray-200 hover:border-[#7B1E32] active:scale-95 shrink-0 cursor-pointer transition-all duration-150 bg-gray-100"
                    >
                      <img
                        src={img}
                        alt={`${property.title} preview ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setViewerMode('photo')}
                    className="snap-start inline-flex items-center gap-2 px-4 h-16 sm:h-[72px] rounded-xl border border-gray-200 bg-white hover:bg-[#FDF2F4] hover:border-[#D88A99] active:scale-95 text-xs font-semibold text-[#0A0A0A] shrink-0 cursor-pointer transition-all duration-150 whitespace-nowrap"
                  >
                    <Camera size={14} className="text-[#7B1E32]" />
                    <span>View all {photos.length} photos</span>
                  </button>
                </div>
              )}
            </>
          )}
            </motion.div>
          </AnimatePresence>
        </section>

        {/* Location, Rating, Share & Save underneath visualizations */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3.5 sm:gap-4 mb-6 sm:mb-8 pb-5 sm:pb-6 border-b border-gray-200">
          <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
            <span className="inline-flex items-center gap-1.5">
              <MapPin size={15} className="text-[#7B1E32] shrink-0" />
              <span>{property.neighborhood}, {property.location}</span>
            </span>
            <span aria-hidden="true">·</span>
            <a
              href="#reviews"
              className="inline-flex items-center gap-1.5 font-medium text-[#0A0A0A] hover:text-[#7B1E32] transition-colors tabular-nums"
            >
              <Star size={14} className="text-[#7B1E32] fill-current" />
              <span>{ratingScore}</span>
              <span aria-hidden="true">·</span>
              <span className="underline underline-offset-2">{reviewCount} reviews</span>
            </a>
          </div>

          <div className="flex items-center gap-2.5 w-full md:w-auto">
            <button
              type="button"
              onClick={handleShare}
              className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl border border-gray-200 bg-white hover:bg-[#F8F7F4] active:scale-[0.97] transition-all duration-150 text-xs font-semibold text-[#0A0A0A] cursor-pointer"
            >
              <Share size={14} />
              <span>{shareCopied ? 'Link copied' : 'Share'}</span>
            </button>
            <button
              type="button"
              aria-pressed={saved}
              onClick={toggleSave}
              className={cn(
                "flex-1 md:flex-none inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl border text-xs font-semibold cursor-pointer transition-all duration-150 active:scale-[0.97]",
                saved
                  ? "border-[#7B1E32] bg-rose-50 text-[#7B1E32]"
                  : "border-gray-200 bg-white hover:bg-[#F8F7F4] text-[#0A0A0A]"
              )}
            >
              <Heart size={14} className={saved ? "fill-current" : ""} />
              <span>{saved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>

        {/* Two-Column Airbnb Detail Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-6 sm:space-y-8">
            {/* Host & Architectural Specs Summary */}
            <div className="pb-6 border-b border-gray-200 space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="font-heading text-xl sm:text-2xl font-semibold text-[#0A0A0A]">
                    {property.type} hosted by {hostName}
                  </h2>
                  <p className="text-sm text-gray-600 mt-1">
                    {property.neighborhood}, {property.location}
                  </p>
                </div>
                <div className="w-12 h-12 rounded-full bg-[#7B1E32] text-white flex items-center justify-center text-base font-heading font-bold shrink-0 shadow-xs">
                  {hostName.charAt(0).toUpperCase()}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-[#F8F7F4] border border-gray-200/80 rounded-2xl p-3.5 tabular-nums">
                <div className="flex items-center gap-2.5">
                  <BedDouble size={16} className="text-[#7B1E32] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0A0A0A]">{property.beds} {property.beds === 1 ? 'Bed' : 'Beds'}</p>
                    <p className="text-[11px] text-gray-500">Suites</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Bath size={16} className="text-[#7B1E32] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0A0A0A]">{property.baths} {property.baths === 1 ? 'Bath' : 'Baths'}</p>
                    <p className="text-[11px] text-gray-500">En-suite</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Maximize2 size={16} className="text-[#7B1E32] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0A0A0A]">{property.sqft ? `${property.sqft.toLocaleString()} sqft` : 'Full floor'}</p>
                    <p className="text-[11px] text-gray-500">Floor area</p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Calendar size={16} className="text-[#7B1E32] shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0A0A0A]">{property.yearBuilt ? `Built ${property.yearBuilt}` : '24/7 Power'}</p>
                    <p className="text-[11px] text-gray-500">Architecture</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Mobile Quick-Book Summary Card (avoids fixed bottom nav collision) */}
            <div className="lg:hidden bg-white rounded-2xl border border-gray-200 p-4 shadow-xs flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-baseline gap-1 tabular-nums">
                  <span className="font-heading text-lg font-bold text-[#0A0A0A] truncate">{formatCurrency(property.price)}</span>
                  <span className="text-xs text-gray-600 shrink-0">/ day</span>
                </div>
                <p className="text-xs text-gray-600 mt-0.5 truncate tabular-nums">
                  {checkInDate ? `Check-in: ${formatStayDate(checkInDate)}` : `${ratingScore} · ${reviewCount} reviews`}
                </p>
              </div>
              <Button
                type="button"
                onClick={() => {
                  if (checkInDate) {
                    handleBook();
                  } else {
                    document.getElementById('availability-calendar')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="h-11 px-4 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white font-semibold text-xs shrink-0 cursor-pointer"
              >
                {checkInDate ? 'Book Now' : 'Select dates'}
              </Button>
            </div>

            {/* Highlights */}
            {highlights.length > 0 && (
              <div className="space-y-4 sm:space-y-5 pb-6 border-b border-gray-200">
                {highlights.map((h: any, idx: number) => (
                  <div key={idx} className="flex items-start gap-3.5 sm:gap-4">
                    <div className="p-2.5 bg-[#FDF2F4] border border-[#F5D0D8] rounded-xl text-[#7B1E32] shrink-0">
                      {h.icon === 'shield' ? <Shield size={18} /> :
                       h.icon === 'wifi' ? <Wifi size={18} /> :
                       <Zap size={18} />}
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-[#0A0A0A]">{h.title}</h3>
                      <p className="text-sm text-gray-600 mt-0.5 leading-relaxed">{h.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Description */}
            <div className="space-y-2.5 sm:space-y-3 pb-6 border-b border-gray-200">
              <h2 className="font-heading text-lg font-semibold text-[#0A0A0A]">About this place</h2>
              <p className="text-sm text-gray-700 leading-relaxed">
                {property.description || 'Experience refined residential living in Port Harcourt with verified power, security, and modern architectural finishes.'}
              </p>
            </div>

            {/* Amenities */}
            {amenities.length > 0 && (
              <div className="space-y-3.5 sm:space-y-4 pb-6 border-b border-gray-200">
                <h2 className="font-heading text-lg font-semibold text-[#0A0A0A]">What this place offers</h2>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  {amenities.map((amenity, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 sm:gap-3 p-3 sm:p-3.5 bg-white rounded-xl border border-gray-200 min-w-0"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#FDF2F4] border border-[#F5D0D8]/70 flex items-center justify-center shrink-0">
                        <AmenityIcon label={amenity} />
                      </div>
                      <span className="text-xs sm:text-sm text-gray-800 font-medium truncate">{amenity}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Inline Availability & Check-in Calendar */}
            <StayCalendarSection
              checkInDate={checkInDate}
              days={days}
              neighborhood={property.neighborhood}
              onSelectDate={(dateStr) => {
                setCheckInDate(dateStr);
                if (dateError) setDateError('');
              }}
              onClearDates={() => {
                setCheckInDate('');
                setDateError('');
              }}
            />
          </div>

          {/* Right Column: Sticky Reservation Module */}
          <div id="booking-panel" className="lg:col-span-5 scroll-mt-24">
            <div className="sticky top-28 space-y-4">
              <div className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-lg">
                <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-gray-100">
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="font-heading text-2xl font-bold tracking-tight text-[#0A0A0A]">
                      {formatCurrency(property.price)}
                    </span>
                    <span className="text-sm text-gray-600">/ day</span>
                  </div>
                  <a
                    href="#reviews"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A0A0A] hover:text-[#7B1E32] transition-colors tabular-nums"
                  >
                    <Star size={13} className="text-[#7B1E32] fill-current" />
                    <span>{ratingScore}</span>
                    <span className="text-gray-500">· {reviewCount} reviews</span>
                  </a>
                </div>

                {/* Unified Contiguous Global Booking Box */}
                <div className="rounded-2xl border border-gray-300 overflow-hidden bg-white my-5">
                  <div className="grid grid-cols-2 divide-x divide-gray-300">
                    <div className="p-3">
                      <label
                        htmlFor="detail-checkin"
                        className="block text-[11px] font-bold tracking-wide text-gray-500 mb-0.5"
                      >
                        Check-in
                      </label>
                      <CheckInDatePopover
                        id="detail-checkin"
                        value={checkInDate}
                        days={days}
                        onChange={(dateStr) => {
                          setCheckInDate(dateStr);
                          if (dateError) setDateError('');
                        }}
                        onClear={() => setCheckInDate('')}
                        className="h-9 border-0 px-0 shadow-none hover:border-transparent focus:border-transparent bg-transparent text-xs sm:text-sm"
                      />
                    </div>
                    <div className="p-3 bg-[#FAF9F8]">
                      <p className="text-[11px] font-bold tracking-wide text-gray-500 mb-0.5">
                        Check-out
                      </p>
                      <div className="h-9 flex items-center text-xs sm:text-sm font-semibold tabular-nums">
                        {checkInDate ? (
                          <span className="text-[#0A0A0A] truncate">
                            {formatStayDate(addDaysDateString(checkInDate, days))}
                          </span>
                        ) : (
                          <span className="text-gray-400 font-medium">Add date</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-gray-300 p-3 flex items-center justify-between gap-3">
                    <label
                      htmlFor="detail-days"
                      className="text-[11px] font-bold tracking-wide text-gray-500 shrink-0"
                    >
                      Duration
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Decrease duration"
                        disabled={days <= 1}
                        onClick={() => setDays((d) => Math.max(1, d - 1))}
                        className="w-8 h-8 rounded-full border border-gray-300 bg-white hover:border-[#7B1E32] hover:text-[#7B1E32] disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Minus size={13} />
                      </button>
                      <select
                        id="detail-days"
                        value={days}
                        onChange={(e) => setDays(Number(e.target.value))}
                        className="h-9 px-2.5 rounded-lg border border-transparent hover:border-gray-200 text-xs sm:text-sm font-semibold text-[#0A0A0A] bg-transparent focus:outline-none focus:border-[#7B1E32] cursor-pointer tabular-nums"
                      >
                        {[1, 2, 3, 4, 5, 6, 7, 10, 14, 21, 30].map((d) => (
                          <option key={d} value={d}>
                            {d} {d === 1 ? 'day' : 'days'}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        aria-label="Increase duration"
                        disabled={days >= 30}
                        onClick={() => setDays((d) => Math.min(30, d + 1))}
                        className="w-8 h-8 rounded-full border border-gray-300 bg-white hover:border-[#7B1E32] hover:text-[#7B1E32] disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                </div>

                {dateError && (
                  <p role="alert" className="text-xs font-medium text-red-700 mb-3">
                    {dateError}
                  </p>
                )}

                <Button
                  type="button"
                  onClick={handleBook}
                  className="w-full h-12 bg-gradient-to-r from-[#7B1E32] to-[#9B2C44] hover:from-[#671628] hover:to-[#7B1E32] active:scale-[0.98] text-white font-semibold text-sm rounded-xl transition-all duration-150 cursor-pointer shadow-sm"
                >
                  Reserve stay
                </Button>

                <p className="text-xs text-gray-500 text-center mt-2.5">
                  You won&apos;t be charged yet
                </p>

                <div className="mt-4 pt-4 border-t border-gray-100 space-y-2.5 text-sm tabular-nums">
                  <div className="flex items-center justify-between text-gray-600">
                    <span>
                      {formatCurrency(property.price)} &times; {days}{' '}
                      {days === 1 ? 'day' : 'days'}
                    </span>
                    <span className="font-medium text-[#0A0A0A]">
                      {formatCurrency(property.price * days)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-gray-600 text-xs">
                    <span>Service &amp; refundable caution</span>
                    <span>Calculated at checkout</span>
                  </div>
                  <div className="flex items-center justify-between pt-2.5 border-t border-gray-100 font-bold text-[#0A0A0A]">
                    <span>Stay subtotal</span>
                    <span>{formatCurrency(property.price * days)}</span>
                  </div>
                </div>
              </div>

              <OwnerMessageBox property={property} />

              <div className="bg-[#F8F7F4] rounded-2xl p-4 border border-gray-200 flex items-center gap-3">
                <HelpCircle size={18} className="text-[#7B1E32] shrink-0" />
                <div className="text-xs">
                  <p className="font-semibold text-[#0A0A0A]">Need general support?</p>
                  <Link to="/support" className="text-[#7B1E32] font-semibold hover:underline">
                    Chat with our Port Harcourt support team
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width Reviews, Location Guide, Host Profile & Things to Know */}
        <div className="mt-10 sm:mt-12 space-y-10 sm:space-y-12">
          <ListingReviewsSection property={property} />
          <ListingLocationGuide property={property} />
          <ListingHostAndRules property={property} />
        </div>

        {/* Recommendations */}
        <div className="mt-12 sm:mt-16 pt-8 sm:pt-10 border-t border-gray-200">
          <Recommendations propertyId={property.id} title={property.title} />
        </div>
      </main>

      <Footer />
    </motion.div>
    </>
  );
}
