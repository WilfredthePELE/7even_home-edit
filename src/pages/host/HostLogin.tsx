/**
 * Host Login — access the host dashboard
 */
import { useState, FormEvent } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LayoutDashboard, LogIn, Loader2, AlertCircle, Home } from 'lucide-react';
import { api } from '@/services/api';

export default function HostLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const data = await api.login(email, password);
      if (data.user.role !== 'host' && data.user.role !== 'admin') {
        setError('This account does not have host privileges. Apply to become a host first.');
        api.logout();
        return;
      }
      navigate('/host/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const isHostRoot = typeof document !== 'undefined' && Boolean(document.getElementById('host-root'));

  return (
    <>
      <header className="lg:hidden fixed top-0 inset-x-0 z-50 h-14 bg-[#FDFDFC]/95 backdrop-blur-md border-b border-gray-200 px-4 flex items-center justify-between">
        {isHostRoot ? (
          <a href="/" className="font-heading text-xl font-extrabold tracking-tight text-[#7B1E32] inline-flex items-center min-h-[44px]">
            7even
          </a>
        ) : (
          <Link to="/" className="font-heading text-xl font-extrabold tracking-tight text-[#7B1E32] inline-flex items-center min-h-[44px]">
            7even
          </Link>
        )}
        <div className="flex items-center gap-2">
          {isHostRoot ? (
            <a href="/become-host" className="inline-flex items-center h-9 px-3.5 rounded-full border border-gray-200 bg-white text-xs font-semibold text-[#0A0A0A]">
              Become a Host
            </a>
          ) : (
            <Link to="/become-host" className="inline-flex items-center h-9 px-3.5 rounded-full border border-gray-200 bg-white text-xs font-semibold text-[#0A0A0A]">
              Become a Host
            </Link>
          )}
        </div>
      </header>
      <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-900 flex items-center justify-center p-4 pt-20 pb-10 sm:p-6 sm:pt-24 sm:pb-12 lg:pt-6 lg:pb-6">
      {/* Background decorative elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-rose-900/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-md w-full bg-white/95 backdrop-blur-xl rounded-3xl p-6 sm:p-10 shadow-2xl border border-white/20">
        <div className="w-16 h-16 bg-gradient-to-br from-rose-300 to-rose-900 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-rose-900/20">
          <LayoutDashboard className="text-white" size={32} />
        </div>
        <h1 className="text-2xl font-heading font-bold text-center mb-2">Host Dashboard</h1>
        <p className="text-gray-500 text-sm text-center mb-8">
          Manage your properties and bookings
        </p>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-6 flex items-center gap-2 text-red-600 text-sm font-medium">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Email</label>
            <Input type="email" value={email} onChange={e => setEmail(e.target.value)}
              className="h-12 rounded-xl border-gray-200 focus:border-rose-900 font-medium text-base sm:text-sm" required />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wider text-gray-500">Password</label>
            <Input type="password" value={password} onChange={e => setPassword(e.target.value)}
              placeholder="Enter password" className="h-12 rounded-xl border-gray-200 focus:border-rose-900 font-medium text-base sm:text-sm" required />
          </div>
          <Button type="submit" disabled={loading}
            className="w-full h-12 bg-gradient-to-r from-[#7B1E32] to-[#9B2C44] hover:from-[#9B2C44] hover:to-[#7B1E32] text-white rounded-xl font-bold text-base shadow-lg shadow-rose-900/20">
            {loading ? <Loader2 className="animate-spin" size={20} /> : <><LogIn size={18} className="mr-2" /> Sign In</>}
          </Button>
        </form>

        <div className="mt-6 text-center space-y-3">
          {typeof document !== 'undefined' && document.getElementById('host-root') ? (
            <>
              <a href="/become-host" className="text-sm text-rose-900 hover:text-rose-700 font-medium inline-flex items-center justify-center min-h-[44px] py-1.5 leading-snug">
                Don't have a host account? Apply to become a host
              </a>
              <div>
                <a href="/" className="text-sm text-gray-500 hover:text-gray-700 flex items-center justify-center gap-1.5 min-h-[44px]">
                  <Home size={14} /> Back to Marketplace
                </a>
              </div>
            </>
          ) : (
            <>
              <Link to="/become-host" className="text-sm text-rose-900 hover:text-rose-700 font-medium inline-flex items-center justify-center min-h-[44px] py-1.5 leading-snug">
                Don't have a host account? Apply to become a host
              </Link>
              <div>
                <Link to="/" className="text-sm text-gray-500 hover:text-gray-700 flex items-center justify-center gap-1.5 min-h-[44px]">
                  <Home size={14} /> Back to Marketplace
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
    </>
  );
}
