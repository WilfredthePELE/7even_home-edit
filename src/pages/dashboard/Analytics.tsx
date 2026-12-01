/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TrendingUp, Users, Eye, MousePointer2, Calendar, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { StatCard } from '@/components/dashboard/StatCard';
import { motion } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line,
  Cell
} from 'recharts';
import { Button } from '@/components/ui/button';

const VIEWS_DATA = [
  { name: 'May 01', value: 450 },
  { name: 'May 05', value: 890 },
  { name: 'May 10', value: 1200 },
  { name: 'May 15', value: 1100 },
  { name: 'May 20', value: 1600 },
  { name: 'May 25', value: 1850 },
  { name: 'May 30', value: 2100 },
];

const TYPE_PERFORMANCE = [
  { type: 'Apartments', inquiries: 156, color: '#D4A574' },
  { type: 'Villas', inquiries: 84, color: '#0F172A' },
  { type: 'Houses', inquiries: 92, color: '#64748B' },
];

export default function Analytics() {
  return (
    <div className="space-y-10">
      <div className="flex justify-between items-center">
        <div>
           <h1 className="text-3xl font-heading font-bold text-slate-900">Analytics Insights</h1>
           <p className="text-slate-500 font-light">Deep dive into your portfolio performance.</p>
        </div>
        <div className="flex bg-white p-1 rounded-xl border border-slate-200">
           <Button variant="ghost" className="h-10 text-xs font-bold px-6 rounded-lg bg-slate-100 shadow-sm">Last 30 Days</Button>
           <Button variant="ghost" className="h-10 text-xs font-bold px-6 rounded-lg text-slate-500">Last Quarter</Button>
        </div>
      </div>

      {/* Hero Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
         <StatCard label="Total Views" value="24.8k" icon={Eye} trend={{ value: '22%', isUp: true }} />
         <StatCard label="Inquiries" value="332" icon={Users} trend={{ value: '14%', isUp: true }} />
         <StatCard label="Conv. Rate" value="3.8%" icon={TrendingUp} trend={{ value: '0.4%', isUp: false }} />
         <StatCard label="Avg. Days on Market" value="14" icon={Calendar} trend={{ value: '2 days', isUp: true }} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
         {/* Views Over Time */}
         <div className="bg-white rounded-3xl border border-slate-200 p-10 shadow-sm">
            <div className="flex justify-between items-start mb-10">
               <div>
                  <h3 className="font-heading font-bold text-xl text-slate-900 mb-1">Marketplace Exposure</h3>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Total listing views over last 30 days</p>
               </div>
               <div className="flex items-center gap-2 text-emerald-500 bg-emerald-50 px-3 py-1 rounded-full">
                  <ArrowUpRight size={14} />
                  <span className="text-xs font-bold">+28% vs April</span>
               </div>
            </div>
            
            <div className="h-[300px] w-full">
               <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={VIEWS_DATA}>
                     <CartesianGrid strokeDasharray="6 6" vertical={false} stroke="#F1F5F9" />
                     <XAxis 
                       dataKey="name" 
                       axisLine={false} 
                       tickLine={false} 
                       tick={{ fill: '#94A3B8', fontSize: 10, fontWeight: 700 }}
                     />
                     <YAxis hide />
                     <Tooltip 
                       contentStyle={{ border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                     />
                     <Line 
                       type="monotone" 
                       dataKey="value" 
                       stroke="#D4A574" 
                       strokeWidth={4} 
                       dot={{ fill: '#D4A574', strokeWidth: 0, r: 6 }}
                       activeDot={{ r: 8, strokeWidth: 0 }}
                     />
                  </LineChart>
               </ResponsiveContainer>
            </div>
         </div>

         {/* Distribution by Type */}
         <div className="bg-white rounded-3xl border border-slate-200 p-10 shadow-sm">
            <div className="flex justify-between items-start mb-10">
               <div>
                  <h3 className="font-heading font-bold text-xl text-slate-900 mb-1">Inquiry Distribution</h3>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">Lease engagement by property type</p>
               </div>
               <Button variant="ghost" className="text-slate-400"><MousePointer2 size={20} /></Button>
            </div>
            
            <div className="h-[300px] w-full">
               <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={TYPE_PERFORMANCE} layout="vertical">
                     <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#F1F5F9" />
                     <XAxis type="number" hide />
                     <YAxis 
                       dataKey="type" 
                       type="category" 
                       axisLine={false} 
                       tickLine={false}
                       tick={{ fill: '#0F172A', fontSize: 12, fontWeight: 700 }}
                     />
                     <Tooltip 
                       cursor={{ fill: '#F8FAFC' }}
                       contentStyle={{ border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                     />
                     <Bar dataKey="inquiries" radius={[0, 10, 10, 0]} barSize={40}>
                        {TYPE_PERFORMANCE.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                     </Bar>
                  </BarChart>
               </ResponsiveContainer>
            </div>
         </div>
      </div>

      {/* Bottom Table: Top Performing */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
         <h3 className="font-heading font-bold text-lg text-slate-900 mb-8">Top Performing Collections</h3>
         <div className="space-y-4">
            {[
               { name: 'Manhattan Penthouse Collection', views: '12.4k', growth: '+12%', color: 'bg-slate-900' },
               { name: 'Malibu Coastal Villas', views: '8.2k', growth: '+45%', color: 'bg-primary' },
               { name: 'Greenwich Historic Estates', views: '4.1k', growth: '-2%', color: 'bg-slate-400' },
            ].map((perf, i) => (
               <div key={i} className="flex items-center justify-between p-6 rounded-2xl bg-slate-50 border border-slate-100 hover:border-primary/20 transition-all cursor-pointer group">
                  <div className="flex items-center gap-6">
                     <div className={cn("w-12 h-12 rounded-xl flex items-center justify-center text-white font-bold", perf.color)}>
                        {perf.name[0]}
                     </div>
                     <div>
                        <p className="font-heading font-bold text-slate-900 group-hover:text-primary transition-colors">{perf.name}</p>
                        <p className="text-xs text-slate-500 font-light">Curated Portfolio</p>
                     </div>
                  </div>
                  <div className="flex items-center gap-12">
                     <div className="text-right">
                        <p className="text-sm font-bold text-slate-900 uppercase">{perf.views}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Views</p>
                     </div>
                     <div className={cn(
                        "flex items-center gap-1 font-bold text-xs px-3 py-1 rounded-full",
                        perf.growth.startsWith('+') ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-600"
                     )}>
                        {perf.growth.startsWith('+') ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                        {perf.growth}
                     </div>
                  </div>
               </div>
            ))}
         </div>
      </div>
    </div>
  );
}

function cn(...inputs: any[]) {
  return inputs.filter(Boolean).join(' ');
}
