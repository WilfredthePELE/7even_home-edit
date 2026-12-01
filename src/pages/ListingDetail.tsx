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
  ArrowLeft, Share, HelpCircle, Car, Waves, Dumbbell, Wind, Check, Camera, Box
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { formatCurrency } from '@/lib/utils/currency';
import GoogleMapEmbed from '@/components/GoogleMapEmbed';
import TourViewer from '@/components/tours/TourViewer';
import Recommendations from '@/components/ai/Recommendations';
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

function AmenityIcon({ label }: { label: string }) {
  const lower = label.toLowerCase();
  if (lower.includes('wifi')) return <Wifi size={18} className="text-[#b94700]" />;
  if (lower.includes('pool')) return <Waves size={18} className="text-[#b94700]" />;
  if (lower.includes('gym')) return <Dumbbell size={18} className="text-[#b94700]" />;
  if (lower.includes('park')) return <Car size={18} className="text-[#b94700]" />;
  if (lower.includes('ac') || lower.includes('air')) return <Wind size={18} className="text-[#b94700]" />;
  if (lower.includes('security')) return <Shield size={18} className="text-[#b94700]" />;
  if (lower.includes('generator') || lower.includes('power')) return <Zap size={18} className="text-[#b94700]" />;
  return <Check size={18} className="text-[#b94700]" />;
}

