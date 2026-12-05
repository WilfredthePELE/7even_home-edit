import { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { api } from '@/services/api';
import { formatBaseNgn, formatCurrency, useCurrency } from '@/lib/utils/currency';
import { bookingRequest } from '@/services/booking';
import {
  CheckInDatePopover,
  addDaysDateString,
  formatStayDate,
} from '@/components/booking/StayCalendarPicker';
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Lock,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  Star,
  AlertCircle,
  Home,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const PRESET_DAYS = [1, 3, 7, 14, 30];

export default function Checkout() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [currency] = useCurrency();
  const [property, setProperty] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [checkIn, setCheckIn] = useState(params.get('checkIn') || '');
  const [days, setDays] = useState(() => {
    const d = Number(params.get('days') ?? params.get('months'));
    return Number.isInteger(d) && d >= 1 && d <= 90 ? d : 1;
  });
  const [quote, setQuote] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const key = useRef('');
  const submitting = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setProperty(null);
    api
      .getProperty(id!)
      .then((d) => {
        if (active) setProperty(d.property);
      })
      .catch((e) => {
        if (active) setError(e.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    setQuote(null);
    key.current = '';
  }, [id, checkIn, days]);

  const check = async () => {
    if (submitting.current || !checkIn) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const raw = await bookingRequest(
        '/availability?' +
          new URLSearchParams({
            propertyId: id!,
            checkIn,
            days: String(days),
          })
      );
      const unwrapped = Array.isArray(raw) ? raw[0] : raw;
      const data =
        unwrapped?.daily_booking_quote || unwrapped?.booking_quote || unwrapped;
      if (
        !data ||
        typeof data !== 'object' ||
        typeof data.available !== 'boolean' ||
        !Number.isFinite(Number(data.total))
      ) {
        throw new Error(
          'Unable to verify live availability and pricing right now. Please try again.'
        );
      }
      setQuote({
        ...data,
        checkIn: data.checkIn || checkIn,
        checkOut: data.checkOut || addDaysDateString(checkIn, days),
        subtotal: Number.isFinite(Number(data.subtotal))
          ? Number(data.subtotal)
          : Number(property?.price || 0) * days,
        total: Number(data.total),
      });
    } catch (e) {
      setQuote(null);
      setError(e instanceof Error ? e.message : 'Availability check failed');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  const pay = async () => {
    if (submitting.current || !quote?.available) return;
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const storageKey = '7even-reservation:' + id + ':' + checkIn + ':' + days;
      key.current =
        key.current || sessionStorage.getItem(storageKey) || crypto.randomUUID();
      sessionStorage.setItem(storageKey, key.current);
      const { booking } = await bookingRequest('/bookings/create', {
        method: 'POST',
        headers: { 'Idempotency-Key': key.current },
        body: JSON.stringify({
          propertyId: id,
          checkIn,
          days,
          paymentMethod: 'card',
        }),
      });
      if (
        booking.status === 'cancelled' ||
        (booking.hold_expires_at &&
          Date.parse(booking.hold_expires_at) <= Date.now() &&
          booking.payment_status !== 'paid')
      ) {
        sessionStorage.removeItem(storageKey);
        key.current = '';
        throw new Error(
          'The previous reservation expired or was cancelled. Check availability and try again.'
        );
      }
      const result = await bookingRequest('/create-checkout-session', {
        method: 'POST',
        body: JSON.stringify({ bookingId: booking.id, currency }),
      });
      if (result.paid) {
        window.location.assign('/bookings');
        return;
      }
      const target = new URL(result.url);
      if (
        target.protocol !== 'https:' ||
        !(
          target.hostname === 'checkout.paystack.com' ||
          target.hostname.endsWith('.paystack.com') ||
          target.hostname.endsWith('.paystack.co')
        )
      ) {
        throw new Error('Invalid checkout destination');
      }
      window.location.assign(target.href);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Payment could not be started');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  const computedCheckOut = checkIn ? addDaysDateString(checkIn, days) : '';
  const estimatedSubtotal = property ? Number(property.price || 0) * days : 0;
  const activeStep = quote?.available ? 3 : checkIn ? 2 : 1;
  const ratingScore =
    property?.rating && Number(property.rating) > 0
      ? Number(property.rating).toFixed(1)
      : '5.0';

  return (
    <div className="min-h-screen bg-[#FDFDFC] flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-20 sm:pt-28 pb-16 sm:pb-24 animate-page-enter">
        {/* Global Top Header & Step Progress */}
        <div className="mb-6 sm:mb-8 pb-5 border-b border-gray-200">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <Link
              to={'/listing/' + id}
              className="inline-flex items-center gap-2 min-h-[44px] pr-3 text-sm font-medium text-gray-600 hover:text-[#7B1E32] transition-colors"
            >
              <ArrowLeft size={16} />
              <span>Back to property</span>
            </Link>

            <div className="flex items-center gap-2 text-xs text-gray-500">
              <Lock size={13} className="text-[#7B1E32]" />
              <span>Encrypted Paystack checkout</span>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-[#0A0A0A]">
                Confirm and pay
              </h1>
              <p className="text-sm text-gray-600 mt-1">
                Verify your dates, review full {currency} pricing, and reserve securely.
              </p>
            </div>

            <nav
              aria-label="Booking progress"
              className="flex items-center gap-2 sm:gap-3 text-xs font-medium overflow-x-auto no-scrollbar py-1"
            >
              {[
                { num: 1, label: 'Trip dates' },
                { num: 2, label: 'Price check' },
                { num: 3, label: 'Secure payment' },
              ].map((step, index) => {
                const done = activeStep > step.num;
                const current = activeStep === step.num;
                return (
                  <div key={step.num} className="flex items-center gap-2 shrink-0">
                    <span
                      className={cn(
                        'w-6 h-6 rounded-full inline-flex items-center justify-center text-[11px] font-bold tabular-nums transition-colors',
                        done || current
                          ? 'bg-[#7B1E32] text-white'
                          : 'bg-gray-100 text-gray-500 border border-gray-200'
                      )}
                    >
                      {done ? <CheckCircle2 size={13} /> : step.num}
                    </span>
                    <span
                      className={cn(
                        'whitespace-nowrap',
                        current
                          ? 'text-[#0A0A0A] font-semibold'
                          : done
                          ? 'text-[#7B1E32]'
                          : 'text-gray-500'
                      )}
                    >
                      {step.label}
                    </span>
                    {index < 2 && (
                      <span className="text-gray-300 mx-0.5" aria-hidden="true">
                        /
                      </span>
                    )}
                  </div>
                );
              })}
            </nav>
          </div>
        </div>

        {loading && (
          <div role="status" className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
            <div className="lg:col-span-7 space-y-5">
              <div className="h-44 rounded-2xl bg-gray-100 animate-pulse" />
              <div className="h-32 rounded-2xl bg-gray-100 animate-pulse" />
            </div>
            <div className="lg:col-span-5">
              <div className="h-80 rounded-2xl bg-gray-100 animate-pulse" />
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-start gap-3"
          >
            <AlertCircle size={18} className="shrink-0 mt-0.5 text-red-600" />
            <p className="leading-relaxed">{error}</p>
          </div>
        )}

        {property && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* Left 7 Columns: Structured Trip Configuration & Protections */}
            <div className="lg:col-span-7 space-y-6 sm:space-y-8">
              {/* Step 1: Trip Dates & Duration Card */}
              <section className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-7 shadow-xs space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-heading text-lg sm:text-xl font-bold text-[#0A0A0A]">
                      1. Your trip
                    </h2>
                    <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                      Daily shortlet rate · Check-out updates automatically
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-[#7B1E32] tabular-nums">
                    {formatCurrency(property.price)} / day
                  </span>
                </div>

                {/* Unified Airbnb-Style Date & Duration Box */}
                <div className="rounded-2xl border border-gray-300 overflow-hidden bg-white">
                  <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-gray-300">
                    <div className="p-3.5 sm:p-4">
                      <label
                        htmlFor="checkout-checkin"
                        className="block text-[11px] font-bold tracking-wide text-gray-500 mb-1.5"
                      >
                        Check-in date
                      </label>
                      <CheckInDatePopover
                        id="checkout-checkin"
                        value={checkIn}
                        days={days}
                        disabled={busy}
                        onChange={setCheckIn}
                        onClear={() => setCheckIn('')}
                        className="h-10 border-0 px-0 shadow-none hover:border-transparent focus:border-transparent bg-transparent"
                      />
                    </div>

                    <div className="p-3.5 sm:p-4 bg-[#FAF9F8]">
                      <p className="text-[11px] font-bold tracking-wide text-gray-500 mb-1.5">
                        Check-out date
                      </p>
                      <div className="h-10 flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            'text-sm font-semibold tabular-nums',
                            computedCheckOut ? 'text-[#0A0A0A]' : 'text-gray-400'
                          )}
                        >
                          {computedCheckOut
                            ? formatStayDate(computedCheckOut)
                            : 'Calculated automatically'}
                        </span>
                        <CalendarCheck
                          size={16}
                          className={cn(
                            'shrink-0',
                            computedCheckOut ? 'text-[#7B1E32]' : 'text-gray-300'
                          )}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Duration Controls Row */}
                  <div className="border-t border-gray-300 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
                    <div className="min-w-0">
                      <label
                        htmlFor="checkout-days"
                        className="block text-[11px] font-bold tracking-wide text-gray-500"
                      >
                        Days
                      </label>
                      <p className="text-xs text-gray-600 mt-0.5 tabular-nums">
                        {days} {days === 1 ? 'day' : 'days'} · Up to 90 days max
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Decrease days"
                        disabled={busy || days <= 1}
                        onClick={() => setDays((d) => Math.max(1, d - 1))}
                        className="w-10 h-10 rounded-full border border-gray-300 bg-white hover:border-[#7B1E32] hover:text-[#7B1E32] disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <Minus size={15} />
                      </button>

                      <input
                        id="checkout-days"
                        type="number"
                        min="1"
                        max="90"
                        step="1"
                        value={days}
                        disabled={busy}
                        onChange={(e) =>
                          setDays(
                            Math.max(1, Math.min(90, Number(e.target.value) || 1))
                          )
                        }
                        className="w-16 h-10 rounded-xl border border-gray-300 bg-white text-center font-semibold text-sm text-[#0A0A0A] tabular-nums focus:outline-none focus:border-[#7B1E32]"
                      />

                      <button
                        type="button"
                        aria-label="Increase days"
                        disabled={busy || days >= 90}
                        onClick={() => setDays((d) => Math.min(90, d + 1))}
                        className="w-10 h-10 rounded-full border border-gray-300 bg-white hover:border-[#7B1E32] hover:text-[#7B1E32] disabled:opacity-35 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <Plus size={15} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Quick Length Presets */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-gray-500 mr-1">
                    Quick duration:
                  </span>
                  {PRESET_DAYS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      disabled={busy}
                      onClick={() => setDays(preset)}
                      className={cn(
                        'px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap',
                        days === preset
                          ? 'bg-[#FDF2F4] border-[#7B1E32] text-[#7B1E32]'
                          : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                      )}
                    >
                      {preset} {preset === 1 ? 'day' : 'days'}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={check}
                  disabled={busy || !checkIn}
                  className="w-full h-12 rounded-xl bg-[#7B1E32] hover:bg-[#5B0816] active:scale-[0.99] text-white font-semibold text-sm transition-all duration-150 disabled:opacity-40 cursor-pointer flex items-center justify-center gap-2"
                >
                  <span>{busy ? 'Checking live availability…' : 'Check availability and price'}</span>
                </button>
              </section>

              {/* Step 2: Live Availability Result */}
              {quote && (
                <section
                  aria-live="polite"
                  className={cn(
                    'rounded-2xl border p-5 sm:p-6 flex items-start gap-3.5 transition-colors',
                    quote.available
                      ? 'bg-[#F4FAF6] border-emerald-200 text-emerald-950'
                      : 'bg-red-50 border-red-200 text-red-900'
                  )}
                >
                  <CheckCircle2
                    size={20}
                    className={cn(
                      'shrink-0 mt-0.5',
                      quote.available ? 'text-emerald-700' : 'text-red-600'
                    )}
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-sm font-bold">
                      {quote.available
                        ? 'Available now. Dates are reserved when you continue.'
                        : 'These dates are unavailable.'}
                    </p>
                    <p className="text-xs opacity-85 tabular-nums">
                      Verified stay window: {quote.checkIn} → {quote.checkOut} ({days}{' '}
                      {days === 1 ? 'day' : 'days'})
                    </p>
                  </div>
                </section>
              )}

              {/* Step 3: Global Hospitality Protections */}
              <section className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-7 space-y-5">
                <h2 className="font-heading text-lg font-bold text-[#0A0A0A]">
                  Booking protection & guest support
                </h2>

                <div className="space-y-4">
                  <div className="flex items-start gap-3.5">
                    <div className="w-9 h-9 rounded-xl bg-[#FDF2F4] text-[#7B1E32] flex items-center justify-center shrink-0">
                      <ShieldCheck size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#0A0A0A]">
                        Verified Apartment Representative chat
                      </p>
                      <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                        Direct in-app messaging with your assigned Apartment Representative unlocks automatically once your payment is confirmed.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 pt-4 border-t border-gray-100">
                    <div className="w-9 h-9 rounded-xl bg-[#FDF2F4] text-[#7B1E32] flex items-center justify-center shrink-0">
                      <Clock size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#0A0A0A]">
                        Transparent refundable caution deposit
                      </p>
                      <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                        All service fees and your refundable caution deposit are itemized upfront before you enter card details.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3.5 pt-4 border-t border-gray-100">
                    <div className="w-9 h-9 rounded-xl bg-[#FDF2F4] text-[#7B1E32] flex items-center justify-center shrink-0">
                      <CreditCard size={18} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#0A0A0A]">
                        Server-verified Paystack settlement
                      </p>
                      <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">
                        Payment is confirmed only after server verification. Choose card, bank transfer, or USSD securely on Paystack.
                      </p>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            {/* Right 5 Columns: Sticky Global Booking Summary Card */}
            <aside className="lg:col-span-5 lg:sticky lg:top-28 space-y-4">
              <section className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 shadow-md space-y-5">
                {/* Property Card Header */}
                <div className="flex items-start gap-4 pb-5 border-b border-gray-100">
                  <div className="w-24 h-20 rounded-xl bg-gray-100 overflow-hidden shrink-0 flex items-center justify-center">
                    {property.images?.[0] ? (
                      <img
                        src={property.images[0]}
                        alt={property.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Home size={20} className="text-gray-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium text-[#7B1E32] truncate">
                      {property.type || 'Residence'} · {property.neighborhood || property.location}
                    </p>
                    <h2 className="font-heading text-base sm:text-lg font-bold text-[#0A0A0A] leading-snug line-clamp-2 mt-0.5">
                      {property.title}
                    </h2>
                    <div className="flex items-center gap-2 text-xs text-gray-600 mt-1.5 tabular-nums">
                      <span className="inline-flex items-center gap-1 font-semibold text-[#0A0A0A]">
                        <Star size={12} className="text-[#7B1E32] fill-current" />
                        {ratingScore}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 truncate">
                        <MapPin size={12} className="text-gray-400 shrink-0" />
                        {property.location}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Price Details Section */}
                <div className="space-y-3">
                  <h3 className="font-heading text-base font-bold text-[#0A0A0A]">
                    Price details
                  </h3>

                  {!quote ? (
                    <div className="space-y-3">
                      <div className="flex justify-between gap-4 text-sm text-gray-700 tabular-nums">
                        <span>
                          {formatCurrency(property.price)} &times; {days}{' '}
                          {days === 1 ? 'day' : 'days'}
                        </span>
                        <span className="font-medium text-[#0A0A0A]">
                          {formatCurrency(estimatedSubtotal)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 bg-[#FAF9F8] border border-gray-200/80 rounded-xl p-3 leading-relaxed">
                        {checkIn
                          ? 'Click "Check availability and price" to lock your verified stay window and itemized service & caution fees.'
                          : `Select your check-in date and click "Check availability and price" to calculate your verified ${currency} total.`}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#FAF9F8] border border-gray-200/80 p-3 text-xs tabular-nums">
                        <div>
                          <p className="text-gray-500">Check-in</p>
                          <p className="font-semibold text-[#0A0A0A] mt-0.5">
                            {quote.checkIn || checkIn}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">Check-out</p>
                          <p className="font-semibold text-[#0A0A0A] mt-0.5">
                            {quote.checkOut || computedCheckOut}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2.5 pt-1">
                        {(
                          [
                            [
                              `Stay (${days} ${days === 1 ? 'day' : 'days'})`,
                              Number.isFinite(Number(quote.subtotal))
                                ? Number(quote.subtotal)
                                : estimatedSubtotal,
                            ],
                            ...(quote.fees?.service
                              ? [['Service & housekeeping fee', quote.fees.service]]
                              : []),
                            ...(quote.fees?.caution
                              ? [['Refundable caution deposit', quote.fees.caution]]
                              : []),
                            ...(quote.fees?.legal
                              ? [['Legal fee', quote.fees.legal]]
                              : []),
                            ...(quote.fees?.agency
                              ? [['Agency fee', quote.fees.agency]]
                              : []),
                          ] as [string, number][]
                        ).map(([label, value]) => (
                          <div
                            key={label}
                            className="flex justify-between gap-4 text-sm text-gray-700"
                          >
                            <span>{label}</span>
                            <span className="tabular-nums font-medium text-[#0A0A0A]">
                              {formatCurrency(Number(value))}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="border-t border-gray-200 pt-4 space-y-1">
                        <div className="flex justify-between items-baseline font-bold text-lg sm:text-xl text-[#0A0A0A]">
                          <span>Total ({currency})</span>
                          <span className="tabular-nums">
                            {formatCurrency(
                              Number.isFinite(Number(quote.total))
                                ? Number(quote.total)
                                : estimatedSubtotal
                            )}
                          </span>
                        </div>
                        {currency !== 'NGN' && (
                          <p className="text-[11px] text-gray-500 text-right tabular-nums">
                            Settled in traditional NGN plan ({formatBaseNgn(Number(quote.total))})
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Checkout Action */}
                <div className="pt-1 space-y-2.5">
                  {api.isLoggedIn() ? (
                    <button
                      type="button"
                      disabled={busy || !quote?.available}
                      onClick={pay}
                      className="w-full h-12 rounded-xl bg-gradient-to-r from-[#7B1E32] to-[#9B2C44] hover:from-[#671628] hover:to-[#7B1E32] active:scale-[0.99] text-white font-semibold text-sm transition-all duration-150 disabled:opacity-40 cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Lock size={15} />
                      <span>Continue to Paystack</span>
                    </button>
                  ) : (
                    <Link
                      to={
                        '/login?returnTo=' +
                        encodeURIComponent(
                          '/checkout/' + id + '?checkIn=' + checkIn + '&days=' + days
                        )
                      }
                      className="inline-flex items-center justify-center gap-2 w-full h-12 rounded-xl bg-gradient-to-r from-[#7B1E32] to-[#9B2C44] hover:from-[#671628] hover:to-[#7B1E32] active:scale-[0.99] text-white font-semibold text-sm transition-all duration-150 shadow-sm"
                    >
                      <Lock size={15} />
                      <span>Sign in to reserve and pay</span>
                    </Link>
                  )}

                  <p className="text-[11px] text-gray-500 text-center leading-relaxed">
                    You will review and authorize your payment securely on Paystack before any charge completes.
                  </p>
                </div>
              </section>
            </aside>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
