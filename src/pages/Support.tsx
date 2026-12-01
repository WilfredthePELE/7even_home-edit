/**
 * @license Apache-2.0
 * 7even Homes Help Center & Guest Support
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Search,
  Phone,
  Mail,
  ChevronDown,
  HelpCircle,
  CreditCard,
  ShieldCheck,
  Box,
  Clock,
  MapPin,
  CheckCircle2,
  Send,
  Loader2,
  Building2,
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { api } from '@/services/api';
import { cn } from '@/lib/utils';

type TopicKey = 'all' | 'bookings' | 'payments' | 'tours' | 'hosting';

interface FaqItem {
  topic: Exclude<TopicKey, 'all'>;
  q: string;
  a: string;
}

const TOPICS: { key: TopicKey; title: string; desc: string; icon: React.ComponentType<{ size?: number; className?: string }> }[] = [
  { key: 'bookings', title: 'Stays & Check-in', desc: 'Reservations, extensions & keys', icon: HelpCircle },
  { key: 'payments', title: 'Payments & Refunds', desc: 'NGN totals, Stripe cards & receipts', icon: CreditCard },
  { key: 'tours', title: '3D Walkthroughs', desc: 'Exploring rooms before you book', icon: Box },
  { key: 'hosting', title: 'Hosting & Security', desc: 'Listing homes & verified hosts', icon: ShieldCheck },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    topic: 'bookings',
    q: 'How do I book an apartment or shortlet on 7even Homes?',
    a: 'Choose a verified residence in Port Harcourt, pick your check-in date and stay duration on the listing page, then click Book Stay to complete checkout securely.',
  },
  {
    topic: 'bookings',
    q: 'Can I modify or cancel an unpaid reservation?',
    a: 'Yes. Unpaid reservations can be cancelled directly from your My Bookings dashboard at any time. For confirmed paid bookings, message our Port Harcourt concierge team below.',
  },
  {
    topic: 'payments',
    q: 'Which payment methods are accepted?',
    a: 'Card payments processed securely through Stripe are enabled at checkout, with transparent Naira pricing and full itemized booking breakdowns before confirmation.',
  },
  {
    topic: 'payments',
    q: 'Are power, Wi-Fi, and estate security included?',
    a: 'Yes, serviced apartments and villas include 24/7 power backup, estate security, and high-speed Wi-Fi unless explicitly noted otherwise on the listing.',
  },
  {
    topic: 'tours',
    q: 'How does the interactive 3D walkthrough work?',
    a: 'Open any property listing and switch to 3D Walkthrough (or click Launch 3D Walkthrough on the photos). You can walk inside rooms with WASD/arrows, drag to look around, or switch to the 3D Dollhouse view.',
  },
  {
    topic: 'hosting',
    q: 'How do property owners list an apartment on 7even Homes?',
    a: 'Apply through the Become a Host flow or Host Studio. Once approved by our Port Harcourt verification team, you can publish listings, upload photos, and capture room tours.',
  },
];

export default function Support() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTopic, setActiveTopic] = useState<TopicKey>('all');
  const [openFAQ, setOpenFAQ] = useState<number | null>(0);
  const [contact, setContact] = useState<Record<string, string>>({});

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    api
      .getPublicSettings()
      .then((d) => setContact(d.settings || {}))
      .catch(() => {});
  }, []);

  const phoneDisplay = contact.support_phone || contact.phone_primary || '+234 801 234 5678';
  const emailDisplay = contact.support_email || contact.email_support || 'hello@7evenhomes.com';
  const officeHours = contact.office_hours || 'Mon–Sat, 9:00 – 18:00 WAT';
  const officeAddress = contact.business_address || contact.address || 'Old GRA, Port Harcourt, Rivers State';

  const filteredFAQ = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const topicMatch = activeTopic === 'all' || item.topic === activeTopic;
      const textMatch = !q || item.q.toLowerCase().includes(q) || item.a.toLowerCase().includes(q);
      return topicMatch && textMatch;
    });
  }, [searchQuery, activeTopic]);

  const handleInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() && !phone.trim()) {
      setSubmitError('Please include an email address or phone number so we can reply.');
      return;
    }
    if (!message.trim()) {
      setSubmitError('Please tell us briefly how we can help.');
      return;
    }
    setSubmitting(true);
    setSubmitError('');
    try {
      const res = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          message: message.trim(),
          source: 'support-page',
        }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'Could not send message');
      }
      setSubmitted(true);
      setMessage('');
    } catch (err: any) {
      setSubmitError(err?.message || 'Unable to submit request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFDFC] text-[#0A0A0A]">
      <Navbar />

      {/* Editorial Help Center Hero */}
      <section className="pt-28 pb-12 border-b border-gray-200 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-xs font-semibold text-gray-600 hover:text-[#b94700] transition-colors mb-6"
          >
            <ArrowLeft size={14} />
            <span>Back to residences</span>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs font-semibold tracking-wide text-[#b94700]">
                7even Homes Guest &amp; Host Support
              </p>
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-[#0A0A0A] leading-[1.12]">
                How can we help with your stay?
              </h1>
              <p className="text-sm sm:text-base text-gray-600 max-w-xl leading-relaxed">
                Get instant answers on reservations, Naira pricing, 3D walkthroughs, or reach our Port Harcourt hospitality desk directly.
              </p>

              {/* Search Bar */}
              <div className="max-w-xl relative pt-1">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 mt-0.5 text-gray-400" />
                <input
                  type="text"
                  aria-label="Search help articles"
                  placeholder="Search bookings, payments, 3D tours, or hosting..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setOpenFAQ(0);
                  }}
                  className="w-full h-12 pl-11 pr-4 rounded-xl border border-gray-200 bg-[#F8F7F4] focus:bg-white text-sm text-[#0A0A0A] placeholder-gray-500 focus:outline-none focus:border-[#b94700] transition-colors"
                />
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative rounded-2xl overflow-hidden border border-gray-200 aspect-[16/10] bg-gray-100 shadow-sm">
                <img
                  src="/images/ph-courtyard-terrace.jpg"
                  alt="Port Harcourt courtyard hospitality lounge"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/75 via-black/35 to-transparent text-white">
                  <p className="text-xs font-semibold">Port Harcourt Concierge Desk</p>
                  <p className="text-[11px] text-white/85 mt-0.5">{officeHours}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-14">
        {/* Topic Filter Cards */}
        <section>
          <div className="flex items-center justify-between gap-4 mb-5">
            <h2 className="font-heading text-xl font-semibold text-[#0A0A0A]">Browse by topic</h2>
            {activeTopic !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveTopic('all')}
                className="text-xs font-semibold text-[#b94700] hover:underline cursor-pointer"
              >
                Show all topics
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {TOPICS.map((topic) => {
              const Icon = topic.icon;
              const selected = activeTopic === topic.key;
              return (
                <button
                  key={topic.key}
                  type="button"
                  onClick={() => {
                    setActiveTopic(selected ? 'all' : topic.key);
                    setOpenFAQ(0);
                    document.getElementById('faq')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }}
                  className={cn(
                    'text-left p-5 rounded-2xl border transition-all cursor-pointer flex flex-col gap-3',
                    selected
                      ? 'bg-orange-50/70 border-[#b94700] shadow-sm'
                      : 'bg-white border-gray-200 hover:border-gray-300 hover:shadow-sm'
                  )}
                >
                  <div
                    className={cn(
                      'w-10 h-10 rounded-xl flex items-center justify-center',
                      selected ? 'bg-[#b94700] text-white' : 'bg-[#F8F7F4] text-[#b94700]'
                    )}
                  >
                    <Icon size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#0A0A0A]">{topic.title}</p>
                    <p className="text-xs text-gray-600 mt-1">{topic.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* FAQ Accordion */}
        <section id="faq" className="scroll-mt-24">
          <div className="flex flex-wrap items-baseline justify-between gap-3 mb-5">
            <h2 className="font-heading text-xl sm:text-2xl font-semibold text-[#0A0A0A]">
              Frequently asked questions
            </h2>
            <span className="text-xs text-gray-500">
              {filteredFAQ.length} question{filteredFAQ.length === 1 ? '' : 's'}
            </span>
          </div>

          {filteredFAQ.length === 0 ? (
            <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center">
              <p className="text-sm text-gray-600">No matching answers found. Try clearing your search or send us a message below.</p>
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-200 overflow-hidden">
              {filteredFAQ.map((faq, i) => {
                const isOpen = openFAQ === i;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFAQ(isOpen ? null : i)}
                      className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[#F8F7F4] transition-colors cursor-pointer"
                    >
                      <span className="text-sm sm:text-base font-medium text-[#0A0A0A]">{faq.q}</span>
                      <ChevronDown
                        size={18}
                        className={cn(
                          'text-gray-500 shrink-0 transition-transform duration-200',
                          isOpen && 'rotate-180 text-[#b94700]'
                        )}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-5 pt-1 text-sm text-gray-600 leading-relaxed bg-[#FDFDFC]">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Direct Contact + Message Form Split */}
        <section id="contact" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Direct Channels */}
          <div className="lg:col-span-5 space-y-4">
            <h2 className="font-heading text-xl sm:text-2xl font-semibold text-[#0A0A0A]">
              Direct Port Harcourt Support
            </h2>
            <p className="text-sm text-gray-600 leading-relaxed">
              Prefer speaking with a local advisor? Call, email, or visit our Old GRA hospitality desk.
            </p>

            <div className="space-y-3 pt-2">
              <a
                href={`tel:${phoneDisplay.replace(/\s+/g, '')}`}
                className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#b94700] transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F8F7F4] text-[#b94700] flex items-center justify-center shrink-0">
                  <Phone size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-500">Phone</p>
                  <p className="text-sm font-semibold text-[#0A0A0A] truncate">{phoneDisplay}</p>
                </div>
              </a>

              <a
                href={`mailto:${emailDisplay}`}
                className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-gray-200 hover:border-[#b94700] transition-colors"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F8F7F4] text-[#b94700] flex items-center justify-center shrink-0">
                  <Mail size={18} />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-gray-500">Email</p>
                  <p className="text-sm font-semibold text-[#0A0A0A] truncate">{emailDisplay}</p>
                </div>
              </a>

              <div className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-gray-200">
                <div className="w-10 h-10 rounded-xl bg-[#F8F7F4] text-[#2C3E50] flex items-center justify-center shrink-0">
                  <Clock size={18} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500">Hours</p>
                  <p className="text-sm font-medium text-[#0A0A0A]">{officeHours}</p>
                </div>
              </div>

              <div className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-gray-200">
                <div className="w-10 h-10 rounded-xl bg-[#F8F7F4] text-[#2C3E50] flex items-center justify-center shrink-0">
                  <MapPin size={18} />
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-500">Office</p>
                  <p className="text-sm font-medium text-[#0A0A0A]">{officeAddress}</p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Link
                to="/become-host"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#b94700] hover:underline"
              >
                <Building2 size={14} />
                <span>Looking to list your property? Become a Host</span>
              </Link>
            </div>
          </div>

          {/* Right: Support Inquiry Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-gray-200 p-6 sm:p-8 shadow-sm">
            <h3 className="font-heading text-lg font-semibold text-[#0A0A0A]">Send us a message</h3>
            <p className="text-xs sm:text-sm text-gray-600 mt-1 mb-6">
              Our team responds promptly to booking questions, private viewings, and stay requests.
            </p>

            {submitted ? (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-3">
                <CheckCircle2 size={28} className="mx-auto text-emerald-600" />
                <p className="text-base font-semibold text-[#0A0A0A]">Message received</p>
                <p className="text-sm text-gray-600">
                  Thank you{name ? `, ${name}` : ''}. A 7even Homes hospitality advisor will follow up shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="inline-flex items-center justify-center px-4 h-9 rounded-xl bg-white border border-gray-200 text-xs font-semibold text-[#0A0A0A] hover:bg-[#F8F7F4] cursor-pointer"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleInquiry} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="support-name" className="text-xs font-semibold text-gray-700">
                      Full Name
                    </label>
                    <input
                      id="support-name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Adaeze Okafor"
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-[#FDFDFC] text-sm focus:outline-none focus:border-[#b94700]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="support-phone" className="text-xs font-semibold text-gray-700">
                      Phone Number
                    </label>
                    <input
                      id="support-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+234 ..."
                      className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-[#FDFDFC] text-sm focus:outline-none focus:border-[#b94700]"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="support-email" className="text-xs font-semibold text-gray-700">
                    Email Address
                  </label>
                  <input
                    id="support-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-11 px-3.5 rounded-xl border border-gray-200 bg-[#FDFDFC] text-sm focus:outline-none focus:border-[#b94700]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="support-message" className="text-xs font-semibold text-gray-700">
                    How can we help?
                  </label>
                  <textarea
                    id="support-message"
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your booking reference, preferred neighborhood, or question..."
                    className="w-full p-3.5 rounded-xl border border-gray-200 bg-[#FDFDFC] text-sm focus:outline-none focus:border-[#b94700] resize-none"
                  />
                </div>

                {submitError && (
                  <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                    {submitError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 px-6 h-11 rounded-xl bg-[#b94700] hover:bg-[#9c3c00] text-white text-sm font-semibold transition-colors cursor-pointer disabled:opacity-60"
                >
                  {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </form>
            )}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
