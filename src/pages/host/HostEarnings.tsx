/**
 * Host Earnings — revenue dashboard and payout tracking
 */
import { useState, useEffect } from 'react';
import {
  DollarSign, TrendingUp, Loader2, ArrowUpRight, Wallet, CreditCard
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { formatCurrency } from '@/lib/utils/currency';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

export default function HostEarnings() {
  const [earnings, setEarnings] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getHostEarnings().then(data => setEarnings(data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  const chartData = (earnings?.monthlyEarnings || []).slice().reverse().map((m: any) => ({
    name: new Date(m.month + '-01').toLocaleString('default', { month: 'short' }),
    revenue: m.revenue
  }));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="animate-spin text-orange-500" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-heading font-bold text-slate-900">Earnings</h2>
        <p className="text-sm text-slate-500 mt-1">Track your revenue and payouts</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl flex items-center justify-center mb-4">
            <DollarSign size={22} className="text-white" />
          </div>
          <p className="text-3xl font-heading font-bold text-slate-900">
            {formatCurrency(earnings?.totalEarnings || 0)}
          </p>
          <p className="text-sm text-gray-500 mt-1">Total Earnings</p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mb-4">
            <TrendingUp size={22} className="text-white" />
          </div>
          <p className="text-3xl font-heading font-bold text-slate-900">
            {formatCurrency(earnings?.monthlyEarnings?.[0]?.revenue || 0)}
          </p>
          <p className="text-sm text-gray-500 mt-1">This Month</p>
        </div>
        <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
          <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-amber-600 rounded-xl flex items-center justify-center mb-4">
            <Wallet size={22} className="text-white" />
          </div>
          <p className="text-3xl font-heading font-bold text-slate-900">
            {formatCurrency(earnings?.pendingPayouts || 0)}
          </p>
          <p className="text-sm text-gray-500 mt-1">Pending Payouts</p>
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h3 className="font-heading font-bold text-lg text-slate-900 mb-4">Revenue Over Time</h3>
        {chartData.length > 0 ? (
          <ResponsiveContainer width="100%" height={350}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
              <Tooltip formatter={(value: any) => formatCurrency(value)} />
              <Area type="monotone" dataKey="revenue" stroke="#10b981" fill="#10b98115" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-[350px] flex items-center justify-center text-gray-400">No revenue data yet</div>
        )}
      </div>

      {/* Payouts */}
      <div className="bg-white rounded-2xl border border-gray-100 p-6">
        <h3 className="font-heading font-bold text-lg text-slate-900 mb-4">Payout History</h3>
        {earnings?.payouts?.length > 0 ? (
          <div className="space-y-3">
            {earnings.payouts.map((p: any, i: number) => (
              <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors">
                <div className="flex items-center gap-3">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center",
                    p.status === 'completed' ? 'bg-emerald-100' : p.status === 'pending' ? 'bg-amber-100' : 'bg-gray-100')}>
                    <CreditCard size={18} className={p.status === 'completed' ? 'text-emerald-600' : p.status === 'pending' ? 'text-amber-600' : 'text-gray-400'} />
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-slate-900">{formatCurrency(p.amount)}</p>
                    <p className="text-xs text-gray-500">{p.status} — {new Date(p.created_at).toLocaleDateString()}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <CreditCard size={40} className="text-gray-300 mb-3" />
            <p className="text-sm text-gray-500">No payouts yet</p>
          </div>
        )}
      </div>
    </div>
  );
}
