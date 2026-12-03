/** @license Apache-2.0 */
import { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  LayoutDashboard, Building2, CalendarCheck, Users, Settings,
  LogOut, Menu, Bell, Search, PlusCircle,
  BarChart3, ClipboardList, Home, Star, Shield, ChevronDown, UserPlus
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { api, User } from '@/services/api';
import { motion, AnimatePresence } from 'motion/react';

const NAV_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard, href: '/admin/dashboard' },
  { label: 'Properties', icon: Building2, href: '/admin/properties' },
  { label: 'Bookings', icon: CalendarCheck, href: '/admin/bookings' },
  { label: 'Users', icon: Users, href: '/admin/users' },
  { label: 'Leads', icon: UserPlus, href: '/admin/leads' },
  { label: 'Analytics', icon: BarChart3, href: '/admin/analytics' },
  { label: 'Reviews', icon: Star, href: '/admin/reviews' },
  { label: 'Activity Log', icon: ClipboardList, href: '/admin/logs' },
  { label: 'Settings', icon: Settings, href: '/admin/settings' },
];

function AdminSidebar({ collapsed, onToggle, mobile }: { collapsed: boolean; onToggle: () => void; mobile?: boolean }) {
  const location = useLocation();
  const navigate = useNavigate();
  const handleLogout = () => { api.logout(); navigate('/admin/login'); };

  return (
    <aside className={cn(
      "h-full flex flex-col bg-[#0a0d14] border-r border-white/[0.06]",
      mobile ? "w-full" : collapsed ? "w-[72px]" : "w-[260px]"
    )}>
      {/* Brand */}
      <div className={cn("h-16 flex items-center border-b border-white/[0.06] shrink-0", collapsed && !mobile ? "justify-center px-0" : "px-5")}>
        {!mobile && (
          <button onClick={onToggle} className="p-1.5 rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-all mr-2">
            <Menu size={16} />
          </button>
        )}
        <Link to="/" className="flex items-center gap-2 group">
          <span className="text-sm font-black tracking-wider lowercase text-rose-300 group-hover:text-rose-200 transition-colors">7even</span>
          {(!collapsed || mobile) && <span className="text-xs font-bold tracking-[0.15em] text-white/70">ADMIN</span>}
        </Link>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-2.5 py-4 overflow-y-auto space-y-0.5">
        {NAV_ITEMS.map((item) => {
          const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/');
          return (
            <Link key={item.label} to={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 relative group",
                isActive
                  ? "bg-rose-900/35 text-rose-200"
                  : "text-slate-400 hover:text-white hover:bg-white/[0.04]"
              )}
            >
              {isActive && <motion.div layoutId="admin-nav-active" className="absolute left-0 w-1 h-5 bg-rose-400 rounded-r-full" />}
              <item.icon size={18} className={cn("shrink-0", isActive ? "text-rose-300" : "text-slate-400 group-hover:text-white transition-colors")} />
              {(!collapsed || mobile) && <span className="text-xs font-semibold tracking-wide">{item.label}</span>}
            </Link>
          );
        })}
        {(!collapsed || mobile) && (
          <div className="pt-4 px-1">
            <Link to="/admin/properties/new">
              <div className="flex items-center gap-2 w-full py-2.5 px-3 bg-[#7B1E32] hover:bg-[#9B2C44] text-white font-bold text-[11px] uppercase tracking-wider rounded-xl transition-all shadow-lg shadow-rose-950/30 cursor-pointer">
                <PlusCircle size={16} />
                <span>New Property</span>
              </div>
            </Link>
          </div>
        )}
      </nav>

      {/* Logout */}
      <div className={cn("p-3 border-t border-white/[0.06]", collapsed && !mobile && "flex justify-center")}>
        <button onClick={handleLogout} className={cn(
          "flex items-center gap-3 p-2 rounded-xl hover:bg-white/[0.04] transition-all w-full text-left group",
          collapsed && !mobile && "justify-center"
        )}>
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-700 to-rose-900 flex items-center justify-center shrink-0">
            <Shield size={14} className="text-white" />
          </div>
          {(!collapsed || mobile) && (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-white/80 truncate">Admin</p>
                <p className="text-[10px] text-slate-600 truncate">wilfred@7even.homes</p>
              </div>
              <LogOut size={14} className="text-slate-600 group-hover:text-red-400 transition-colors shrink-0" />
            </>
          )}
        </button>
      </div>
    </aside>
  );
}

function TopNav({ collapsed }: { collapsed: boolean }) {
  const [user, setUser] = useState<User | null>(null);
  useEffect(() => { setUser(api.getStoredUser()); }, []);

  return (
    <header className={cn(
      "hidden lg:flex h-16 bg-white/80 backdrop-blur-xl border-b border-gray-200/60 fixed top-0 right-0 z-40 items-center justify-between px-4 lg:px-6 transition-all duration-300",
      collapsed ? "lg:left-[72px]" : "lg:left-[260px]"
    )}>
      <div className="flex items-center gap-4">
        <Search size={16} className="text-gray-400" />
        <input type="text" placeholder="Search anything..."
          className="bg-transparent text-sm text-gray-600 placeholder-gray-400 outline-none w-48" />
        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md bg-gray-100 text-[10px] font-mono text-gray-400 border border-gray-200">⌘K</kbd>
      </div>
      <div className="flex items-center gap-3">
        <Link to="/" className="text-[11px] font-semibold text-gray-400 hover:text-rose-900 flex items-center gap-1.5 transition-colors px-3 py-1.5 rounded-lg hover:bg-rose-50">
          <Home size={14} /> View Site
        </Link>
        <button className="relative p-2 rounded-xl hover:bg-gray-100 transition-colors">
          <Bell size={17} className="text-gray-500" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white" />
        </button>
        <div className="flex items-center gap-2.5 pl-3 border-l border-gray-200">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-700 to-rose-900 flex items-center justify-center">
            <Shield size={13} className="text-white" />
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-bold text-gray-900">{user?.full_name || 'Admin'}</p>
            <p className="text-[10px] text-gray-500">{user?.email || 'admin@7even.homes'}</p>
          </div>
          <ChevronDown size={14} className="text-gray-400" />
        </div>
      </div>
    </header>
  );
}

export default function AdminLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7F8FA]">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block fixed top-0 left-0 bottom-0 z-50">
        <AdminSidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 lg:hidden"
              onClick={() => setMobileOpen(false)} />
            <motion.div initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              className="fixed top-0 left-0 bottom-0 w-[280px] z-50 lg:hidden">
              <AdminSidebar collapsed={false} onToggle={() => setMobileOpen(false)} mobile />
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Top Nav */}
      <TopNav collapsed={collapsed} />

      {/* Mobile Top Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-14 bg-[#0a0d14] flex items-center justify-between px-4 z-40">
        <Link to="/" className="flex items-center gap-2 min-h-[44px]">
          <span className="text-base font-black tracking-tight lowercase text-rose-300">7even</span>
          <span className="text-[10px] font-bold tracking-[0.15em] text-white/80">ADMIN</span>
        </Link>
        <button type="button" aria-label="Open admin menu" onClick={() => setMobileOpen(true)} className="text-white/90 min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl hover:bg-white/10">
          <Menu size={20} />
        </button>
      </div>

      {/* Main Content */}
      <main className={cn(
        "pt-16 lg:pt-20 pb-10 lg:pb-8 px-4 lg:px-8 transition-all duration-300 min-h-screen",
        collapsed ? "lg:ml-[72px]" : "lg:ml-[260px]"
      )}>
        <div className="max-w-7xl mx-auto">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
