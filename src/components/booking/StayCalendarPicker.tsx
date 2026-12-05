/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { CalendarDays, X } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

export function toLocalDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateStr?: string | null): Date | undefined {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return undefined;
  const [y, m, d] = dateStr.split('-').map(Number);
  const parsed = new Date(y, m - 1, d);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return undefined;
  }
  return parsed;
}

export function addDaysDateString(dateStr: string, days: number): string {
  const start = parseLocalDate(dateStr);
  if (!start || !Number.isInteger(days) || days < 1) return '';
  const target = new Date(start.getFullYear(), start.getMonth(), start.getDate() + days);
  return toLocalDateString(target);
}

export function addMonthsDateString(dateStr: string, months: number): string {
  const start = parseLocalDate(dateStr);
  if (!start || !Number.isInteger(months) || months < 1) return '';
  const day = start.getDate();
  const target = new Date(start.getFullYear(), start.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return toLocalDateString(target);
}

export function formatStayDate(dateStr?: string | null): string {
  const d = parseLocalDate(dateStr);
  if (!d) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function getTodayLocal(): Date {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function useStayCalendarModifiers(checkInDate: string, days: number) {
  return useMemo(() => {
    const start = parseLocalDate(checkInDate);
    if (!start) {
      return {
        start: undefined,
        end: undefined,
        checkOutStr: '',
        modifiers: {},
      };
    }
    const checkOutStr = addDaysDateString(checkInDate, days);
    const end = parseLocalDate(checkOutStr);

    const stayMiddle = (day: Date) => {
      if (!end) return false;
      const t = day.getTime();
      return t > start.getTime() && t < end.getTime();
    };

    return {
      start,
      end,
      checkOutStr,
      modifiers: {
        stayStart: start,
        ...(end ? { stayEnd: end, stayMiddle } : {}),
      },
    };
  }, [checkInDate, days]);
}

const STAY_MODIFIER_CLASSES = {
  stayStart:
    '[&_button]:bg-[#7B1E32] [&_button]:text-white [&_button]:font-semibold [&_button]:rounded-lg',
  stayEnd:
    '[&_button]:bg-[#9B2C44] [&_button]:text-white [&_button]:font-semibold [&_button]:rounded-lg',
  stayMiddle:
    '[&_button]:bg-[#FDF2F4] [&_button]:text-[#7B1E32] [&_button]:rounded-none',
};

interface StayCalendarSectionProps {
  checkInDate: string;
  days: number;
  neighborhood?: string;
  onSelectDate: (dateStr: string) => void;
  onClearDates: () => void;
}

export function StayCalendarSection({
  checkInDate,
  days,
  neighborhood,
  onSelectDate,
  onClearDates,
}: StayCalendarSectionProps) {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 768 : true
  );
  const today = useMemo(() => getTodayLocal(), []);
  const { start, checkOutStr, modifiers } = useStayCalendarModifiers(checkInDate, days);
  const [visibleMonth, setVisibleMonth] = useState<Date>(() => start || today);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (start) {
      setVisibleMonth(new Date(start.getFullYear(), start.getMonth(), 1));
    }
  }, [start]);

  const staySummary =
    checkInDate && checkOutStr
      ? `${formatStayDate(checkInDate)} – ${formatStayDate(checkOutStr)}`
      : 'Pick a check-in date on the calendar to preview your stay window.';

  return (
    <div id="availability-calendar" className="space-y-4 pb-8 border-b border-gray-200 scroll-mt-24">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-heading text-lg font-semibold text-[#0A0A0A]">
            {checkInDate
              ? `${days} ${days === 1 ? 'day' : 'days'} in ${neighborhood || 'Port Harcourt'}`
              : 'Select check-in date'}
          </h2>
          <p className="text-sm text-gray-600 mt-0.5 tabular-nums">{staySummary}</p>
        </div>

        {checkInDate && (
          <button
            type="button"
            onClick={onClearDates}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7B1E32] hover:text-[#9B2C44] underline underline-offset-4 cursor-pointer py-1"
          >
            <X size={13} />
            <span>Clear dates</span>
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-5 overflow-x-auto">
        <Calendar
          mode="single"
          month={visibleMonth}
          onMonthChange={setVisibleMonth}
          selected={start}
          onSelect={(date) => {
            if (date) onSelectDate(toLocalDateString(date));
          }}
          numberOfMonths={isDesktop ? 2 : 1}
          disabled={{ before: today }}
          modifiers={modifiers}
          modifiersClassNames={STAY_MODIFIER_CLASSES}
          className="w-full p-0 [--cell-size:--spacing(10)] [&_button]:transition-all [&_button]:duration-150 [&_button]:active:scale-90"
          classNames={{
            root: 'w-full',
            months: 'relative flex flex-col md:flex-row gap-6 md:gap-8 w-full justify-between',
            month: 'flex w-full flex-col gap-3',
          }}
        />

        <div className="mt-4 pt-3.5 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-600">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-[#7B1E32] inline-block" aria-hidden="true" />
              <span>Check-in</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-[#FDF2F4] border border-[#F5D0D8] inline-block" aria-hidden="true" />
              <span>Stay duration ({days} {days === 1 ? 'day' : 'days'})</span>
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="w-3 h-3 rounded-sm bg-[#9B2C44] inline-block" aria-hidden="true" />
              <span>Check-out</span>
            </span>
          </div>
          {checkInDate && checkOutStr && (
            <span className="font-semibold text-[#0A0A0A] tabular-nums">
              Check-out: {formatStayDate(checkOutStr)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

interface CheckInDatePopoverProps {
  id?: string;
  value: string;
  days: number;
  disabled?: boolean;
  onChange: (dateStr: string) => void;
  onClear?: () => void;
  className?: string;
}

export function CheckInDatePopover({
  id,
  value,
  days,
  disabled,
  onChange,
  onClear,
  className,
}: CheckInDatePopoverProps) {
  const [open, setOpen] = useState(false);
  const today = useMemo(() => getTodayLocal(), []);
  const { start, checkOutStr, modifiers } = useStayCalendarModifiers(value, days);
  const [visibleMonth, setVisibleMonth] = useState<Date>(() => start || today);

  useEffect(() => {
    if (start) {
      setVisibleMonth(new Date(start.getFullYear(), start.getMonth(), 1));
    }
  }, [start]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        id={id}
        type="button"
        disabled={disabled}
        aria-label={value ? `Check-in date: ${formatStayDate(value)}` : 'Choose check-in date'}
        className={cn(
          'w-full h-11 px-3 rounded-xl border border-gray-200 bg-white text-left flex items-center justify-between gap-2 text-base sm:text-sm font-medium focus:outline-none focus:border-[#7B1E32] hover:border-[#9B2C44] active:scale-[0.98] transition-all duration-150 cursor-pointer disabled:opacity-50',
          value ? 'text-[#0A0A0A]' : 'text-gray-500',
          className
        )}
      >
        <span className="truncate tabular-nums">
          {value ? formatStayDate(value) : 'Choose date'}
        </span>
        <CalendarDays size={16} className="text-[#7B1E32] shrink-0" />
      </PopoverTrigger>

      <PopoverContent
        align="start"
        sideOffset={8}
        className="w-auto max-w-[calc(100vw-2rem)] p-3.5 rounded-2xl border border-gray-200 bg-white shadow-2xl"
      >
        <Calendar
          mode="single"
          month={visibleMonth}
          onMonthChange={setVisibleMonth}
          selected={start}
          onSelect={(date) => {
            if (date) {
              onChange(toLocalDateString(date));
              setOpen(false);
            }
          }}
          disabled={{ before: today }}
          modifiers={modifiers}
          modifiersClassNames={STAY_MODIFIER_CLASSES}
          className="p-0 [--cell-size:--spacing(9)] sm:[--cell-size:--spacing(10)] [&_button]:transition-all [&_button]:duration-150 [&_button]:active:scale-90"
        />
        <div className="mt-3 pt-2.5 border-t border-gray-100 flex items-center justify-between gap-3 text-xs">
          <span className="text-gray-600 tabular-nums">
            {value && checkOutStr ? `Out: ${formatStayDate(checkOutStr)}` : 'Select check-in'}
          </span>
          {value && onClear && (
            <button
              type="button"
              onClick={() => {
                onClear();
                setOpen(false);
              }}
              className="font-semibold text-[#7B1E32] hover:underline cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
