import type {Variants} from 'motion/react';
/** @license Apache-2.0 */
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CalendarCheck, Users, DollarSign, TrendingUp, ArrowUpRight, ArrowDownRight, Loader2, PlusCircle, Home, BedDouble, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { motion } from 'motion/react';
import { BarChart, Bar, XAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#f97316', '#0c0d12', '#fb923c', '#94a3b8', '#64748b'];

function formatCurrency(n: number) {
  return new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(n);
}

const container = { hidden: {}, show: { transition: { staggerChildren: 0.06 } } };
const item: Variants = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } } };

function StatCard({ label, value, icon: Icon, trend, gradient, isLoading }: any) {
  return (
    <motion.div variants={item} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm hover:shadow-lg hover:border-orange-200/50 transition-all duration-300 group">
      <div className="flex items-start justify-between mb-3">
        <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", gradient)}>
          <Icon size={20} className="text-white" />
        </div>
        {trend && (
          <span className={cn("text-[10px] font-bold flex items-center gap-1 px-2 py-1 rounded-lg", trend.positive ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600")}>
            {trend.positive ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}{trend.value}
          </span>
        )}
      </div>
      {isLoading ? (
        <div className="space-y-2">
          <div className="h-7 bg-gray-100 rounded-lg animate-pulse w-20" />
          <div className="h-3 bg-gray-50 rounded animate-pulse w-14" />
        </div>
      ) : (
        <>
          <p className="text-2xl font-black text-[#0c0d12] tracking-tight">{value}</p>
          <p className="text-[11px] font-semibold text-gray-500 mt-0.5 tracking-wide">{label}</p>
        </>
      )}
    </motion.div>
  );
}

export default function AdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try { setStats(await api.getAdminStats()); } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <Loader2 className="animate-spin text-orange-500" size={36} />
    </div>
  );

  const monthly = (stats?.monthlyBookings || []).slice().reverse().map((m: any) => ({ name: new Date(m.month + '-01').toLocaleString('default', { month: 'short' }), value: m.count }));
  const revenueR = (stats?.monthlyRevenue || []).slice().reverse().map((m: any) => ({ name: new Date(m.month + '-01').toLocaleString('default', { month: 'short' }), value: m.revenue }));
  const typeD = (stats?.typeDistribution || []).map((t: any) => ({ name: t.type, value: t.count }));

  return (
    <motion.div variants={container} initial="hidden" animate="show" className="space-y-6">
      {/* Header */}
      <motion.div variants={item} className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500">Admin Control</span>
          <h1 className="text-2xl lg:text-3xl font-black text-[#0c0d12] tracking-tight mt-1">Dashboard</h1>
          <p className="text-sm text-gray-500 font-medium mt-0.5">Overview of your property portfolio</p>
        </div>
        <Link to="/admin/properties/new">
          <button className="h-11 px-5 bg-[#0c0d12] hover:bg-orange-500 text-white font-black text-[11px] uppercase tracking-wider rounded-xl transition-all flex items-center gap-2 shadow-lg active:scale-[0.97] cursor-pointer">
            <PlusCircle size={16} /> Add Property
          </button>
        </Link>
      </motion.div>

      {/* Stats Grid */}
      <motion.div variants={container} className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <StatCard label="Total Properties" value={stats?.totalProperties || 0} icon={Building2} gradient="bg-gradient-to-br from-orange-400 to-orange-600" isLoading={loading} />
        <StatCard label="Total Bookings" value={stats?.totalBookings || 0} icon={CalendarCheck} gradient="bg-gradient-to-br from-slate-700 to-slate-900"
          trend={stats?.pendingBookings > 0 ? { value: `${stats.pendingBookings} pending`, positive: true } : undefined} isLoading={loading} />
        <StatCard label="Active Users" value={stats?.totalUsers || 0} icon={Users} gradient="bg-gradient-to-br from-blue-500 to-blue-700" isLoading={loading} />
        <StatCard label="Total Revenue" value={formatCurrency(stats?.totalRevenue || 0)} icon={DollarSign} gradient="bg-gradient-to-br from-emerald-500 to-emerald-700" isLoading={loading} />
      </motion.div>
      <motion.div variants={container} className="grid grid-cols-2 lg:grid-cols-3 gap-3 lg:gap-4">
        <StatCard label="Active Listings" value={stats?.activeProperties || 0} icon={Home} gradient="bg-gradient-to-br from-amber-500 to-amber-700" isLoading={loading} />
        <StatCard label="Occupancy Rate" value={`${stats?.occupancyRate || 0}%`} icon={TrendingUp} gradient="bg-gradient-to-br from-violet-500 to-violet-700" isLoading={loading} />
        <StatCard label="Pending Bookings" value={stats?.pendingBookings || 0} icon={BedDouble} gradient="bg-gradient-to-br from-rose-500 to-rose-700" isLoading={loading} />
      </motion.div>

      {/* Charts */}
      <motion.div variants={container} className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        {/* Bookings Area Chart */}
        <motion.div variants={item} className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-5 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-base font-black text-[#0c0d12] tracking-tight">Monthly Bookings</h3>
            <Activity size={16} className="text-gray-400" />
          </div>
          <p className="text-[11px] text-gray-500 font-medium mb-5">Booking volume over time</p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthly.length ? monthly : [{ name: 'No data', value: 0 }]}>
                <defs><linearGradient id="bkg" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#f97316" stopOpacity={0.25} /><stop offset="95%" stopColor="#f97316" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} dy={8} />
                <Tooltip contentStyle={{ border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', padding: '8px 12px' }} />
                <Area type="monotone" dataKey="value" stroke="#f97316" strokeWidth={2.5} fill="url(#bkg)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Property Type Pie */}
        <motion.div variants={item} className="bg-white rounded-2xl border border-gray-100 p-5 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="text-base font-black text-[#0c0d12] tracking-tight mb-1">Property Types</h3>
          <p className="text-[11px] text-gray-500 font-medium mb-4">Distribution by category</p>
          {typeD.length ? (
            <div className="h-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart><Pie data={typeD} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={4} dataKey="value">
                  {typeD.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie></PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-3 flex-wrap mt-2">
                {typeD.map((t: any, i: number) => (
                  <div key={t.name} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span className="text-[10px] font-bold text-gray-600 uppercase tracking-wide">{t.name}: {t.value}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-[220px] text-gray-400 text-sm font-medium">No property data yet</div>
          )}
        </motion.div>

        {/* Revenue Bar Chart */}
        <motion.div variants={item} className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 p-5 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="text-base font-black text-[#0c0d12] tracking-tight mb-1">Revenue Trend</h3>
          <p className="text-[11px] text-gray-500 font-medium mb-5">Monthly revenue from paid bookings</p>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueR.length ? revenueR : [{ name: 'No data', value: 0 }]}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} dy={8} />
                <Tooltip contentStyle={{ border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="value" fill="#0c0d12" radius={[6, 6, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Recent Activity */}
        <motion.div variants={item} className="bg-white rounded-2xl border border-gray-100 p-5 lg:p-6 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="text-base font-black text-[#0c0d12] tracking-tight mb-1">Recent Activity</h3>
          <p className="text-[11px] text-gray-500 font-medium mb-5">Latest platform actions</p>
          <div className="space-y-3">
            {!stats?.recentProperties?.length ? (
              <p className="text-sm text-gray-400 text-center py-8 font-medium">No recent activity</p>
            ) : (
              stats.recentProperties.slice(0, 4).map((p: any, i: number) => (
                <div key={p.id || i} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                  <div className="w-7 h-7 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
                    <Building2 size={13} className="text-orange-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-gray-900 truncate">{p.title}</p>
                    <p className="text-[10px] font-medium text-gray-500">{p.type} · {p.status}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
