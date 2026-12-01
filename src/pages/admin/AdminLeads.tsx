/** @license Apache-2.0 */
/**
 * AdminLeads — view leads captured by the AI chat concierge.
 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Mail, Phone, User, MessageSquare, RefreshCw, TrendingUp } from 'lucide-react';
import { api } from '@/services/api';
import { motion } from 'motion/react';

const container = { hidden: {}, show: { transition: { staggerChildren: 0.04 } } };
const item = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.35 } } };

export default function AdminLeads() {
  const [leads, setLeads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try { const d = await api.getAdminLeads(); setLeads(d.leads || []); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  if (loading) return <div className="flex items-center justify-center min-h-[60vh]"><Loader2 className="animate-spin text-orange-500" size={36} /></div>;

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500">Lead Capture</span>
          <h1 className="text-2xl font-black text-[#0c0d12] tracking-tight mt-1">Leads</h1>
          <p className="text-sm text-gray-500 font-medium mt-0.5">{leads.length} captured via AI concierge</p>
        </div>
        <button onClick={load}
          className="h-10 px-4 border border-gray-200 text-gray-600 hover:bg-gray-50 font-black text-[11px] uppercase tracking-wider rounded-xl transition-all flex items-center gap-2 cursor-pointer">
          <RefreshCw size={14} /> Refresh
        </button>
      </motion.div>

      {/* Stats */}
      <motion.div variants={item} className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
          <p className="text-2xl font-black text-[#0c0d12]">{leads.length}</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mt-0.5">Total Leads</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
          <p className="text-2xl font-black text-[#0c0d12]">{leads.filter(l => l.email).length}</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mt-0.5">With Email</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
          <p className="text-2xl font-black text-[#0c0d12]">{leads.filter(l => l.phone).length}</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mt-0.5">With Phone</p>
        </div>
        <div className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm">
          <p className="text-2xl font-black text-emerald-600">{leads.filter(l => l.status === 'new').length}</p>
          <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mt-0.5">New</p>
        </div>
      </motion.div>

      {/* Leads list */}
      {leads.length === 0 ? (
        <motion.div variants={item} className="rounded-3xl border-2 border-dashed border-gray-200 p-14 text-center bg-gray-50/50">
          <TrendingUp size={40} className="text-gray-300 mx-auto mb-3" />
          <h3 className="text-base font-black text-gray-500">No leads yet</h3>
          <p className="text-sm text-gray-400 font-medium mt-1">
            Leads captured by the AI chat concierge will appear here.
          </p>
        </motion.div>
      ) : (
        <motion.div variants={container} className="space-y-3">
          {leads.map((lead: any) => (
            <motion.div key={lead.id} variants={item}
              className="bg-white rounded-2xl border border-gray-100 p-4 shadow-sm hover:shadow-md hover:border-orange-200/50 transition-all">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center shrink-0">
                    <User size={17} className="text-orange-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-[#0c0d12] truncate">{lead.name || 'Anonymous'}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-0.5 mt-0.5">
                      {lead.email && <span className="text-[11px] text-gray-500 font-medium flex items-center gap-1"><Mail size={10} /> {lead.email}</span>}
                      {lead.phone && <span className="text-[11px] text-gray-500 font-medium flex items-center gap-1"><Phone size={10} /> {lead.phone}</span>}
                    </div>
                  </div>
                </div>
                <span className="text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100">
                  {lead.status}
                </span>
              </div>
              {lead.message && (
                <p className="mt-3 text-xs text-gray-600 font-medium bg-gray-50 rounded-xl p-3 flex items-start gap-2">
                  <MessageSquare size={12} className="text-orange-400 shrink-0 mt-0.5" /> {lead.message}
                </p>
              )}
              <div className="mt-2.5 flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide">
                  {lead.source || 'chat'} · {new Date(lead.created_at).toLocaleString()}
                </span>
                {lead.property_ids?.length > 0 && (
                  <Link to={`/listing/${lead.property_ids[0]}`}
                    className="text-[10px] font-black uppercase tracking-wider text-orange-500 hover:text-orange-700">
                    View property →
                  </Link>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
}
