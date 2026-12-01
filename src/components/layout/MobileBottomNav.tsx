import { Home, Search, CalendarDays, HeadphonesIcon, User } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
  { label: 'Home', icon: Home, href: '/' },
  { label: 'Search', icon: Search, href: '/search' },
  { label: 'Bookings', icon: CalendarDays, href: '/bookings' },
  { label: 'Support', icon: HeadphonesIcon, href: '/support' },
  { label: 'Account', icon: User, href: '/dashboard' },
];

export default function MobileBottomNav() {
  const location = useLocation();

  const isActive = (href: string) => {
    if (href === '/') return location.pathname === '/';
    return location.pathname.startsWith(href);
  };

  const hideOn = ['/checkout', '/admin', '/host', '/listing'];
  if (hideOn.some(path => location.pathname.startsWith(path))) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 lg:hidden safe-area-bottom">
      <div className="flex items-center justify-around h-16 px-2">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.label}
              to={item.href} aria-current={active?'page':undefined}
              className={cn(
                "flex flex-col items-center justify-center gap-1 flex-1 py-2 transition-colors",
                active ? "text-orange-700" : "text-gray-600"
              )}
            >
              <item.icon size={22} strokeWidth={active ? 2.5 : 1.8} />
              <span className={cn(
                "text-[10px] tracking-wide",
                active ? "font-bold" : "font-medium"
              )}>
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
