import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Star, ShieldCheck, Briefcase, Sparkles, Clock, Shield, AlertCircle, CalendarClock, X, MessageSquare
} from 'lucide-react';
import { Property } from '@/lib/data';
import { getHostDisplayName } from '@/lib/listingExtras';
import { api } from '@/services/api';

type InfoModalType = 'rules' | 'safety' | 'cancellation' | null;

export default function ListingHostAndRules({
  property,
}: {
  property: Property;
}) {
  const hostName = getHostDisplayName(property);
  const yearsHosting = (() => {
    const match = String(property.host?.duration || '').match(/\d+/);
    return match ? Number(match[0]) : 1;
  })();

  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [paidBookingId, setPaidBookingId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const sync = () => {
      if (!api.isLoggedIn() || !property?.id) {
        setPaidBookingId(null);
        return;
      }
      api.getPropertyMessages(property.id)
        .then((res) => {
          if (active) setPaidBookingId(res.conversation?.booking_id || null);
        })
        .catch(() => {
          if (active) setPaidBookingId(null);
        });
    };
    sync();
    window.addEventListener('7even-auth', sync);
    return () => {
      active = false;
      window.removeEventListener('7even-auth', sync);
    };
  }, [property?.id]);

  return (
    <>
      {/* Meet your Apartment Representative */}
      <section aria-labelledby="meet-host-heading" className="pt-10 border-t border-gray-200 space-y-6">
        <h2 id="meet-host-heading" className="font-heading text-2xl font-semibold text-[#0A0A0A]">
          Apartment Representative
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Representative Card */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 shadow-sm flex items-center justify-between gap-4 sm:gap-6">
            <div className="flex flex-col items-center text-center flex-1 min-w-0">
              <div className="relative w-20 h-20 rounded-full bg-[#7B1E32] text-white flex items-center justify-center text-2xl font-heading font-bold shadow-sm">
                {hostName.charAt(0).toUpperCase()}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-white border border-rose-200 flex items-center justify-center text-[#7B1E32]"
                >
                  <ShieldCheck size={14} />
                </span>
              </div>
              <h3 className="font-heading text-xl font-bold text-[#0A0A0A] mt-3">{hostName}</h3>
              <p className="text-xs font-semibold text-[#7B1E32]">
                Apartment Representative
              </p>
            </div>

            <div className="divide-y divide-gray-100 flex-1 min-w-0 space-y-2.5">
              <div className="pb-2">
                <p className="text-lg font-bold text-[#0A0A0A] tabular-nums">4</p>
                <p className="text-[11px] text-gray-500 font-medium">Reviews</p>
              </div>
              <div className="pb-2">
                <p className="text-lg font-bold text-[#0A0A0A] flex items-center gap-1 tabular-nums">
                  <span>5.0</span>
                  <Star size={14} className="text-[#7B1E32] fill-current" />
                </p>
                <p className="text-[11px] text-gray-500 font-medium">5.0 out of 5 average rating</p>
              </div>
              <div>
                <p className="text-lg font-bold text-[#0A0A0A] tabular-nums">{yearsHosting}</p>
                <p className="text-[11px] text-gray-500 font-medium">
                  {yearsHosting === 1 ? 'Year hosting' : 'Years hosting'}
                </p>
              </div>
            </div>
          </div>

          {/* Representative Details */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2.5 text-sm text-gray-700">
              <p className="flex items-center gap-2.5">
                <Sparkles size={16} className="text-[#7B1E32] shrink-0" />
                <span>Dedicated check-in &amp; guest support lead</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Briefcase size={16} className="text-[#7B1E32] shrink-0" />
                <span>On-site apartment representative &amp; operations</span>
              </p>
              <p className="text-gray-700 leading-relaxed pt-1">
                Verified 7even Homes apartment representative assigned to assist confirmed guests from check-in through departure.
              </p>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-gray-100">
              <h3 className="text-sm font-semibold text-[#0A0A0A]">Representative response</h3>
              <p className="text-sm text-gray-700">Response rate: 100%</p>
              <p className="text-sm text-gray-700">Responds within an hour during active stays</p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              {paidBookingId && (
                <Link
                  to={`/messages?bookingId=${encodeURIComponent(paidBookingId)}`}
                  className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <MessageSquare size={14} />
                  <span>Message Representative</span>
                </Link>
              )}
              <p className="text-xs text-gray-600 flex items-center gap-2 max-w-md leading-relaxed">
                <Shield size={14} className="text-[#7B1E32] shrink-0" />
                <span>
                  {paidBookingId
                    ? 'Your stay payment is confirmed — your Apartment Representative chat is active and clears once the stay ends.'
                    : 'Direct in-app chat with the Apartment Representative unlocks automatically once payment is confirmed.'}
                </span>
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Things to know */}
      <section aria-labelledby="things-heading" className="pt-10 border-t border-gray-200 space-y-6">
        <h2 id="things-heading" className="font-heading text-2xl font-semibold text-[#0A0A0A]">
          Things to know
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#0A0A0A] flex items-center gap-2">
              <Clock size={16} className="text-[#7B1E32]" />
              <span>House rules</span>
            </h3>
            <p className="text-sm text-gray-700">Check-in after 2:00 PM</p>
            <p className="text-sm text-gray-700">Check-out before 12:00 PM, self check-in with building staff</p>
            <button
              type="button"
              onClick={() => setInfoModal('rules')}
              className="py-1.5 inline-flex items-center text-xs font-semibold text-[#7B1E32] hover:text-[#9B2C44] underline underline-offset-4 cursor-pointer"
            >
              Show more
            </button>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#0A0A0A] flex items-center gap-2">
              <AlertCircle size={16} className="text-[#7B1E32]" />
              <span>Safety &amp; property</span>
            </h3>
            <p className="text-sm text-gray-700">Carbon monoxide alarm</p>
            <p className="text-sm text-gray-700">Smoke alarm</p>
            <p className="text-sm text-gray-700">Must climb stairs</p>
            <button
              type="button"
              onClick={() => setInfoModal('safety')}
              className="py-1.5 inline-flex items-center text-xs font-semibold text-[#7B1E32] hover:text-[#9B2C44] underline underline-offset-4 cursor-pointer"
            >
              Show more
            </button>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-[#0A0A0A] flex items-center gap-2">
              <CalendarClock size={16} className="text-[#7B1E32]" />
              <span>Cancellation policy</span>
            </h3>
            <p className="text-sm text-gray-700 leading-relaxed">
              Cancel before check-in on December 4 for a partial refund. After that, this reservation is non-refundable.
            </p>
            <button
              type="button"
              onClick={() => setInfoModal('cancellation')}
              className="py-1.5 inline-flex items-center text-xs font-semibold text-[#7B1E32] hover:text-[#9B2C44] underline underline-offset-4 cursor-pointer"
            >
              Show more
            </button>
          </div>
        </div>
      </section>

      {/* Info Modal */}
      <AnimatePresence>
        {infoModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
          >
            <div className="absolute inset-0" onClick={() => setInfoModal(null)} />
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 bg-white rounded-3xl sm:rounded-2xl border border-gray-200 max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-lg font-semibold text-[#0A0A0A]">
                  {infoModal === 'rules' ? 'House rules' : infoModal === 'safety' ? 'Safety & property' : 'Cancellation policy'}
                </h3>
                <button
                  type="button"
                  aria-label="Close dialog"
                  onClick={() => setInfoModal(null)}
                  className="w-10 h-10 rounded-full hover:bg-gray-100 active:scale-95 transition-all duration-150 flex items-center justify-center text-gray-600 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
              {infoModal === 'rules' && (
                <ul className="text-sm text-gray-700 space-y-2 list-disc pl-5">
                  <li>Check-in after 2:00 PM; self check-in with building staff</li>
                  <li>Check-out before 12:00 PM</li>
                  <li>Quiet hours observed from 10:00 PM to 7:00 AM</li>
                  <li>No smoking indoors and no unauthorized parties or events</li>
                </ul>
              )}
              {infoModal === 'safety' && (
                <ul className="text-sm text-gray-700 space-y-2 list-disc pl-5">
                  <li>Smoke alarm and carbon monoxide alarm installed and tested</li>
                  <li>24/7 estate security personnel and gated access</li>
                  <li>Guests may need to climb stairs depending on suite level</li>
                </ul>
              )}
              {infoModal === 'cancellation' && (
                <p className="text-sm text-gray-700 leading-relaxed">
                  Cancel before check-in on December 4 for a partial refund (50% of stay charges plus unused service fees). After check-in begins, the reservation is non-refundable unless otherwise approved by 7even Homes Support.
                </p>
              )}
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="w-full h-11 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] text-white text-xs font-semibold cursor-pointer transition-all duration-150"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
