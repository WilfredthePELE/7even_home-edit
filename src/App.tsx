import { lazy, Suspense, type ComponentType } from 'react';
import RouteBoundary from '@/components/RouteBoundary';
/**
 * App.tsx — 7even Homes Router
 * Public routes + admin + host dashboard routes
 */
import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';
import SevenSplash from '@/components/SevenSplash';

function lazyWithRetry<T extends ComponentType<any>>(
  loader: () => Promise<{ default: T }>
) {
  return lazy(async () => {
    let lastError: unknown;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await loader();
      } catch (err) {
        lastError = err;
        await new Promise((r) => setTimeout(r, 250 * (attempt + 1)));
      }
    }
    throw lastError;
  });
}

import Home from '@/pages/Home';
import Search from '@/pages/Search';
import MyBookings from '@/pages/MyBookings';
import Checkout from '@/pages/Checkout';
import BecomeHost from '@/pages/BecomeHost';
import Login from '@/pages/Login';
import Support from '@/pages/Support';
import UserDashboard from '@/pages/UserDashboard';
import Onboarding from '@/pages/Onboarding';

const ListingDetail = lazyWithRetry(() => import('@/pages/ListingDetail'));
const Messages = lazyWithRetry(() => import('@/pages/Messages'));
import AdminLayout from '@/components/layout/AdminLayout';
const AdminLogin = lazyWithRetry(() => import('@/pages/admin/AdminLogin'));
const AdminDashboard = lazyWithRetry(() => import('@/pages/admin/AdminDashboard'));
const AdminProperties = lazyWithRetry(() => import('@/pages/admin/AdminProperties'));
const AdminPropertyForm = lazyWithRetry(() => import('@/pages/admin/AdminPropertyForm'));
const AdminBookings = lazyWithRetry(() => import('@/pages/admin/AdminBookings'));
const AdminUsers = lazyWithRetry(() => import('@/pages/admin/AdminUsers'));
const AdminAnalytics = lazyWithRetry(() => import('@/pages/admin/AdminAnalytics'));
const AdminLogs = lazyWithRetry(() => import('@/pages/admin/AdminLogs'));
const AdminSettings = lazyWithRetry(() => import('@/pages/admin/AdminSettings'));
const AdminLeads = lazyWithRetry(() => import('@/pages/admin/AdminLeads'));
const AdminReviews = lazyWithRetry(() => import('@/pages/admin/AdminReviews'));
const AdminReviewDetail = lazyWithRetry(() => import('@/pages/admin/AdminReviewDetail'));
import HostLayout from '@/components/layout/HostLayout';
const HostLogin = lazyWithRetry(() => import('@/pages/host/HostLogin'));
const HostDashboard = lazyWithRetry(() => import('@/pages/host/HostDashboard'));
const HostProperties = lazyWithRetry(() => import('@/pages/host/HostProperties'));
const HostPropertyForm = lazyWithRetry(() => import('@/pages/host/HostPropertyForm'));
const HostBookings = lazyWithRetry(() => import('@/pages/host/HostBookings'));
const HostCalendar = lazyWithRetry(() => import('@/pages/host/HostCalendar'));
const HostEarnings = lazyWithRetry(() => import('@/pages/host/HostEarnings'));
const HostMessages = lazyWithRetry(() => import('@/pages/host/HostMessages'));
const HostProfile = lazyWithRetry(() => import('@/pages/host/HostProfile'));
const HostSettings = lazyWithRetry(() => import('@/pages/host/HostSettings'));
const HostTour = lazyWithRetry(() => import('@/pages/host/HostTour'));
import Navbar from '@/components/layout/Navbar';
import { MotionConfig } from 'motion/react';
import GoogleMapsWrapper from '@/components/GoogleMapsWrapper';
import { api } from '@/services/api';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

/** Protect admin routes — redirect to /admin/login if not admin */
function AdminGuard({ children }: { children: React.ReactNode }) {
  const user = api.getStoredUser();
  if (!api.isLoggedIn() || !user || user.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }
  return <>{children}</>;
}

