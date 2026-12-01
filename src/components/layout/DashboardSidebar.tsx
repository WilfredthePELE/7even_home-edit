/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { 
  LayoutDashboard, 
  Home, 
  Users, 
  Calendar as CalendarIcon, 
  BarChart3, 
  Settings, 
  LogOut,
  ChevronRight,
  PlusCircle
} from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';

const NAV_ITEMS = [
  { label: 'Overview', icon: LayoutDashboard, href: '/dashboard' },
  { label: 'Properties', icon: Home, href: '/dashboard/properties' },
  { label: 'Applications', icon: Users, href: '/dashboard/applications' },
  { label: 'Calendar', icon: CalendarIcon, href: '/dashboard/calendar' },
  { label: 'Analytics', icon: BarChart3, href: '/dashboard/analytics' },
  { label: 'Settings', icon: Settings, href: '/dashboard/settings' },
];

export default function DashboardSidebar() {
  const location = useLocation();

  return (
    <aside className="w-[280px] bg-slate-950 text-white h-screen fixed left-0 top-0 hidden lg:flex flex-col border-r border-slate-800 z-50">
      {/* Brand */}
      <div className="p-8">
        <Link to="/" className="flex items-center gap-2">
           <span className="text-xl font-heading font-bold tracking-tight">LUXE ESTATE</span>
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-4 py-6">
        <div className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = location.pathname === item.href;
            return (
              <Link 
                key={item.label}
                to={item.href}
                className={cn(
                  "flex items-center gap-3 px-4 py-3.5 rounded-lg transition-all group relative",
                  isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                )}
              >
                {isActive && (
                  <div className="absolute left-0 w-1 h-6 bg-primary rounded-r-full" />
                )}
                <item.icon size={20} className={cn(
                   isActive ? "text-primary" : "text-slate-400 group-hover:text-white transition-colors"
                )} />
                <span className="font-medium text-sm">{item.label}</span>
              </Link>
            );
          })}
        </div>
        
        <div className="mt-8 px-4">
           <Link to="/dashboard/properties/new">
              <Button className="w-full bg-primary text-slate-900 font-bold hover:brightness-110 gap-2">
                 <PlusCircle size={18} /> Add Property
              </Button>
           </Link>
        </div>
      </nav>

      {/* Profile */}
      <div className="p-6 border-t border-slate-800">
         <div className="flex items-center gap-3 p-2 hover:bg-white/5 rounded-xl transition-colors group cursor-pointer">
            <Avatar className="h-10 w-10 border border-slate-700 bg-[#2C3E50] text-white">
               <AvatarFallback className="bg-[#2C3E50] text-white font-semibold">AM</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
               <p className="text-sm font-semibold truncate">Alex Marshall</p>
               <p className="text-xs text-slate-500 truncate">Property Manager</p>
            </div>
            <LogOut size={16} className="text-slate-600 group-hover:text-red-400 transition-colors" />
         </div>
      </div>
    </aside>
  );
}
