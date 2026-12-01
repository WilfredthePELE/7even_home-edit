/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isUp: boolean;
  };
}

export function StatCard({ label, value, icon: Icon, trend }: StatCardProps) {
  return (
    <Card className="bg-slate-900 border-slate-800 text-white shadow-xl overflow-hidden relative group">
      <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl group-hover:bg-primary/20 transition-all" />
      <CardContent className="p-8">
        <div className="flex justify-between items-start mb-6">
          <div className="p-3 bg-white/10 rounded-xl text-primary">
            <Icon size={24} />
          </div>
          {trend && (
            <div className={cn(
              "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
              trend.isUp ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"
            )}>
              {trend.isUp ? '↑' : '↓'} {trend.value}
            </div>
          )}
        </div>
        <div className="space-y-1 relative z-10">
          <p className="text-3xl font-heading font-bold">{value}</p>
          <p className="text-xs text-slate-500 font-bold uppercase tracking-widest">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}
