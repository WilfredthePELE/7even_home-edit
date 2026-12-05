import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { api } from '@/services/api';
import { bookingRequest } from '@/services/booking';
import { formatCurrency, useCurrency } from '@/lib/utils/currency';
import { formatStayDate } from '@/components/booking/StayCalendarPicker';
import {
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Home,
  MapPin,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type BookingFilter = 'all' | 'active' | 'pending' | 'past';

export default function MyBookings() {
  const [currency] = useCurrency();
  const [params] = useSearchParams();
  const [bookings, setBookings] = useState<any[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const [filter, setFilter] = useState<BookingFilter>('all');
  const [copiedId, setCopiedId] = useState('');

  const load = async () => {
    setError('');
    try {
      setBookings((await api.getBookings()).bookings);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load bookings');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    if (!api.isLoggedIn()) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const reference =
          params.get('reference') || params.get('trxref') || params.get('session_id');
        if (reference) {
          const r = await bookingRequest('/payments/verify', {
            method: 'POST',
            body: JSON.stringify({ reference }),
          });
          if (active) {
            setNotice(
              r.paid
                ? 'Payment verified. Your reservation is confirmed. Your Apartment Representative chat is now open.'
                : 'Payment is pending. Your booking has not been marked paid.'
            );
            if (r.paid) {
              window.dispatchEvent(
                new CustomEvent('7even-messenger-event', {
                  detail: { type: 'booking:paid' },
                })
              );
            }
          }
        }
      } catch {
        if (active)
          setNotice('Payment verification is pending. Refresh to check again.');
      }
      if (active) await load();
    })();
    return () => {
      active = false;
    };
  }, []);

  const cancel = async (id: string) => {
    if (busy) return;
    setBusy(id);
    try {
      await api.cancelBooking(id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Cancellation failed');
    } finally {
      setBusy('');
    }
  };

  const retry = async (id: string) => {
    if (busy) return;
    setBusy(id);
    try {
      const r = await bookingRequest('/create-checkout-session', {
        method: 'POST',
        body: JSON.stringify({ bookingId: id, currency }),
      });
      if (r.paid) {
        await load();
        return;
      }
      const u = new URL(r.url);
      if (
        u.protocol !== 'https:' ||
        !(
          u.hostname === 'checkout.paystack.com' ||
          u.hostname.endsWith('.paystack.com') ||
          u.hostname.endsWith('.paystack.co')
        )
      ) {
        throw new Error('Invalid checkout destination');
      }
      window.location.assign(u.href);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Payment unavailable');
    } finally {
      setBusy('');
    }
  };

  const clearStayChat = async (bookingId: string) => {
    if (busy) return;
    setBusy(bookingId);
    setError('');
    try {
      await api.clearStayConversation(bookingId);
      setNotice('Stay marked completed and in-app chat history cleared.');
      window.dispatchEvent(
        new CustomEvent('7even-messenger-event', {
          detail: { type: 'conversation:cleared', bookingId },
        })
      );
      await load();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : 'Could not clear stay conversation'
      );
    } finally {
      setBusy('');
    }
  };

  const copyReference = async (id: string) => {
    try {
      await navigator.clipboard.writeText(id);
      setCopiedId(id);
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      /* ignore clipboard error */
    }
  };

  const todayIso = new Date().toISOString().slice(0, 10);

  const counts = useMemo(() => {
    const active = bookings.filter(
      (b) =>
        b.payment_status === 'paid' &&
        ['confirmed', 'active'].includes(b.status)
    ).length;
    const pending = bookings.filter(
      (b) => b.status === 'pending' && b.payment_status === 'unpaid'
    ).length;
    const past = bookings.filter((b) =>
      ['completed', 'cancelled'].includes(b.status)
    ).length;
    return { all: bookings.length, active, pending, past };
  }, [bookings]);

  const visibleBookings = useMemo(() => {
    if (filter === 'active') {
      return bookings.filter(
        (b) =>
          b.payment_status === 'paid' &&
          ['confirmed', 'active'].includes(b.status)
      );
    }
    if (filter === 'pending') {
      return bookings.filter(
        (b) => b.status === 'pending' && b.payment_status === 'unpaid'
      );
    }
    if (filter === 'past') {
      return bookings.filter((b) =>
        ['completed', 'cancelled'].includes(b.status)
      );
    }
    return bookings;
  }, [bookings, filter]);

  return (
    <div className="min-h-screen bg-[#FDFDFC] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pt-20 sm:pt-28 pb-16 sm:pb-24 animate-page-enter">
        {/* Global Trips Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-6 border-b border-gray-200">
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A]">
              My stays & reservations
            </h1>
            <p className="text-sm text-gray-600 mt-1">
              Manage confirmed trips, complete pending payments, or message your representative.
            </p>
          </div>

          {api.isLoggedIn() && !loading && (
            <button
              type="button"
              onClick={load}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-gray-200 bg-white hover:bg-[#F8F7F4] text-xs font-semibold text-[#0A0A0A] transition-colors cursor-pointer shrink-0 w-fit"
            >
              <RefreshCw size={14} className="text-[#7B1E32]" />
              <span>Refresh bookings</span>
            </button>
          )}
        </div>

        {!api.isLoggedIn() ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-8 sm:p-10 text-center max-w-lg mx-auto space-y-4 shadow-xs">
            <div className="w-12 h-12 rounded-2xl bg-[#FDF2F4] text-[#7B1E32] flex items-center justify-center mx-auto">
              <CalendarCheck size={22} />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-heading text-xl font-bold text-[#0A0A0A]">
                View your Port Harcourt stays
              </h2>
              <p className="text-sm text-gray-600">
                Sign in to access booking confirmations, payment status, and representative chat.
              </p>
            </div>
            <Link
              to="/login?returnTo=%2Fbookings"
              className="inline-flex items-center justify-center px-6 h-11 rounded-xl bg-[#7B1E32] hover:bg-[#5B0816] active:scale-[0.98] text-white text-sm font-semibold transition-all duration-150"
            >
              Sign in to view your bookings
            </Link>
          </div>
        ) : (
          <>
            {notice && (
              <div
                role="status"
                className="mb-5 p-4 rounded-2xl bg-[#F4FAF6] border border-emerald-200 text-emerald-950 text-sm flex items-start gap-3"
              >
                <CheckCircle2
                  size={18}
                  className="text-emerald-700 shrink-0 mt-0.5"
                />
                <p>{notice}</p>
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="mb-5 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-3"
              >
                <XCircle size={18} className="text-red-600 shrink-0 mt-0.5" />
                <p>{error}</p>
              </div>
            )}

            {/* Filter Tabs */}
            {!loading && bookings.length > 0 && (
              <div className="flex items-center gap-1.5 p-1 bg-[#F4F3F0] rounded-xl w-fit max-w-full overflow-x-auto no-scrollbar mb-6">
                {(
                  [
                    ['all', 'All stays', counts.all],
                    ['active', 'Confirmed', counts.active],
                    ['pending', 'Pending payment', counts.pending],
                    ['past', 'Completed & Cancelled', counts.past],
                  ] as [BookingFilter, string, number][]
                ).map(([key, label, count]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={cn(
                      'px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5',
                      filter === key
                        ? 'bg-white text-[#0A0A0A] shadow-xs'
                        : 'text-gray-600 hover:text-[#0A0A0A]'
                    )}
                  >
                    <span>{label}</span>
                    <span className="text-[11px] opacity-70 tabular-nums">
                      ({count})
                    </span>
                  </button>
                ))}
              </div>
            )}

            {loading ? (
              <div className="space-y-4">
                <div className="h-44 rounded-2xl bg-gray-100 animate-pulse" />
                <div className="h-44 rounded-2xl bg-gray-100 animate-pulse" />
              </div>
            ) : bookings.length === 0 && !error ? (
              <div className="bg-white border border-gray-200 rounded-2xl p-8 sm:p-12 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#FDF2F4] text-[#7B1E32] flex items-center justify-center mx-auto">
                  <Home size={22} />
                </div>
                <div className="space-y-1">
                  <h2 className="font-heading text-lg font-bold text-[#0A0A0A]">
                    No stays booked yet
                  </h2>
                  <p className="text-sm text-gray-600">
                    Explore verified apartments and villas across Port Harcourt to plan your next stay.
                  </p>
                </div>
                <Link
                  to="/search"
                  className="inline-flex items-center justify-center px-5 h-11 rounded-xl bg-[#7B1E32] hover:bg-[#5B0816] text-white text-sm font-semibold transition-colors"
                >
                  Browse properties
                </Link>
              </div>
            ) : visibleBookings.length === 0 ? (
              <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center text-sm text-gray-600">
                No reservations match this filter.
              </div>
            ) : (
              <div className="space-y-5">
                {visibleBookings.map((b) => {
                  const isPaidActive =
                    b.payment_status === 'paid' &&
                    ['confirmed', 'active'].includes(b.status);
                  const isPendingUnpaid =
                    b.status === 'pending' && b.payment_status === 'unpaid';
                  const isEnded = ['completed', 'cancelled'].includes(b.status);
                  const repName =
                    b.properties?.host_name ||
                    'Assigned Apartment Representative';
                  const checkoutReached = Boolean(
                    b.check_out_date && String(b.check_out_date) <= todayIso
                  );
                  const thumb = Array.isArray(b.properties?.images)
                    ? b.properties.images[0]
                    : undefined;

                  return (
                    <article
                      key={b.id}
                      className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-shadow"
                    >
                      <div className="grid grid-cols-1 md:grid-cols-12">
                        {/* Property Thumbnail */}
                        <Link
                          to={'/listing/' + b.property_id}
                          className="md:col-span-4 relative aspect-[16/10] md:aspect-auto md:min-h-[210px] bg-gray-100 overflow-hidden flex items-center justify-center group"
                        >
                          {thumb ? (
                            <img
                              src={thumb}
                              alt={b.properties?.title || 'Reserved property'}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          ) : (
                            <Home size={28} className="text-gray-400" />
                          )}
                        </Link>

                        {/* Trip Information & Controls */}
                        <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
                          <div className="space-y-4">
                            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-xs font-medium text-gray-500 flex items-center gap-1.5">
                                  <MapPin
                                    size={12}
                                    className="text-[#7B1E32] shrink-0"
                                  />
                                  <span className="truncate">
                                    {b.properties?.neighborhood ||
                                      b.properties?.location ||
                                      'Port Harcourt'}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="capitalize">
                                    {b.status} · Payment: {b.payment_status}
                                  </span>
                                </p>
                                <Link
                                  to={'/listing/' + b.property_id}
                                  className="font-heading text-lg sm:text-xl font-bold text-[#0A0A0A] hover:text-[#7B1E32] transition-colors block mt-1"
                                >
                                  {b.properties?.title || 'Reservation'}
                                </Link>
                              </div>

                              <div className="sm:text-right shrink-0">
                                <p className="font-heading text-lg sm:text-xl font-bold text-[#0A0A0A] tabular-nums">
                                  {formatCurrency(Number(b.total_amount))}
                                </p>
                                <p className="text-[11px] text-gray-500">
                                  Total {currency}
                                </p>
                              </div>
                            </div>

                            {/* Check-in / Check-out Timeline Strip */}
                            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#FAF9F8] border border-gray-200/80 p-3.5 tabular-nums">
                              <div>
                                <p className="text-[11px] font-semibold text-gray-500">
                                  Check-in
                                </p>
                                <p className="text-sm font-bold text-[#0A0A0A] mt-0.5">
                                  {formatStayDate(b.check_in_date) ||
                                    b.check_in_date}
                                </p>
                              </div>
                              <div className="border-l border-gray-200 pl-3">
                                <p className="text-[11px] font-semibold text-gray-500">
                                  Check-out
                                </p>
                                <p className="text-sm font-bold text-[#0A0A0A] mt-0.5">
                                  {formatStayDate(b.check_out_date) ||
                                    b.check_out_date}
                                </p>
                              </div>
                            </div>

                            {/* Reference & Status Info */}
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500">
                              <button
                                type="button"
                                onClick={() => copyReference(b.id)}
                                className="inline-flex items-center gap-1.5 hover:text-[#0A0A0A] transition-colors cursor-pointer tabular-nums"
                              >
                                <span>Ref: {b.id}</span>
                                {copiedId === b.id ? (
                                  <Check
                                    size={13}
                                    className="text-emerald-700"
                                  />
                                ) : (
                                  <Copy size={12} />
                                )}
                              </button>

                              {isPaidActive && (
                                <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800">
                                  <CheckCircle2 size={13} />
                                  <span>Confirmed stay</span>
                                </span>
                              )}
                              {isPendingUnpaid && (
                                <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                                  <Clock size={13} />
                                  <span>Awaiting payment</span>
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Action Bar */}
                          <div className="pt-3 border-t border-gray-100 space-y-3">
                            {isPendingUnpaid && (
                              <div className="flex flex-col sm:flex-row gap-2.5">
                                <button
                                  type="button"
                                  disabled={!!busy}
                                  onClick={() => retry(b.id)}
                                  className="inline-flex items-center justify-center gap-2 bg-[#7B1E32] hover:bg-[#5B0816] active:scale-[0.98] text-white font-semibold text-xs sm:text-sm px-5 h-11 rounded-xl transition-all duration-150 cursor-pointer"
                                >
                                  <CreditCard size={15} />
                                  <span>Continue payment</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={!!busy}
                                  onClick={() => cancel(b.id)}
                                  className="border border-gray-200 hover:bg-gray-50 active:scale-[0.98] font-semibold text-xs sm:text-sm px-5 h-11 rounded-xl transition-all duration-150 cursor-pointer text-gray-700"
                                >
                                  Cancel unpaid reservation
                                </button>
                              </div>
                            )}

                            {isPaidActive && (
                              <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="text-xs text-gray-600 flex items-center gap-2">
                                  <ShieldCheck
                                    size={15}
                                    className="text-[#7B1E32] shrink-0"
                                  />
                                  <span>
                                    Apartment Representative:{' '}
                                    <strong className="text-[#0A0A0A]">
                                      {repName}
                                    </strong>
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <Link
                                    to={`/messages?bookingId=${encodeURIComponent(b.id)}`}
                                    className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[#7B1E32] hover:bg-[#5B0816] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                                  >
                                    <MessageSquare size={14} />
                                    <span>Message Representative</span>
                                  </Link>
                                  {checkoutReached && (
                                    <button
                                      type="button"
                                      disabled={!!busy}
                                      onClick={() => clearStayChat(b.id)}
                                      className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border border-gray-200 hover:bg-[#FDF2F4] hover:border-[#D88A99] text-xs font-semibold text-gray-700 hover:text-[#7B1E32] transition-colors cursor-pointer whitespace-nowrap"
                                    >
                                      <Trash2 size={13} />
                                      <span>End Stay &amp; Clear Chat</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            )}

                            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                              {isEnded && b.payment_status === 'paid' ? (
                                <span className="text-gray-500">
                                  Stay ended · In-app chat history cleared
                                </span>
                              ) : (
                                <span />
                              )}
                              <div className="flex items-center gap-4">
                                <Link
                                  to={'/listing/' + b.property_id}
                                  className="font-semibold text-gray-700 hover:text-[#0A0A0A]"
                                >
                                  View property
                                </Link>
                                <Link
                                  to="/support"
                                  className="font-semibold text-[#7B1E32] hover:underline"
                                >
                                  Contact support
                                </Link>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      <Footer />
    </div>
  );
}
