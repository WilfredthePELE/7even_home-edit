/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUp,
  X,
  ChevronRight,
  Home,
  MapPin,
  Building2,
  Castle,
  Wallet,
  Volume2,
  VolumeX,
  SquarePen,
  ArrowUpRight,
} from 'lucide-react';
import { api, type User as AppUser } from '@/services/api';
import { cn } from '@/lib/utils';
import { cleanMarkdown, cleanForVoice } from '@/utils/text';
import { formatCurrency, useCurrency } from '@/lib/utils/currency';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  propertyIds?: string[];
}

interface PropertyPreview {
  id: string;
  title: string;
  neighborhood: string;
  type: string;
  beds: number;
  price: number;
  images: string[];
}

const QUICK_PROMPTS = [
  {
    icon: MapPin,
    label: 'Old GRA Stays',
    caption: 'Quiet luxury suites in Old GRA',
    prompt: 'Properties in Old GRA',
  },
  {
    icon: Building2,
    label: 'Apartments',
    caption: 'Modern residences in Port Harcourt',
    prompt: 'Show me apartments in Port Harcourt',
  },
  {
    icon: Castle,
    label: 'Villas',
    caption: 'Spacious homes for groups',
    prompt: 'Show me villas in Port Harcourt',
  },
  {
    icon: Wallet,
    label: 'Under ₦200k/day',
    caption: 'Smart daily value stays',
    prompt: 'Properties under 200k per day',
  },
];

const FOLLOWUP_CHIPS = [
  { label: 'Old GRA', prompt: 'Properties in Old GRA' },
  { label: 'Woji', prompt: 'Properties in Woji' },
  { label: 'Trans Amadi', prompt: 'Properties in Trans Amadi' },
  { label: 'Villas', prompt: 'Show me villas in Port Harcourt' },
  { label: 'Under ₦200k/day', prompt: 'Properties under 200k per day' },
];

function getFirstName(user: AppUser | null): string {
  const raw = user?.full_name?.trim() || user?.email?.split('@')[0] || '';
  if (!raw) return '';
  return raw.split(/\s+/)[0];
}

function extractPropertyIds(text: string): string[] {
  const matches = [...text.matchAll(/\(id:([0-9a-zA-Z-]+)\)/g)].map((m) => m[1]);
  return Array.from(new Set(matches));
}

