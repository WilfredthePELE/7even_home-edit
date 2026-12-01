import {lazy,Suspense} from 'react';
import RouteBoundary from '@/components/RouteBoundary';
/**
 * App.tsx — 7even Homes Router
 * Public routes + admin + host dashboard routes
 */
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate } from 'react-router-dom';

import Home from '@/pages/Home';
const Search=lazy(()=>import('@/pages/Search'));
const ListingDetail=lazy(()=>import('@/pages/ListingDetail'));
const MyBookings=lazy(()=>import('@/pages/MyBookings'));
const Checkout=lazy(()=>import('@/pages/Checkout'));
const Admin=lazy(()=>import('@/pages/Admin'));
import AdminLayout from '@/components/layout/AdminLayout';
const AdminLogin=lazy(()=>import('@/pages/admin/AdminLogin'));
const AdminDashboard=lazy(()=>import('@/pages/admin/AdminDashboard'));
const AdminProperties=lazy(()=>import('@/pages/admin/AdminProperties'));
const AdminPropertyForm=lazy(()=>import('@/pages/admin/AdminPropertyForm'));
const AdminBookings=lazy(()=>import('@/pages/admin/AdminBookings'));
const AdminUsers=lazy(()=>import('@/pages/admin/AdminUsers'));
const AdminAnalytics=lazy(()=>import('@/pages/admin/AdminAnalytics'));
const AdminLogs=lazy(()=>import('@/pages/admin/AdminLogs'));
const AdminSettings=lazy(()=>import('@/pages/admin/AdminSettings'));
const AdminLeads=lazy(()=>import('@/pages/admin/AdminLeads'));
const AdminReviews=lazy(()=>import('@/pages/admin/AdminReviews'));
const AdminReviewDetail=lazy(()=>import('@/pages/admin/AdminReviewDetail'));
import HostLayout from '@/components/layout/HostLayout';
const HostLogin=lazy(()=>import('@/pages/host/HostLogin'));
const HostDashboard=lazy(()=>import('@/pages/host/HostDashboard'));
const HostProperties=lazy(()=>import('@/pages/host/HostProperties'));
const HostPropertyForm=lazy(()=>import('@/pages/host/HostPropertyForm'));
const HostBookings=lazy(()=>import('@/pages/host/HostBookings'));
const HostCalendar=lazy(()=>import('@/pages/host/HostCalendar'));
const HostEarnings=lazy(()=>import('@/pages/host/HostEarnings'));
const HostMessages=lazy(()=>import('@/pages/host/HostMessages'));
const HostProfile=lazy(()=>import('@/pages/host/HostProfile'));
const HostSettings=lazy(()=>import('@/pages/host/HostSettings'));
const HostTour=lazy(()=>import('@/pages/host/HostTour'));
const BecomeHost=lazy(()=>import('@/pages/BecomeHost'));
const Login=lazy(()=>import('@/pages/Login'));
const Support=lazy(()=>import('@/pages/Support'));
const UserDashboard=lazy(()=>import('@/pages/UserDashboard'));
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { AnimatePresence } from 'motion/react';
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
  return (
    <>

      <RouteBoundary><Suspense fallback={<main role="status" className="min-h-screen grid place-items-center text-primary">Loading your page…</main>}><GoogleMapsWrapper>
        <Router>
          <ScrollToTop />
          <AnimatePresence mode="wait">
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Home />} />
              <Route path="/search" element={<Search />} />
              <Route path="/listing/:id" element={<ListingDetail />} />
              <Route path="/checkout/:id" element={<Checkout />} />
              <Route path="/bookings" element={<MyBookings />} />
              <Route path="/become-host" element={<BecomeHost />} />
              <Route path="/login" element={<Login />} />
              <Route path="/support" element={<Support />} />
              <Route path="/dashboard" element={<UserDashboard />} />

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
              <Route path="*" element={<main className="p-12 pt-32">Page not found. <a href="/">Return home</a></main>} />
            </Routes>
          </AnimatePresence>
          <MobileBottomNav />
        </Router>
      </GoogleMapsWrapper></Suspense></RouteBoundary>
    </>
  );
}
