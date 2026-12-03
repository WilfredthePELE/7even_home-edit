import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2, MessageSquare, Send, Shield, Lock } from 'lucide-react';
import { Property } from '@/lib/data';
import { getHostDisplayName } from '@/lib/listingExtras';
import { api } from '@/services/api';
import { cn } from '@/lib/utils';

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

const QUICK_PROMPTS = [
  'Is this residence available for my dates?',
  'Can I schedule a tour or inspection?',
  'Are power and estate fees included?',
];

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

export default function OwnerMessageBox({ property }: { property: Property }) {
  const navigate = useNavigate();
  const location = useLocation();
  const hostName = getHostDisplayName(property);
  const hostAvatar = safeAvatarUrl(property.host?.avatar);
  const draftKey = `7even_owner_msg_draft_${property.id}`;

  const [loggedIn, setLoggedIn] = useState<boolean>(() => api.isLoggedIn());
  const [userId, setUserId] = useState<string | null>(() => api.getStoredUser()?.id ?? null);
  const [loading, setLoading] = useState<boolean>(() => api.isLoggedIn());
  const [isOwner, setIsOwner] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState<string>(() => {
    try {
      return sessionStorage.getItem(draftKey) || '';
    } catch {
      return '';
    }
  });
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
    try {
      setDraft(sessionStorage.getItem(draftKey) || '');
    } catch {
      setDraft('');
    }
  }, [property.id, draftKey]);

  useEffect(() => {
    if (!loggedIn || !property?.id) {
      setLoading(false);
      setMessages([]);
      setIsOwner(false);
      return;
    }

    let cancelled = false;
    let firstLoad = true;

    const loadConversation = async () => {
      if (firstLoad) setLoading(true);
      try {
        const res = await api.getPropertyMessages(property.id);
        if (cancelled) return;
        setMessages(Array.isArray(res.messages) ? res.messages : []);
        setIsOwner(Boolean(res.isOwner));
        setError('');
      } catch (err: any) {
        if (!cancelled && firstLoad) {
          setError(err?.message || 'Unable to load conversation with owner.');
        }
      } finally {
        if (!cancelled && firstLoad) {
          setLoading(false);
          firstLoad = false;
        }
      }
    };

    loadConversation();
    const timer = window.setInterval(loadConversation, 8000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [loggedIn, property.id]);

  useEffect(() => {
    const el = threadRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const handleDraftChange = (value: string) => {
    setDraft(value);
    if (error) setError('');
    try {
      if (value) sessionStorage.setItem(draftKey, value);
      else sessionStorage.removeItem(draftKey);
    } catch {
      /* ignore storage failure */
    }
  };

  useEffect(() => {
    if (location.hash === '#owner-message-area') {
      const t = window.setTimeout(() => {
        document.getElementById('owner-message-area')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        document.getElementById('owner-message-input')?.focus({ preventScroll: true });
      }, 250);
      return () => window.clearTimeout(t);
    }
  }, [location.hash]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text) return;

    if (!api.isLoggedIn()) {
      try {
        sessionStorage.setItem(draftKey, text);
      } catch {
        /* ignore */
      }
      const returnPath = `${location.pathname}${location.search}#owner-message-area`;
      navigate(`/login?returnTo=${encodeURIComponent(returnPath)}`);
      return;
    }

    if (sending || isOwner) return;
    setSending(true);
    setError('');
    try {
      const res = await api.sendPropertyMessage(property.id, text);
      if (res.message) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === res.message.id)) return prev;
          return [...prev, res.message];
        });
      }
      setDraft('');
      try {
        sessionStorage.removeItem(draftKey);
      } catch {
        /* ignore */
      }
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
      {/* Header */}
      <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-gray-100">
        <div className="flex items-center gap-3 min-w-0">
          {hostAvatar && !avatarFailed ? (
            <img
              src={hostAvatar}
              alt={hostName}
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="w-10 h-10 rounded-full object-cover border border-gray-200 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-full bg-[#7B1E32] text-white flex items-center justify-center text-sm font-heading font-bold shrink-0">
              {hostName.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <h3 id="owner-message-heading" className="font-heading text-base font-bold text-[#0A0A0A] truncate">
              Message {hostName}
            </h3>
            <p className="text-xs text-gray-500 truncate">
              Owner · Replies within 1 hr
            </p>
          </div>
        </div>
        <MessageSquare size={18} className="text-[#7B1E32] shrink-0" aria-hidden="true" />
      </div>

      {/* Conversation Thread */}
      <div
        ref={threadRef}
        className="bg-[#F8F7F4] border border-gray-200/80 rounded-xl p-3.5 min-h-[150px] max-h-[260px] overflow-y-auto overscroll-contain space-y-2.5"
      >
        {loading ? (
          <div className="h-[120px] flex flex-col items-center justify-center gap-2 text-xs text-gray-500">
            <Loader2 size={18} className="animate-spin text-[#7B1E32]" />
            <span>Loading conversation...</span>
          </div>
        ) : isOwner ? (
          <div className="py-4 text-center space-y-3">
            <p className="text-xs text-gray-700 leading-relaxed">
              You manage this residence. Open your host inbox to view and reply to guest messages.
            </p>
            <Link
              to="/host/messages"
              className="inline-flex items-center justify-center h-10 px-4 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-xs font-semibold transition-colors whitespace-nowrap"
            >
              Open Host Messages
            </Link>
          </div>
        ) : messages.length === 0 ? (
          <div className="space-y-3 py-1">
            <p className="text-xs text-gray-600 leading-relaxed">
              Ask {hostName} directly about {property.title}, check-in times, or inspection availability. Messages stay in your 7even account.
            </p>
            <div className="flex flex-col gap-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleDraftChange(prompt)}
                  className="text-left px-3 py-2 rounded-xl bg-white border border-gray-200 hover:border-[#7B1E32] hover:text-[#7B1E32] text-xs font-medium text-gray-700 transition-colors cursor-pointer"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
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
                  {fromGuest ? 'You' : hostName} · {formatMessageTime(msg.created_at)}
                </span>
              </div>
            );
          })
        )}
      </div>

      {/* Message Composer */}
      {!isOwner && (
        <form onSubmit={handleSend} className="space-y-2.5">
          <label htmlFor="owner-message-input" className="sr-only">
            Message to {hostName}
          </label>
          <textarea
            id="owner-message-input"
            rows={2}
            maxLength={2000}
            value={draft}
            disabled={sending}
            onChange={(e) => handleDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void handleSend();
              }
            }}
            placeholder={`Write a message to ${hostName}...`}
            className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-base sm:text-sm text-[#0A0A0A] placeholder:text-gray-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7B1E32]/25 focus:border-[#7B1E32] resize-none bg-white"
          />

          {error && (
            <p role="alert" className="text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] text-gray-500 flex items-center gap-1.5 min-w-0">
              {loggedIn ? (
                <>
                  <Shield size={13} className="text-[#7B1E32] shrink-0" aria-hidden="true" />
                  <span className="truncate">In-app protected chat</span>
                </>
              ) : (
                <>
                  <Lock size={13} className="text-[#7B1E32] shrink-0" aria-hidden="true" />
                  <span className="truncate">Sign in to message owner</span>
                </>
              )}
            </p>

            <button
              type="submit"
              disabled={sending || !draft.trim()}
              className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] disabled:opacity-45 text-white text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0"
            >
              {sending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Send size={14} />
              )}
              <span>{loggedIn ? (sending ? 'Sending...' : 'Send') : 'Sign in to send'}</span>
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