function stripPropertyMarkers(content: string): string {
  return content
    .split('\n')
    .filter((line) => !/^Location:\s.+\|\sType:\s/i.test(line.trim()))
    .join('\n')
    .replace(/\s*\(id:[0-9a-zA-Z-]+\)/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export default function Ask7Widget() {
  useCurrency();
  const [user, setUser] = useState<AppUser | null>(() => api.getStoredUser());
  const firstName = getFirstName(user);

  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<'splash' | 'chat'>('splash');
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [catalogMap, setCatalogMap] = useState<Record<string, PropertyPreview>>({});
  const [viewportRect, setViewportRect] = useState<{
    top: number;
    left: number;
    width: number;
    height: number;
  } | null>(null);
  const streamRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const catalogLoadedRef = useRef(false);

  // Keep user synced with auth changes
  useEffect(() => {
    const syncUser = () => {
      setUser(api.getStoredUser());
    };
    window.addEventListener('7even-auth', syncUser);
    if (api.isLoggedIn()) {
      api.getMe().then(({ user: fresh }) => setUser(fresh)).catch(() => {});
    }
    return () => window.removeEventListener('7even-auth', syncUser);
  }, []);

  // Splash timer + exact viewport height sync + scroll lock + Escape key handling
  useEffect(() => {
    if (!open) {
      setViewportRect(null);
      return;
    }

    setUser(api.getStoredUser());
    setStage('splash');
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const syncViewport = () => {
      const vv = window.visualViewport;
      if (!vv) {
        setViewportRect(null);
        return;
      }
      const keyboardOrOffsetActive =
        vv.height < window.innerHeight - 60 || vv.offsetTop > 1 || vv.offsetLeft > 1;
      if (!keyboardOrOffsetActive) {
        setViewportRect(null);
        return;
      }
      setViewportRect({
        top: Math.max(0, Math.round(vv.offsetTop)),
        left: Math.max(0, Math.round(vv.offsetLeft)),
        width: Math.max(240, Math.round(vv.width)),
        height: Math.max(260, Math.round(vv.height)),
      });
    };
    syncViewport();
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    window.visualViewport?.addEventListener('resize', syncViewport);
    window.visualViewport?.addEventListener('scroll', syncViewport);

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const splashTimer = window.setTimeout(() => {
      setStage('chat');
    }, reducedMotion ? 400 : 1500);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(splashTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', syncViewport);
      window.removeEventListener('orientationchange', syncViewport);
      window.visualViewport?.removeEventListener('resize', syncViewport);
      window.visualViewport?.removeEventListener('scroll', syncViewport);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (open && stage === 'chat' && streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [messages, open, stage, loading, viewportRect]);

  useEffect(() => {
    if (!open || catalogLoadedRef.current) return;
    catalogLoadedRef.current = true;
    api
      .getProperties({ limit: 24 })
      .then(({ properties }) => {
        const next: Record<string, PropertyPreview> = {};
        for (const p of properties || []) {
          if (p?.id != null) {
            next[String(p.id)] = {
              id: String(p.id),
              title: p.title || 'Verified Residence',
              neighborhood: p.neighborhood || 'Port Harcourt',
              type: p.type || 'Apartment',
              beds: Number(p.beds || 0),
              price: Number(p.price || 0),
              images: Array.isArray(p.images) ? p.images : [],
            };
          }
        }
        setCatalogMap((prev) => ({ ...next, ...prev }));
      })
      .catch(() => {
        catalogLoadedRef.current = false;
      });
  }, [open]);

  const hydrateMissingIds = (ids: string[]) => {
    for (const id of ids) {
      if (!catalogMap[id]) {
        api
          .getProperty(id)
          .then(({ property }) => {
            if (!property?.id) return;
            setCatalogMap((prev) => ({
              ...prev,
              [String(property.id)]: {
                id: String(property.id),
                title: property.title || 'Verified Residence',
                neighborhood: property.neighborhood || 'Port Harcourt',
                type: property.type || 'Apartment',
                beds: Number(property.beds || 0),
                price: Number(property.price || 0),
                images: Array.isArray(property.images) ? property.images : [],
              },
            }));
          })
          .catch(() => {});
      }
    }
  };

  const speak = (text: string) => {
    if (!voiceEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(cleanForVoice(text));
    u.rate = 0.96;
    u.pitch = 1.02;
    window.speechSynthesis.speak(u);
  };

  const resetChat = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setMessages([]);
    setInput('');
    inputRef.current?.focus();
  };

  const send = async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || loading) return;
    setInput('');
    const userMsg: Msg = { role: 'user', content: text };
    const historyToSend = [...messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const { reply } = await api.aiChat(historyToSend);
      const ids = extractPropertyIds(reply);
      if (ids.length > 0) hydrateMissingIds(ids);
      const cleanReply = cleanMarkdown(reply);
      const botMsg: Msg = {
        role: 'assistant',
        content: ids.length > 0 ? stripPropertyMarkers(cleanReply) : cleanReply,
        propertyIds: ids,
      };
      setMessages((prev) => [...prev, botMsg]);
      speak(reply);
    } catch (e: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `I hit a small snag — ${e.message || 'please try again'}.`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const fullScreenOverlay = (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Ask 7 AI"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          style={
            viewportRect
              ? {
                  top: `${viewportRect.top}px`,
                  left: `${viewportRect.left}px`,
                  width: `${viewportRect.width}px`,
                  height: `${viewportRect.height}px`,
                  right: 'auto',
                  bottom: 'auto',
                }
              : undefined
          }
          className="fixed inset-0 z-[120] w-full h-[100dvh] max-w-full max-h-[100dvh] overflow-hidden overscroll-none flex flex-col bg-white text-[#0D0D0D]"
        >
          <AnimatePresence mode="wait">
            {stage === 'splash' ? (
              <motion.div
                key="ask7-splash"
                onClick={() => setStage('chat')}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                className="relative flex-1 w-full h-full min-h-0 flex flex-col items-center justify-center bg-white text-[#0A0A0A] px-5 sm:px-8 pt-[calc(1rem+env(safe-area-inset-top))] pb-[calc(1rem+env(safe-area-inset-bottom))] cursor-pointer select-none overflow-hidden"
              >
                <button
                  type="button"
                  aria-label="Close Ask 7 AI"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen(false);
                  }}
                  className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-3 sm:right-6 w-11 h-11 rounded-full hover:bg-[#FDF2F4] active:scale-95 text-[#7B1E32]/75 hover:text-[#7B1E32] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>

                <motion.h1
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full max-w-[min(90vw,46rem)] mx-auto px-2 font-heading text-[clamp(1.75rem,6.5vw,3.15rem)] font-bold tracking-tight leading-[1.15] text-center text-balance break-words text-[#7B1E32]"
                >
                  {firstName ? (
                    <>
                      Welcome, <span className="text-[#5B0816]">{firstName}</span>
                    </>
                  ) : (
                    'Welcome'
                  )}
                </motion.h1>
              </motion.div>
            ) : (
              <motion.div
                key="ask7-chat"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="flex-1 w-full h-full min-h-0 flex flex-col bg-white text-[#1A0D11] overflow-hidden"
              >
                {/* Traditional Minimal White Top Bar with Burgundy Accents */}
                <header className="shrink-0 bg-white border-b border-[#EFE3E6]">
            <div className="max-w-5xl mx-auto w-full px-3 sm:px-6 pt-[env(safe-area-inset-top)] h-14 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  aria-label="New chat"
                  title="New chat"
                  onClick={resetChat}
                  className="w-10 h-10 rounded-lg hover:bg-[#FDF2F4] active:scale-95 text-[#7B1E32]/80 hover:text-[#7B1E32] flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B1E32]/25"
                >
                  <SquarePen size={18} />
                </button>
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-heading text-base font-bold tracking-tight text-[#5B0816] whitespace-nowrap shrink-0">
                    Ask 7
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  aria-label={voiceEnabled ? 'Mute voice' : 'Enable voice'}
                  title={voiceEnabled ? 'Mute voice' : 'Read responses aloud'}
                  onClick={() => setVoiceEnabled(!voiceEnabled)}
                  className={cn(
                    'w-10 h-10 rounded-lg active:scale-95 flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B1E32]/25',
                    voiceEnabled
                      ? 'bg-[#FDF2F4] text-[#7B1E32]'
                      : 'hover:bg-[#FDF2F4] text-[#7B1E32]/80 hover:text-[#7B1E32]'
                  )}
                >
                  {voiceEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
                </button>
                <button
                  type="button"
                  aria-label="Close Ask 7 AI"
                  title="Close"
                  onClick={() => setOpen(false)}
                  className="w-10 h-10 rounded-lg hover:bg-[#FDF2F4] active:scale-95 text-[#7B1E32]/80 hover:text-[#7B1E32] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B1E32]/25"
                >
                  <X size={19} />
                </button>
              </div>
            </div>
          </header>

          {/* Pure White Main Scrollable Chat Canvas */}
          <div ref={streamRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain bg-white">
            {messages.length === 0 && !loading ? (
              <div className="min-h-full max-w-3xl mx-auto w-full px-4 sm:px-6 py-8 flex flex-col items-center justify-center">
                <div className="w-11 h-11 rounded-full bg-[#7B1E32] shadow-xs flex items-center justify-center font-heading text-lg font-extrabold text-[#FAF3EC] mb-4">
                  7
                </div>
                <h1 className="font-heading text-2xl sm:text-[28px] font-semibold tracking-tight text-[#5B0816] text-center text-balance">
                  {firstName ? `What can I help with, ${firstName}?` : 'What can I help with?'}
                </h1>
                <p className="mt-2 text-sm text-[#6E4F56] text-center max-w-md">
                  Describe your preferred Port Harcourt neighborhood, property style, or daily budget.
                </p>

                <div className="mt-7 w-full max-w-2xl grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {QUICK_PROMPTS.map((qp) => (
                    <button
                      key={qp.label}
                      type="button"
                      onClick={() => send(qp.prompt)}
                      className="group flex items-start gap-3 p-3.5 rounded-2xl border border-[#EBDCE0] bg-white hover:bg-[#FDF7F8] hover:border-[#7B1E32]/45 active:scale-[0.99] transition-all duration-150 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7B1E32]/25"
                    >
                      <div className="w-8 h-8 rounded-lg bg-[#FDF2F4] text-[#7B1E32] group-hover:bg-[#7B1E32] group-hover:text-white flex items-center justify-center shrink-0 mt-0.5 transition-colors">
                        <qp.icon size={16} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#1A0D11] truncate">{qp.label}</p>
                        <p className="text-xs text-[#6E4F56] truncate mt-0.5">{qp.caption}</p>
                      </div>
                    </button>
                  ))}
                </div>

                <Link
                  to="/search"
                  onClick={() => setOpen(false)}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#7B1E32] hover:text-[#5B0816] transition-colors"
                >
                  <span>Browse all verified listings</span>
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            ) : (
              <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 py-6 space-y-6">
                {messages.map((m, i) => {
                  const cards = (m.propertyIds || [])
                    .map((id) => ({ id, data: catalogMap[id] }))
                    .filter((item) => Boolean(item.id));

                  if (m.role === 'user') {
                    return (
                      <div key={i} className="flex justify-end">
                        <div className="max-w-[85%] sm:max-w-[75%] px-5 py-3 rounded-3xl bg-[#7B1E32] text-white text-[15px] leading-relaxed whitespace-pre-line">
                          {m.content}
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div key={i} className="space-y-3">
                      <div className="flex items-start gap-3.5">
                        <div className="w-7 h-7 rounded-full bg-[#7B1E32] text-[#FAF3EC] flex items-center justify-center shrink-0 mt-0.5 font-heading text-xs font-extrabold">
                          7
                        </div>
                        <div className="flex-1 min-w-0 text-[#1A0D11] text-[15px] leading-7 whitespace-pre-line">
                          {m.content}
                        </div>
                      </div>

                      {/* Visual Property Recommendation Cards */}
                      {cards.length > 0 && (
                        <div
                          className={cn(
                            'pl-10 grid gap-2.5',
                            cards.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 max-w-md'
                          )}
                        >
                          {cards.map(({ id, data }) =>
                            data ? (
                              <Link
                                key={id}
                                to={`/listing/${data.id}`}
                                onClick={() => setOpen(false)}
                                className="group flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-[#EBDCE0] hover:border-[#7B1E32]/55 hover:bg-[#FDF9FA] active:scale-[0.99] transition-all duration-150"
                              >
                                <div className="w-14 h-12 sm:w-16 sm:h-14 rounded-xl bg-[#FDF2F4] overflow-hidden shrink-0 flex items-center justify-center">
                                  {data.images[0] ? (
                                    <img
                                      src={data.images[0]}
                                      alt={data.title}
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                  ) : (
                                    <Home size={16} className="text-[#7B1E32]" />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-medium text-[#7B1E32] truncate">
                                    {data.neighborhood} · {data.type}
                                  </p>
                                  <p className="text-sm font-semibold text-[#1A0D11] truncate mt-0.5">
                                    {data.title}
                                  </p>
                                  <p className="text-xs text-[#6E4F56] mt-0.5 tabular-nums">
                                    <span className="font-semibold text-[#1A0D11]">
                                      {formatCurrency(data.price)}
                                    </span>
                                    <span> / day</span>
                                    {data.beds > 0 ? ` · ${data.beds} beds` : ''}
                                  </p>
                                </div>
                                <ChevronRight
                                  size={16}
                                  className="text-[#A88B92] group-hover:text-[#7B1E32] group-hover:translate-x-0.5 transition-all shrink-0 mr-1"
                                />
                              </Link>
                            ) : (
                              <Link
                                key={id}
                                to={`/listing/${id}`}
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#EBDCE0] hover:border-[#7B1E32]/55 hover:bg-[#FDF7F8] text-xs font-semibold text-[#7B1E32] transition-colors w-fit"
                              >
                                <span>View property</span>
                                <ArrowUpRight size={13} />
                              </Link>
                            )
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}

                {loading && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-7 h-7 rounded-full bg-[#7B1E32] text-[#FAF3EC] flex items-center justify-center shrink-0 mt-0.5 font-heading text-xs font-extrabold">
                      7
                    </div>
                    <div className="flex items-center gap-2.5 py-1 text-sm text-[#6E4F56]">
                      <span className="inline-flex gap-1" aria-hidden="true">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#7B1E32] animate-bounce [animation-delay:-0.2s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#7B1E32] animate-bounce [animation-delay:-0.1s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#7B1E32] animate-bounce" />
                      </span>
                      <span>Searching verified stays...</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Traditional Bottom White Composer */}
          <div className="shrink-0 bg-white">
            {messages.length > 0 && (
              <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 pt-1 pb-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {FOLLOWUP_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => send(chip.prompt)}
                    className="px-3.5 py-1.5 rounded-full border border-[#EBDCE0] bg-white hover:bg-[#FDF2F4] hover:border-[#7B1E32]/45 text-xs font-medium text-[#5B0816] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}

            <div className="max-w-3xl mx-auto w-full px-4 sm:px-6 pt-1 pb-[calc(0.85rem+env(safe-area-inset-bottom))]">
              <div className="flex items-center gap-2 rounded-[26px] border border-[#E4D3D7] bg-[#FAF6F7] pl-4 pr-2 py-2 focus-within:bg-white focus-within:border-[#7B1E32]/55 focus-within:shadow-[0_2px_12px_rgba(123,30,50,0.08)] transition-all">
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && send()}
                  placeholder="Message Ask 7"
                  className="flex-1 h-9 bg-transparent text-base sm:text-[15px] text-[#1A0D11] placeholder:text-[#8C6D75] focus:outline-none min-w-0"
                />
                <button
                  type="button"
                  aria-label="Send message"
                  onClick={() => send()}
                  disabled={loading || !input.trim()}
                  className={cn(
                    'w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all duration-150 cursor-pointer active:scale-95',
                    loading || !input.trim()
                      ? 'bg-[#EFE5E8] text-[#B79BA2] cursor-not-allowed'
                      : 'bg-[#7B1E32] hover:bg-[#5B0816] text-white'
                  )}
                >
                  <ArrowUp size={17} />
                </button>
              </div>
              <p className="mt-2 text-[11px] text-[#8C6D75] text-center">
                Ask 7 searches verified Port Harcourt listings on 7even Homes.
              </p>
            </div>
          </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label="Ask 7 AI"
        className={cn(
          'flex items-center justify-center gap-2 min-w-[44px] h-10 sm:h-11 pl-2 pr-3 sm:pl-2.5 sm:pr-3.5 rounded-full text-xs font-semibold transition-all duration-150 active:scale-95 whitespace-nowrap shrink-0 border cursor-pointer',
          open
            ? 'bg-[#7B1E32] text-white border-[#7B1E32] shadow-sm'
            : 'bg-white text-[#0A0A0A] border-[#E7D5D9] hover:border-[#7B1E32]/45 hover:bg-[#FDF7F8]'
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'w-6 h-6 rounded-full font-heading text-xs font-extrabold flex items-center justify-center shrink-0 transition-colors',
            open ? 'bg-white text-[#7B1E32]' : 'bg-[#7B1E32] text-[#FAF3EC]'
          )}
        >
          7
        </span>
        <span>Ask 7</span>
      </button>

      {typeof document !== 'undefined' ? createPortal(fullScreenOverlay, document.body) : null}
    </div>
  );
}