/** Protect host routes — redirect to /host/login if not host or admin */
function HostGuard({ children }: { children: React.ReactNode }) {
  const user = api.getStoredUser();
  if (!api.isLoggedIn() || !user || (user.role !== 'host' && user.role !== 'admin')) {
    return <Navigate to="/host/login" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  const [showSplash, setShowSplash] = useState(
    () => typeof window !== 'undefined' && window.location.pathname === '/'
  );

  return (
    <>
      {showSplash && <SevenSplash onFinish={() => setShowSplash(false)} />}
      <RouteBoundary><Suspense fallback={<main role="status" className="min-h-screen grid place-items-center text-primary">Loading your page…</main>}><MotionConfig reducedMotion="user"><GoogleMapsWrapper>
        <Router>
          <ScrollToTop />
          <Routes>
              {/* Public routes */}
              <Route path="/" element={<Home />} />
              <Route path="/search" element={<Search />} />
              <Route path="/listing/:id" element={<ListingDetail />} />
              <Route path="/checkout/:id" element={<Checkout />} />
              <Route path="/bookings" element={<MyBookings />} />
              <Route path="/messages" element={<Messages />} />
              <Route path="/become-host" element={<BecomeHost />} />
              <Route path="/login" element={<Login />} />
              <Route path="/support" element={<Support />} />
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/onboarding/:step" element={<Onboarding />} />
              <Route path="/dashboard" element={<UserDashboard />} />
              <Route path="/dashboard/:userId" element={<UserDashboard />} />

              {/* Legacy admin page */}
              <Route path="/admin-old" element={<Navigate to="/admin" replace />} />

              {/* Admin Login (no guard) */}
              <Route path="/admin/login" element={<AdminLogin />} />

              {/* Admin Dashboard (guarded, shared layout) */}
              <Route path="/admin" element={<AdminGuard><AdminLayout /></AdminGuard>}>
                <Route index element={<Navigate to="/admin/dashboard" replace />} />
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="properties" element={<AdminProperties />} />
                <Route path="properties/new" element={<AdminPropertyForm />} />
                <Route path="properties/:id/edit" element={<AdminPropertyForm />} />
                <Route path="bookings" element={<AdminBookings />} />
                <Route path="users" element={<AdminUsers />} />
                <Route path="analytics" element={<AdminAnalytics />} />
                <Route path="logs" element={<AdminLogs />} />
                <Route path="reviews" element={<AdminReviews />} />
                <Route path="reviews/:propertyId" element={<AdminReviewDetail />} />
                <Route path="leads" element={<AdminLeads />} />
                <Route path="settings" element={<AdminSettings />} />
              </Route>

              {/* Host Login (no guard) */}
              <Route path="/host/login" element={<HostLogin />} />

              {/* Host Dashboard (guarded, shared layout) */}
              <Route path="/host" element={<HostGuard><HostLayout /></HostGuard>}>
                <Route index element={<Navigate to="/host/dashboard" replace />} />
                <Route path="dashboard" element={<HostDashboard />} />
                <Route path="properties" element={<HostProperties />} />
                <Route path="properties/new" element={<HostPropertyForm />} />
                <Route path="properties/:id/edit" element={<HostPropertyForm />} />
                <Route path="bookings" element={<HostBookings />} />
                <Route path="calendar" element={<HostCalendar />} />
                <Route path="earnings" element={<HostEarnings />} />
                <Route path="messages" element={<HostMessages />} />
                <Route path="profile" element={<HostProfile />} />
                <Route path="settings" element={<HostSettings />} />
                <Route path="properties/:id/tour" element={<HostTour />} />
              </Route>
              <Route path="*" element={<><Navbar /><main className="p-6 sm:p-12 pt-24 sm:pt-32 pb-12 text-center">Page not found. <a href="/" className="text-[#7B1E32] font-semibold underline">Return home</a></main></>} />
          </Routes>
        </Router>
      </GoogleMapsWrapper></MotionConfig></Suspense></RouteBoundary>
    </>
  );
}
