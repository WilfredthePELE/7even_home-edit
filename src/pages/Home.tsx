/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, X, Mail, ShieldCheck, CheckCircle2, ChevronRight } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import PropertyCard from '@/components/PropertyCard';
import SearchBar from '@/components/SearchBar';
import CategoryFilter, { HOME_CATEGORIES, type CategoryOption } from '@/components/CategoryFilter';
import { useProperties } from '@/hooks/useProperties';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { CORE_SOCIAL_CHANNELS, resolveSocialUrl } from '@/lib/social';

const HOSTING_SHOWCASE_IMAGES = [
  { src: '/images/ph-penthouse-living.jpg', alt: 'Sunlit penthouse living room in Old GRA' },
  { src: '/images/ph-waterfront-villa.jpg', alt: 'Waterfront villa with pool on Peter Odili Road' },
  { src: '/images/ph-duplex-exterior.jpg', alt: 'Modern gated duplex residence at dusk' },
  { src: '/images/ph-courtyard-terrace.jpg', alt: 'Private residential terrace courtyard' },
];

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<CategoryOption>(HOME_CATEGORIES[0]);

  const queryFilters = useMemo(() => ({
    limit: 16,
    ...activeCategory.filter,
  }), [activeCategory]);

  const { properties, loading, error, retry } = useProperties(queryFilters);

  const [isJourneyOpen, setIsJourneyOpen] = useState(false);
  const [journeyEmail, setJourneyEmail] = useState('');
  const [isJourneySubmitting, setIsJourneySubmitting] = useState(false);
  const [journeyError, setJourneyError] = useState<string | null>(null);
  const [isJourneySubscribed, setIsJourneySubscribed] = useState(false);
  const [publicSettings, setPublicSettings] = useState<Record<string, string>>({});

  useEffect(() => {
    api.getPublicSettings().then((d) => setPublicSettings(d.settings || {})).catch(() => {});
  }, []);

  const handleJourneySubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = journeyEmail.trim();
    if (!email || isJourneySubmitting) return;
    setIsJourneySubmitting(true);
    setJourneyError(null);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Community Subscriber',
          email,
          source: 'stay-in-the-loop',
          message: 'Subscribed for new Port Harcourt apartments, tours, and seasonal openings.',
        }),
      });
      if (!res.ok) throw new Error('Failed to subscribe');
      setIsJourneySubscribed(true);
    } catch {
      setJourneyError('Could not save your email right now. Please try again.');
    } finally {
      setIsJourneySubmitting(false);
    }
  };

  const [isHostingOpen, setIsHostingOpen] = useState(false);
  const [hostingForm, setHostingForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    propertyAddress: '',
    propertyType: 'Apartment',
    leaseType: 'Shortlet',
    message: ''
  });
  const [isHostingSubmitting, setIsHostingSubmitting] = useState(false);
  const [hostingSuccess, setHostingSuccess] = useState(false);
  const [hostingError, setHostingError] = useState<string | null>(null);

  const handleHostingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsHostingSubmitting(true);
    setHostingError(null);
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: hostingForm.fullName,
          email: hostingForm.email,
          phone: hostingForm.phone,
          source: 'hosting-network',
          message: `Host inquiry (${hostingForm.propertyType} · ${hostingForm.leaseType}) at ${hostingForm.propertyAddress}. ${hostingForm.message}`.trim(),
        }),
      });
      if (!res.ok) throw new Error('Submission failed');
      setHostingSuccess(true);
      setHostingForm({
        fullName: '',
        email: '',
        phone: '',
        propertyAddress: '',
        propertyType: 'Apartment',
        leaseType: 'Shortlet',
        message: ''
      });
    } catch (err) {
      console.error('Error submitting hosting request:', err);
      setHostingError('Something went wrong. Please check your connection and try again.');
    } finally {
      setIsHostingSubmitting(false);
    }
  };

  const graSpotlight = useMemo(
    () => properties.filter((p) => ['Old GRA', 'GRA Phase 2'].includes(p.neighborhood)).slice(0, 4),
    [properties]
  );

  const villaAndHouseSpotlight = useMemo(
    () => properties.filter((p) => p.type === 'Villa' || p.type === 'House').slice(0, 4),
    [properties]
  );

  const isFiltered = activeCategory.id !== 'all';

  return (
    <div className="min-h-screen bg-[#FDFDFC] text-[#0A0A0A]">
      <Navbar />

      {error && (
        <div role="alert" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24">
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-xl flex items-center justify-between gap-4 text-sm">
            <span>Listings could not be loaded. Please check your connection.</span>
            <button type="button" onClick={retry} className="font-semibold underline shrink-0">
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Discovery Header + Integrated Search */}
      <section className="pt-[68px] sm:pt-[80px] pb-2 sm:pb-3.5 bg-[#FDFDFC]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="sr-only">7even Homes — Curated Daily Shortlets and Residential Stays</h1>
          <SearchBar />
        </div>
      </section>

      {/* Airbnb-style Horizontal Category Filter Strip */}
      <div className="sticky top-14 sm:top-[72px] z-30">
        <CategoryFilter
          activeId={activeCategory.id}
          onSelect={(cat) => setActiveCategory(cat)}
        />
      </div>

      {/* Main Discovery Shelves / Filtered Grid */}
      <main id="portfolio" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 animate-page-enter">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={activeCategory.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="space-y-10 sm:space-y-14"
          >
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="space-y-3">
                <div className="aspect-[4/3] rounded-2xl bg-gray-200 animate-pulse" />
                <div className="h-4 w-2/3 bg-gray-200 rounded animate-pulse" />
                <div className="h-4 w-1/2 bg-gray-100 rounded animate-pulse" />
              </div>
            ))}
          </div>
        ) : properties.length === 0 ? (
          <div className="text-center py-16 bg-white border border-gray-200 rounded-2xl px-6">
            <p className="text-base font-medium text-gray-800">
              No homes match "{activeCategory.label}" right now.
            </p>
            <p className="text-sm text-gray-500 mt-1">
              Reset the category filter or explore all available listings.
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setActiveCategory(HOME_CATEGORIES[0])}
                className="h-11 px-5 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.97] text-white text-xs font-semibold cursor-pointer transition-all duration-150"
              >
                Show All Homes
              </button>
              <Link
                to="/search"
                className="inline-flex items-center h-10 px-5 rounded-xl border border-gray-300 text-xs font-semibold text-gray-800 hover:bg-[#F8F7F4]"
              >
                Open Full Search
              </Link>
            </div>
          </div>
        ) : isFiltered ? (
          <section aria-label={`${activeCategory.label} listings`}>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
              <div>
                <h2 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-[#0A0A0A]">
                  {activeCategory.label} in Port Harcourt
                </h2>
                <p className="text-sm text-gray-600 mt-1">
                  {properties.length} verified home{properties.length === 1 ? '' : 's'} available
                </p>
              </div>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => setActiveCategory(HOME_CATEGORIES[0])}
                  className="text-xs font-semibold text-gray-600 hover:text-[#0A0A0A] underline cursor-pointer"
                >
                  Clear category
                </button>
                <Link
                  to="/search"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#7B1E32] hover:underline whitespace-nowrap shrink-0"
                >
                  Open filters &amp; map <ChevronRight size={14} />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
              {properties.map((prop) => (
                <PropertyCard key={prop.id} property={prop} />
              ))}
            </div>
          </section>
        ) : (
          <>
            {/* Shelf 1: Popular across Port Harcourt */}
            <section aria-label="Popular homes in Port Harcourt">
              <div className="flex items-end justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-[#0A0A0A]">
                    Popular homes in Port Harcourt
                  </h2>
                  <p className="text-sm text-gray-600 mt-0.5">
                    Freshly inspected shortlet apartments and residences available per day
                  </p>
                </div>
                <Link
                  to="/search"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#7B1E32] hover:underline whitespace-nowrap shrink-0"
                >
                  See all <ChevronRight size={14} />
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
                {properties.slice(0, 4).map((prop) => (
                  <PropertyCard key={prop.id} property={prop} />
                ))}
              </div>
            </section>

            {/* Shelf 2: Old GRA & GRA Phase 2 */}
            {graSpotlight.length > 0 && (
              <section aria-label="Homes in Old GRA and GRA Phase 2">
                <div className="flex items-end justify-between gap-4 mb-6">
                  <div>
                    <h2 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-[#0A0A0A]">
                      Stay in Old GRA &amp; GRA Phase 2
                    </h2>
                    <p className="text-sm text-gray-600 mt-0.5">
                      Executive suites and quiet residential streets near key business hubs
                    </p>
                  </div>
                  <Link
                    to="/search?q=GRA"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#7B1E32] hover:underline whitespace-nowrap shrink-0"
                  >
                    Explore GRA <ChevronRight size={14} />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
                  {graSpotlight.map((prop) => (
                    <PropertyCard key={prop.id} property={prop} />
                  ))}
                </div>
              </section>
            )}

            {/* Shelf 3: Villas & Family Houses */}
            {villaAndHouseSpotlight.length > 0 && (
              <section aria-label="Villas and spacious family homes">
                <div className="flex items-end justify-between gap-4 mb-6">
                  <div>
                    <h2 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-[#0A0A0A]">
                      Villas &amp; spacious homes
                    </h2>
                    <p className="text-sm text-gray-600 mt-0.5">
                      Multi-bedroom residences in Peter Odili, Woji, Trans Amadi, and Ada George
                    </p>
                  </div>
                  <Link
                    to="/search"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#7B1E32] hover:underline whitespace-nowrap shrink-0"
                  >
                    Browse all <ChevronRight size={14} />
                  </Link>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
                  {villaAndHouseSpotlight.map((prop) => (
                    <PropertyCard key={prop.id} property={prop} />
                  ))}
                </div>
              </section>
            )}
          </>
        )}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Hosting Network Section */}
      <section className="bg-gradient-to-br from-[#7B1E32] to-[#9B2C44] py-14 sm:py-24 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            <div className="space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose-100">
                7even Hosting Network
              </p>
              <h2 className="font-heading text-3xl sm:text-5xl font-bold tracking-tight leading-[1.12] text-white">
                Earn daily with your shortlet property.
              </h2>
              <p className="text-rose-50/90 text-base leading-relaxed max-w-md">
                We take care of guest screening, housekeeping, and preventive maintenance so you can earn reliably from your Port Harcourt home.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Button
                  type="button"
                  onClick={() => setIsHostingOpen(true)}
                  className="h-12 px-7 rounded-xl bg-white text-[#7B1E32] hover:bg-rose-50 font-semibold text-sm transition-colors cursor-pointer"
                >
                  Join our Hosting Network
                </Button>
                <Link
                  to="/become-host"
                  className="inline-flex items-center gap-2 h-12 px-6 rounded-xl border border-white/40 text-white hover:bg-white/10 text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
                >
                  Host Portal <ArrowRight size={15} />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              {HOSTING_SHOWCASE_IMAGES.map((img, i) => (
                <div
                  key={img.src}
                  className={cn(
                    "aspect-[4/3] overflow-hidden rounded-2xl border border-white/15 bg-[#2C3E50]",
                    i === 1 || i === 3 ? 'sm:translate-y-4' : ''
                  )}
                >
                  <img
                    src={img.src}
                    alt={img.alt}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Community Bar (@7EVENHOMES) directly above Footer */}
      <section className="py-12 sm:py-14 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7B1E32] mb-1.5">
              @7EVENHOMES
            </p>
            <h2 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A]">
              Inside our newest Port Harcourt residences.
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
            <div className="flex items-center gap-2">
              {CORE_SOCIAL_CHANNELS.map((chan) => (
                <a
                  key={chan.key}
                  href={resolveSocialUrl(publicSettings[chan.key], chan.defaultUrl)}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Follow 7even Homes on ${chan.name}`}
                  title={chan.name}
                  className={cn(
                    "w-10 h-10 rounded-full border-[1.5px] border-[#7B1E32]/75 bg-white flex items-center justify-center text-[#7B1E32] hover:text-white hover:-translate-y-0.5 active:scale-95 transition-all duration-150",
                    chan.hoverFooterClass
                  )}
                >
                  <chan.Icon size={16} />
                </a>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setIsJourneyOpen(true)}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-full border border-[#0A0A0A] bg-white hover:bg-[#0A0A0A] hover:text-white active:scale-95 text-xs font-semibold text-[#0A0A0A] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Follow our Journey
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* Journey Modal */}
      <AnimatePresence>
        {isJourneyOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/65 backdrop-blur-sm z-[100] flex items-start sm:items-center justify-center p-4 overflow-y-auto"
          >
            <div className="absolute inset-0" onClick={() => setIsJourneyOpen(false)} />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="bg-white border border-gray-200 rounded-3xl p-5 sm:p-8 max-w-lg w-full shadow-2xl relative text-[#0A0A0A] z-10 my-auto"
            >
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsJourneyOpen(false)}
                className="absolute top-5 right-5 w-10 h-10 rounded-full bg-[#F8F7F4] border border-gray-200 hover:bg-gray-100 active:scale-95 flex items-center justify-center text-gray-600 cursor-pointer transition-all"
              >
                <X size={16} />
              </button>

              <div className="space-y-6">
                <div className="pr-10">
                  <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7B1E32] mb-1.5">
                    7even Homes
                  </p>
                  <h3 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-[#0A0A0A]">
                    Follow us on our social media
                  </h3>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CORE_SOCIAL_CHANNELS.map((chan) => (
                    <a
                      key={chan.key}
                      href={resolveSocialUrl(publicSettings[chan.key], chan.defaultUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group p-3.5 rounded-2xl bg-[#FDFDFC] border border-gray-200 hover:border-[#7B1E32]/45 hover:bg-white hover:shadow-sm active:scale-[0.98] flex items-center justify-between gap-3 transition-all duration-150 sm:last:col-span-2"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={cn(
                          "w-10 h-10 rounded-xl bg-[#F4F1EE] text-[#0A0A0A] flex items-center justify-center shrink-0 transition-colors duration-150",
                          chan.hoverBadgeClass
                        )}>
                          <chan.Icon size={17} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold block text-[#0A0A0A] truncate">
                            {chan.name}
                          </span>
                          <span className="text-xs text-gray-500 block truncate">
                            {chan.handle}
                          </span>
                        </div>
                      </div>
                      <ArrowUpRight
                        size={15}
                        className="text-gray-400 group-hover:text-[#7B1E32] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                      />
                    </a>
                  ))}
                </div>

                <div className="p-5 bg-[#F8F7F4] border border-gray-200/90 rounded-2xl">
                  {isJourneySubscribed ? (
                    <div className="text-center py-2 space-y-1.5">
                      <div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                        <CheckCircle2 size={18} />
                      </div>
                      <p className="text-sm font-semibold text-[#0A0A0A]">You&apos;re subscribed</p>
                      <p className="text-xs text-gray-600">
                        We&apos;ll send new Port Harcourt listings to <span className="font-semibold text-[#0A0A0A]">{journeyEmail}</span>.
                      </p>
                    </div>
                  ) : (
                    <form onSubmit={handleJourneySubscribe} className="space-y-3">
                      <label htmlFor="journey-email" className="text-xs font-semibold text-[#0A0A0A] flex items-center gap-2">
                        <Mail size={14} className="text-[#7B1E32]" />
                        Get updates by email
                      </label>
                      {journeyError && (
                        <p role="alert" className="text-xs font-medium text-red-600">
                          {journeyError}
                        </p>
                      )}
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          id="journey-email"
                          type="email"
                          required
                          placeholder="you@email.com"
                          value={journeyEmail}
                          onChange={(e) => setJourneyEmail(e.target.value)}
                          className="w-full sm:flex-1 bg-white text-base sm:text-sm px-3.5 h-11 rounded-xl border border-gray-200 focus:outline-none focus:border-[#7B1E32]"
                        />
                        <button
                          type="submit"
                          disabled={isJourneySubmitting}
                          className="h-11 px-5 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] text-white text-xs font-semibold cursor-pointer disabled:opacity-60 transition-all whitespace-nowrap shrink-0"
                        >
                          {isJourneySubmitting ? 'Saving...' : 'Subscribe'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hosting Network Inquiry Modal */}
      <AnimatePresence>
        {isHostingOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[110] flex items-start sm:items-center justify-center p-4 overflow-y-auto"
          >
            <div className="absolute inset-0" onClick={() => { if (!isHostingSubmitting) setIsHostingOpen(false); }} />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 14 }}
              className="bg-white border border-gray-200 rounded-3xl p-5 sm:p-8 max-w-lg w-full shadow-2xl relative text-[#0A0A0A] z-10 my-auto"
            >
              <button
                type="button"
                aria-label="Close hosting modal"
                disabled={isHostingSubmitting}
                onClick={() => setIsHostingOpen(false)}
                className="absolute top-5 right-5 w-9 h-9 rounded-full bg-[#F8F7F4] border border-gray-200 hover:bg-gray-100 flex items-center justify-center text-gray-600 cursor-pointer"
              >
                <X size={16} />
              </button>

              {hostingSuccess ? (
                <div className="text-center py-6 space-y-4">
                  <div className="w-12 h-12 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                    <ShieldCheck size={22} />
                  </div>
                  <div>
                    <h3 className="font-heading text-xl font-semibold text-[#0A0A0A]">Details Received</h3>
                    <p className="text-xs font-semibold text-emerald-700 mt-1">Under review by our Port Harcourt team</p>
                  </div>
                  <p className="text-sm text-gray-600 max-w-sm mx-auto leading-relaxed">
                    Thank you! A specialist from 7even Homes will reach out within 2 hours to discuss onboarding and inspection.
                  </p>
                  <Button
                    type="button"
                    onClick={() => {
                      setIsHostingOpen(false);
                      setHostingSuccess(false);
                    }}
                    className="bg-[#7B1E32] hover:bg-[#9B2C44] text-white rounded-xl px-6 h-11 text-xs font-semibold"
                  >
                    Done
                  </Button>
                </div>
              ) : (
                <div className="space-y-5">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#7B1E32] mb-1">
                      List your property
                    </p>
                    <h3 className="font-heading text-2xl font-semibold text-[#0A0A0A]">
                      Partner with 7even Homes
                    </h3>
                    <p className="text-sm text-gray-600 mt-1">
                      Share your property details and we will handle photography, guest placement, and management.
                    </p>
                  </div>

                  {hostingError && (
                    <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium">
                      {hostingError}
                    </div>
                  )}

                  <form onSubmit={handleHostingSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1">
                        <label htmlFor="host-full-name" className="text-xs font-semibold text-gray-700">Full Name</label>
                        <input
                          id="host-full-name"
                          type="text"
                          required
                          placeholder="Adaeze Okafor"
                          value={hostingForm.fullName}
                          onChange={(e) => setHostingForm({ ...hostingForm, fullName: e.target.value })}
                          className="w-full h-11 bg-[#FDFDFC] text-base sm:text-sm px-3.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#7B1E32]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="host-phone" className="text-xs font-semibold text-gray-700">WhatsApp / Mobile</label>
                        <input
                          id="host-phone"
                          type="tel"
                          required
                          placeholder="+234 800 000 0000"
                          value={hostingForm.phone}
                          onChange={(e) => setHostingForm({ ...hostingForm, phone: e.target.value })}
                          className="w-full h-11 bg-[#FDFDFC] text-base sm:text-sm px-3.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#7B1E32]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="host-email" className="text-xs font-semibold text-gray-700">Email Address</label>
                      <input
                        id="host-email"
                        type="email"
                        required
                        placeholder="owner@domain.com"
                        value={hostingForm.email}
                        onChange={(e) => setHostingForm({ ...hostingForm, email: e.target.value })}
                        className="w-full h-11 bg-[#FDFDFC] text-base sm:text-sm px-3.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#7B1E32]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1">
                        <label htmlFor="host-type" className="text-xs font-semibold text-gray-700">Property Type</label>
                        <select
                          id="host-type"
                          value={hostingForm.propertyType}
                          onChange={(e) => setHostingForm({ ...hostingForm, propertyType: e.target.value })}
                          className="w-full h-11 bg-[#FDFDFC] text-base sm:text-sm px-3.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#7B1E32]"
                        >
                          <option value="Apartment">Apartment</option>
                          <option value="Penthouse">Penthouse</option>
                          <option value="Duplex">Detached Duplex</option>
                          <option value="Villa">Villa</option>
                          <option value="GuestHouse">Guest House</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label htmlFor="host-lease" className="text-xs font-semibold text-gray-700">Rental Type</label>
                        <select
                          id="host-lease"
                          value={hostingForm.leaseType}
                          onChange={(e) => setHostingForm({ ...hostingForm, leaseType: e.target.value })}
                          className="w-full h-11 bg-[#FDFDFC] text-base sm:text-sm px-3.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#7B1E32]"
                        >
                          <option value="Shortlet">Shortlet (Per Day)</option>
                          <option value="Long-term">Extended Stay</option>
                          <option value="Hybrid">Both Daily Shortlet &amp; Extended</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="host-address" className="text-xs font-semibold text-gray-700">Neighborhood / Address in PH</label>
                      <input
                        id="host-address"
                        type="text"
                        required
                        placeholder="e.g. Old GRA, GRA Phase 2, Woji"
                        value={hostingForm.propertyAddress}
                        onChange={(e) => setHostingForm({ ...hostingForm, propertyAddress: e.target.value })}
                        className="w-full h-11 bg-[#FDFDFC] text-base sm:text-sm px-3.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#7B1E32]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label htmlFor="host-notes" className="text-xs font-semibold text-gray-700">Property Notes</label>
                      <textarea
                        id="host-notes"
                        rows={3}
                        placeholder="Bedrooms, generator/power setup, security, furnishing..."
                        value={hostingForm.message}
                        onChange={(e) => setHostingForm({ ...hostingForm, message: e.target.value })}
                        className="w-full bg-[#FDFDFC] text-base sm:text-sm p-3.5 rounded-xl border border-gray-200 focus:outline-none focus:border-[#7B1E32] resize-none"
                      />
                    </div>

                    <div className="pt-2 flex flex-col sm:flex-row gap-3">
                      <button
                        type="button"
                        disabled={isHostingSubmitting}
                        onClick={() => setIsHostingOpen(false)}
                        className="flex-1 h-11 rounded-xl border border-gray-200 hover:bg-[#F8F7F4] text-xs font-semibold text-gray-700 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isHostingSubmitting}
                        className="flex-1 h-11 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                      >
                        {isHostingSubmitting ? 'Sending...' : 'Submit Application'}
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer />
    </div>
  );
}
