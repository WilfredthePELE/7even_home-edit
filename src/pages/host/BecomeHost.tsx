/**
 * Become a Host — onboarding wizard
 */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Home, DollarSign, Users, Star, Shield, CheckCircle,
  ArrowRight, ChevronRight, Loader2, Building2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { Button } from '@/components/ui/button';

const STEPS = [
  { label: 'Welcome', icon: Home },
  { label: 'Details', icon: Building2 },
  { label: 'Submit', icon: CheckCircle },
];

const BENEFITS = [
  { icon: DollarSign, title: 'Earn Income', description: 'Rent out your property and earn monthly income from tenants' },
  { icon: Users, title: 'Meet Guests', description: 'Host people from around the world and build community' },
  { icon: Star, title: 'Build Reputation', description: 'Gain reviews and become a trusted Superhost' },
  { icon: Shield, title: 'Full Protection', description: 'Every booking is protected with our guarantee' },
];

export default function BecomeHost() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [bio, setBio] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const user = api.getStoredUser();

  const handleSubmit = async () => {
    if (!api.isLoggedIn()) {
      navigate('/host/login');
      return;
    }
    setSubmitting(true);
    try {
      await api.applyToBecomeHost(bio);
      setDone(true);
    } catch (err) {
      console.error('Application failed:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const nextStep = () => setStep(s => Math.min(s + 1, STEPS.length - 1));
  const prevStep = () => setStep(s => Math.max(s - 1, 0));

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-orange-950">
      {/* Nav */}
      <nav className="flex items-center justify-between px-6 py-4">
        <Link to="/" className="text-xl font-heading font-bold text-white">7EVEN</Link>
        <Link to="/" className="text-sm text-slate-300 hover:text-white transition-colors">Back to Marketplace</Link>
      </nav>

      <div className="max-w-4xl mx-auto px-6 pt-16 pb-24">
        {!done ? (
          <>
            {/* Steps */}
            <div className="flex items-center justify-center gap-3 mb-12">
              {STEPS.map((s, i) => (
                <div key={s.label} className="flex items-center gap-3">
                  <div className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold transition-all",
                    i <= step ? "bg-orange-500 text-white" : "bg-white/10 text-slate-400"
                  )}>
                    <s.icon size={16} />
                    <span className="hidden sm:inline">{s.label}</span>
                  </div>
                  {i < STEPS.length - 1 && <ChevronRight size={16} className="text-slate-600" />}
                </div>
              ))}
            </div>

            {/* Step Content */}
            {step === 0 && (
              <div className="text-center">
                <div className="w-20 h-20 bg-gradient-to-br from-orange-400 to-orange-600 rounded-3xl flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-orange-500/25">
                  <Home size={40} className="text-white" />
                </div>
                <h1 className="text-4xl font-heading font-bold text-white mb-4">Become a Host</h1>
                <p className="text-lg text-slate-400 max-w-md mx-auto mb-12">
                  Turn your property into income. List your home on 7even Homes and start earning today.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl mx-auto mb-10">
                  {BENEFITS.map(b => (
                    <div key={b.title} className="bg-white/5 border border-white/10 rounded-2xl p-6 text-left backdrop-blur-sm">
                      <div className="w-10 h-10 bg-orange-500/10 rounded-xl flex items-center justify-center mb-3">
                        <b.icon size={20} className="text-orange-400" />
                      </div>
                      <h3 className="font-bold text-white text-sm mb-1">{b.title}</h3>
                      <p className="text-xs text-slate-400">{b.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="max-w-lg mx-auto">
                <h2 className="text-2xl font-heading font-bold text-white mb-2">Tell us about yourself</h2>
                <p className="text-slate-400 text-sm mb-6">This helps us verify you as a host</p>
                <div className="space-y-4">
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400">Why do you want to host?</label>
                    <textarea value={bio} onChange={e => setBio(e.target.value)}
                      placeholder="Share a bit about yourself and your hosting plans..."
                      rows={5}
                      className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white text-sm focus:ring-2 focus:ring-orange-500 focus:border-orange-500 mt-1 resize-none placeholder:text-slate-500" />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="text-center max-w-md mx-auto">
                <div className="w-16 h-16 bg-orange-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle size={32} className="text-orange-400" />
                </div>
                <h2 className="text-2xl font-heading font-bold text-white mb-2">Ready to submit?</h2>
                <p className="text-slate-400 text-sm mb-8">
                  Your application will be reviewed by our team. Once approved, you can start listing your properties.
                </p>
                <Button onClick={handleSubmit} disabled={submitting}
                  className="bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white rounded-xl px-8 py-3 text-lg font-bold shadow-lg shadow-orange-500/25">
                  {submitting ? <Loader2 className="animate-spin mr-2" size={20} /> : <CheckCircle size={20} className="mr-2" />}
                  Submit Application
                </Button>
                {!api.isLoggedIn() && (
                  <p className="text-sm text-amber-400 mt-4">
                    You'll need to sign in first. <Link to="/host/login" className="underline">Sign in</Link>
                  </p>
                )}
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-center gap-4 mt-12">
              {step > 0 && (
                <Button variant="outline" onClick={prevStep}
                  className="rounded-xl border-white/20 text-slate-300 hover:bg-white/5">
                  Back
                </Button>
              )}
              {step < STEPS.length - 1 && (
                <Button onClick={nextStep}
                  className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white">
                  Continue <ArrowRight size={16} className="ml-2" />
                </Button>
              )}
            </div>
          </>
        ) : (
          /* Success */
          <div className="text-center max-w-md mx-auto pt-16">
            <div className="w-24 h-24 bg-emerald-500 rounded-full flex items-center justify-center mx-auto mb-8 shadow-2xl shadow-emerald-500/25">
              <CheckCircle size={48} className="text-white" />
            </div>
            <h1 className="text-3xl font-heading font-bold text-white mb-4">Application Submitted!</h1>
            <p className="text-slate-400 mb-8">
              Thank you for applying to become a host. Our team will review your application and get back to you within 24-48 hours.
            </p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => navigate('/')}
                className="rounded-xl bg-white/10 text-white hover:bg-white/20 border border-white/10">
                Back to Marketplace
              </Button>
              <Button onClick={() => navigate('/host/login')}
                className="rounded-xl bg-orange-500 hover:bg-orange-600 text-white">
                Go to Host Login
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
