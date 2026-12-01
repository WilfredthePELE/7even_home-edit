/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, MapPin, Clock, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const EVENTS = [
  { id: '1', title: 'Property Viewing', target: 'The Glass Pavilion', time: '10:00 AM', status: 'confirmed', type: 'Viewing' },
  { id: '2', title: 'Maintenance Check', target: 'Azure Coast Villa', time: '2:00 PM', status: 'pending', type: 'Maintenance' },
  { id: '3', title: 'Lease Signing', target: 'Skyline Apt 12', time: '4:30 PM', status: 'confirmed', type: 'Administrative' },
];

export default function CalendarPage() {
  const [date, setDate] = useState<Date | undefined>(new Date());

  return (
    <div className="space-y-10">
      <div className="flex justify-between items-center">
        <div>
           <h1 className="text-3xl font-heading font-bold text-slate-900">Lease Calendar</h1>
           <p className="text-slate-500 font-light">Manage viewings, move-ins, and property maintenance.</p>
        </div>
        <Button className="bg-primary text-white font-bold rounded-xl h-12 px-8 shadow-lg shadow-primary/20 hover:brightness-105 gap-2">
           <Plus size={18} /> Schedule Event
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 h-full">
         {/* Calendar Core */}
         <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 shadow-sm p-4 overflow-hidden">
            <div className="p-4 flex items-center justify-between border-b border-slate-50 mb-6">
                <div className="flex items-center gap-3">
                   <div className="p-2 bg-primary/10 rounded-lg text-primary">
                      <CalendarIcon size={20} />
                   </div>
                   <h3 className="text-xl font-heading font-bold">May 2026</h3>
                </div>
                <div className="flex gap-2">
                   <Button variant="ghost" className="h-10 w-10 p-0 rounded-full bg-slate-50">
                      <ChevronLeft size={18} />
                   </Button>
                   <Button variant="ghost" className="h-10 w-10 p-0 rounded-full bg-slate-50">
                      <ChevronRight size={18} />
                   </Button>
                </div>
            </div>
            
            <div className="calendar-container p-6">
               <Calendar
                 mode="single"
                 selected={date}
                 onSelect={setDate}
                 className="rounded-xl w-full border-none pointer-events-auto"
                 showOutsideDays
               />
            </div>
            
            <div className="px-8 py-6 bg-slate-50/50 border-t border-slate-100 flex items-center justify-center gap-10">
                <div className="flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-primary" />
                   <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Available</span>
                </div>
                <div className="flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-slate-900" />
                   <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Booked / Leased</span>
                </div>
                <div className="flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-blue-500" />
                   <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Maintenance</span>
                </div>
                <div className="flex items-center gap-2">
                   <div className="w-2 h-2 rounded-full bg-amber-500" />
                   <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500">Pending Viewing</span>
                </div>
            </div>
         </div>

         {/* Sidebar: Selected Date Details */}
         <div className="lg:col-span-4 space-y-6">
            <div className="bg-slate-900 text-white rounded-3xl p-8 shadow-xl relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full -translate-y-1/2 translate-x-1/2 blur-2xl" />
               <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500 mb-2">Schedule for</p>
               <h3 className="text-3xl font-heading font-bold text-white mb-2">{date?.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}</h3>
               <p className="text-slate-400 font-light text-sm">{EVENTS.length} Scheduled Events</p>
            </div>

            <div className="space-y-4">
               {EVENTS.map((event) => (
                  <div key={event.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-primary/30 transition-all group">
                     <div className="flex justify-between items-start mb-4">
                        <Badge className={cn(
                           "text-[9px] uppercase font-bold tracking-widest border-none px-2",
                           event.status === 'confirmed' ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
                        )}>
                           {event.status}
                        </Badge>
                        <button className="text-slate-300 hover:text-slate-900"><MoreVertical size={16} /></button>
                     </div>
                     <h4 className="font-heading font-bold text-lg text-slate-900 mb-1 group-hover:text-primary transition-colors">{event.title}</h4>
                     <div className="flex items-center gap-2 text-slate-500 text-xs font-light mb-4">
                        <MapPin size={12} className="text-primary" />
                        <span>{event.target}</span>
                     </div>
                     <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                        <div className="flex items-center gap-2 text-slate-900">
                           <Clock size={14} className="text-primary" />
                           <span className="text-sm font-bold">{event.time}</span>
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{event.type}</span>
                     </div>
                  </div>
               ))}
               
               <Button variant="outline" className="w-full py-8 border-dashed border-2 border-slate-200 flex flex-col gap-1 rounded-2xl text-slate-400 hover:text-primary hover:border-primary/50 transition-all group">
                  <div className="bg-slate-50 group-hover:bg-primary/10 p-2 rounded-full transition-colors">
                     <Plus size={20} />
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest">New Event</span>
               </Button>
            </div>
         </div>
      </div>
    </div>
  );
}
