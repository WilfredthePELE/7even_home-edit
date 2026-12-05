import { useSearchParams } from 'react-router-dom';
import StayMessenger from '@/components/messenger/StayMessenger';

export default function HostMessages() {
  const [params] = useSearchParams();
  const bookingId = params.get('bookingId');
  const conversationId = params.get('conversation');

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-bold text-[#0A0A0A]">
          Apartment Representative Inbox
        </h1>
        <p className="text-xs sm:text-sm text-gray-600 mt-1">
          Live chat for confirmed paid stays. Closing a stay permanently clears its chat history.
        </p>
      </div>

      <StayMessenger
        mode="representative"
        initialBookingId={bookingId}
        initialConversationId={conversationId}
      />
    </div>
  );
}
