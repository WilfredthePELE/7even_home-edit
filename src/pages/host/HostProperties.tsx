/**
 * Host Properties — manage your property listings
 * Includes 360° Virtual Tour button
 */
import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search, Plus, Edit, Trash2, Loader2, Building2, MoreHorizontal,
  Eye, Star, MapPin, AlertCircle, X, ScanLine, Rotate3D
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { formatCurrency } from '@/lib/utils/currency';

const STATUS_COLORS: Record<string, string> = {
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Published: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Draft: 'bg-gray-50 text-gray-700 border-gray-200',
  'Pending Approval': 'bg-amber-50 text-amber-700 border-amber-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
  Inactive: 'bg-slate-50 text-slate-600 border-slate-200',
};

export default function HostProperties() {
  const [properties, setProperties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => { loadProperties(); }, []);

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

  const handleDelete = async (id: string) => {
    try {
      await api.deleteHostProperty(id);
      setProperties(prev => prev.filter(p => p.id !== id));
      setDeleteId(null);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const filtered = useMemo(() => {
    let list = properties;
    if (searchTerm) {
      const s = searchTerm.toLowerCase();
      list = list.filter(p =>
        p.title?.toLowerCase().includes(s) || p.location?.toLowerCase().includes(s)
      );
    }
    if (statusFilter) {
      list = list.filter(p => p.status === statusFilter);
    }
    return list;
  }, [properties, searchTerm, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-heading font-bold text-slate-900">My Properties</h2>
          <p className="text-sm text-slate-500 mt-1">{properties.length} propert{properties.length !== 1 ? 'ies' : 'y'}</p>
        </div>
        <Link to="/host/properties/new" className="inline-flex items-center gap-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:from-orange-600 hover:to-orange-700 transition-all shadow-lg shadow-orange-500/20">
          <Plus size={18} /> Add Property
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <Input
            placeholder="Search properties..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="pl-10 h-11 rounded-xl border-gray-200"
          />
        </div>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="h-11 rounded-xl border border-gray-200 px-4 text-sm font-medium text-slate-700 bg-white focus:ring-2 focus:ring-orange-500"
        >
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Draft">Draft</option>
          <option value="Pending Approval">Pending Approval</option>
          <option value="Rejected">Rejected</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Properties Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="animate-spin text-orange-500" size={32} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl border border-gray-100">
          <Building2 size={48} className="text-gray-300 mx-auto mb-4" />
          <p className="text-lg font-semibold text-gray-500">
            {searchTerm || statusFilter ? 'No properties match your filters' : 'No properties yet'}
          </p>
          <p className="text-sm text-gray-400 mt-1 mb-6">
            {!searchTerm && !statusFilter && 'Add your first property to start hosting'}
          </p>
          {!searchTerm && !statusFilter && (
            <Link to="/host/properties/new" className="inline-flex items-center gap-2 bg-orange-500 text-white px-5 py-2.5 rounded-xl font-semibold text-sm hover:bg-orange-600 transition-all">
              <Plus size={18} /> Add Your First Property
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((prop) => (
            <div key={prop.id} className="bg-white rounded-2xl border border-gray-100 overflow-hidden hover:shadow-md transition-shadow group">
              {/* Image */}
              <div className="relative h-48 bg-gray-100">
                {prop.images?.[0] ? (
                  <img src={prop.images[0]} alt={prop.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <Building2 size={48} className="text-gray-300" />
                  </div>
                )}
                <div className="absolute top-3 left-3">
                  <span className={cn("text-xs font-bold px-2.5 py-1 rounded-full border", STATUS_COLORS[prop.status] || STATUS_COLORS.Draft)}>
                    {prop.status}
                  </span>
                </div>
                <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity flex gap-1">
                  <button onClick={() => navigate(`/host/properties/${prop.id}/tour`)}
                    className="p-2 bg-white rounded-xl shadow hover:bg-orange-50 transition-colors"
                    title="Room Studio — capture and manage your tour" aria-label="Open Room Studio">
                    <Rotate3D size={14} className="text-orange-500" />
                  </button>
                  <button onClick={() => navigate(`/host/properties/${prop.id}/edit`)}
                    className="p-2 bg-white rounded-xl shadow hover:bg-gray-50 transition-colors"
                    title="Edit">
                    <Edit size={14} className="text-slate-600" />
                  </button>
                  <button onClick={() => setDeleteId(prop.id)}
                    className="p-2 bg-white rounded-xl shadow hover:bg-red-50 transition-colors"
                    title="Delete">
                    <Trash2 size={14} className="text-red-500" />
                  </button>
                </div>
              </div>

              {/* Info */}
              <div className="p-4">
                <h3 className="font-bold text-slate-900 truncate">{prop.title}</h3>
                <p className="text-sm text-slate-500 flex items-center gap-1 mt-1">
                  <MapPin size={13} /> {prop.location}
                </p>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50">
                  <p className="text-lg font-bold text-orange-600">{formatCurrency(prop.price)}<span className="text-xs font-normal text-gray-400">/month</span></p>
                  <div className="flex items-center gap-1 text-sm text-gray-500">
                    <Star size={14} className="text-amber-400" fill="#fbbf24" />
                    {prop.rating || '5.0'}
                  </div>
                </div>
                <div className="flex gap-2 mt-2">
                  <span className="text-xs text-gray-400">{prop.beds} bed{prop.beds !== 1 ? 's' : ''}</span>
                  <span className="text-xs text-gray-300">·</span>
                  <span className="text-xs text-gray-400">{prop.baths} bath{prop.baths !== 1 ? 's' : ''}</span>
                  <span className="text-xs text-gray-300">·</span>
                  <span className="text-xs text-gray-400">{prop.sqft} sqft</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 shadow-2xl">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle size={24} className="text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-center text-slate-900">Delete Property?</h3>
            <p className="text-sm text-gray-500 text-center mt-2">
              This action cannot be undone. All property data including bookings and images will be permanently deleted.
            </p>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" onClick={() => setDeleteId(null)} className="flex-1 rounded-xl">Cancel</Button>
              <Button onClick={() => handleDelete(deleteId)} className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-xl">
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
