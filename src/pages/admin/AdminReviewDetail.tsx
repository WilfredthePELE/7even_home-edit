/**
 * Admin Review Detail — full property review with moderation actions
 */
import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Loader2, ArrowLeft, CheckCircle, XCircle, Edit3, AlertTriangle,
  Building2, MapPin, Bed, Bath, Square, DollarSign, Calendar,
  User, Shield, Star, Clock, Video, Image as ImageIcon, Globe,
  MessageSquare, Send
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { api } from '@/services/api';
import { cn } from '@/lib/utils';

const STATUS_BADGES: Record<string, string> = {
  pending_review: 'bg-amber-100 text-amber-700',
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  suspended: 'bg-gray-200 text-gray-700',
};

const ACTION_BADGES: Record<string, string> = {
  approved: 'bg-emerald-100 text-emerald-700',
  rejected: 'bg-red-100 text-red-700',
  edit_requested: 'bg-blue-100 text-blue-700',
  suspended: 'bg-gray-200 text-gray-700',
};

const ACTION_LABELS: Record<string, string> = {
  approved: 'Approved',
  rejected: 'Rejected',
  edit_requested: 'Edits Requested',
  suspended: 'Suspended',
  archived: 'Archived',
};

export default function AdminReviewDetail() {
  const { propertyId } = useParams<{ propertyId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState(false);

  // Modal state
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [showEditsModal, setShowEditsModal] = useState(false);
  const [showSuspendModal, setShowSuspendModal] = useState(false);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!propertyId) return;
    loadDetail();
  }, [propertyId]);

  const loadDetail = async () => {
    try {
      const detail = await api.getAdminReviewDetail(propertyId!);
      setData(detail);
    } catch (err) {
      console.error('Failed to load review detail', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async () => {
    setActing(true);
    try {
      await api.approveReview(propertyId!);
      navigate('/admin/reviews');
    } catch (err: any) {
      alert('Approval failed: ' + err.message);
    } finally {
      setActing(false);
    }
  };

  const handleReject = async () => {
    if (!reason.trim()) { alert('Please provide a reason'); return; }
    setActing(true);
    try {
      await api.rejectReview(propertyId!, reason, notes);
      navigate('/admin/reviews');
    } catch (err: any) {
      alert('Rejection failed: ' + err.message);
    } finally {
      setActing(false);
    }
  };

  const handleRequestEdits = async () => {
    if (!reason.trim()) { alert('Please provide details'); return; }
    setActing(true);
    try {
      await api.requestEdits(propertyId!, reason, notes);
      setShowEditsModal(false);
      setReason('');
      setNotes('');
      loadDetail();
    } catch (err: any) {
      alert('Edit request failed: ' + err.message);
    } finally {
      setActing(false);
    }
  };

  const handleSuspend = async () => {
    if (!reason.trim()) { alert('Please provide a reason'); return; }
    setActing(true);
    try {
      await api.suspendReview(propertyId!, reason, notes);
      navigate('/admin/reviews');
    } catch (err: any) {
      alert('Suspension failed: ' + err.message);
    } finally {
      setActing(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  if (!data || !data.property) {
    return (
      <div className="text-center py-20">
        <p className="text-gray-500">Property not found</p>
        <Link to="/admin/reviews" className="text-orange-500 mt-2 inline-block">Back to reviews</Link>
      </div>
    );
  }

  const { property, host, hostProfile, images, videos, rules, moderationHistory, bookings } = data;
  const isPending = property.status === 'pending_review';

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/admin/reviews" className="p-2 rounded-xl hover:bg-gray-100 transition-colors">
            <ArrowLeft size={20} className="text-gray-500" />
          </Link>
          <div>
            <h1 className="text-xl font-heading font-bold text-slate-900">{property.title || 'Untitled'}</h1>
            <div className="flex items-center gap-2 text-sm text-gray-500 mt-1">
              <MapPin size={14} /> {property.location || ''}
              <Badge className={cn("text-xs", STATUS_BADGES[property.status] || 'bg-gray-100 text-gray-600')}>
                {property.status === 'pending_review' ? 'Pending Review' : property.status}
              </Badge>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        {isPending && (
          <div className="flex gap-2 flex-wrap">
            <Button
              onClick={() => setShowEditsModal(true)}
              className="bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold shadow-lg shadow-blue-500/25"
              disabled={acting}
            >
              <Edit3 size={16} className="mr-2" /> Request Edits
            </Button>
            <Button
              onClick={() => setShowRejectModal(true)}
              variant="outline"
              className="rounded-xl font-semibold border-red-200 text-red-600 hover:bg-red-50"
              disabled={acting}
            >
              <XCircle size={16} className="mr-2" /> Reject
            </Button>
            <Button
              onClick={handleApprove}
              className="bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white rounded-xl font-semibold shadow-lg shadow-emerald-500/25"
              disabled={acting}
            >
              {acting ? <Loader2 className="animate-spin mr-2" size={16} /> : <CheckCircle size={16} className="mr-2" />}
              Approve
            </Button>
          </div>
        )}
        {property.status === 'approved' && (
          <Button
            onClick={() => setShowSuspendModal(true)}
            variant="outline"
            className="rounded-xl font-semibold border-orange-200 text-orange-600 hover:bg-orange-50"
          >
            <AlertTriangle size={16} className="mr-2" /> Suspend
          </Button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Property Details + Media */}
        <div className="lg:col-span-2 space-y-6">
          {/* Property Images */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
              <ImageIcon size={18} /> Images ({property.images?.length || 0})
            </h2>
            {property.images && property.images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {property.images.map((url: string, idx: number) => (
                  <div key={idx} className="aspect-[4/3] rounded-xl overflow-hidden bg-gray-100">
                    <img src={url} alt={`Image ${idx + 1}`} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No images uploaded</p>
            )}
          </div>

          {/* Property Videos */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Video size={18} /> Videos ({videos?.length || 0})
            </h2>
            {videos && videos.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {videos.map((v: any) => (
                  <div key={v.id} className="rounded-xl overflow-hidden bg-gray-100">
                    <video
                      src={v.url}
                      poster={v.thumbnail_url || undefined}
                      controls
                      className="w-full"
                      preload="metadata"
                    >
                      Your browser does not support video playback.
                    </video>
                    <div className="p-2 text-sm text-gray-500">
                      {v.title && <p className="font-medium">{v.title}</p>}
                      {v.duration > 0 && <p>{v.duration} seconds</p>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No videos uploaded</p>
            )}
          </div>

          {/* Property Details */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Building2 size={18} /> Property Details
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
              <div className="bg-gray-50 rounded-xl p-3">
                <Bed size={16} className="text-gray-400 mb-1" />
                <p className="font-bold">{property.beds} Bed{Number(property.beds) !== 1 ? 's' : ''}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <Bath size={16} className="text-gray-400 mb-1" />
                <p className="font-bold">{property.baths} Bath{Number(property.baths) !== 1 ? 's' : ''}</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <Square size={16} className="text-gray-400 mb-1" />
                <p className="font-bold">{property.sqft} sqft</p>
              </div>
              <div className="bg-gray-50 rounded-xl p-3">
                <DollarSign size={16} className="text-gray-400 mb-1" />
                <p className="font-bold">₦{Number(property.price || 0).toLocaleString()}/mo</p>
              </div>
            </div>

            {rules && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4 pt-4 border-t border-gray-100">
                <div className="text-sm"><span className="text-gray-400">Check-in:</span> <span className="font-medium">{rules.check_in_time}</span></div>
                <div className="text-sm"><span className="text-gray-400">Check-out:</span> <span className="font-medium">{rules.check_out_time}</span></div>
                <div className="text-sm"><span className="text-gray-400">Max Guests:</span> <span className="font-medium">{rules.max_guests}</span></div>
                <div className="text-sm"><span className="text-gray-400">Min Nights:</span> <span className="font-medium">{rules.min_nights}</span></div>
                <div className="text-sm"><span className="text-gray-400">Cleaning Fee:</span> <span className="font-medium">₦{Number(rules.cleaning_fee || 0).toLocaleString()}</span></div>
                <div className="text-sm"><span className="text-gray-400">Security Deposit:</span> <span className="font-medium">₦{Number(rules.security_deposit || 0).toLocaleString()}</span></div>
              </div>
            )}

            <div className="pt-4 border-t border-gray-100 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                {['smoking_allowed', 'pets_allowed', 'parties_allowed'].map(key => (
                  <Badge key={key} className={cn(
                    "text-xs font-medium",
                    rules?.[key] ? "bg-emerald-100 text-emerald-700" : "bg-gray-100 text-gray-400"
                  )}>
                    {key === 'smoking_allowed' ? 'Smoking' : key === 'pets_allowed' ? 'Pets' : 'Parties'}
                    {' '}{rules?.[key] ? 'Allowed' : 'Not Allowed'}
                  </Badge>
                ))}
              </div>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{property.description || 'No description'}</p>
            </div>
          </div>
        </div>

        {/* Right: Host Info + History */}
        <div className="space-y-6">
          {/* Host Info */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
              <User size={18} /> Host
            </h2>
            {host ? (
              <div className="space-y-2">
                <p className="font-semibold">{host.full_name || 'Unknown'}</p>
                <p className="text-sm text-gray-500">{host.email}</p>
                {host.phone && <p className="text-sm text-gray-500">{host.phone}</p>}
                <div className="flex items-center gap-1 pt-1">
                  <Shield size={14} className="text-orange-500" />
                  <span className="text-xs font-medium text-orange-600">{host.role}</span>
                </div>
                {hostProfile && (
                  <div className="pt-2 space-y-1">
                    {hostProfile.bio && <p className="text-sm text-gray-600 italic">"{hostProfile.bio}"</p>}
                    <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 pt-1">
                      <span>Response: {hostProfile.response_rate || 100}%</span>
                      <span>Acceptance: {hostProfile.acceptance_rate || 100}%</span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-gray-400">Host info unavailable</p>
            )}
          </div>

          {/* Bookings */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Calendar size={18} /> Bookings ({bookings?.length || 0})
            </h2>
            {bookings && bookings.length > 0 ? (
              <div className="space-y-3 max-h-60 overflow-y-auto">
                {bookings.map((b: any) => (
                  <div key={b.id} className="border border-gray-100 rounded-xl p-3 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{b.guest_name || b.guest_email}</span>
                      <Badge className={cn(
                        "text-xs",
                        b.status === 'confirmed' ? 'bg-emerald-100 text-emerald-700' :
                        b.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                        b.status === 'pending' ? 'bg-amber-100 text-amber-700' :
                        'bg-gray-100 text-gray-600'
                      )}>{b.status}</Badge>
                    </div>
                    <p className="text-xs text-gray-400 mt-1">₦{Number(b.total_amount || 0).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No bookings yet</p>
            )}
          </div>

          {/* Moderation History */}
          <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
            <h2 className="font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Clock size={18} /> Moderation History
            </h2>
            {moderationHistory && moderationHistory.length > 0 ? (
              <div className="space-y-3">
                {moderationHistory.map((log: any) => (
                  <div key={log.id} className="border-l-2 border-orange-200 pl-3 py-1">
                    <div className="flex items-center gap-2">
                      <Badge className={cn("text-xs", ACTION_BADGES[log.action] || 'bg-gray-100 text-gray-600')}>
                        {ACTION_LABELS[log.action] || log.action}
                      </Badge>
                      <span className="text-xs text-gray-400">
                        {new Date(log.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">by {log.admin_name || 'Unknown'}</p>
                    {log.reason && <p className="text-sm text-gray-600 mt-1 font-medium">"{log.reason}"</p>}
                    {log.notes && <p className="text-xs text-gray-400 mt-0.5">{log.notes}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-gray-400">No moderation actions yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-heading font-bold text-slate-900 mb-2">Reject Listing</h3>
            <p className="text-sm text-gray-500 mb-4">This will notify the host that their listing was rejected.</p>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Reason *</label>
                <textarea value={reason} onChange={e => setReason(e.target.value)}
                  placeholder="e.g. Insufficient photos, inaccurate description..."
                  className="w-full rounded-xl border border-gray-200 p-3 text-sm mt-1 resize-none" rows={3} />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Internal Notes</label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)}
                  placeholder="Notes for other admins..."
                  className="w-full rounded-xl border border-gray-200 p-3 text-sm mt-1 resize-none" rows={2} />
              </div>
            </div>
            <div className="flex gap-3 mt-6 justify-end">
              <Button variant="outline" onClick={() => setShowRejectModal(false)}
                className="rounded-xl border-gray-200">
                Cancel
              </Button>
              <Button onClick={handleReject} disabled={acting}
                className="bg-red-500 hover:bg-red-600 text-white rounded-xl font-semibold shadow-lg shadow-red-500/25">
                {acting ? <Loader2 className="animate-spin mr-2" size={16} /> : null}
                Reject Listing
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Request Modal */}
      {showEditsModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-heading font-bold text-slate-900 mb-2">Request Edits</h3>
            <p className="text-sm text-gray-500 mb-4">Ask the host to make changes before resubmitting.</p>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500">What needs to change? *</label>
                <textarea value={reason} onChange={e => setReason(e.target.value)}
                  placeholder="e.g. Please add more photos of the kitchen, update the price..."
                  className="w-full rounded-xl border border-gray-200 p-3 text-sm mt-1 resize-none" rows={3} />
              </div>
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Additional Notes</label>
                <textarea value={notes} onChange={e => setNotes(e.target.value)}
                  className="w-full rounded-xl border border-gray-200 p-3 text-sm mt-1 resize-none" rows={2} />
              </div>
            </div>
            <div className="flex gap-3 mt-6 justify-end">
              <Button variant="outline" onClick={() => setShowEditsModal(false)}
                className="rounded-xl border-gray-200">
                Cancel
              </Button>
              <Button onClick={handleRequestEdits} disabled={acting}
                className="bg-blue-500 hover:bg-blue-600 text-white rounded-xl font-semibold shadow-lg shadow-blue-500/25">
                {acting ? <Loader2 className="animate-spin mr-2" size={16} /> : <Send size={16} className="mr-2" />}
                Send Edit Request
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Suspend Modal */}
      {showSuspendModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl">
            <h3 className="text-xl font-heading font-bold text-slate-900 mb-2">Suspend Listing</h3>
            <p className="text-sm text-gray-500 mb-4">This will remove the listing from public view.</p>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Reason *</label>
                <textarea value={reason} onChange={e => setReason(e.target.value)}
                  placeholder="e.g. Violation of community guidelines..."
                  className="w-full rounded-xl border border-gray-200 p-3 text-sm mt-1 resize-none" rows={3} />
              </div>
            </div>
            <div className="flex gap-3 mt-6 justify-end">
              <Button variant="outline" onClick={() => setShowSuspendModal(false)}
                className="rounded-xl border-gray-200">
                Cancel
              </Button>
              <Button onClick={handleSuspend} disabled={acting}
                className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-semibold shadow-lg shadow-orange-500/25">
                {acting ? <Loader2 className="animate-spin mr-2" size={16} /> : <AlertTriangle size={16} className="mr-2" />}
                Suspend Listing
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
