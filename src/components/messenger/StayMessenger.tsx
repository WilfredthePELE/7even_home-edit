import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCheck,
  Loader2,
  Lock,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { api, type MessengerConversation, type MessengerMessage } from '@/services/api';
import { subscribeMessengerSocket } from '@/services/messengerSocket';
import { cn } from '@/lib/utils';

interface StayMessengerProps {
  mode: 'guest' | 'representative';
  initialBookingId?: string | null;
  initialConversationId?: string | null;
}

const GUEST_QUICK_PROMPTS = [
  'Confirming my arrival time and check-in instructions.',
  'Please share the gate access code and representative contact details.',
  'Everything is settled—checking out as scheduled.',
];

const REP_QUICK_PROMPTS = [
  'Welcome to 7even Homes! Let me know your arrival time so we prepare check-in.',
  'Your suite access code and Wi-Fi credentials are ready for your arrival.',
  'Let us know if you need anything during your stay.',
];

function safeImageUrl(url?: string): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/') || trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  return '';
}

function formatTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function formatDayHeading(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const today = new Date();
  const yest = new Date();
  yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yest.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export default function StayMessenger({
  mode,
  initialBookingId,
  initialConversationId,
}: StayMessengerProps) {
  const user = api.getStoredUser();
  const [conversations, setConversations] = useState<MessengerConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId || null);
  const [messages, setMessages] = useState<MessengerMessage[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [sending, setSending] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'thread'>('list');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const feedRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef<string | null>(selectedId);
  selectedIdRef.current = selectedId;

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === selectedId) || null,
    [conversations, selectedId]
  );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => {
      const hay = [
        c.counterpartName,
        c.property?.title,
        c.property?.neighborhood,
        c.subject,
        c.last_message,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [conversations, searchQuery]);

  const scrollToBottom = useCallback(() => {
    window.requestAnimationFrame(() => {
      const el = feedRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }, []);

  const openThread = useCallback(
    async (convId: string, showSpinner = true) => {
      setSelectedId(convId);
      setMobileView('thread');
      setError('');
      if (showSpinner) setLoadingThread(true);
      try {
        const res = await api.getMessengerThread(convId);
        setMessages(Array.isArray(res.messages) ? res.messages : []);
        if (res.conversation) {
          setConversations((prev) =>
            prev.map((c) => (c.id === convId ? { ...res.conversation, unread_count: 0 } : c))
          );
        } else {
          setConversations((prev) => prev.map((c) => (c.id === convId ? { ...c, unread_count: 0 } : c)));
        }
        window.dispatchEvent(new CustomEvent('7even-messenger-event', { detail: { type: 'messages:read', conversationId: convId } }));
        scrollToBottom();
      } catch (err: any) {
        const msg = err?.message || 'Unable to load conversation.';
        if (msg.toLowerCase().includes('cleared') || msg.toLowerCase().includes('ended')) {
          setConversations((prev) => prev.filter((c) => c.id !== convId));
          setSelectedId(null);
          setMessages([]);
          setMobileView('list');
          setNotice(msg);
        } else {
          setError(msg);
        }
      } finally {
        if (showSpinner) setLoadingThread(false);
      }
    },
    [scrollToBottom]
  );

  // Initial load of active paid stay conversations (+ optional deep-link via bookingId)
  useEffect(() => {
    let active = true;
    async function init() {
      setLoadingList(true);
      setError('');
      try {
        let unlockedConv: MessengerConversation | null = null;
        let unlockedMessages: MessengerMessage[] = [];

        if (initialBookingId) {
          try {
            const opened = await api.openBookingMessenger(initialBookingId);
            unlockedConv = opened.conversation;
            unlockedMessages = opened.messages || [];
          } catch (err: any) {
            if (active) setError(err?.message || 'This booking does not have an active messenger thread.');
          }
        }

        const listRes = await api.getMessengerConversations();
        if (!active) return;
        let list = Array.isArray(listRes.conversations) ? listRes.conversations : [];
        if (unlockedConv && !list.some((c) => c.id === unlockedConv!.id)) {
          list = [unlockedConv, ...list];
        }
        setConversations(list);

        const targetId =
          unlockedConv?.id ||
          (initialConversationId && list.some((c) => c.id === initialConversationId) ? initialConversationId : null) ||
          (typeof window !== 'undefined' && window.innerWidth >= 768 ? list[0]?.id || null : null);

        if (unlockedConv && targetId === unlockedConv.id) {
          setSelectedId(unlockedConv.id);
          setMessages(unlockedMessages);
          setMobileView('thread');
          scrollToBottom();
        } else if (targetId) {
          await openThread(targetId, true);
        }
      } catch (err: any) {
        if (active) setError(err?.message || 'Unable to load your stay messages.');
      } finally {
        if (active) setLoadingList(false);
      }
    }

    init();
    return () => {
      active = false;
    };
  }, [initialBookingId, initialConversationId, openThread, scrollToBottom]);

  // Real-time WebSocket updates
  useEffect(() => {
    const unsubscribe = subscribeMessengerSocket((evt) => {
      if (evt.type === 'message:created') {
        const msg = evt.message;
        const isCurrentlyOpen = selectedIdRef.current === evt.conversationId;
        const isIncoming = user?.id ? msg.sender_id !== user.id : false;

        if (isCurrentlyOpen) {
          setMessages((prev) => {
            if (prev.some((m) => m.id === msg.id)) return prev;
            return [...prev, msg];
          });
          scrollToBottom();
          if (isIncoming) {
            void api.markMessengerRead(evt.conversationId).catch(() => {});
          }
        }

        setConversations((prev) => {
          const exists = prev.some((c) => c.id === evt.conversationId);
          if (!exists) {
            void api.getMessengerConversations().then((res) => {
              setConversations(res.conversations || []);
            }).catch(() => {});
            return prev;
          }
          const next = prev.map((c) => {
            if (c.id !== evt.conversationId) return c;
            return {
              ...c,
              last_message: msg.content,
              last_message_at: msg.created_at,
              unread_count: isCurrentlyOpen || !isIncoming ? 0 : (c.unread_count || 0) + 1,
            };
          });
          next.sort((a, b) => String(b.last_message_at || '').localeCompare(String(a.last_message_at || '')));
          return next;
        });
      } else if (evt.type === 'messages:read') {
        if (selectedIdRef.current === evt.conversationId && evt.readerId !== user?.id) {
          setMessages((prev) => prev.map((m) => (m.sender_id === user?.id ? { ...m, read: true } : m)));
        }
        if (evt.readerId === user?.id) {
          setConversations((prev) =>
            prev.map((c) => (c.id === evt.conversationId ? { ...c, unread_count: 0 } : c))
          );
        }
      } else if (evt.type === 'conversation:cleared') {
        setConversations((prev) => prev.filter((c) => c.id !== evt.conversationId));
        if (selectedIdRef.current === evt.conversationId) {
          setSelectedId(null);
          setMessages([]);
          setMobileView('list');
          setConfirmClearOpen(false);
          setNotice('This stay has ended and its chat history has been cleared.');
        }
      }
    });

    return unsubscribe;
  }, [scrollToBottom, user?.id]);

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const content = draft.trim();
    if (!content || !activeConversation || sending) return;
    setSending(true);
    setError('');
    try {
      const res = await api.sendMessengerMessage(activeConversation.id, content);
      const created = res.message;
      setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
      setConversations((prev) => {
        const next = prev.map((c) =>
          c.id === activeConversation.id
            ? { ...c, last_message: created.content, last_message_at: created.created_at, unread_count: 0 }
            : c
        );
        next.sort((a, b) => String(b.last_message_at || '').localeCompare(String(a.last_message_at || '')));
        return next;
      });
      setDraft('');
      scrollToBottom();
    } catch (err: any) {
      const msg = err?.message || 'Failed to send message.';
      if (msg.toLowerCase().includes('cleared') || msg.toLowerCase().includes('ended')) {
        setConversations((prev) => prev.filter((c) => c.id !== activeConversation.id));
        setSelectedId(null);
        setMessages([]);
        setMobileView('list');
        setNotice(msg);
      } else {
        setError(msg);
      }
    } finally {
      setSending(false);
    }
  };

  const handleClearStayChat = async () => {
    if (!activeConversation?.booking?.id || clearing) return;
    setClearing(true);
    setError('');
    try {
      await api.clearStayConversation(activeConversation.booking.id);
      const removedId = activeConversation.id;
      const remaining = conversations.filter((c) => c.id !== removedId);
      setConversations(remaining);
      setSelectedId(remaining[0]?.id && window.innerWidth >= 768 ? remaining[0].id : null);
      setMessages([]);
      setMobileView('list');
      setConfirmClearOpen(false);
      setNotice('Deal closed. Stored chat history for this stay has been cleared.');
      window.dispatchEvent(
        new CustomEvent('7even-messenger-event', {
          detail: { type: 'conversation:cleared', conversationId: removedId, bookingId: activeConversation.booking.id },
        })
      );
      if (remaining[0]?.id && window.innerWidth >= 768) {
        await openThread(remaining[0].id, false);
      }
    } catch (err: any) {
      setError(err?.message || 'Unable to clear conversation right now.');
      setConfirmClearOpen(false);
    } finally {
      setClearing(false);
    }
  };

  const todayIso = new Date().toISOString().slice(0, 10);
  const canGuestEndEarly =
    mode === 'representative' ||
    !activeConversation?.booking?.check_out_date ||
    activeConversation.booking.check_out_date <= todayIso;

  if (loadingList) {
    return (
      <div className="bg-white rounded-3xl border border-gray-200 p-12 flex flex-col items-center justify-center min-h-[460px] shadow-xs">
        <Loader2 className="animate-spin text-[#7B1E32] mb-3" size={28} />
        <p className="text-sm font-medium text-gray-600">Loading stay conversations...</p>
      </div>
    );
  }

  if (conversations.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-gray-200 p-8 sm:p-12 text-center shadow-xs space-y-4">
        {notice && (
          <p role="status" className="max-w-lg mx-auto p-3.5 rounded-xl bg-[#FDF2F4] border border-[#F5D0D8] text-xs font-medium text-[#7B1E32]">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="max-w-lg mx-auto p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </p>
        )}
        <div className="w-14 h-14 rounded-2xl bg-[#FDF2F4] border border-[#F5D0D8] flex items-center justify-center mx-auto text-[#7B1E32]">
          <Lock size={24} />
        </div>
        <h2 className="font-heading text-xl font-bold text-[#0A0A0A]">
          {mode === 'guest' ? 'No active paid stay chats' : 'No active stay conversations'}
        </h2>
        <p className="text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
          {mode === 'guest'
            ? 'Direct messaging with your Apartment Representative unlocks automatically once payment is confirmed for a booking, and chat history is cleared automatically after your stay ends.'
            : 'Once a guest confirms payment for one of your properties, a direct Apartment Representative thread opens here for the duration of their stay.'}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          {mode === 'guest' ? (
            <>
              <Link
                to="/bookings"
                className="inline-flex items-center justify-center h-11 px-5 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-xs font-semibold transition-colors"
              >
                View My Stays
              </Link>
              <Link
                to="/search"
                className="inline-flex items-center justify-center h-11 px-5 rounded-xl border border-gray-200 bg-white hover:bg-[#F8F7F4] text-[#0A0A0A] text-xs font-semibold transition-colors"
              >
                Browse Residences
              </Link>
            </>
          ) : (
            <Link
              to="/host/bookings"
              className="inline-flex items-center justify-center h-11 px-5 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-xs font-semibold transition-colors"
            >
              View Reservations
            </Link>
          )}
        </div>
      </div>
    );
  }

  const quickPrompts = mode === 'guest' ? GUEST_QUICK_PROMPTS : REP_QUICK_PROMPTS;

  return (
    <>
      {notice && (
        <div role="status" className="mb-4 px-4 py-3 rounded-xl bg-[#FDF2F4] border border-[#F5D0D8] flex items-center justify-between gap-3 text-xs font-medium text-[#7B1E32]">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice('')} className="p-1 hover:bg-white rounded-lg cursor-pointer" aria-label="Dismiss notice">
            <X size={14} />
          </button>
        </div>
      )}

      {error && (
        <div role="alert" className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 flex items-center justify-between gap-3 text-xs font-medium text-red-700">
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="p-1 hover:bg-white rounded-lg cursor-pointer" aria-label="Dismiss error">
            <X size={14} />
          </button>
        </div>
      )}

      <div className="bg-white rounded-3xl border border-gray-200 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12 h-[calc(100vh-210px)] min-h-[540px] max-h-[780px]">
        {/* Left Conversation Sidebar */}
        <aside
          aria-label="Active stay conversations"
          className={cn(
            'md:col-span-5 lg:col-span-4 border-r border-gray-200 flex flex-col bg-[#FDFDFC] min-h-0',
            mobileView === 'thread' ? 'hidden md:flex' : 'flex'
          )}
        >
          <div className="p-4 border-b border-gray-200 space-y-3 bg-white">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-base font-bold text-[#0A0A0A]">
                {mode === 'guest' ? 'Apartment Representatives' : 'Guest Conversations'}
              </h2>
              <span className="text-xs font-semibold text-gray-500 tabular-nums">
                {conversations.length} active
              </span>
            </div>

            <div className="relative">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search residence or contact..."
                aria-label="Search conversations"
                className="w-full h-10 pl-9 pr-3 rounded-xl border border-gray-200 bg-[#F8F7F4] text-sm text-[#0A0A0A] placeholder:text-gray-400 focus:outline-none focus:bg-white focus:border-[#7B1E32]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-gray-100">
            {filteredConversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-gray-500">
                No conversations match &ldquo;{searchQuery}&rdquo;.
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = conv.id === selectedId;
                const thumb = safeImageUrl(conv.property?.image);
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => openThread(conv.id)}
                    className={cn(
                      'w-full text-left p-4 transition-colors flex items-start gap-3 cursor-pointer relative',
                      isSelected ? 'bg-[#FDF2F4]' : 'hover:bg-[#F8F7F4]'
                    )}
                  >
                    {isSelected && (
                      <span aria-hidden="true" className="absolute left-0 top-2 bottom-2 w-1 rounded-r bg-[#7B1E32]" />
                    )}
                    <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#2C3E50] text-white flex items-center justify-center shrink-0 text-sm font-heading font-bold">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={conv.property?.title || 'Residence'}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        conv.counterpartName.charAt(0).toUpperCase()
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm text-[#0A0A0A] truncate">
                          {conv.counterpartName}
                        </p>
                        <span className="text-[11px] text-gray-500 shrink-0 tabular-nums">
                          {formatTime(conv.last_message_at)}
                        </span>
                      </div>

                      <p className="text-[11px] font-semibold text-[#7B1E32] truncate mt-0.5">
                        {conv.counterpartRole}
                      </p>

                      <p className="text-xs text-gray-700 font-medium truncate mt-0.5">
                        {conv.property?.title || conv.subject}
                      </p>

                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p className="text-xs text-gray-500 truncate">
                          {conv.last_message ||
                            (conv.booking?.check_in_date
                              ? `Stay ${formatShortDate(conv.booking.check_in_date)} – ${formatShortDate(conv.booking.check_out_date)}`
                              : 'Start your stay conversation')}
                        </p>
                        {conv.unread_count > 0 && (
                          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#7B1E32] text-white text-[11px] font-bold inline-flex items-center justify-center shrink-0 tabular-nums">
                            {conv.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Chat Area */}
        <section
          aria-label="Conversation thread"
          className={cn(
            'md:col-span-7 lg:col-span-8 flex flex-col bg-[#F8F7F4] min-h-0',
            mobileView === 'list' ? 'hidden md:flex' : 'flex'
          )}
        >
          {activeConversation ? (
            <>
              {/* Thread Header */}
              <div className="px-4 sm:px-6 py-3.5 bg-white border-b border-gray-200 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileView('list')}
                    aria-label="Back to conversations"
                    className="md:hidden w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-700 hover:bg-[#F8F7F4] shrink-0 cursor-pointer"
                  >
                    <ArrowLeft size={16} />
                  </button>

                  <div className="w-10 h-10 rounded-full bg-[#7B1E32] text-white flex items-center justify-center font-heading font-bold text-sm shrink-0">
                    {activeConversation.counterpartName.charAt(0).toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <h3 className="font-heading text-sm sm:text-base font-bold text-[#0A0A0A] truncate">
                        {activeConversation.counterpartName}
                      </h3>
                      <span className="text-[11px] font-semibold text-[#7B1E32] shrink-0">
                        · {activeConversation.counterpartRole}
                      </span>
                    </div>
                    <p className="text-xs text-gray-600 truncate flex items-center gap-1.5">
                      <span className="truncate">{activeConversation.property?.title || activeConversation.subject}</span>
                      {activeConversation.booking?.check_in_date && (
                        <span className="hidden sm:inline text-gray-400 shrink-0">
                          · {formatShortDate(activeConversation.booking.check_in_date)} – {formatShortDate(activeConversation.booking.check_out_date)}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {activeConversation.booking?.id && (
                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen(true)}
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-gray-200 bg-white hover:bg-[#FDF2F4] hover:border-[#D88A99] hover:text-[#7B1E32] text-xs font-semibold text-gray-700 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 size={13} />
                      <span className="hidden sm:inline">End Stay &amp; Clear</span>
                      <span className="sm:hidden">End Stay</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Stay verification bar */}
              <div className="px-4 sm:px-6 py-2 bg-[#FDFDFC] border-b border-gray-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-600">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={13} className="text-[#2C3E50] shrink-0" />
                  <span>Verified paid stay channel · Chat clears automatically after stay closes</span>
                </span>
                {activeConversation.booking?.check_out_date && (
                  <span className="inline-flex items-center gap-1 font-medium text-gray-700 tabular-nums">
                    <CalendarDays size={12} className="text-[#7B1E32]" />
                    Check-out {formatShortDate(activeConversation.booking.check_out_date)}
                  </span>
                )}
              </div>

              {/* Message Feed */}
              <div ref={feedRef} className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
                {loadingThread ? (
                  <div className="h-full flex flex-col items-center justify-center gap-2 text-xs text-gray-500">
                    <Loader2 size={22} className="animate-spin text-[#7B1E32]" />
                    <span>Loading stored chat history...</span>
                  </div>
                ) : messages.length === 0 ? (
                  <div className="max-w-md mx-auto py-8 text-center space-y-4">
                    <div className="w-12 h-12 rounded-2xl bg-white border border-gray-200 flex items-center justify-center mx-auto text-[#7B1E32]">
                      <MessageSquare size={20} />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#0A0A0A]">
                        Connected with {activeConversation.counterpartName}
                      </p>
                      <p className="text-xs text-gray-600 mt-1 leading-relaxed">
                        {mode === 'guest'
                          ? 'Use this stay messenger to coordinate check-in, access, and apartment support with your Apartment Representative.'
                          : 'Share arrival details, access instructions, and coordinate guest support during their stay.'}
                      </p>
                    </div>
                    <div className="flex flex-col gap-2 text-left">
                      {quickPrompts.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => setDraft(prompt)}
                          className="px-3.5 py-2.5 rounded-xl bg-white border border-gray-200 hover:border-[#7B1E32] hover:text-[#7B1E32] text-xs font-medium text-gray-700 transition-colors cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const isMine = user?.id ? msg.sender_id === user.id : false;
                    const dayLabel = formatDayHeading(msg.created_at);
                    const prevDayLabel = idx > 0 ? formatDayHeading(messages[idx - 1].created_at) : '';
                    const showDay = dayLabel && dayLabel !== prevDayLabel;

                    return (
                      <div key={msg.id} className="space-y-3">
                        {showDay && (
                          <div className="flex justify-center">
                            <span className="px-3 py-1 rounded-full bg-white border border-gray-200 text-[11px] font-medium text-gray-600">
                              {dayLabel}
                            </span>
                          </div>
                        )}
                        <div className={cn('flex flex-col', isMine ? 'items-end' : 'items-start')}>
                          <div
                            className={cn(
                              'max-w-[82%] sm:max-w-[72%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed break-words shadow-2xs',
                              isMine
                                ? 'bg-[#7B1E32] text-white rounded-br-sm'
                                : 'bg-white border border-gray-200 text-[#0A0A0A] rounded-bl-sm'
                            )}
                          >
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                          </div>
                          <span className="mt-1 px-1 text-[11px] text-gray-500 inline-flex items-center gap-1 tabular-nums">
                            <span>{formatTime(msg.created_at)}</span>
                            {isMine &&
                              (msg.read ? (
                                <CheckCheck size={13} className="text-[#7B1E32]" aria-label="Seen" />
                              ) : (
                                <Check size={13} className="text-gray-400" aria-label="Sent" />
                              ))}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Composer */}
              <form
                onSubmit={handleSend}
                className="p-3.5 sm:p-4 bg-white border-t border-gray-200 flex items-end gap-2.5"
              >
                <label htmlFor="stay-messenger-input" className="sr-only">
                  Write a message to {activeConversation.counterpartName}
                </label>
                <textarea
                  id="stay-messenger-input"
                  rows={1}
                  maxLength={2000}
                  value={draft}
                  disabled={sending}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSend();
                    }
                  }}
                  placeholder={`Message ${activeConversation.counterpartName} (${activeConversation.counterpartRole})...`}
                  className="flex-1 min-h-[44px] max-h-32 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-[#F8F7F4] focus:bg-white text-base sm:text-sm text-[#0A0A0A] placeholder:text-gray-400 focus:outline-none focus:border-[#7B1E32] resize-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  aria-label="Send message"
                  className="h-11 px-4 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] active:scale-[0.98] disabled:opacity-45 text-white text-xs font-semibold inline-flex items-center gap-2 transition-all cursor-pointer shrink-0"
                >
                  {sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={15} />}
                  <span className="hidden sm:inline">Send</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-14 h-14 rounded-2xl bg-white border border-gray-200 flex items-center justify-center text-[#7B1E32] mb-3">
                <MessageSquare size={22} />
              </div>
              <p className="font-heading text-base font-bold text-[#0A0A0A]">Select a stay conversation</p>
              <p className="text-xs text-gray-500 mt-1 max-w-xs">
                Choose an active paid stay on the left to review stored chat history or message directly.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* End Stay & Clear Chat History Confirmation Modal */}
      {confirmClearOpen && activeConversation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-chat-title"
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div className="absolute inset-0" onClick={() => !clearing && setConfirmClearOpen(false)} />
          <div className="relative z-10 bg-white rounded-2xl border border-gray-200 max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 id="clear-chat-title" className="font-heading text-lg font-bold text-[#0A0A0A]">
                End stay &amp; clear chat history
              </h3>
              <button
                type="button"
                aria-label="Close confirmation"
                disabled={clearing}
                onClick={() => setConfirmClearOpen(false)}
                className="w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-600 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {canGuestEndEarly ? (
              <>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Completing this stay for <span className="font-semibold text-[#0A0A0A]">{activeConversation.property?.title || activeConversation.subject}</span> will mark the deal finished and permanently clear all stored messages between you and{' '}
                  <span className="font-semibold text-[#0A0A0A]">{activeConversation.counterpartName}</span>.
                </p>
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={clearing}
                    onClick={() => setConfirmClearOpen(false)}
                    className="h-10 px-4 rounded-xl border border-gray-200 text-xs font-semibold text-gray-700 hover:bg-gray-50 cursor-pointer"
                  >
                    Keep open
                  </button>
                  <button
                    type="button"
                    disabled={clearing}
                    onClick={handleClearStayChat}
                    className="h-10 px-4 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {clearing ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    <span>{clearing ? 'Clearing...' : 'Close Deal & Clear Chat'}</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-gray-600 leading-relaxed">
                  Your stay channel remains active with your Apartment Representative until your scheduled check-out date ({formatShortDate(activeConversation.booking?.check_out_date)}), or until your representative marks the stay completed. Once the stay ends, all chat history is cleared automatically.
                </p>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClearOpen(false)}
                    className="h-10 px-4 rounded-xl bg-[#7B1E32] hover:bg-[#9B2C44] text-white text-xs font-semibold cursor-pointer"
                  >
                    Understood
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}
