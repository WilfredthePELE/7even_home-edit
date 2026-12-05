/** @license Apache-2.0 */
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Globe,
  MapPin,
  Mail,
  Phone,
  Clock,
  ArrowUpRight,
  Check,
  ChevronDown,
  X,
  ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import {
  CURRENCY_MAP,
  CURRENCY_OPTIONS,
  type CurrencyCode,
  useCurrency,
} from '@/lib/utils/currency';
import {
  CORE_SOCIAL_CHANNELS,
  OPTIONAL_SOCIAL_CHANNELS,
  resolveSocialUrl,
} from '@/lib/social';

type LegalModalType = 'privacy' | 'terms' | 'choices' | null;

export default function Footer() {
  const [s, setS] = useState<Record<string, string>>({});
  const [currency, setCurrency] = useCurrency();
  const [currencyOpen, setCurrencyOpen] = useState(false);
  const [language, setLanguage] = useState<'English (US)' | 'English (NG)'>('English (US)');
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);
  const [privacyPrefs, setPrivacyPrefs] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('7even_privacy_choices') || '{}');
      return {
        analytics: saved.analytics !== false,
        personalization: saved.personalization !== false,
      };
    } catch {
      return { analytics: true, personalization: true };
    }
  });
  const currencyMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.getPublicSettings().then(d => setS(d.settings || {})).catch(() => {});
  }, []);

  useEffect(() => {
    if (!currencyOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (currencyMenuRef.current && !currencyMenuRef.current.contains(e.target as Node)) {
        setCurrencyOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCurrencyOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [currencyOpen]);

  const savePrivacyChoices = (next: { analytics: boolean; personalization: boolean }) => {
    setPrivacyPrefs(next);
    try {
      localStorage.setItem('7even_privacy_choices', JSON.stringify(next));
    } catch {
      /* ignore storage errors */
    }
  };

  const socialLinks = [
    ...CORE_SOCIAL_CHANNELS.map((item) => ({
      key: item.key,
      label: item.name,
      url: resolveSocialUrl(s[item.key], item.defaultUrl),
      Icon: item.Icon,
      hoverClass: item.hoverFooterClass,
    })),
    ...OPTIONAL_SOCIAL_CHANNELS.filter((item) => s[item.key]).map((item) => ({
      key: item.key,
      label: item.name,
      url: resolveSocialUrl(s[item.key], ''),
      Icon: item.Icon,
      hoverClass: item.hoverFooterClass,
    })),
  ];

  const discoverAreas = s.discover_areas
    ? s.discover_areas.split(',').map((a: string) => a.trim()).filter(Boolean)
    : ['Old GRA', 'GRA Phase 2', 'Trans Amadi', 'Woji', 'Peter Odili'];

  const activeCurrency = CURRENCY_MAP[currency];
  const isAuthed = api.isLoggedIn();

  return (
    <footer
      className="relative overflow-visible bg-[#F8F7F4] border-t border-gray-200 pt-12 sm:pt-16 pb-[calc(3rem+env(safe-area-inset-bottom))] lg:pb-12"
      id="footer"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute inset-0 bg-[url('/assets/aistudio/image_f4639714.png')] bg-repeat bg-[length:340px_auto] sm:bg-[length:420px_auto] opacity-[0.18] mix-blend-multiply" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10 pb-10 sm:pb-12 border-b border-gray-200">
          {/* Brand Column */}
          <div className="space-y-4">
            <div>
              <Link to="/" className="font-heading text-2xl font-extrabold tracking-tight text-[#7B1E32]">
                7even
              </Link>
              <p className="text-sm font-semibold text-[#0A0A0A] mt-2">
                {s.platform_name || '7even Homes'}
              </p>
              <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                {s.about_text?.split('.')[0] || 'Verified furnished shortlets and residential rentals across Port Harcourt.'}
              </p>
            </div>

            <div className="pt-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 mb-2.5">
                Follow us
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                {socialLinks.map((item) => (
                  <a
                    key={item.key}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`7even Homes on ${item.label}`}
                    title={item.label}
                    className={cn(
                      "w-10 h-10 rounded-full bg-white border-[1.5px] border-[#7B1E32]/75 shadow-xs flex items-center justify-center text-[#7B1E32] hover:text-white hover:-translate-y-0.5 active:scale-95 transition-all duration-150",
                      item.hoverClass
                    )}
                  >
                    <item.Icon size={16} />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Neighborhoods Column */}
          <div className="space-y-3">
            <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#0A0A0A]">
              Port Harcourt Areas
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-600">
              {discoverAreas.map((area: string) => (
                <li key={area}>
                  <Link
                    to={`/search?q=${encodeURIComponent(area)}`}
                    className="hover:text-[#7B1E32] transition-colors inline-flex items-center gap-1.5 group"
                  >
                    <span>{area}</span>
                    <ArrowUpRight size={13} className="opacity-0 group-hover:opacity-100 transition-opacity text-[#7B1E32]" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Hosting & Stays Column */}
          <div className="space-y-3">
            <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#0A0A0A]">
              Stays &amp; Hosting
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-600">
              <li><Link to="/search" className="hover:text-[#7B1E32] transition-colors">Browse all homes</Link></li>
              <li><Link to="/search?type=short-term" className="hover:text-[#7B1E32] transition-colors">Shortlet apartments</Link></li>
              <li><Link to="/bookings" className="hover:text-[#7B1E32] transition-colors">My bookings</Link></li>
              <li><Link to="/onboarding" className="hover:text-[#7B1E32] transition-colors">Member onboarding</Link></li>
              <li><Link to="/become-host" className="hover:text-[#7B1E32] transition-colors">List your property</Link></li>
              <li><Link to="/support" className="hover:text-[#7B1E32] transition-colors">Help &amp; support</Link></li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="space-y-3">
            <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#0A0A0A]">
              Support &amp; Office
            </h4>
            <ul className="space-y-3 text-sm text-gray-600">
              {s.address && (
                <li className="flex items-start gap-2.5">
                  <MapPin size={15} className="text-[#7B1E32] shrink-0 mt-0.5" />
                  <span>{s.address}</span>
                </li>
              )}
              {(s.phone_primary || s.phone_support) && (
                <li className="flex items-center gap-2.5">
                  <Phone size={15} className="text-[#7B1E32] shrink-0" />
                  <a href={`tel:${s.phone_primary || s.phone_support}`} className="hover:text-[#7B1E32] transition-colors">
                    {s.phone_primary || s.phone_support}
                  </a>
                </li>
              )}
              {s.email_support && (
                <li className="flex items-center gap-2.5">
                  <Mail size={15} className="text-[#7B1E32] shrink-0" />
                  <a href={`mailto:${s.email_support}`} className="hover:text-[#7B1E32] transition-colors">
                    {s.email_support}
                  </a>
                </li>
              )}
              {s.office_hours && (
                <li className="flex items-start gap-2.5">
                  <Clock size={15} className="text-[#7B1E32] shrink-0 mt-0.5" />
                  <span className="whitespace-pre-line">{s.office_hours}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        {/* Bottom Legal & Locale / Currency Bar */}
        <div className="pt-7 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-gray-700">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2.5 gap-y-1.5">
            <span>© 2026 {s.platform_name || '7even Homes'}, Inc.</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLegalModal('privacy')}
              className="hover:underline hover:text-[#0A0A0A] transition-colors cursor-pointer py-1"
            >
              Privacy
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLegalModal('terms')}
              className="hover:underline hover:text-[#0A0A0A] transition-colors cursor-pointer py-1"
            >
              Terms
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => setLegalModal('choices')}
              className="inline-flex items-center gap-1.5 hover:underline hover:text-[#0A0A0A] transition-colors cursor-pointer py-1"
            >
              <span>Your Privacy Choices</span>
              <ShieldCheck size={13} className="text-[#7B1E32]" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() =>
                setLanguage((prev) =>
                  prev === 'English (US)' ? 'English (NG)' : 'English (US)'
                )
              }
              className="inline-flex items-center gap-1.5 min-h-[40px] px-2.5 rounded-lg font-semibold text-[#0A0A0A] hover:bg-white/80 transition-colors cursor-pointer whitespace-nowrap"
              title="Switch display locale"
            >
              <Globe size={14} />
              <span>{language}</span>
            </button>

            {/* Footer Currency Switcher (NGN, USD, EUR) */}
            <div ref={currencyMenuRef} className="relative">
              <button
                type="button"
                aria-haspopup="listbox"
                aria-expanded={currencyOpen}
                aria-label="Choose currency"
                onClick={() => setCurrencyOpen((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-xl border border-gray-300 bg-white hover:border-[#7B1E32] font-semibold text-[#0A0A0A] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span className="text-sm font-bold text-[#7B1E32]">{activeCurrency.symbol}</span>
                <span>{activeCurrency.code}</span>
                <ChevronDown
                  size={13}
                  className={cn(
                    'text-gray-500 transition-transform duration-150',
                    currencyOpen && 'rotate-180 text-[#7B1E32]'
                  )}
                />
              </button>

              {currencyOpen && (
                <div
                  role="listbox"
                  aria-label="Select currency"
                  className="absolute right-0 bottom-full mb-2 w-60 rounded-2xl border border-gray-200 bg-white shadow-xl p-1.5 z-50"
                >
                  <p className="px-3 py-1.5 text-[11px] font-semibold text-gray-500">
                    Choose currency
                  </p>
                  {CURRENCY_OPTIONS.map((opt) => {
                    const selected = opt.code === currency;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => {
                          setCurrency(opt.code as CurrencyCode);
                          setCurrencyOpen(false);
                        }}
                        className={cn(
                          'w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition-colors cursor-pointer',
                          selected
                            ? 'bg-[#FDF2F4] text-[#7B1E32]'
                            : 'hover:bg-gray-50 text-[#0A0A0A]'
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-6 text-center text-sm font-bold">
                            {opt.symbol}
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs font-bold leading-tight">{opt.code}</p>
                            <p className="text-[11px] text-gray-500 truncate">{opt.label}</p>
                          </div>
                        </div>
                        {selected && <Check size={14} className="text-[#7B1E32] shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <Link
              to={isAuthed ? '/dashboard' : '/login'}
              className="px-4 py-2 min-h-[40px] inline-flex items-center rounded-xl border border-gray-300 bg-white hover:bg-[#0A0A0A] hover:text-white hover:border-[#0A0A0A] font-semibold text-[#0A0A0A] transition-colors whitespace-nowrap"
            >
              {isAuthed ? 'My Account' : 'Sign In'}
            </Link>
          </div>
        </div>
      </div>

      {/* Legal & Privacy Choices Modal */}
      {legalModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4"
        >
          <div className="absolute inset-0" onClick={() => setLegalModal(null)} />
          <div className="relative z-10 w-full max-w-md rounded-2xl bg-white border border-gray-200 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-heading text-lg font-bold text-[#0A0A0A]">
                {legalModal === 'privacy'
                  ? 'Privacy Policy'
                  : legalModal === 'terms'
                  ? 'Terms of Service'
                  : 'Your Privacy Choices'}
              </h3>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setLegalModal(null)}
                className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-600 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {legalModal === 'privacy' && (
              <div className="text-sm text-gray-600 space-y-2.5 leading-relaxed">
                <p>
                  7even Homes collects only the guest profile, contact, and check-in credentials needed to verify stays and coordinate arrival with your assigned Apartment Representative.
                </p>
                <p>
                  Stay chat threads are automatically cleared after checkout completion. Payments are processed securely through Paystack and card credentials are never stored on our servers.
                </p>
              </div>
            )}

            {legalModal === 'terms' && (
              <div className="text-sm text-gray-600 space-y-2.5 leading-relaxed">
                <p>
                  All residences are priced transparently on a daily shortlet schedule grounded in Nigerian Naira (NGN), with optional USD and EUR display equivalents across the platform.
                </p>
                <p>
                  Reservations are confirmed once Paystack server verification completes. Refundable caution deposits and house rules apply per residence policy.
                </p>
              </div>
            )}

            {legalModal === 'choices' && (
              <div className="space-y-3 text-sm text-gray-700">
                <p className="text-xs text-gray-600 leading-relaxed">
                  Manage how 7even Homes uses optional cookies and local preferences on this browser. Essential authentication and booking session storage remain active.
                </p>
                <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-200 cursor-pointer">
                  <div>
                    <p className="text-xs font-bold text-[#0A0A0A]">Experience analytics</p>
                    <p className="text-[11px] text-gray-500">Helps improve search speed and walkthrough stability</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={privacyPrefs.analytics}
                    onChange={(e) =>
                      savePrivacyChoices({ ...privacyPrefs, analytics: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#7B1E32]"
                  />
                </label>
                <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-200 cursor-pointer">
                  <div>
                    <p className="text-xs font-bold text-[#0A0A0A]">Personalized residence suggestions</p>
                    <p className="text-[11px] text-gray-500">Remembers preferred areas and currency choice</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={privacyPrefs.personalization}
                    onChange={(e) =>
                      savePrivacyChoices({ ...privacyPrefs, personalization: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#7B1E32]"
                  />
                </label>
              </div>
            )}

            <button
              type="button"
              onClick={() => setLegalModal(null)}
              className="w-full h-11 rounded-xl bg-[#7B1E32] hover:bg-[#5B0816] text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </footer>
  );
}
