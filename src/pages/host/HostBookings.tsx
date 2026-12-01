/**
 * Host Bookings — manage booking requests and guests
 */
import { useState, useEffect, useMemo } from 'react';
import {
  Search, Loader2, CheckCircle, XCircle, Clock, MessageSquare,
  Calendar, ChevronDown, DollarSign, User, Home
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { formatDate, formatCurrency } from '@/lib/utils/currency';

const STATUS_ICONS: Record<string, any> = {
  pending: Clock, confirmed: CheckCircle, active: CheckCircle,
  completed: CheckCircle, cancelled: XCircle,
};
const STATUS_COLORS: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

export default function HostBookings() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => { loadBookings(); }, []);

  const loadBookings = async () => {
    try {
      const data = await api.getHostBookings();
      setBookings(data.bookings || []);
    } catch (err) {
      console.error('Failed to load bookings:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (bookingId: string, status: string) => {
    setUpdating(bookingId);
    try {
      await api.updateHostBookingStatus(bookingId, status);
      setBookings(prev => prev.map(b =>
        b.id === bookingId ? { ...b, status } : b
      ));
    } catch (err) {
      console.error('Status update failed:', err);
    } finally {
      setUpdating(null);
    }
  };

  const filtered = useMemo(() => {
    let list = bookings;
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      list = list.filter((b: any) =>
        b.propertyTitle?.toLowerCase().includes(s) || b.guestName?.toLowerCase().includes(s) || b.guestEmail?.toLowerCase().includes(s)
      );
    }
    if (statusFilter) {
      list = list.filter((b: any) => b.status === statusFilter);
    }
    return list;
  }, [bookings, searchTerm, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900">Bookings</h2>
          <p className="text-sm text-slate-500 mt-1">{bookings.length} total</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input placeholder="Search by property or guest..." value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-10 h-11 rounded-xl border-gray-200" />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="h-11 rounded-xl border border-gray-200 px-4 text-sm font-medium bg-white">
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="active">Active</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* Bookings List */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="animate-spin text-orange-500" size={32} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <Calendar size={48} className="text-gray-300 mx-auto mb-4" />
          <p className="text-lg font-semibold text-gray-500">
            {searchTerm || statusFilter ? 'No bookings match your filters' : 'No bookings yet'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b: any) => {
            const StatusIcon = STATUS_ICONS[b.status] || Clock;
            return (
              <div key={b.id} className="bg-white rounded-2xl border border-gray-100 p-5 hover:shadow-sm transition-shadow">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-gray-100 overflow-hidden shrink-0">
                      {b.propertyImages?.[0] ? (
                        <img src={b.propertyImages[0]} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <Home size={24} className="text-gray-300 m-3" />
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900">{b.propertyTitle}</h4>
                      <div className="flex items-center gap-3 text-sm text-gray-500 mt-1">
                        <span className="flex items-center gap-1"><User size={13} /> {b.guestName}</span>
                        <span className="flex items-center gap-1"><Calendar size={13} /> {formatDate(b.checkInDate)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <p className="text-lg font-bold text-orange-600">{formatCurrency(b.totalAmount)}</p>
                    <span className={cn("text-xs font-bold px-2.5 py-1 rounded-full border", STATUS_COLORS[b.status] || STATUS_COLORS.pending)}>
                      {b.status}
                    </span>
                  </div>
                </div>

                {/* Action buttons */}
                {b.status === 'pending' && (
                  <div className="flex gap-2 mt-4 pt-4 border-t border-gray-50 justify-end">
                    <Button variant="outline" onClick={() => handleStatusUpdate(b.id, 'cancelled')}
                      disabled={updating === b.id}
                      className="rounded-xl text-red-600 border-red-200 hover:bg-red-50 h-9 text-sm">
                      {updating === b.id ? <Loader2 className="animate-spin" size={14} /> : <XCircle size={14} className="mr-1" />}
                      Decline
                    </Button>
                    <Button onClick={() => handleStatusUpdate(b.id, 'confirmed')}
                      disabled={updating === b.id}
                      className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white h-9 text-sm">
                      {updating === b.id ? <Loader2 className="animate-spin" size={14} /> : <CheckCircle size={14} className="mr-1" />}
                      Confirm
                    </Button>
                  </div>
                )}
                {b.status === 'confirmed' && (
                  <div className="flex gap-2 mt-4 pt-4 border-t border-gray-50 justify-end">
                    <Button variant="outline" onClick={() => handleStatusUpdate(b.id, 'cancelled')}
                      disabled={updating === b.id}
                      className="rounded-xl text-red-600 border-red-200 hover:bg-red-50 h-9 text-sm">
                      Cancel
                    </Button>
                    <Button onClick={() => handleStatusUpdate(b.id, 'completed')}
                      disabled={updating === b.id}
                      className="rounded-xl bg-slate-800 hover:bg-slate-900 text-white h-9 text-sm">
                      Mark Complete
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
