/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Menu, User, ShieldCheck, MessageSquare } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useCallback, useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '@/lib/supabase';
import { api, type User as AppUser } from '@/services/api';
import { subscribeMessengerSocket } from '@/services/messengerSocket';
import Ask7Widget from '@/components/ai/Ask7Widget';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [user, setUser] = useState<AppUser | null>(api.getStoredUser());
  const [activeChatCount, setActiveChatCount] = useState(0);
  const [unreadChatCount, setUnreadChatCount] = useState(0);
  const location = useLocation();

  const logout = () => {
    api.logout();
    setUser(null);
    setActiveChatCount(0);
    setUnreadChatCount(0);
    void supabase.auth.signOut();
  };

  const refreshMessengerBadge = useCallback(async () => {
    if (!api.isLoggedIn()) {
      setActiveChatCount(0);
      setUnreadChatCount(0);
      return;
    }
    try {
      const { conversations } = await api.getMessengerConversations();
      const list = Array.isArray(conversations) ? conversations : [];
      setActiveChatCount(list.length);
      setUnreadChatCount(list.reduce((sum, c) => sum + Number(c.unread_count || 0), 0));
    } catch {
      setActiveChatCount(0);
      setUnreadChatCount(0);
    }
  }, []);

  const [avatarFailed, setAvatarFailed] = useState(false);

  const isAdmin = user?.role === 'admin';
  const dashboardHref = user?.id ? `/dashboard/${encodeURIComponent(user.id)}` : '/dashboard';

  const navLinks = [
    { label: 'Homes', href: '/' },
    { label: 'Shortlets', href: '/search?type=short-term' },
    { label: 'Support', href: '/support' },
  ];

  const isActive = (href: string) => {
    if (href === '/') return location.pathname === '/';
    const [path, query] = href.split('?');
    if (query) return location.pathname === path && location.search.includes(query);
    return location.pathname.startsWith(path);
  };

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatar_url]);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8);
    window.addEventListener('scroll', handleScroll);

    const sync = () => {
      setUser(api.getStoredUser());
      void refreshMessengerBadge();
    };
    const onMessengerEvent = () => {
      void refreshMessengerBadge();
    };

    window.addEventListener('7even-auth', sync);
    window.addEventListener('7even-messenger-event', onMessengerEvent);

    if (api.isLoggedIn()) {
      api.getMe().then(({ user: me }) => {
        if (me) {
          setUser(me);
          localStorage.setItem('7even_user', JSON.stringify(me));
        }
      }).catch(() => setUser(null));
      void refreshMessengerBadge();
    }

    const unsubscribeWs = api.isLoggedIn()
      ? subscribeMessengerSocket(() => {
          void refreshMessengerBadge();
        })
      : () => {};

    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('7even-auth', sync);
      window.removeEventListener('7even-messenger-event', onMessengerEvent);
      unsubscribeWs();
    };
  }, [refreshMessengerBadge, user?.id]);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileMenuOpen]);

  const hasDirectAvatar = Boolean(user?.avatar_url && !avatarFailed);
  const avatarInitial = (user?.full_name || user?.email || '7').charAt(0).toUpperCase();

  return (
    <>
      <header
        className={cn(
          "fixed top-0 inset-x-0 z-50 transition-all duration-200 bg-[#FDFDFC]/95 backdrop-blur-md border-b",
          isScrolled ? "border-gray-200 shadow-xs" : "border-gray-100"
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 sm:h-[72px] flex items-center justify-between gap-2 sm:gap-8">
          {/* Zone 1: Brand mark */}
          <Link
            to="/"
            className="font-heading text-xl font-extrabold tracking-tight text-[#7B1E32] hover:text-[#9B2C44] transition-colors whitespace-nowrap shrink-0 inline-flex items-center min-h-[44px] pr-1"
          >
            7even
          </Link>

          {/* Zone 2: Clean single-line navigation links */}
          <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-7">
            {navLinks.map((link) => {
              const active = isActive(link.href);
              return (
                <Link
                  key={link.label}
                  to={link.href}
                  className={cn(
                    "text-sm font-medium transition-colors whitespace-nowrap shrink-0 py-1 border-b-2",
                    active
                      ? "text-[#0A0A0A] border-[#7B1E32] font-semibold"
                      : "text-gray-600 border-transparent hover:text-[#0A0A0A]"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: Primary host & account actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {user && activeChatCount > 0 && (
              <Link
                to="/messages"
                aria-label="Stay Messenger"
                className="hidden sm:inline-flex items-center gap-2 h-10 px-3.5 rounded-full border border-[#F5D0D8] bg-[#FDF2F4] hover:bg-rose-100 text-xs font-semibold text-[#7B1E32] transition-colors whitespace-nowrap shrink-0"
              >
                <MessageSquare size={14} />
                <span>Messages</span>
                {unreadChatCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#7B1E32] text-white text-[10px] font-bold inline-flex items-center justify-center tabular-nums">
                    {unreadChatCount}
                  </span>
                )}
              </Link>
            )}

            <Link
              to="/become-host"
              className="hidden md:inline-flex items-center h-10 px-3.5 rounded-full text-xs font-semibold text-[#0A0A0A] hover:bg-[#F8F7F4] transition-colors whitespace-nowrap shrink-0"
            >
              List your home
            </Link>

            <Ask7Widget />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="flex items-center justify-center gap-2 w-10 h-10 p-0 lg:w-auto lg:h-11 lg:pl-3 lg:pr-1.5 rounded-full border border-gray-200 bg-white hover:shadow-sm active:scale-95 transition-all duration-150 cursor-pointer shrink-0 relative"
                >
                  <Menu size={15} className="hidden lg:block text-gray-700" />
                  <div className="w-7 h-7 rounded-full bg-[#2C3E50] text-white flex items-center justify-center text-xs font-semibold overflow-hidden">
                    {hasDirectAvatar ? (
                      <img
                        src={user!.avatar_url}
                        alt={user?.full_name || 'Profile photo'}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : user?.full_name || user?.email ? (
                      <span>{avatarInitial}</span>
                    ) : (
                      <User size={14} />
                    )}
                  </div>
                  {unreadChatCount > 0 && (
                    <span aria-hidden="true" className="sm:hidden absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#7B1E32] ring-2 ring-white" />
                  )}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 rounded-2xl p-2 mt-2 border-gray-200 shadow-xl bg-white">
                <div className="px-3 py-3 mb-1 border-b border-gray-100 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#2C3E50] text-white flex items-center justify-center text-xs font-semibold overflow-hidden shrink-0">
                    {hasDirectAvatar ? (
                      <img
                        src={user!.avatar_url}
                        alt={user?.full_name || 'Profile photo'}
                        referrerPolicy="no-referrer"
                        onError={() => setAvatarFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    ) : user?.full_name || user?.email ? (
                      <span>{avatarInitial}</span>
                    ) : (
                      <User size={15} />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#0A0A0A] truncate">
                      {user?.full_name || user?.email?.split('@')[0] || 'Welcome to 7even'}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5 truncate">
                      {user ? (isAdmin ? 'Administrator' : user.role === 'host' ? 'Host Account' : 'Guest Member') : 'Sign in to manage stays'}
                    </p>
                  </div>
                </div>
                <div className="space-y-0.5">
                  {isAdmin && (
                    <DropdownMenuItem asChild className="rounded-xl py-2.5 px-3 cursor-pointer bg-rose-50/70 hover:bg-rose-50 outline-none">
                      <Link to="/admin" className="w-full text-xs font-semibold text-[#7B1E32] flex items-center gap-2">
                        <ShieldCheck size={14} />
                        Admin Control
                      </Link>
                    </DropdownMenuItem>
                  )}
                  {user && (
                    <DropdownMenuItem asChild className="rounded-xl py-2.5 px-3 cursor-pointer hover:bg-[#F8F7F4] outline-none">
                      <Link to={dashboardHref} className="w-full text-xs font-semibold text-[#0A0A0A]">My Dashboard & Credentials</Link>
                    </DropdownMenuItem>
                  )}
                  {user && activeChatCount > 0 && (
                    <DropdownMenuItem asChild className="rounded-xl py-2.5 px-3 cursor-pointer bg-[#FDF2F4] hover:bg-rose-100/70 outline-none">
                      <Link to="/messages" className="w-full text-xs font-semibold text-[#7B1E32] flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <MessageSquare size={14} />
                          Stay Messenger
                        </span>
                        {unreadChatCount > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-[#7B1E32] text-white text-[10px] font-bold tabular-nums">
                            {unreadChatCount}
                          </span>
                        )}
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild className="rounded-xl py-2.5 px-3 cursor-pointer hover:bg-[#F8F7F4] outline-none">
                    <Link to="/bookings" className="w-full text-xs font-medium text-gray-800">My Bookings</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="rounded-xl py-2.5 px-3 cursor-pointer hover:bg-[#F8F7F4] outline-none">
                    <Link to="/search" className="w-full text-xs font-medium text-gray-800">Browse Listings</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="rounded-xl py-2.5 px-3 cursor-pointer hover:bg-[#F8F7F4] outline-none">
                    <Link to="/become-host" className="w-full text-xs font-medium text-gray-800">Become a Host</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="rounded-xl py-2.5 px-3 cursor-pointer hover:bg-[#F8F7F4] outline-none">
                    <Link to="/onboarding" className="w-full text-xs font-medium text-gray-800">Member Onboarding</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild className="rounded-xl py-2.5 px-3 cursor-pointer hover:bg-[#F8F7F4] outline-none">
                    <Link to="/support" className="w-full text-xs font-medium text-gray-800">Support Center</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {user ? (
                    <DropdownMenuItem
                      onClick={logout}
                      className="rounded-xl py-2.5 px-3 cursor-pointer text-red-700 text-xs font-semibold outline-none hover:bg-red-50"
                    >
                      Sign Out
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem asChild className="rounded-xl py-2.5 px-3 cursor-pointer hover:bg-rose-50 outline-none">
                      <Link to="/login" className="w-full text-xs font-semibold text-[#7B1E32]">Sign In / Sign Up</Link>
                    </DropdownMenuItem>
                  )}
                </div>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              aria-label="Open navigation"
              aria-expanded={isMobileMenuOpen}
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden w-10 h-10 rounded-full border border-gray-200 bg-white text-gray-700 hover:bg-[#F8F7F4] active:scale-95 transition-all duration-150 inline-flex items-center justify-center cursor-pointer"
            >
              <Menu size={18} />
            </button>
          </div>
        </div>
      </header>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 lg:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />

            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: 'spring', damping: 34, stiffness: 360, mass: 0.8 }}
              className="fixed top-0 right-0 bottom-0 w-[290px] max-w-[86vw] bg-[#FDFDFC] border-l border-gray-200 z-[60] shadow-2xl flex flex-col justify-between p-6 pb-[calc(2rem+env(safe-area-inset-bottom))] lg:hidden text-[#0A0A0A] overflow-y-auto overscroll-contain"
            >
              <div>
                <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-200">
                  <span className="font-heading text-lg font-extrabold text-[#7B1E32]">7even</span>
                  <button
                    type="button"
                    aria-label="Close navigation"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="w-11 h-11 rounded-full border border-gray-200 hover:bg-gray-100 active:scale-95 transition-all duration-150 flex items-center justify-center text-gray-700 cursor-pointer"
                  >
                    &times;
                  </button>
                </div>

                <div className="flex flex-col gap-1">
                  {navLinks.map((link) => (
                    <Link
                      key={link.label}
                      to={link.href}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="text-sm font-medium min-h-[44px] py-2.5 px-3 rounded-xl hover:bg-[#F8F7F4] active:scale-[0.98] transition-all duration-150 flex items-center justify-between text-gray-800"
                    >
                      <span>{link.label}</span>
                      <span className="text-gray-400">→</span>
                    </Link>
                  ))}
                  {user && (
                    <Link
                      to={dashboardHref}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="text-sm font-semibold min-h-[44px] py-2.5 px-3 rounded-xl hover:bg-[#F8F7F4] active:scale-[0.98] transition-all duration-150 flex items-center justify-between text-gray-900"
                    >
                      <span>My Dashboard</span>
                      <span className="text-gray-400">→</span>
                    </Link>
                  )}
                  {user && activeChatCount > 0 && (
                    <Link
                      to="/messages"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="text-sm font-semibold min-h-[44px] py-2.5 px-3 rounded-xl bg-[#FDF2F4] text-[#7B1E32] active:scale-[0.98] transition-all duration-150 flex items-center justify-between"
                    >
                      <span className="flex items-center gap-2">
                        <MessageSquare size={15} />
                        Stay Messenger
                      </span>
                      {unreadChatCount > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#7B1E32] text-white text-xs font-bold tabular-nums">
                          {unreadChatCount}
                        </span>
                      ) : (
                        <span>→</span>
                      )}
                    </Link>
                  )}
                  <Link
                    to="/search"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-sm font-medium min-h-[44px] py-2.5 px-3 rounded-xl hover:bg-[#F8F7F4] active:scale-[0.98] transition-all duration-150 flex items-center justify-between text-gray-800"
                  >
                    <span>All Listings</span>
                    <span className="text-gray-400">→</span>
                  </Link>
                  <Link
                    to="/bookings"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-sm font-medium min-h-[44px] py-2.5 px-3 rounded-xl hover:bg-[#F8F7F4] active:scale-[0.98] transition-all duration-150 flex items-center justify-between text-gray-800"
                  >
                    <span>My Bookings</span>
                    <span className="text-gray-400">→</span>
                  </Link>
                  <Link
                    to="/onboarding"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-sm font-medium min-h-[44px] py-2.5 px-3 rounded-xl hover:bg-[#F8F7F4] active:scale-[0.98] transition-all duration-150 flex items-center justify-between text-gray-800"
                  >
                    <span>Member Onboarding</span>
                    <span className="text-gray-400">→</span>
                  </Link>
                  <Link
                    to="/become-host"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="text-sm font-semibold min-h-[44px] py-2.5 px-3 rounded-xl hover:bg-rose-50 active:scale-[0.98] transition-all duration-150 flex items-center justify-between text-[#7B1E32]"
                  >
                    <span>List your home</span>
                    <span>→</span>
                  </Link>

                  {isAdmin && (
                    <Link
                      to="/admin"
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="mt-2 text-sm font-semibold text-[#7B1E32] py-2.5 px-3 rounded-xl bg-rose-50 flex items-center gap-2"
                    >
                      <ShieldCheck size={14} />
                      <span>Admin Panel</span>
                    </Link>
                  )}
                </div>
              </div>

              <div className="border-t border-gray-200 pt-5 mt-8 space-y-3">
                {user ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#2C3E50] text-white flex items-center justify-center text-xs font-semibold overflow-hidden shrink-0">
                        {hasDirectAvatar ? (
                          <img
                            src={user.avatar_url}
                            alt={user.full_name || 'Profile photo'}
                            referrerPolicy="no-referrer"
                            onError={() => setAvatarFailed(true)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span>{avatarInitial}</span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">{user.full_name || user.email?.split('@')[0]}</p>
                        <p className="text-xs text-gray-500 truncate">{user.email}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setIsMobileMenuOpen(false);
                      }}
                      className="w-full py-2.5 border border-red-200 text-red-700 hover:bg-red-50 rounded-xl font-semibold text-xs transition-colors"
                    >
                      Sign Out
                    </button>
                  </div>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="block w-full py-3 bg-[#7B1E32] hover:bg-[#9B2C44] text-white rounded-xl font-semibold text-xs text-center transition-colors"
                  >
                    Sign In to Account
                  </Link>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
