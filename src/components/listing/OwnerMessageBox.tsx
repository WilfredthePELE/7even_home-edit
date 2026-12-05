import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Loader2, MessageSquare, Send, ShieldCheck } from 'lucide-react';
import { Property } from '@/lib/data';
import { getHostDisplayName } from '@/lib/listingExtras';
import { api } from '@/services/api';
import { subscribeMessengerSocket } from '@/services/messengerSocket';
import { cn } from '@/lib/utils';

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

function safeAvatarUrl(url?: string): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/') || trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '';
}

function formatMessageTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Strictly renders ONLY when the signed-in guest has an active paid stay
 * for this residence. Pre-payment visitors and unpaid bookings never see this box.
 */
export default function OwnerMessageBox({ property }: { property: Property }) {
  const repName = getHostDisplayName(property);
  const repAvatar = safeAvatarUrl(property.host?.avatar);

  const [loggedIn, setLoggedIn] = useState<boolean>(() => api.isLoggedIn());
  const [userId, setUserId] = useState<string | null>(() => api.getStoredUser()?.id ?? null);
  const [conversation, setConversation] = useState<any | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);

  const threadRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncAuth = () => {
      setLoggedIn(api.isLoggedIn());
      setUserId(api.getStoredUser()?.id ?? null);
    };
    window.addEventListener('7even-auth', syncAuth);
    return () => window.removeEventListener('7even-auth', syncAuth);
  }, []);

  useEffect(() => {
    setAvatarFailed(false);
  }, [property.id]);

  useEffect(() => {
    if (!loggedIn || !property?.id) {
      setConversation(null);
      setMessages([]);
      return;
    }

    let cancelled = false;

    const loadPaidConversation = async () => {
      try {
        const res = await api.getPropertyMessages(property.id);
        if (cancelled) return;
        if (res.isOwner || !res.conversation) {
          setConversation(null);
          setMessages([]);
          return;
        }
        setConversation(res.conversation);
        setMessages(Array.isArray(res.messages) ? res.messages : []);
        setError('');
      } catch {
        // 403 when unpaid / no active paid stay -> keep completely hidden
        if (!cancelled) {
          setConversation(null);
          setMessages([]);
        }
      }
    };

    loadPaidConversation();
    return () => {
      cancelled = true;
    };
  }, [loggedIn, property?.id]);

  useEffect(() => {
    if (!conversation?.id) return;
    return subscribeMessengerSocket((evt) => {
      if (evt.type === 'message:created' && evt.conversationId === conversation.id) {
        setMessages((prev) =>
          prev.some((m) => m.id === evt.message.id) ? prev : [...prev, evt.message]
        );
      } else if (evt.type === 'conversation:cleared' && evt.conversationId === conversation.id) {
        setConversation(null);
        setMessages([]);
      }
    });
  }, [conversation?.id]);

  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  if (!loggedIn || !conversation) {
    return null;
  }

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await api.sendPropertyMessage(property.id, text);
      if (res.message) {
        setMessages((prev) =>
          prev.some((m) => m.id === res.message.id) ? prev : [...prev, res.message]
        );
      }
      setDraft('');
    } catch (err: any) {
      setError(err?.message || 'Could not send message. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      id="owner-message-area"
      aria-labelledby="owner-message-heading"
      className="bg-white rounded-2xl border border-gray-200 p-5 sm:p-6 shadow-sm space-y-4 scroll-mt-24"
    >
      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-gray-100">
        <div className="flex items-center gap-3 min-w-0">
          {repAvatar && !avatarFailed ? (
            <img
              src={repAvatar}
              alt={repName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-10 h-10 rounded-full object-cover border border-gray-200 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#7B1E32] text-white flex items-center justify-center text-sm font-heading font-bold shrink-0">
              {repName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h3 id="owner-message-heading" className="font-heading text-base font-bold text-[#0A0A0A] truncate">
              {repName}
            </h3>
            <p className="text-xs text-[#7B1E32] font-semibold truncate">
              Apartment Representative · Paid Stay Active
            </p>
          </div>
        </div>
        <Link
          to={`/messages?bookingId=${encodeURIComponent(conversation.booking_id)}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#7B1E32] hover:underline shrink-0"
        >
          <span>Full chat</span>
          <ArrowUpRight size={14} />
        </Link>
      </div>

      <div
        ref={threadRef}
        className="bg-[#F8F7F4] border border-gray-200/80 rounded-xl p-3.5 min-h-[140px] max-h-[240px] overflow-y-auto overscroll-contain space-y-2.5"
      >
        {messages.length === 0 ? (
          <p className="text-xs text-gray-600 leading-relaxed py-2">
            Your payment is confirmed. Message your Apartment Representative here for check-in coordination and apartment assistance.
          </p>
        ) : (
          messages.map((msg) => {
            const fromGuest = userId ? msg.sender_id === userId : true;
            return (
              <div
                key={msg.id}
                className={cn('flex flex-col', fromGuest ? 'items-end' : 'items-start')}
              >
                <div
                  className={cn(
                    'max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm leading-relaxed break-words',
                    fromGuest
                      ? 'bg-[#7B1E32] text-white rounded-br-sm'
                      : 'bg-white border border-gray-200 text-[#0A0A0A] rounded-bl-sm'
                  )}
                >
                  <p>{msg.content}</p>
                </div>
                <span className="text-[11px] text-gray-500 mt-1 px-1 tabular-nums">
                  {fromGuest ? 'You' : repName} · {formatMessageTime(msg.created_at)}
                </span>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSend} className="space-y-2.5">
        <label htmlFor="owner-message-input" className="sr-only">
          Message Apartment Representative {repName}
        </label>
        <textarea
          id="owner-message-input"
          rows={2}
          maxLength={2000}
          value={draft}
          disabled={sending}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) setError('');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSend();
            }
          }}
          placeholder={`Message ${repName} (Apartment Representative)...`}
          className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-base sm:text-sm text-[#0A0A0A] placeholder:text-gray-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7B1E32]/25 focus:border-[#7B1E32] resize-none bg-white"
        />

        {error && (
          <p role="alert" className="text-xs font-medium text-red-700">
            {error}
          </p>
        )}

        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] text-gray-500 flex items-center gap-1.5 min-w-0">
            <ShieldCheck size={13} className="text-[#7B1E32] shrink-0" aria-hidden="true" />
            <span className="truncate">Clears automatically when stay ends</span>
          </p>

          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] disabled:opacity-45 text-white text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
          >
            {sending ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
            <span>{sending ? 'Sending...' : 'Send'}</span>
          </button>
        </div>
      </form>
    </section>
  );
}
