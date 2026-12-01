import type {Variants} from 'motion/react';
/** @license Apache-2.0 */
import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Plus, Edit3, Trash2, Eye, Loader2, Building2, Image as ImageIcon, ChevronDown } from 'lucide-react';
import { api } from '@/services/api';
import { motion } from 'motion/react';
import { cn } from '@/lib/utils';

const STATUS: Record<string, string> = { Active: 'bg-emerald-100 text-emerald-700 border-emerald-200', Draft: 'bg-gray-100 text-gray-600 border-gray-200', Leased: 'bg-blue-100 text-blue-700 border-blue-200', pending_review: 'bg-amber-100 text-amber-700 border-amber-200' };
const container = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
const item: Variants = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] } } };
const fmt = (n: number) => new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n);

function safeImages(img: any) {
  if (Array.isArray(img)) return img;
  try { return JSON.parse(img || '[]'); } catch { return []; }
}

export default function AdminProperties() {
  const navigate = useNavigate();
  const [props, setProps] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusF, setStatusF] = useState('all');

  useEffect(() => { (async () => { try { setProps((await api.getAdminProperties()).properties); } catch (e) { console.error(e); } finally { setLoading(false); } })(); }, []);

  const del = async (id: string) => {
    if (!window.confirm('Delete this property? This cannot be undone.')) return;
    try { await api.deleteAdminProperty(id); setProps(p => p.filter(x => x.id !== id)); } catch (e: any) { alert('Delete failed: ' + e.message); }
  };
  const toggleStatus = async (id: string, cur: string) => {
    const ns = cur === 'Active' ? 'Draft' : 'Active';
    try { await api.updatePropertyStatus(id, ns); setProps(p => p.map(x => x.id === id ? { ...x, status: ns } : x)); } catch (e: any) { alert('Update failed: ' + e.message); }
  };

  const filtered = props.filter(p => {
    if (statusF !== 'all' && p.status !== statusF) return false;
    if (search) { const q = search.toLowerCase(); return p.title.toLowerCase().includes(q) || p.neighborhood.toLowerCase().includes(q) || p.location.toLowerCase().includes(q); }
    return true;
  });

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="animate-spin text-orange-500" size={36} /></div>;

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500">Management</span>
          <h1 className="text-2xl font-black text-[#0c0d12] tracking-tight mt-1">Properties</h1>
          <p className="text-sm text-gray-500 font-medium mt-0.5">{props.length} total properties</p>
        </div>
        <Link to="/admin/properties/new">
          <button className="h-11 px-5 bg-[#0c0d12] hover:bg-orange-500 text-white font-black text-[11px] uppercase tracking-wider rounded-xl transition-all flex items-center gap-2 shadow-lg active:scale-[0.97] cursor-pointer">
            <Plus size={16} /> Add Property
          </button>
        </Link>
      </motion.div>

      {/* Filters */}
      <motion.div variants={item} className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input type="text" placeholder="Search properties..." value={search} onChange={e => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2.5 w-full rounded-xl bg-gray-50 border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all" />
          </div>
          <select value={statusF} onChange={e => setStatusF(e.target.value)}
            className="px-4 py-2.5 rounded-xl bg-gray-50 border border-gray-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500">
            <option value="all">All Status</option>
            <option value="Active">Active</option>
            <option value="Draft">Draft</option>
            <option value="Leased">Leased</option>
            <option value="pending_review">Pending Review</option>
          </select>
        </div>
      </motion.div>

      {/* Property Cards */}
      {filtered.length === 0 ? (
        <motion.div variants={item} className="flex flex-col items-center justify-center py-20 text-center bg-white rounded-2xl border border-gray-100 shadow-sm">
          <Building2 size={48} className="text-gray-300 mb-4" />
          <p className="text-lg font-black text-gray-500">No properties found</p>
          <p className="text-sm text-gray-400 font-medium mb-4">Try adjusting your filters</p>
          <Link to="/admin/properties/new">
            <button className="h-11 px-5 bg-[#0c0d12] hover:bg-orange-500 text-white font-black text-[11px] uppercase tracking-wider rounded-xl transition-all cursor-pointer">
              <Plus size={16} /> Add First Property
            </button>
          </Link>
        </motion.div>
      ) : (
        <motion.div variants={container} className="space-y-3">
          {filtered.map((prop: any) => {
            const images = safeImages(prop.images);
            return (
              <motion.div key={prop.id} variants={item}
                className="bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-lg hover:border-orange-200/50 transition-all duration-300 p-4 flex flex-col sm:flex-row sm:items-center gap-4 group">
                {/* Thumbnail */}
                <div className="w-full sm:w-16 h-20 sm:h-16 rounded-xl bg-gray-100 overflow-hidden shrink-0">
                  {images[0] ? <img src={images[0]} alt="" className="w-full h-full object-cover" />
                    : <div className="w-full h-full flex items-center justify-center text-gray-400"><ImageIcon size={18} /></div>}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-0.5">
                    <h3 className="font-bold text-sm text-[#0c0d12] truncate">{prop.title}</h3>
                    <span className={cn("text-[9px] font-bold px-2 py-0.5 rounded-full border", STATUS[prop.status] || 'bg-gray-100')}>{prop.status}</span>
                  </div>
                  <p className="text-[11px] text-gray-500 font-medium">{prop.neighborhood} · {prop.type}</p>
                  <p className="text-[11px] text-gray-500 font-medium">{prop.beds}bd · {prop.baths}ba · {prop.sqft}sqft</p>
                </div>

                {/* Price & Actions */}
                <div className="flex items-center gap-4 sm:text-right">
                  <div className="text-right">
                    <p className="text-sm font-black text-[#0c0d12]">{fmt(prop.price)}</p>
                    <p className="text-[10px] text-gray-500 font-medium">/yr</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => toggleStatus(prop.id, prop.status)}
                      className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-orange-500 transition-colors" title="Toggle Status">
                      <Eye size={15} />
                    </button>
                    <button onClick={() => navigate(`/admin/properties/${prop.id}/edit`)}
                      className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-blue-500 transition-colors" title="Edit">
                      <Edit3 size={15} />
                    </button>
                    <button onClick={() => del(prop.id)}
                      className="p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors" title="Delete">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}
    </motion.div>
  );
}
