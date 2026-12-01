import {lazy,Suspense} from 'react';
import RouteBoundary from '@/components/RouteBoundary';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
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
import './index.css';

// Standalone HOST application shell — completely separate from the marketplace.
// Routes are defined WITH the /host prefix (no basename) so every existing
// navigate('/host/...') and to="/host/..." link across the codebase works as-is.

function HostGuard({ children }: { children: React.ReactNode }) {
  const token = typeof localStorage !== 'undefined' ? localStorage.getItem('7even_token') : null;
  const role=(()=>{try{return JSON.parse(localStorage.getItem('7even_user')||'null')?.role;}catch{return null;}})();
  if (!token || !['host','admin'].includes(role)) return <Navigate to="/host/login" replace />;
  return <>{children}</>;
}

createRoot(document.getElementById('host-root')!).render(
  <StrictMode>
    <BrowserRouter>
      <RouteBoundary><Suspense fallback={<main role="status" className="p-10 text-primary">Loading your workspace…</main>}><Routes>
        <Route path="/" element={<Navigate to="/host/dashboard" replace />} />
        <Route path="/host/login" element={<HostLogin />} />
        <Route
          path="/host"
          element={
            <HostGuard>
              <HostLayout />
            </HostGuard>
          }
        >
          <Route index element={<Navigate to="/host/dashboard" replace />} />
          <Route path="dashboard" element={<HostDashboard />} />
          <Route path="properties" element={<HostProperties />} />
          <Route path="properties/new" element={<HostPropertyForm />} />
          <Route path="properties/:id/tour" element={<HostTour />} />
          <Route path="properties/:id/edit" element={<HostPropertyForm />} />
          <Route path="bookings" element={<HostBookings />} />
          <Route path="calendar" element={<HostCalendar />} />
          <Route path="earnings" element={<HostEarnings />} />
          <Route path="messages" element={<HostMessages />} />
          <Route path="profile" element={<HostProfile />} />
          <Route path="settings" element={<HostSettings />} />
        </Route>
        <Route path="*" element={<Navigate to="/host/dashboard" replace />} />
      </Routes></Suspense></RouteBoundary>
    </BrowserRouter>
  </StrictMode>,
);
