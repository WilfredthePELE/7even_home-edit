/** @license Apache-2.0 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe, MapPin, Mail, Phone, Clock, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import {
  CORE_SOCIAL_CHANNELS,
  OPTIONAL_SOCIAL_CHANNELS,
  resolveSocialUrl,
} from '@/lib/social';

export default function Footer() {
  const [s, setS] = useState<Record<string, string>>({});

  useEffect(() => {
    api.getPublicSettings().then(d => setS(d.settings || {})).catch(() => {});
  }, []);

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

  return (
    <footer
      className="relative overflow-hidden bg-[#F8F7F4] border-t border-gray-200 pt-12 sm:pt-16 pb-[calc(3rem+env(safe-area-inset-bottom))] lg:pb-12"
      id="footer"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 bg-[url('/assets/aistudio/image_f4639714.png')] bg-repeat bg-[length:340px_auto] sm:bg-[length:420px_auto] opacity-[0.18] mix-blend-multiply"
      />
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
              Stays & Hosting
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-600">
              <li><Link to="/search" className="hover:text-[#7B1E32] transition-colors">Browse all homes</Link></li>
              <li><Link to="/search?type=short-term" className="hover:text-[#7B1E32] transition-colors">Shortlet apartments</Link></li>
              <li><Link to="/bookings" className="hover:text-[#7B1E32] transition-colors">My bookings</Link></li>
              <li><Link to="/become-host" className="hover:text-[#7B1E32] transition-colors">List your property</Link></li>
              <li><Link to="/support" className="hover:text-[#7B1E32] transition-colors">Help & support</Link></li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="space-y-3">
            <h4 className="font-heading text-xs font-semibold uppercase tracking-wider text-[#0A0A0A]">
              Support & Office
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

        {/* Bottom row */}
        <div className="pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-gray-600">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4">
            <span>© 2026 {s.platform_name || '7even Homes'}</span>
            <span aria-hidden="true">·</span>
            <Link to="/support" className="hover:text-[#0A0A0A] transition-colors">Support</Link>
            <span aria-hidden="true">·</span>
            <Link to="/search" className="hover:text-[#0A0A0A] transition-colors">Port Harcourt</Link>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5 font-medium text-gray-700">
              <Globe size={13} /> English (NG) · ₦ NGN
            </span>
            <Link
              to="/login"
              className="px-4 py-2 rounded-xl border border-gray-300 bg-white hover:bg-[#0A0A0A] hover:text-white hover:border-[#0A0A0A] font-semibold text-[#0A0A0A] transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
