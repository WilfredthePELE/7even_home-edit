/**
 * Become a Host — onboarding wizard for users to apply as property owners
 */
import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate, Link } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import BackButton from '@/components/ui/BackButton';
import {
  Building2, CheckCircle, Loader2, ArrowRight, Home,
  ShieldCheck, Upload, Star, MessageSquare
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { api } from '@/services/api';
import { cn } from '@/lib/utils';

const STEPS = [
  { label: 'Welcome', icon: Star, desc: 'Learn about hosting' },
  { label: 'Your Info', icon: ShieldCheck, desc: 'Tell us about yourself' },
  { label: 'Submit', icon: Upload, desc: 'Apply to become a host' },
];

export default function BecomeHost() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [bio, setBio] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    setError('');
    try {
      await api.applyToBecomeHost(bio);
      setDone(true);
    } catch (err: any) {
      setError(err.message || 'Application failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <>
        <div className="lg:hidden"><Navbar /></div>
        <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-900 flex items-center justify-center p-4 pt-20 pb-10 sm:p-6 sm:pt-24 sm:pb-12 lg:pt-6 lg:pb-6">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-rose-900/10 rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl" />
        </div>
        <div className="relative max-w-lg w-full bg-white/95 backdrop-blur-xl rounded-3xl p-6 sm:p-10 shadow-2xl border border-white/20 text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-emerald-400 to-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-emerald-500/25">
            <CheckCircle size={40} className="text-white" />
          </div>
          <h1 className="text-2xl font-heading font-bold mb-2">Application Submitted!</h1>
          <p className="text-gray-500 mb-2">Your host application has been submitted for review.</p>
          <p className="text-sm text-gray-400 mb-8">Our admin team will review your application and you'll be notified once approved. This usually takes 1-2 business days.</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <Link to="/" className="flex-1">
              <Button variant="outline" className="w-full h-11 rounded-xl"><Home size={16} className="mr-2" /> Browse Properties</Button>
            </Link>
            <Link to="/host/login" className="flex-1">
              <Button className="w-full h-11 bg-gradient-to-r from-rose-700 to-rose-900 text-white rounded-xl">Check Status</Button>
            </Link>
          </div>
        </div>
      </div>
      </>
    );
  }

  return (
    <>
      <div className="lg:hidden"><Navbar /></div>
      <div className="min-h-screen relative overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-slate-900 flex items-center justify-center p-4 pt-20 pb-10 sm:p-6 sm:pt-24 sm:pb-12 lg:pt-6 lg:pb-6">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-rose-900/10 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-lg w-full bg-white/95 backdrop-blur-xl rounded-3xl p-6 sm:p-10 shadow-2xl border border-white/20">
        {/* Back */}
        <div className="mb-4">
          <BackButton label="Back" />
        </div>
        {/* Progress Indicator */}
        <div className="flex items-center justify-center gap-2 mb-6 sm:mb-8">
          {STEPS.map((s, i) => (
            <div key={s.label} className="flex items-center gap-2">
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center text-sm font-bold transition-all",
                i < step ? "bg-rose-900 text-white" :
                i === step ? "bg-rose-100 text-rose-900 border-2 border-rose-300" :
                "bg-gray-100 text-gray-400"
              )}>
                {i < step ? <CheckCircle size={18} /> : i + 1}
              </div>
              {i < STEPS.length - 1 && <div className={cn("w-8 h-0.5", i < step ? "bg-rose-700" : "bg-gray-200")} />}
            </div>
          ))}
        </div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
        {step === 0 && (
          <div className="space-y-6 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-rose-300 to-rose-900 rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-rose-900/25">
              <Building2 size={36} className="text-white" />
            </div>
            <h1 className="text-2xl font-heading font-bold">Become a Host</h1>
            <p className="text-gray-500">
              Share your property with travelers and earn income. As a 7even Homes host, you'll get access to powerful tools to manage your listings, bookings, and earnings.
            </p>
            <div className="space-y-3 text-left bg-gray-50 rounded-xl p-4">
              {[
                { icon: Building2, text: 'List your properties with beautiful photos' },
                { icon: ShieldCheck, text: 'Control bookings and manage availability' },
                { icon: MessageSquare, text: 'Communicate directly with guests' },
                { icon: Star, text: 'Track earnings with detailed analytics' },
              ].map((item, i) => (
                <div key={i} className="flex items-center gap-3 text-sm text-gray-700">
                  <item.icon size={18} className="text-rose-900" />
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
            <Button onClick={() => setStep(1)}
              className="w-full h-11 bg-gradient-to-r from-rose-700 to-rose-900 hover:from-rose-900 hover:to-rose-700 active:scale-[0.98] transition-all duration-150 text-white rounded-xl font-bold shadow-lg shadow-rose-900/20">
              Get Started <ArrowRight size={18} className="ml-2" />
            </Button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-rose-900 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-rose-900/25">
                <ShieldCheck size={30} className="text-white" />
              </div>
              <h1 className="text-2xl font-heading font-bold">Tell us about yourself</h1>
              <p className="text-gray-500 text-sm mt-1">This helps us verify you as a host</p>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-gray-500">About You (Bio)</label>
              <textarea value={bio} onChange={e => setBio(e.target.value)}
                rows={4} placeholder="Tell us about your hosting experience, your property, and why you'd like to become a host..."
                className="w-full px-4 py-3 rounded-xl border border-gray-200 text-base sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-900/20 resize-none" />
              <p className="text-xs text-gray-400">A detailed bio helps speed up the approval process.</p>
            </div>
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 text-sm">{error}</div>
            )}
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep(0)} className="h-11 rounded-xl active:scale-[0.98] transition-all duration-150">Back</Button>
              <Button onClick={() => setStep(2)}
                className="flex-1 h-11 bg-gradient-to-r from-rose-700 to-rose-900 hover:from-rose-900 hover:to-rose-700 active:scale-[0.98] transition-all duration-150 text-white rounded-xl font-bold shadow-lg shadow-rose-900/20">
                Continue <ArrowRight size={18} className="ml-2" />
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-rose-300 to-rose-900 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-rose-900/25">
                <Upload size={30} className="text-white" />
              </div>
              <h1 className="text-2xl font-heading font-bold">Ready to Submit?</h1>
              <p className="text-gray-500 text-sm mt-1">Review your application and submit for approval</p>
            </div>
            <div className="bg-gray-50 rounded-xl p-4 space-y-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Your Bio</p>
                <p className="text-sm text-gray-700 mt-1">{bio || '(No bio provided)'}</p>
              </div>
              <hr className="border-gray-200" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-500">Email</p>
                <p className="text-sm text-gray-700 mt-1">{api.getStoredUser()?.email || 'Not logged in'}</p>
              </div>
            </div>
            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-red-600 text-sm">{error}</div>
            )}
            <div className="flex gap-3">
              <Button variant="outline" onClick={() => setStep(1)} className="h-11 rounded-xl active:scale-[0.98] transition-all duration-150">Back</Button>
              <Button onClick={handleSubmit} disabled={submitting}
                className="flex-1 h-11 bg-gradient-to-r from-rose-700 to-rose-900 hover:from-rose-900 hover:to-rose-700 active:scale-[0.98] transition-all duration-150 text-white rounded-xl font-bold shadow-lg shadow-rose-900/20">
                {submitting ? <Loader2 className="animate-spin" size={18} /> : 'Submit Application'}
              </Button>
            </div>
          </div>
        )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
    </>
  );
}
