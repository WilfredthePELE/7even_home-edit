/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface ActivityItem {
  id: string;
  user: {
    name: string;
    avatar: string;
  };
  action: string;
  target: string;
  time: string;
  status: 'pending' | 'success' | 'warning';
}

const ACTIVITIES: ActivityItem[] = [
  { id: '1', user: { name: 'Julianne Moss', avatar: '' }, action: 'New application for', target: 'The Glass Pavilion', time: '2 hours ago', status: 'pending' },
  { id: '2', user: { name: 'Marcus Chen', avatar: '' }, action: 'Monthly rent paid for', target: 'Azure Coast Villa', time: '5 hours ago', status: 'success' },
  { id: '3', user: { name: 'Sophia Loren', avatar: '' }, action: 'View requested for', target: 'Heritage Manor', time: '1 day ago', status: 'warning' },
  { id: '4', user: { name: 'David Smith', avatar: '' }, action: 'Lease extended for', target: 'Skyline Apt 4', time: '2 days ago', status: 'success' },
];

export function ActivityFeed() {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
       <div className="p-6 border-b border-slate-100 flex justify-between items-center">
          <h3 className="font-heading font-bold text-lg text-slate-900">Recent Activity</h3>
          <button className="text-xs font-bold text-primary uppercase tracking-widest hover:underline">View All</button>
       </div>
       <div className="divide-y divide-slate-100">
          {ACTIVITIES.map((activity) => (
             <div key={activity.id} className="p-6 flex items-start gap-4 hover:bg-slate-50 transition-colors">
                <Avatar className="h-10 w-10 border border-slate-200 bg-[#2C3E50] text-white shadow-sm">
                   {activity.user.avatar && <AvatarImage src={activity.user.avatar} />}
                   <AvatarFallback className="bg-[#2C3E50] text-white font-semibold">{activity.user.name[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                   <p className="text-sm">
                      <span className="font-bold text-slate-900">{activity.user.name}</span>
                      <span className="text-slate-500 font-light ml-1">{activity.action}</span>
                      <span className="font-medium text-primary ml-1">{activity.target}</span>
                   </p>
                   <p className="text-xs text-slate-400 mt-1">{activity.time}</p>
                </div>
                <Badge className={cn(
                   "text-[10px] uppercase font-bold tracking-[0.1em] border-none px-2.5 py-0.5",
                   activity.status === 'pending' ? "bg-amber-50 text-amber-600" :
                   activity.status === 'success' ? "bg-emerald-50 text-emerald-600" :
                   "bg-blue-50 text-blue-600"
                )}>
                   {activity.status}
                </Badge>
             </div>
          ))}
       </div>
    </div>
  );
}


