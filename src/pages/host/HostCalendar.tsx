/**
 * Host Calendar — availability management with booking visualization
 */
import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Lock, Unlock, Building2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { Button } from '@/components/ui/button';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDay(year: number, month: number) {
  return new Date(year, month, 1).getDay();
}

export default function HostCalendar() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [loading, setLoading] = useState(true);
  const [calendarData, setCalendarData] = useState<any>({ blocked: [], bookings: [] });
  const [selectedProperty, setSelectedProperty] = useState<string>('');
  const [properties, setProperties] = useState<any[]>([]);
  const [blockMode, setBlockMode] = useState(false);
  const [selectedDates, setSelectedDates] = useState<Set<string>>(new Set());

  useEffect(() => { loadProperties(); }, []);
  useEffect(() => { loadCalendar(); }, [selectedProperty]);

  const loadProperties = async () => {
    try {
      const data = await api.getHostProperties();
      setProperties(data.properties || []);
    } catch (err) {
      console.error('Failed to load properties:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadCalendar = async () => {
    setLoading(true);
    try {
      const data = await api.getHostCalendar(selectedProperty || undefined);
      setCalendarData(data);
    } catch (err) {
      console.error('Calendar load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const prevMonth = () => {
    if (month === 0) { setMonth(11); setYear(y => y - 1); }
    else setMonth(m => m - 1);
  };

  const nextMonth = () => {
    if (month === 11) { setMonth(0); setYear(y => y + 1); }
    else setMonth(m => m + 1);
  };

  const isToday = (d: number) =>
    d === today.getDate() && month === today.getMonth() && year === today.getFullYear();

  const isBlocked = (dateStr: string) => {
    if (!selectedProperty) return false;
    const b = calendarData.blocked?.find((b: any) => b.propertyId === selectedProperty);
    return b?.blockedDates?.some((bd: any) => bd.date === dateStr) || false;
  };

  const isBooked = (dateStr: string) => {
    return calendarData.bookings?.some((b: any) => {
      if (selectedProperty && b.propertyId !== selectedProperty) return false;
      return dateStr >= b.checkIn && dateStr <= b.checkOut;
    }) || false;
  };

  const dateStr = (d: number) => `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  const handleDateClick = (d: number) => {
    if (!blockMode || !selectedProperty) return;
    const ds = dateStr(d);
    const next = new Set(selectedDates);
    if (next.has(ds)) next.delete(ds);
    else next.add(ds);
    setSelectedDates(next);
  };

  const handleBlock = async () => {
    if (!selectedProperty || selectedDates.size === 0) return;
    try {
      await api.blockDates(selectedProperty, Array.from(selectedDates));
      setSelectedDates(new Set());
      loadCalendar();
    } catch (err) {
      console.error('Block failed:', err);
    }
  };

  const handleUnblock = async (dates: string[]) => {
    if (!selectedProperty || dates.length === 0) return;
    try {
      await api.unblockDates(selectedProperty, dates);
      loadCalendar();
    } catch (err) {
      console.error('Unblock failed:', err);
    }
  };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDay(year, month);
  const days: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let d = 1; d <= daysInMonth; d++) days.push(d);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900">Calendar</h2>
          <p className="text-sm text-slate-500 mt-1">Manage your availability</p>
        </div>
        <select value={selectedProperty} onChange={e => setSelectedProperty(e.target.value)}
          className="h-11 rounded-xl border border-gray-200 px-4 text-sm font-medium bg-white">
          <option value="">All Properties</option>
          {properties.map((p: any) => (
            <option key={p.id} value={p.id}>{p.title}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="animate-spin text-orange-500" size={32} />
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 p-6">
          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-6">
            <button onClick={prevMonth} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
              <ChevronLeft size={20} className="text-gray-500" />
            </button>
            <h3 className="text-lg font-heading font-bold text-slate-900">
              {MONTHS[month]} {year}
            </h3>
            <button onClick={nextMonth} className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
              <ChevronRight size={20} className="text-gray-500" />
            </button>
          </div>

          {/* Legend */}
          <div className="flex gap-4 mb-4 text-xs font-medium flex-wrap">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-orange-200 border border-orange-300" /> Booked</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-red-200 border border-red-300" /> Blocked</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-200 border border-green-300" /> Selected to block</span>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
              <div key={d} className="text-center text-xs font-bold text-gray-400 py-2">{d}</div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-1">
            {days.map((d, i) => {
              if (d === null) return <div key={`e-${i}`} className="aspect-square" />;
              const ds = dateStr(d);
              const blocked = isBlocked(ds);
              const booked = isBooked(ds);
              const selected = selectedDates.has(ds);

              return (
                <button key={i}
                  onClick={() => handleDateClick(d)}
                  disabled={booked || blocked}
                  className={cn(
                    "aspect-square rounded-xl text-sm font-medium relative transition-all",
                    isToday(d) && "ring-2 ring-orange-500",
                    booked && "bg-orange-100 text-orange-700 border border-orange-200",
                    blocked && "bg-red-100 text-red-600 border border-red-200",
                    selected && "bg-green-100 text-green-700 border border-green-300",
                    !booked && !blocked && !selected && "hover:bg-gray-100 text-slate-700",
                    (blocked || booked) && "opacity-60 cursor-not-allowed"
                  )}>
                  {d}
                </button>
              );
            })}
          </div>

          {/* Block/Unblock Controls */}
          {selectedProperty && (
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center gap-3">
              <Button variant="outline" onClick={() => { setBlockMode(!blockMode); setSelectedDates(new Set()); }}
                className={cn("rounded-xl text-sm", blockMode && "bg-orange-50 border-orange-300 text-orange-700")}>
                {blockMode ? <Unlock size={14} className="mr-1" /> : <Lock size={14} className="mr-1" />}
                {blockMode ? 'Cancel Block Mode' : 'Block Dates'}
              </Button>
              {blockMode && selectedDates.size > 0 && (
                <Button onClick={handleBlock} className="rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm">
                  <Lock size={14} className="mr-1" /> Block {selectedDates.size} Date{selectedDates.size > 1 ? 's' : ''}
                </Button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
