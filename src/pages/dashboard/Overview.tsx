/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Users, Home, TrendingUp, DollarSign, Calendar } from 'lucide-react';
import { StatCard } from '@/components/dashboard/StatCard';
import { ActivityFeed } from '@/components/dashboard/ActivityFeed';
import { motion } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { Button } from '@/components/ui/button';

const CHART_DATA = [
  { name: 'Jan', occupancy: 85, revenue: 45000 },
  { name: 'Feb', occupancy: 88, revenue: 48000 },
  { name: 'Mar', occupancy: 92, revenue: 52000 },
  { name: 'Apr', occupancy: 90, revenue: 49000 },
  { name: 'May', occupancy: 95, revenue: 58000 },
  { name: 'Jun', occupancy: 98, revenue: 64000 },
];

export default function Overview() {
  return (
    <div className="space-y-10">
      <div className="flex justify-between items-center">
        <div>
           <h1 className="text-3xl font-heading font-bold text-slate-900">Portfolio Overview</h1>
           <p className="text-slate-500 font-light">Performance summary across all 18 properties.</p>
        </div>
        <div className="flex gap-4">
           <Button variant="outline" className="border-slate-200 shadow-sm font-bold gap-2 rounded-xl h-12">
              <Calendar size={18} /> Export Report
           </Button>
           <Button className="bg-primary text-white font-bold rounded-xl h-12 px-8 shadow-lg shadow-primary/20 hover:brightness-105">
              Quick Actions
           </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
         <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <StatCard label="Total Properties" value="18" icon={Home} trend={{ value: '12%', isUp: true }} />
         </motion.div>
         <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <StatCard label="Active Listings" value="12" icon={TrendingUp} />
         </motion.div>
         <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <StatCard label="Pending Apps" value="28" icon={Users} trend={{ value: '8%', isUp: true }} />
         </motion.div>
         <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
            <StatCard label="Monthly Revenue" value="$64,200" icon={DollarSign} trend={{ value: '15%', isUp: true }} />
         </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
         {/* Chart */}
         <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-8 shadow-sm">
            <div className="flex justify-between items-center mb-10">
               <h3 className="font-heading font-bold text-lg text-slate-900">Occupancy & Revenue</h3>
               <div className="flex gap-4">
                  <div className="flex items-center gap-2">
                     <div className="w-3 h-3 bg-primary rounded-full" />
                     <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Revenue</span>
                  </div>
                  <div className="flex items-center gap-2">
                     <div className="w-3 h-3 bg-slate-900 rounded-full" />
                     <span className="text-xs font-bold text-slate-500 uppercase tracking-widest">Occupancy %</span>
                  </div>
               </div>
            </div>
            
            <div className="h-[350px] w-full">
               <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={CHART_DATA}>
                     <defs>
                        <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                           <stop offset="5%" stopColor="#D4A574" stopOpacity={0.3}/>
                           <stop offset="95%" stopColor="#D4A574" stopOpacity={0}/>
                        </linearGradient>
                     </defs>
                     <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                     <XAxis 
                       dataKey="name" 
                       axisLine={false} 
                       tickLine={false} 
                       tick={{ fill: '#94A3B8', fontSize: 12, fontWeight: 600 }}
                       dy={10}
                     />
                     <YAxis hide />
                     <Tooltip 
                       contentStyle={{ border: 'none', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                       cursor={{ stroke: '#D4A574', strokeWidth: 2 }}
                     />
                     <Area 
                       type="monotone" 
                       dataKey="revenue" 
                       stroke="#D4A574" 
                       strokeWidth={4} 
                       fillOpacity={1} 
                       fill="url(#colorRev)" 
                     />
                     <Bar 
                       dataKey="occupancy" 
                       fill="#0F172A" 
                       radius={[10, 10, 0, 0]} 
                       barSize={12}
                     />
                  </AreaChart>
               </ResponsiveContainer>
            </div>
         </div>

         {/* Activity Feed */}
         <div className="lg:col-span-1">
            <ActivityFeed />
         </div>
      </div>
    </div>
  );
}
