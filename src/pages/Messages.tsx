import { Link, useSearchParams } from 'react-router-dom';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import StayMessenger from '@/components/messenger/StayMessenger';
import { api } from '@/services/api';
import { ArrowLeft, Lock } from 'lucide-react';

export default function Messages() {
  const [params] = useSearchParams();
  const bookingId = params.get('bookingId');
  const conversationId = params.get('conversation');
  const loggedIn = api.isLoggedIn();

  return (
    <div className="min-h-screen bg-[#FDFDFC] flex flex-col">
      <Navbar />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-20 sm:pt-28 pb-12 sm:pb-16">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <Link
              to="/bookings"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-[#7B1E32] mb-2"
            >
              <ArrowLeft size={14} />
              <span>Back to My Stays</span>
            </Link>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-[#0A0A0A]">
              Stay Messenger
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-1">
              Direct in-app chat with your Apartment Representative for active paid stays.
            </p>
          </div>
        </div>

        {!loggedIn ? (
          <div className="bg-white rounded-3xl border border-gray-200 p-8 sm:p-12 text-center shadow-xs space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FDF2F4] border border-[#F5D0D8] flex items-center justify-center mx-auto text-[#7B1E32]">
              <Lock size={22} />
            </div>
            <h2 className="font-heading text-lg font-bold text-[#0A0A0A]">
              Sign in to access Stay Messenger
            </h2>
            <p className="text-sm text-gray-600 max-w-md mx-auto">
              Apartment Representative messaging unlocks after you sign in and complete payment for a stay.
            </p>
            <Link
              to={`/login?returnTo=${encodeURIComponent('/messages' + (bookingId ? `?bookingId=${bookingId}` : ''))}`}
              className="inline-flex items-center justify-center h-11 px-5 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-xs font-semibold transition-colors"
            >
              Sign in to continue
            </Link>
          </div>
        ) : (
          <StayMessenger
            mode="guest"
            initialBookingId={bookingId}
            initialConversationId={conversationId}
          />
        )}
      </main>
      <Footer />
    </div>
  );
}
