/**
 * Admin Bookings — table with search, filter, status management, CSV export
 */
import { useState, useEffect } from 'react';
import {
  Search, Loader2, CalendarCheck, Download, CheckCircle,
  XCircle, Clock, AlertCircle, ChevronRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { api } from '@/services/api';
import { formatCurrency } from '@/lib/utils/currency';
import { cn } from '@/lib/utils';

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: 'Pending', color: 'bg-amber-100 text-amber-700', icon: Clock },
  confirmed: { label: 'Confirmed', color: 'bg-blue-100 text-blue-700', icon: CheckCircle },
  active: { label: 'Active', color: 'bg-emerald-100 text-emerald-700', icon: CheckCircle },
  completed: { label: 'Completed', color: 'bg-purple-100 text-purple-700', icon: CheckCircle },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-700', icon: XCircle },
};

export default function AdminBookings() {
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => { loadBookings(); }, [statusFilter]);

  const loadBookings = async () => {
    try {
      const params: any = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      const data = await api.getAdminBookings(params);
      setBookings(data.bookings);
    } catch (err) {
      console.error('Failed to load bookings', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (bookingId: string, newStatus: string) => {
    setUpdating(bookingId);
    try {
      await api.updateAdminBooking(bookingId, { status: newStatus });
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: newStatus } : b));
      if (selectedBooking?.id === bookingId) {
        setSelectedBooking((prev: any) => ({ ...prev, status: newStatus }));
      }
    } catch (err: any) {
      alert('Update failed: ' + err.message);
    } finally {
      setUpdating(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Delete this booking?')) return;
    try {
      await api.deleteAdminBooking(id);
      setBookings(prev => prev.filter(b => b.id !== id));
      if (selectedBooking?.id === id) setSelectedBooking(null);
    } catch (err: any) {
      alert('Delete failed: ' + err.message);
    }
  };

  const handleExport = async () => {
    try {
      await api.exportBookingsCSV();
    } catch (err: any) {
      alert('Export failed: ' + err.message);
    }
  };

  const filtered = bookings.filter(b => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (b.propertyTitle || '').toLowerCase().includes(q) ||
      (b.userName || '').toLowerCase().includes(q) ||
      (b.userEmail || '').toLowerCase().includes(q);
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-heading font-bold text-slate-900">Bookings</h1>
          <p className="text-slate-500 text-sm mt-1">{bookings.length} total bookings</p>
        </div>
        <Button onClick={handleExport} variant="outline" className="rounded-xl gap-2 h-11">
          <Download size={16} /> Export CSV
        </Button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text" placeholder="Search by property, user, or email..."
              value={search} onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2.5 w-full rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
            />
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary">
            <option value="all">All Status</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="active">Active</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <CalendarCheck size={48} className="text-gray-300 mb-4" />
            <p className="text-lg font-semibold text-gray-500">No bookings found</p>
            <p className="text-sm text-gray-400">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50/50">
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Booking</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Customer</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Property</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Dates</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Amount</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Status</th>
                  <th className="p-4 text-left text-xs font-bold uppercase tracking-wider text-gray-400">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.map(booking => {
                  const statusCfg = STATUS_CONFIG[booking.status] || STATUS_CONFIG.pending;
                  const StatusIcon = statusCfg.icon;
                  return (
                    <tr key={booking.id} className="hover:bg-gray-50/50 transition-colors cursor-pointer"
                      onClick={() => setSelectedBooking(selectedBooking?.id === booking.id ? null : booking)}>
                      <td className="p-4">
                        <p className="font-mono text-xs text-gray-500">{booking.id?.slice(0, 8)}...</p>
                        <p className="text-xs text-gray-400">{new Date(booking.createdAt).toLocaleDateString()}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-semibold text-sm text-slate-900">{booking.userName || 'Unknown'}</p>
                        <p className="text-xs text-gray-500">{booking.userEmail}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-medium text-sm text-slate-800">{booking.propertyTitle}</p>
                        <p className="text-xs text-gray-500">{booking.propertyNeighborhood}</p>
                      </td>
                      <td className="p-4">
                        <p className="text-sm text-slate-700">{booking.checkInDate}</p>
                        <p className="text-xs text-gray-500">{(booking.tenureDays ?? booking.tenureMonths)} day{(booking.tenureDays ?? booking.tenureMonths) !== 1 ? 's' : ''}</p>
                      </td>
                      <td className="p-4">
                        <p className="font-bold text-sm text-slate-900">{formatCurrency(booking.totalAmount)}</p>
                        <p className={cn("text-xs font-medium",
                          booking.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600')}>
                          {booking.paymentStatus}
                        </p>
                      </td>
                      <td className="p-4">
                        <Badge className={cn("text-xs font-medium gap-1", statusCfg.color)}>
                          <StatusIcon size={12} /> {statusCfg.label}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                          {booking.status === 'pending' && (
                            <>
                              <button onClick={() => handleStatusUpdate(booking.id, 'confirmed')}
                                disabled={updating === booking.id}
                                className="px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-lg hover:bg-emerald-100 transition-colors">
                                {updating === booking.id ? '...' : 'Approve'}
                              </button>
                              <button onClick={() => handleStatusUpdate(booking.id, 'cancelled')}
                                disabled={updating === booking.id}
                                className="px-3 py-1.5 bg-red-50 text-red-600 text-xs font-bold rounded-lg hover:bg-red-100 transition-colors">
                                Reject
                              </button>
                            </>
                          )}
                          {booking.status === 'confirmed' && (
                            <button onClick={() => handleStatusUpdate(booking.id, 'active')}
                              disabled={updating === booking.id}
                              className="px-3 py-1.5 bg-blue-50 text-blue-700 text-xs font-bold rounded-lg hover:bg-blue-100 transition-colors">
                              Activate
                            </button>
                          )}
                          {booking.status === 'active' && (
                            <button onClick={() => handleStatusUpdate(booking.id, 'completed')}
                              disabled={updating === booking.id}
                              className="px-3 py-1.5 bg-purple-50 text-purple-700 text-xs font-bold rounded-lg hover:bg-purple-100 transition-colors">
                              Complete
                            </button>
                          )}
                          <button onClick={() => handleDelete(booking.id)}
                            className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors">
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Booking Detail Modal (inline) */}
      {selectedBooking && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading font-bold text-lg text-slate-900">Booking Details</h2>
            <button onClick={() => setSelectedBooking(null)} className="text-gray-400 hover:text-gray-600">
              <XCircle size={20} />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Booking ID</p>
              <p className="font-mono text-sm">{selectedBooking.id}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Customer</p>
              <p className="font-semibold">{selectedBooking.userName}</p>
              <p className="text-sm text-gray-500">{selectedBooking.userEmail}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Property</p>
              <p className="font-semibold">{selectedBooking.propertyTitle}</p>
              <p className="text-sm text-gray-500">{selectedBooking.propertyNeighborhood}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Check In</p>
              <p className="font-semibold">{selectedBooking.checkInDate}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Check Out</p>
              <p className="font-semibold">{selectedBooking.checkOutDate || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Stay Duration</p>
              <p className="font-semibold">{(selectedBooking.tenureDays ?? selectedBooking.tenureMonths)} day{(selectedBooking.tenureDays ?? selectedBooking.tenureMonths) !== 1 ? 's' : ''}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Amount</p>
              <p className="font-bold text-lg text-slate-900">{formatCurrency(selectedBooking.totalAmount)}</p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Payment</p>
              <p className={cn("font-semibold",
                selectedBooking.paymentStatus === 'paid' ? 'text-emerald-600' : 'text-amber-600')}>
                {selectedBooking.paymentStatus} &middot; {selectedBooking.paymentMethod}
              </p>
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Status</p>
              <Badge className={cn("text-xs font-medium", STATUS_CONFIG[selectedBooking.status]?.color)}>
                {STATUS_CONFIG[selectedBooking.status]?.label}
              </Badge>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
