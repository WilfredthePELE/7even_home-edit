import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Star, ShieldCheck, Briefcase, Sparkles, Clock, Shield, AlertCircle, CalendarClock, X, Send, Loader2, CheckCircle2
} from 'lucide-react';
import { Property } from '@/lib/data';
import { getHostDisplayName } from '@/lib/listingExtras';
import { api } from '@/services/api';

type InfoModalType = 'rules' | 'safety' | 'cancellation' | null;

export default function ListingHostAndRules({
  property,
  onMessageHost,
}: {
  property: Property;
  onMessageHost?: () => void;
}) {
  const hostName = getHostDisplayName(property);
  const yearsHosting = (() => {
    const match = String(property.host?.duration || '').match(/\d+/);
    return match ? Number(match[0]) : 1;
  })();

  const [infoModal, setInfoModal] = useState<InfoModalType>(null);
  const [messageOpen, setMessageOpen] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestMessage, setGuestMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sendError, setSendError] = useState('');

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSendError('');
    try {
      await api.createLead({
        name: guestName,
        email: guestEmail,
        message: guestMessage || `Inquiry for ${property.title} (Host: ${hostName})`,
        propertyId: property.id,
        source: 'message-host',
      });
      setSent(true);
      setGuestMessage('');
    } catch (err: any) {
      setSendError(err?.message || 'Unable to send message right now.');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      {/* Meet your host */}
      <section aria-labelledby="meet-host-heading" className="pt-10 border-t border-gray-200 space-y-6">
        <h2 id="meet-host-heading" className="font-heading text-2xl font-semibold text-[#0A0A0A]">
          Meet your host
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Host Card */}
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
              <p className="text-xs font-semibold text-gray-500">
                {property.host?.isSuperhost ? 'Superhost' : 'Host'}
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

          {/* Host Details */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2.5 text-sm text-gray-700">
              <p className="flex items-center gap-2.5">
                <Sparkles size={16} className="text-[#7B1E32] shrink-0" />
                <span>Born in the 80s</span>
              </p>
              <p className="flex items-center gap-2.5">
                <Briefcase size={16} className="text-[#7B1E32] shrink-0" />
                <span>My work: Consultant</span>
              </p>
              <p className="text-gray-700 leading-relaxed pt-1">
                Fun loving, hospitality is my passion
              </p>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-gray-100">
              <h3 className="text-sm font-semibold text-[#0A0A0A]">Host details</h3>
              <p className="text-sm text-gray-700">Response rate: 100%</p>
              <p className="text-sm text-gray-700">Responds within an hour</p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1">
              <button
                type="button"
                onClick={() => {
                  if (onMessageHost) {
                    onMessageHost();
                  } else {
                    setSent(false);
                    setMessageOpen(true);
                  }
                }}
                className="h-11 px-6 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                Message {hostName}
              </button>
              <p className="text-xs text-gray-500 flex items-center gap-2 max-w-sm">
                <Shield size={14} className="text-[#7B1E32] shrink-0" />
                <span>To help protect your payment, always use 7even Homes to send money and communicate with hosts.</span>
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

      {/* Message Host Modal */}
      <AnimatePresence>
        {messageOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="message-host-title"
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-3 sm:p-4 overflow-y-auto overscroll-contain"
          >
            <div className="absolute inset-0" onClick={() => setMessageOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 bg-white rounded-3xl sm:rounded-2xl border border-gray-200 max-w-md w-full p-5 sm:p-6 shadow-2xl space-y-4 my-auto"
            >
              <div className="flex items-center justify-between">
                <h3 id="message-host-title" className="font-heading text-lg font-semibold text-[#0A0A0A]">
                  Message {hostName}
                </h3>
                <button
                  type="button"
                  aria-label="Close dialog"
                  onClick={() => setMessageOpen(false)}
                  className="w-10 h-10 rounded-full hover:bg-gray-100 active:scale-95 transition-all duration-150 flex items-center justify-center text-gray-600 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {sent ? (
                <div className="py-4 text-center space-y-3">
                  <CheckCircle2 size={28} className="mx-auto text-[#7B1E32]" />
                  <p className="text-sm font-semibold text-[#0A0A0A]">Message sent to {hostName}</p>
                  <p className="text-xs text-gray-600">{hostName} typically responds within an hour.</p>
                  <button
                    type="button"
                    onClick={() => setMessageOpen(false)}
                    className="w-full h-11 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] transition-all duration-150 text-white text-xs font-semibold cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSendMessage} className="space-y-3">
                  <input
                    type="text"
                    required
                    placeholder="Your name"
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-base sm:text-sm focus:outline-none focus:border-[#7B1E32]"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Your email address"
                    value={guestEmail}
                    onChange={(e) => setGuestEmail(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-gray-200 text-base sm:text-sm focus:outline-none focus:border-[#7B1E32]"
                  />
                  <textarea
                    required
                    rows={3}
                    placeholder={`Ask ${hostName} about check-in, power, or stay dates...`}
                    value={guestMessage}
                    onChange={(e) => setGuestMessage(e.target.value)}
                    className="w-full p-3.5 rounded-xl border border-gray-200 text-base sm:text-sm focus:outline-none focus:border-[#7B1E32] resize-none"
                  />
                  {sendError && <p className="text-xs text-red-700">{sendError}</p>}
                  <button
                    type="submit"
                    disabled={sending}
                    className="w-full h-11 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] transition-all duration-150 text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                    <span>{sending ? 'Sending...' : 'Send message'}</span>
                  </button>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
