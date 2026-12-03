/**
 * Admin Login Page
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LayoutDashboard, LogIn, Loader2, AlertCircle } from 'lucide-react';
import { api } from '@/services/api';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@7even.homes');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await api.login(email, password);
      if (data.user.role !== 'admin') {
        setError('This account does not have admin privileges.');
        api.logout();
        return;
      }
      navigate('/admin/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="lg:hidden"><Navbar /></div>
      <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-900 flex items-center justify-center p-4 pt-20 pb-10 sm:p-6 sm:pt-24 sm:pb-12 lg:pt-6 lg:pb-6">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-rose-900/10 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-md w-full bg-white rounded-3xl p-6 sm:p-10 shadow-2xl border border-gray-100">
        <div className="w-16 h-16 bg-rose-100 rounded-2xl flex items-center justify-center mx-auto mb-6">
          <LayoutDashboard className="text-primary" size={32} />
        </div>
        <h1 className="text-2xl font-heading font-bold text-center mb-2">Admin Access</h1>
        <p className="text-gray-500 text-sm text-center mb-8">
          Sign in to manage 7even Homes properties and bookings
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-6 flex items-center gap-2 text-red-600 text-sm font-medium">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Email</label>
            <Input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="h-12 rounded-xl border-gray-200 focus:border-primary font-medium text-base sm:text-sm"
              required
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Password</label>
            <Input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className="h-12 rounded-xl border-gray-200 focus:border-primary font-medium text-base sm:text-sm"
              required
            />
          </div>
          <Button
            type="submit"
            disabled={loading}
            className="w-full h-12 bg-slate-950 hover:bg-slate-900 text-white font-bold rounded-xl transition-all"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : (
              <span className="flex items-center gap-2 justify-center"><LogIn size={18} /> Sign In</span>
            )}
          </Button>
        </form>

        <p className="text-center text-xs text-gray-400 mt-8">
          7even Homes Admin Panel &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
    </>
  );
}