export default function ListingDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [property, setProperty] = useState<Property | null>(null);
  const [loading, setLoading] = useState(true);
  const [checkInDate, setCheckInDate] = useState('');
  const [months, setMonths] = useState(1);
  const [dateError, setDateError] = useState('');
  const [activePhoto, setActivePhoto] = useState<string | null>(null);
  const [viewerMode, setViewerMode] = useState<'photo' | 'tour'>('photo');
  const [saved, setSaved] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  useEffect(() => {
    async function loadProperty() {
      if (!id) return;
      setLoading(true);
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
    if (property?.images?.length) {
      setActivePhoto(property.images[0]);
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
      <div className="h-screen bg-[#FDFDFC] flex flex-col items-center justify-center text-center px-4">
        <Loader2 className="animate-spin text-[#b94700] mb-3" size={28} />
        <span className="text-sm font-semibold text-gray-600">Loading residence...</span>
      </div>
    );
  }

  if (!property) {
    return (
      <div className="h-screen bg-[#FDFDFC] flex flex-col items-center justify-center text-center px-4">
        <h2 className="font-heading text-2xl font-semibold text-[#0A0A0A] mb-3">Property Not Found</h2>
        <Link to="/">
          <Button variant="outline" className="rounded-xl text-xs font-semibold">Back to Home</Button>
        </Link>
      </div>
    );
  }

  const handleBook = () => {
    if (!checkInDate) {
      setDateError('Please select a check-in date to continue.');
      return;
    }
    setDateError('');
    navigate(`/checkout/${id}?checkIn=${encodeURIComponent(checkInDate)}&months=${months}`);
  };

  const photos = property.images || [];
  const leadPhoto = activePhoto || photos[0] || '/images/ph-penthouse-living.jpg';
  const collageThumbs = photos.slice(1, 5);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="min-h-screen bg-[#FDFDFC] pb-24 lg:pb-0"
    >
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pt-24 sm:pt-28">
        {/* Top Breadcrumb + Title Header */}
        <div className="space-y-4 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 hover:text-[#b94700] transition-colors cursor-pointer"
            >
              <ArrowLeft size={14} />
              Back
            </button>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Link to="/" className="hover:text-[#0A0A0A]">Home</Link>
              <span>/</span>
              <span>{property.neighborhood}</span>
              <span>/</span>
              <span className="text-[#0A0A0A] font-medium truncate max-w-[200px]">{property.title}</span>
            </div>
          </div>

          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-semibold tracking-tight text-[#0A0A0A]">
                {property.title}
              </h1>
              <div className="flex flex-wrap items-center gap-2 mt-2 text-sm text-gray-600">
                <span className="inline-flex items-center gap-1 font-medium text-[#0A0A0A]">
                  <Star size={14} className="text-[#b94700] fill-current" />
                  {property.rating != null ? property.rating.toFixed(2) : 'New'}
                </span>
                <span aria-hidden="true">·</span>
                <span>{property.reviews || 0} reviews</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin size={14} className="text-[#b94700]" />
                  {property.neighborhood}, {property.location}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full md:w-auto">
              <button
                type="button"
                onClick={handleShare}
                className="flex-1 md:flex-none inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border border-gray-200 bg-white hover:bg-[#F8F7F4] text-xs font-semibold text-[#0A0A0A] cursor-pointer"
              >
                <Share size={14} />
                <span>{shareCopied ? 'Link copied' : 'Share'}</span>
              </button>
              <button
                type="button"
                aria-pressed={saved}
                onClick={toggleSave}
                className={cn(
                  "flex-1 md:flex-none inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl border text-xs font-semibold cursor-pointer transition-colors",
                  saved
                    ? "border-[#b94700] bg-orange-50 text-[#b94700]"
                    : "border-gray-200 bg-white hover:bg-[#F8F7F4] text-[#0A0A0A]"
                )}
              >
                <Heart size={14} className={saved ? "fill-current" : ""} />
                <span>{saved ? 'Saved' : 'Save'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Media Section: Airbnb-style 5-photo architectural collage OR 360° Virtual Tour */}
        <section className="mb-10">
          <div className="flex items-center gap-2 mb-4">
            <button
              type="button"
              onClick={() => setViewerMode('photo')}
              className={cn(
                "inline-flex items-center gap-2 px-4 h-10 rounded-full text-xs font-semibold transition-colors cursor-pointer",
                viewerMode === 'photo'
                  ? "bg-[#b94700] text-white"
                  : "bg-white border border-gray-200 text-gray-700 hover:bg-[#F8F7F4]"
              )}
            >
              <Camera size={14} />
              <span>Photos ({photos.length || 1})</span>
            </button>
            <button
              type="button"
              onClick={() => setViewerMode('tour')}
              className={cn(
                "inline-flex items-center gap-2 px-4 h-10 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0",
                viewerMode === 'tour'
                  ? "bg-[#b94700] text-white"
                  : "bg-white border border-gray-200 text-gray-700 hover:bg-[#F8F7F4]"
              )}
            >
              <Box size={14} />
              <span>3D Walkthrough</span>
            </button>
          </div>

          {viewerMode === 'tour' ? (
            <div className="rounded-2xl overflow-hidden bg-[#F8F7F4] p-2 sm:p-3 border border-gray-200">
              <TourViewer propertyId={property.id} property={property} />
            </div>
          ) : collageThumbs.length >= 2 ? (
            <div className="relative grid grid-cols-1 md:grid-cols-4 md:grid-rows-2 gap-2.5 rounded-2xl overflow-hidden md:h-[420px] border border-gray-200 bg-gray-100">
              <div className="md:col-span-2 md:row-span-2 relative aspect-[4/3] md:aspect-auto">
                <img
                  src={leadPhoto}
                  alt={property.title}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              {collageThumbs.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhoto(img)}
                  className={cn(
                    "hidden md:block relative overflow-hidden cursor-pointer focus-visible:outline-none",
                    leadPhoto === img && "ring-2 ring-inset ring-[#b94700]"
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
                className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-white/95 hover:bg-white text-[#0A0A0A] border border-gray-200 shadow-md text-xs font-semibold cursor-pointer transition-transform hover:-translate-y-0.5"
              >
                <Box size={14} className="text-[#b94700]" />
                <span>Launch 3D Walkthrough</span>
              </button>
            </div>
          ) : (
            <div className="relative rounded-2xl overflow-hidden bg-gray-100 border border-gray-200 aspect-[16/9]">
              <img
                src={leadPhoto}
                alt={property.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setViewerMode('tour')}
                className="absolute bottom-3.5 right-3.5 inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-white/95 hover:bg-white text-[#0A0A0A] border border-gray-200 shadow-md text-xs font-semibold cursor-pointer transition-transform hover:-translate-y-0.5"
              >
                <Box size={14} className="text-[#b94700]" />
                <span>Launch 3D Walkthrough</span>
              </button>
            </div>
          )}

          {viewerMode === 'photo' && photos.length > 1 && (
            <div className="flex gap-2.5 mt-3 overflow-x-auto pb-1 no-scrollbar md:hidden">
              {photos.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePhoto(img)}
                  className={cn(
                    "w-20 h-14 rounded-xl overflow-hidden border-2 shrink-0",
                    leadPhoto === img ? "border-[#b94700]" : "border-gray-200"
                  )}
                >
                  <img src={img} alt={`View ${idx + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Two-Column Airbnb Detail Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14">
          {/* Left Column */}
          <div className="lg:col-span-7 space-y-8">
            {/* Host & Specs Summary */}
            <div className="flex items-center justify-between gap-4 pb-6 border-b border-gray-200">
              <div>
                <h2 className="font-heading text-xl font-semibold text-[#0A0A0A]">
                  {property.type} hosted by {property.host?.name || '7even Host'}
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  {property.beds} bedroom{property.beds === 1 ? '' : 's'} · {property.baths} bath{property.baths === 1 ? '' : 's'} · {property.sqft ? `${property.sqft.toLocaleString()} sqft` : 'Spacious layout'}
                </p>
              </div>
              <div className="w-12 h-12 rounded-full bg-[#2C3E50] text-white flex items-center justify-center text-base font-semibold shrink-0">
                {(property.host?.name || '7').charAt(0).toUpperCase()}
              </div>
            </div>

            {/* Highlights */}
            {property.highlights && property.highlights.length > 0 && (
              <div className="space-y-5 pb-6 border-b border-gray-200">
                {property.highlights.map((h: any, idx: number) => (
                  <div key={idx} className="flex items-start gap-4">
                    <div className="p-2.5 bg-[#F8F7F4] border border-gray-200 rounded-xl text-[#b94700] shrink-0">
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
            <div className="space-y-3 pb-6 border-b border-gray-200">
              <h2 className="font-heading text-lg font-semibold text-[#0A0A0A]">About this place</h2>
              <p className="text-sm text-gray-700 leading-relaxed">
                {property.description || 'Experience refined residential living in Port Harcourt with verified power, security, and modern architectural finishes.'}
              </p>
            </div>

            {/* Amenities */}
            {property.amenities && property.amenities.length > 0 && (
              <div className="space-y-4 pb-6 border-b border-gray-200">
                <h2 className="font-heading text-lg font-semibold text-[#0A0A0A]">What this place offers</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {property.amenities.map((amenity, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-3 p-3.5 bg-white rounded-xl border border-gray-200"
                    >
                      <AmenityIcon label={amenity} />
                      <span className="text-sm text-gray-800 font-medium">{amenity}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Location Map */}
            <div className="space-y-3">
              <h2 className="font-heading text-lg font-semibold text-[#0A0A0A]">Where you'll be</h2>
              <p className="text-sm text-gray-600">{property.neighborhood}, {property.location}</p>
              <div className="rounded-2xl overflow-hidden border border-gray-200">
                <GoogleMapEmbed
                  center={property.coordinates || { lat: property.lat ?? 4.8156, lng: property.lng ?? 7.0498 }}
                  zoom={14}
                  markers={[{ lat: property.lat ?? property.coordinates?.lat ?? 4.8156, lng: property.lng ?? property.coordinates?.lng ?? 7.0498, title: property.title }]}
                  height="340px"
                />
              </div>
            </div>
          </div>

          {/* Right Column: Sticky Reservation Module */}
          <div className="lg:col-span-5">
            <div className="sticky top-28 space-y-4">
              <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-md">
                <div className="flex items-baseline justify-between gap-2 pb-4 border-b border-gray-100">
                  <div className="flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-2xl font-bold text-[#0A0A0A]">{formatCurrency(property.price)}</span>
                    <span className="text-sm text-gray-600">/ month</span>
                  </div>
                  {property.reviews > 0 && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0A0A0A]">
                      <Star size={13} className="text-[#b94700] fill-current" />
                      {property.rating.toFixed(1)}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 my-5">
                  <div>
                    <label htmlFor="detail-checkin" className="text-xs font-semibold text-gray-700 mb-1.5 block">
                      Check-in date
                    </label>
                    <input
                      id="detail-checkin"
                      type="date"
                      value={checkInDate}
                      onChange={(e) => {
                        setCheckInDate(e.target.value);
                        if (dateError) setDateError('');
                      }}
                      min={new Date().toISOString().split('T')[0]}
                      className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm font-medium focus:outline-none focus:border-[#b94700]"
                    />
                  </div>
                  <div>
                    <label htmlFor="detail-months" className="text-xs font-semibold text-gray-700 mb-1.5 block">
                      Duration
                    </label>
                    <select
                      id="detail-months"
                      value={months}
                      onChange={(e) => setMonths(Number(e.target.value))}
                      className="w-full h-11 px-3 rounded-xl border border-gray-200 text-sm font-medium bg-white focus:outline-none focus:border-[#b94700]"
                    >
                      {[1, 2, 3, 6, 12].map((m) => (
                        <option key={m} value={m}>
                          {m} {m === 1 ? 'month' : 'months'}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {dateError && (
                  <p role="alert" className="text-xs font-medium text-red-700 mb-3">
                    {dateError}
                  </p>
                )}

                <div className="bg-[#F8F7F4] rounded-xl p-3.5 mb-4 flex items-center justify-between text-sm tabular-nums">
                  <span className="text-gray-600">
                    {formatCurrency(property.price)} &times; {months} {months === 1 ? 'month' : 'months'}
                  </span>
                  <span className="font-semibold text-[#0A0A0A]">
                    {formatCurrency(property.price * months)}
                  </span>
                </div>

                <Button
                  type="button"
                  onClick={handleBook}
                  className="w-full h-12 bg-[#b94700] hover:bg-[#9e3c00] text-white font-semibold text-sm rounded-xl transition-colors cursor-pointer"
                >
                  Reserve Property
                </Button>

                <p className="text-xs text-gray-500 text-center mt-3">
                  Availability and legal/service fees are verified at checkout before payment.
                </p>
              </div>

              <div className="bg-[#F8F7F4] rounded-2xl p-4 border border-gray-200 flex items-center gap-3">
                <HelpCircle size={18} className="text-[#b94700] shrink-0" />
                <div className="text-xs">
                  <p className="font-semibold text-[#0A0A0A]">Questions before booking?</p>
                  <Link to="/support" className="text-[#b94700] font-semibold hover:underline">
                    Chat with our Port Harcourt concierge
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Recommendations */}
        <div className="mt-16 pt-10 border-t border-gray-200">
          <Recommendations propertyId={property.id} title={property.title} />
        </div>
      </main>
      <Footer />
    </motion.div>
  );
}
