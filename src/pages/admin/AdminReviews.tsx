/**
 * Admin Reviews — moderation queue for pending property listings
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Loader2, Search, Eye, Clock, Building2, MapPin,
  CheckCircle, XCircle, AlertCircle, DollarSign
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { api } from '@/services/api';
import { formatCurrency } from '@/lib/utils/currency';
import { cn } from '@/lib/utils';

const STATUS_BADGES: Record<string, string> = {
  pending_review: 'bg-amber-100 text-amber-700',
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  suspended: 'bg-gray-200 text-gray-700',
  draft: 'bg-gray-100 text-gray-600',
};

export default function AdminReviews() {
  const [reviews, setReviews] = useState<any[]>([]);
  const [stats, setStats] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    try {
      const [revData, statsData] = await Promise.all([
        api.getAdminReviews(),
        api.getAdminReviewStats(),
      ]);
      setReviews(revData.reviews);
      setStats(statsData);
    } catch (err) {
      console.error('Failed to load reviews', err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = reviews.filter((r: any) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (r.title || '').toLowerCase().includes(q) ||
      (r.host_name || '').toLowerCase().includes(q) ||
      (r.host_email || '').toLowerCase().includes(q) ||
      (r.location || '').toLowerCase().includes(q);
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
      <div>
        <h1 className="text-2xl font-heading font-bold text-slate-900">Review Queue</h1>
        <p className="text-slate-500 text-sm mt-1">
          Review and moderate property listings before they go live
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Pending', count: stats.pending || 0, color: 'bg-amber-500', icon: Clock },
          { label: 'Approved', count: stats.approved || 0, color: 'bg-emerald-500', icon: CheckCircle },
          { label: 'Rejected', count: stats.rejected || 0, color: 'bg-red-500', icon: XCircle },
          { label: 'Suspended', count: stats.suspended || 0, color: 'bg-gray-500', icon: AlertCircle },
        ].map((item, i) => (
          <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className={`w-10 h-10 ${item.color} rounded-xl flex items-center justify-center`}>
                <item.icon size={18} className="text-white" />
              </div>
            </div>
            <p className="text-2xl font-heading font-bold text-slate-900">{item.count}</p>
            <p className="text-sm text-gray-500">{item.label}</p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search by title, host, or location..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500"
          />
        </div>
      </div>

      {/* Review Cards */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-2xl border border-gray-100">
          <Clock size={48} className="text-gray-300 mb-4" />
          <p className="text-lg font-semibold text-gray-500">No pending reviews</p>
          <p className="text-sm text-gray-400">All caught up! New submissions will appear here.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((review: any) => (
            <div
              key={review.id}
              className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm hover:shadow-md hover:border-orange-200 transition-all"
            >
              <div className="flex flex-col sm:flex-row gap-4">
                {/* Thumbnail */}
                <div className="w-full sm:w-48 h-32 rounded-xl overflow-hidden bg-gray-100 flex-shrink-0">
                  {review.images && review.images[0] ? (
                    <img src={review.images[0]} alt={review.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Building2 size={40} className="text-gray-300" />
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="min-w-0">
                      <Link to={`/admin/reviews/${review.id}`} className="text-lg font-bold text-slate-900 hover:text-orange-600 transition-colors truncate block">
                        {review.title || 'Untitled'}
                      </Link>
                      <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                        <span className="flex items-center gap-1"><MapPin size={14} /> {review.location || 'Unknown'}</span>
                        <span className="flex items-center gap-1"><DollarSign size={14} /> ₦{Number(review.price || 0).toLocaleString()}/mo</span>
                      </div>
                    </div>
                    <Badge className={cn("text-xs font-medium px-2.5 py-1", STATUS_BADGES[review.status] || 'bg-gray-100 text-gray-600')}>
                      {review.status === 'pending_review' ? 'Pending Review' : review.status}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 mb-3">
                    <span>{review.beds} bed{Number(review.beds) !== 1 ? 's' : ''}</span>
                    <span>·</span>
                    <span>{review.baths} bath{Number(review.baths) !== 1 ? 's' : ''}</span>
                    <span>·</span>
                    <span>{review.sqft} sqft</span>
                    <span>·</span>
                    <span>{review.type}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-700">{review.host_name || 'Unknown Host'}</p>
                      <p className="text-xs text-gray-400">{review.host_email || ''}</p>
                    </div>
                    <Link to={`/admin/reviews/${review.id}`}>
                      <Button className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold shadow-lg shadow-orange-500/25">
                        <Eye size={16} className="mr-2" /> Review
                      </Button>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
