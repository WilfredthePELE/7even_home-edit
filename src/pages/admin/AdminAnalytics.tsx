/**
 * Admin Analytics — occupancy, revenue, property analytics
 */
import { useState, useEffect } from 'react';
import { Loader2, TrendingUp, BarChart3, PieChart as PieChartIcon } from 'lucide-react';
import { api } from '@/services/api';
import { formatCurrency } from '@/lib/utils/currency';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell, Legend, LineChart, Line
} from 'recharts';

const COLORS = ['#7B1E32', '#0F172A', '#9B2C44', '#64748B', '#94A3B8'];

export default function AdminAnalytics() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAdminStats().then(s => { setStats(s); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="animate-spin text-primary" size={40} />
      </div>
    );
  }

  const monthlyData = (stats?.monthlyBookings || [])
    .slice().reverse()
    .map((m: any) => ({
      name: new Date(m.month + '-01').toLocaleString('default', { month: 'short' }),
      bookings: m.count
    }));

  const revenueData = (stats?.monthlyRevenue || [])
    .slice().reverse()
    .map((m: any) => ({
      name: new Date(m.month + '-01').toLocaleString('default', { month: 'short' }),
      revenue: m.revenue
    }));

  const typeData = (stats?.typeDistribution || []).map((t: any) => ({
    name: t.type, value: t.count
  }));

  const occupancyData = [
    { name: 'Leased', value: ((stats?.totalProperties || 1) - (stats?.activeProperties || 0)) > 0 ? (stats?.totalProperties || 1) - (stats?.activeProperties || 0) : 0 },
    { name: 'Available', value: stats?.activeProperties || 0 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-heading font-bold text-slate-900">Analytics</h1>
        <p className="text-slate-500 text-sm mt-1">Platform performance and insights</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Revenue', value: formatCurrency(stats?.totalRevenue || 0), icon: TrendingUp, color: 'bg-emerald-600' },
          { label: 'Occupancy Rate', value: `${stats?.occupancyRate || 0}%`, icon: PieChartIcon, color: 'bg-blue-600' },
          { label: 'Total Bookings', value: stats?.totalBookings || 0, icon: BarChart3, color: 'bg-violet-600' },
          { label: 'Avg. Booking Value', value: formatCurrency(stats?.totalBookings > 0 ? (stats?.totalRevenue || 0) / stats.totalBookings : 0), icon: TrendingUp, color: 'bg-primary' },
        ].map((card, i) => (
          <div key={i} className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-10 h-10 ${card.color} rounded-xl flex items-center justify-center`}>
                <card.icon size={18} className="text-white" />
              </div>
              <p className="text-xs font-bold uppercase tracking-wider text-gray-400">{card.label}</p>
            </div>
            <p className="text-2xl font-heading font-bold text-slate-900">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bookings Over Time */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="font-heading font-bold text-lg text-slate-900 mb-1">Bookings Over Time</h3>
          <p className="text-sm text-gray-500 mb-6">Monthly booking volume</p>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData.length > 0 ? monthlyData : [{ name: 'No data', bookings: 0 }]}>
                <defs>
                  <linearGradient id="analyticsBookings" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7B1E32" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#7B1E32" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} dy={10} />
                <YAxis hide />
                <Tooltip contentStyle={{ border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Area type="monotone" dataKey="bookings" stroke="#7B1E32" strokeWidth={3} fill="url(#analyticsBookings)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Revenue Trend */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="font-heading font-bold text-lg text-slate-900 mb-1">Revenue Trend</h3>
          <p className="text-sm text-gray-500 mb-6">Monthly revenue (paid bookings)</p>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueData.length > 0 ? revenueData : [{ name: 'No data', revenue: 0 }]}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#94A3B8', fontSize: 12 }} dy={10} />
                <YAxis hide />
                <Tooltip contentStyle={{ border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="revenue" fill="#0F172A" radius={[8, 8, 0, 0]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Property Type Distribution */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="font-heading font-bold text-lg text-slate-900 mb-1">Property Type Distribution</h3>
          <p className="text-sm text-gray-500 mb-6">Properties by category</p>
          <div className="h-[280px]">
            {typeData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={typeData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                    {typeData.map((_: any, idx: number) => (
                      <Cell key={`cell-${idx}`} fill={COLORS[idx % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">No data available</div>
            )}
          </div>
          <div className="flex justify-center gap-4 mt-2">
            {typeData.map((t: any, i: number) => (
              <div key={t.name} className="flex items-center gap-1.5">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-xs font-medium text-gray-600">{t.name}: {t.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Occupancy */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm">
          <h3 className="font-heading font-bold text-lg text-slate-900 mb-1">Occupancy Overview</h3>
          <p className="text-sm text-gray-500 mb-6">Leased vs Available properties</p>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={occupancyData} cx="50%" cy="50%" innerRadius={70} outerRadius={100} paddingAngle={5} dataKey="value">
                  <Cell fill="#0F172A" />
                  <Cell fill="#7B1E32" />
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
