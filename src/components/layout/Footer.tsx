/** @license Apache-2.0 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Globe, MapPin, Mail, Phone, Clock, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { InstagramIcon, XIcon, LinkedInIcon, YouTubeIcon, TikTokIcon } from '@/components/icons/SocialIcons';

const SOCIAL_MAP: Record<string, { Icon: any; label: string; color: string }> = {
  social_instagram: { Icon: InstagramIcon, label: 'Instagram', color: 'hover:bg-[#E4405F]' },
  social_twitter: { Icon: XIcon, label: 'X', color: 'hover:bg-[#0A0A0A]' },
  social_facebook: { Icon: ({ size }: any) => <span style={{ fontSize: size }}>f</span>, label: 'Facebook', color: 'hover:bg-[#1877F2]' },
  social_tiktok: { Icon: TikTokIcon, label: 'TikTok', color: 'hover:bg-[#0A0A0A]' },
  social_linkedin: { Icon: LinkedInIcon, label: 'LinkedIn', color: 'hover:bg-[#0077B5]' },
  social_youtube: { Icon: YouTubeIcon, label: 'YouTube', color: 'hover:bg-[#FF0000]' },
};

export default function Footer() {
  const [s, setS] = useState<Record<string, string>>({});

  useEffect(() => {
    api.getPublicSettings().then(d => setS(d.settings || {})).catch(() => {});
  }, []);

  const socialLinks = Object.keys(SOCIAL_MAP)
    .filter(k => s[k])
    .map(k => ({ key: k, url: s[k], ...SOCIAL_MAP[k] }));

  const discoverAreas = s.discover_areas
    ? s.discover_areas.split(',').map((a: string) => a.trim()).filter(Boolean)
    : ['Old GRA', 'GRA Phase 2', 'Trans Amadi', 'Woji', 'Peter Odili'];

  return (
    <footer className="bg-[#F8F7F4] border-t border-gray-200 pt-16 pb-24 lg:pb-12" id="footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 pb-12 border-b border-gray-200">
          {/* Brand Column */}
          <div className="space-y-4">
            <div>
              <Link to="/" className="font-heading text-2xl font-black tracking-tight text-[#b94700]">
                7even
              </Link>
              <p className="text-sm font-semibold text-[#0A0A0A] mt-2">
                {s.platform_name || '7even Homes'}
              </p>
              <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                {s.about_text?.split('.')[0] || 'Verified furnished shortlets and residential rentals across Port Harcourt.'}
              </p>
            </div>

            {socialLinks.length > 0 && (
              <div className="flex gap-2 pt-1">
                {socialLinks.map((item) => (
                  <a
                    key={item.key}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={item.label}
                    className={cn(
                      "w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-600 hover:text-white transition-colors",
                      item.color
                    )}
                  >
                    <item.Icon size={14} />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Neighborhoods Column */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0A0A0A]">
              Port Harcourt Areas
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-600">
              {discoverAreas.map((area: string) => (
                <li key={area}>
                  <Link
                    to={`/search?q=${encodeURIComponent(area)}`}
                    className="hover:text-[#b94700] transition-colors inline-flex items-center gap-1.5 group"
                  >
                    <span>{area}</span>
                    <ArrowUpRight size={13} className="opacity-0 group-hover:opacity-100 transition-opacity text-[#b94700]" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Hosting & Stays Column */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0A0A0A]">
              Stays & Hosting
            </h4>
            <ul className="space-y-2.5 text-sm text-gray-600">
              <li><Link to="/search" className="hover:text-[#b94700] transition-colors">Browse all homes</Link></li>
              <li><Link to="/search?type=short-term" className="hover:text-[#b94700] transition-colors">Shortlet apartments</Link></li>
              <li><Link to="/bookings" className="hover:text-[#b94700] transition-colors">My bookings</Link></li>
              <li><Link to="/become-host" className="hover:text-[#b94700] transition-colors">List your property</Link></li>
              <li><Link to="/support" className="hover:text-[#b94700] transition-colors">Help & support</Link></li>
            </ul>
          </div>

          {/* Contact Column */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0A0A0A]">
              Support & Office
            </h4>
            <ul className="space-y-3 text-sm text-gray-600">
              {s.address && (
                <li className="flex items-start gap-2.5">
                  <MapPin size={15} className="text-[#b94700] shrink-0 mt-0.5" />
                  <span>{s.address}</span>
                </li>
              )}
              {(s.phone_primary || s.phone_support) && (
                <li className="flex items-center gap-2.5">
                  <Phone size={15} className="text-[#b94700] shrink-0" />
                  <a href={`tel:${s.phone_primary || s.phone_support}`} className="hover:text-[#b94700] transition-colors">
                    {s.phone_primary || s.phone_support}
                  </a>
                </li>
              )}
              {s.email_support && (
                <li className="flex items-center gap-2.5">
                  <Mail size={15} className="text-[#b94700] shrink-0" />
                  <a href={`mailto:${s.email_support}`} className="hover:text-[#b94700] transition-colors">
                    {s.email_support}
                  </a>
                </li>
              )}
              {s.office_hours && (
                <li className="flex items-start gap-2.5">
                  <Clock size={15} className="text-[#b94700] shrink-0 mt-0.5" />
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
