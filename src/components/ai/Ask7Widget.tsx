/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send,
  X,
  ChevronRight,
  Home,
  MapPin,
  Building2,
  Castle,
  Wallet,
  Volume2,
  VolumeX,
  RotateCcw,
  ArrowUpRight,
} from 'lucide-react';
import { api, type User as AppUser } from '@/services/api';
import { cn } from '@/lib/utils';
import { cleanMarkdown, cleanForVoice } from '@/utils/text';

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
    caption: 'Quiet luxury suites',
    prompt: 'Properties in Old GRA',
  },
  {
    icon: Building2,
    label: 'Apartments',
    caption: 'Modern residences',
    prompt: 'Show me apartments in Port Harcourt',
  },
  {
    icon: Castle,
    label: 'Villas',
    caption: 'Spacious homes',
    prompt: 'Show me villas in Port Harcourt',
  },
  {
    icon: Wallet,
    label: 'Under ₦5M',
    caption: 'Smart value picks',
    prompt: 'Properties under 5 million',
  },
];

const FOLLOWUP_CHIPS = [
  { label: 'Old GRA', prompt: 'Properties in Old GRA' },
  { label: 'Woji', prompt: 'Properties in Woji' },
  { label: 'Trans Amadi', prompt: 'Properties in Trans Amadi' },
  { label: 'Villas', prompt: 'Show me villas in Port Harcourt' },
  { label: 'Under ₦5M', prompt: 'Properties under 5 million' },
];

function buildWelcomeMessage(firstName: string): Msg {
  return {
    role: 'assistant',
    content: firstName
      ? `Hi ${firstName}, I'm Ask 7 AI. Tell me your preferred Port Harcourt area, property style, or budget and I'll find matching residences.`
      : "I'm Ask 7 AI. Tell me your preferred Port Harcourt area, property style, or budget and I'll find matching residences.",
  };
}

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
  const [user, setUser] = useState<AppUser | null>(() => api.getStoredUser());
  const firstName = getFirstName(user);

  const [open, setOpen] = useState(false);
  const [stage, setStage] = useState<'splash' | 'chat'>('splash');
  const [messages, setMessages] = useState<Msg[]>(() => [buildWelcomeMessage(getFirstName(api.getStoredUser()))]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [catalogMap, setCatalogMap] = useState<Record<string, PropertyPreview>>({});
  const [viewportRect, setViewportRect] = useState<{ top: number; height: number } | null>(null);
  const streamRef = useRef<HTMLDivElement>(null);
  const catalogLoadedRef = useRef(false);

  // Keep user synced with auth changes
  useEffect(() => {
    const syncUser = () => {
      const next = api.getStoredUser();
      setUser(next);
    };
    window.addEventListener('7even-auth', syncUser);
    if (api.isLoggedIn()) {
      api.getMe().then(({ user: fresh }) => setUser(fresh)).catch(() => {});
    }
    return () => window.removeEventListener('7even-auth', syncUser);
  }, []);

  // Keep initial welcome message greeting synced if no user interaction happened yet
  useEffect(() => {
    setMessages((prev) => {
      if (prev.length === 1 && prev[0].role === 'assistant') {
        return [buildWelcomeMessage(firstName)];
      }
      return prev;
    });
  }, [firstName]);

  // Splash timer + viewport height sync + scroll lock + Escape key handling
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
      setViewportRect({
        top: Math.max(0, Math.round(vv.offsetTop)),
        height: Math.max(260, Math.round(vv.height)),
      });
    };
    syncViewport();
    window.visualViewport?.addEventListener('resize', syncViewport);
    window.visualViewport?.addEventListener('scroll', syncViewport);

    const splashTimer = window.setTimeout(() => {
      setStage('chat');
    }, 1500);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.clearTimeout(splashTimer);
      window.removeEventListener('keydown', onKeyDown);
      window.visualViewport?.removeEventListener('resize', syncViewport);
      window.visualViewport?.removeEventListener('scroll', syncViewport);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [open]);

  useEffect(() => {
    if (stage === 'chat' && streamRef.current) {
      streamRef.current.scrollTop = streamRef.current.scrollHeight;
    }
  }, [messages, stage, loading, viewportRect]);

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
    setMessages([buildWelcomeMessage(firstName)]);
    setInput('');
  };

  const send = async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || loading) return;
    setInput('');
    const userMsg: Msg = { role: 'user', content: text };
    const priorUserHistory = messages.slice(1);
    setMessages((prev) => [...prev, userMsg]);
    setLoading(true);

    try {
      const { reply } = await api.aiChat(
        [...priorUserHistory, userMsg].map((m) => ({
          role: m.role,
          content: m.content,
        }))
      );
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
          transition={{ duration: 0.22, ease: 'easeOut' }}
          style={
            viewportRect
              ? { top: `${viewportRect.top}px`, left: 0, right: 0, height: `${viewportRect.height}px` }
              : undefined
          }
          className="fixed inset-x-0 top-0 bottom-0 z-[120] w-full overflow-hidden overscroll-none flex flex-col bg-white"
        >
          <AnimatePresence mode="wait">
            {stage === 'splash' ? (
              <motion.div
                key="ask7-splash"
                onClick={() => setStage('chat')}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                className="relative h-full w-full flex flex-col items-center justify-center bg-white text-[#0A0A0A] px-6 cursor-pointer select-none overflow-hidden"
              >
                <button
                  type="button"
                  aria-label="Close Ask 7 AI"
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen(false);
                  }}
                  className="absolute top-[calc(0.85rem+env(safe-area-inset-top))] right-4 sm:right-6 w-11 h-11 rounded-full hover:bg-gray-100 active:scale-95 text-gray-500 hover:text-gray-900 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>

                <motion.h1
                  initial={{ y: 10, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  className="font-heading text-3xl sm:text-5xl font-bold tracking-tight text-center text-balance text-[#7B1E32]"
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
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="h-full w-full flex flex-col bg-[#FAF8F6] overflow-hidden"
              >
                {/* Full-Screen Top Header */}
                <div className="relative bg-gradient-to-r from-[#5B0816] via-[#7B1E32] to-[#4A0510] text-white shrink-0 overflow-hidden">
                  <svg
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.11]"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <defs>
                      <pattern id="ask7-header-lattice" width="28" height="28" patternUnits="userSpaceOnUse">
                        <path
                          d="M14 2L26 14L14 26L2 14Z"
                          fill="none"
                          stroke="#F6E6D0"
                          strokeWidth="1"
                        />
                        <circle cx="14" cy="14" r="2" fill="#F6E6D0" />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="url(#ask7-header-lattice)" />
                  </svg>

                  <div className="relative z-10 max-w-4xl mx-auto w-full px-4 sm:px-8 pt-[calc(0.65rem+env(safe-area-inset-top))] pb-3 sm:py-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-[#FDF6EE]/14 border border-[#F3DFC1]/35 flex items-center justify-center font-heading text-base font-extrabold text-[#F6E6D0] shrink-0">
                        7
                      </div>
                      <div className="min-w-0">
                        <p className="font-heading text-sm sm:text-base font-bold tracking-tight leading-tight text-white truncate">
                          Ask 7 AI
                        </p>
                        <p className="text-[11px] sm:text-xs text-[#F3DFC1]/85 font-medium truncate">
                          {firstName ? `Assisting ${firstName}` : '7even Property Guide'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {messages.length > 1 && (
                        <button
                          type="button"
                          aria-label="Reset conversation"
                          onClick={resetChat}
                          className="min-w-[40px] h-9 px-2.5 sm:px-3 rounded-xl hover:bg-white/15 active:scale-95 text-white/90 hover:text-white flex items-center justify-center gap-1.5 text-xs font-semibold transition-all cursor-pointer"
                        >
                          <RotateCcw size={15} />
                          <span className="hidden sm:inline">New chat</span>
                        </button>
                      )}
                      <button
                        type="button"
                        aria-label={voiceEnabled ? 'Mute voice' : 'Enable voice'}
                        onClick={() => setVoiceEnabled(!voiceEnabled)}
                        className={cn(
                          'w-9 h-9 rounded-xl active:scale-95 flex items-center justify-center transition-all cursor-pointer',
                          voiceEnabled
                            ? 'bg-white/20 text-[#F6E6D0]'
                            : 'hover:bg-white/15 text-white/90 hover:text-white'
                        )}
                      >
                        {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                      </button>
                      <button
                        type="button"
                        aria-label="Close Ask 7 AI"
                        onClick={() => setOpen(false)}
                        className="min-w-[40px] h-9 px-2.5 sm:px-3 rounded-xl bg-white/12 hover:bg-white/22 active:scale-95 text-white flex items-center justify-center gap-1.5 text-xs font-semibold transition-all cursor-pointer"
                      >
                        <X size={16} />
                        <span className="hidden sm:inline">Close</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bottom-Anchored Chat Stream (fits above bottom composer without scrolling) */}
                <div ref={streamRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain flex flex-col">
                  <div className="mt-auto max-w-4xl mx-auto w-full px-4 sm:px-8 pt-3 pb-2.5 space-y-2.5">
                    {messages.map((m, i) => {
                      const cards = (m.propertyIds || [])
                        .map((id) => ({ id, data: catalogMap[id] }))
                        .filter((item) => Boolean(item.id));

                      return (
                        <div key={i} className="space-y-2.5">
                          <div className={cn('flex gap-2.5', m.role === 'user' ? 'justify-end' : 'justify-start')}>
                            {m.role === 'assistant' && (
                              <div className="w-8 h-8 rounded-xl bg-[#7B1E32] text-[#FAF3EC] flex items-center justify-center shrink-0 mt-0.5 font-heading text-xs font-extrabold shadow-xs">
                                7
                              </div>
                            )}
                            <div
                              className={cn(
                                'max-w-[86%] sm:max-w-[75%] px-3.5 py-2.5 text-[13px] sm:text-sm leading-relaxed whitespace-pre-line',
                                m.role === 'user'
                                  ? 'bg-[#2C1820] text-white rounded-2xl rounded-br-sm shadow-xs'
                                  : 'bg-white border border-[#E7DCE0] text-gray-800 rounded-2xl rounded-bl-sm shadow-[0_2px_12px_-4px_rgba(30,10,16,0.06)]'
                              )}
                            >
                              {m.content}
                            </div>
                          </div>

                          {/* Visual Property Recommendation Cards */}
                          {m.role === 'assistant' && cards.length > 0 && (
                            <div
                              className={cn(
                                'pl-10 grid gap-2',
                                cards.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 max-w-md'
                              )}
                            >
                              {cards.map(({ id, data }) =>
                                data ? (
                                  <Link
                                    key={id}
                                    to={`/listing/${data.id}`}
                                    onClick={() => setOpen(false)}
                                    className="group flex items-center gap-3 p-2 rounded-2xl bg-white border border-[#E6D9DD] hover:border-[#7B1E32] hover:shadow-md active:scale-[0.98] transition-all duration-150"
                                  >
                                    <div className="w-14 h-12 sm:w-16 sm:h-14 rounded-xl bg-[#EFE9E4] overflow-hidden shrink-0 flex items-center justify-center">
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
                                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#7B1E32] truncate">
                                        {data.neighborhood} · {data.type}
                                      </p>
                                      <p className="text-xs sm:text-sm font-bold text-[#0A0A0A] truncate mt-0.5">
                                        {data.title}
                                      </p>
                                      <p className="text-[11px] sm:text-xs text-gray-600 mt-0.5 tabular-nums">
                                        <span className="font-bold text-[#0A0A0A]">
                                          ₦{data.price.toLocaleString()}
                                        </span>
                                        {data.beds > 0 ? ` · ${data.beds} beds` : ''}
                                      </p>
                                    </div>
                                    <ChevronRight
                                      size={15}
                                      className="text-gray-400 group-hover:text-[#7B1E32] group-hover:translate-x-0.5 transition-all shrink-0 mr-1"
                                    />
                                  </Link>
                                ) : (
                                  <Link
                                    key={id}
                                    to={`/listing/${id}`}
                                    onClick={() => setOpen(false)}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E6D9DD] hover:border-[#7B1E32] text-xs font-semibold text-[#7B1E32] transition-colors w-fit"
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

                    {/* Compact Bottom-Docked Quick Discovery Grid */}
                    {messages.length <= 1 && !loading && (
                      <div className="pt-1 space-y-2 sm:pl-10">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#7D6369]">
                          Quick discovery
                        </p>
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                          {QUICK_PROMPTS.map((qp) => (
                            <button
                              key={qp.label}
                              type="button"
                              onClick={() => send(qp.prompt)}
                              className="group flex items-center gap-2.5 p-2.5 sm:p-3 rounded-2xl border border-[#E7DCE0] bg-white hover:border-[#7B1E32]/55 hover:bg-[#FDF6F8] active:scale-[0.98] transition-all duration-150 text-left cursor-pointer"
                            >
                              <div className="w-8 h-8 rounded-xl bg-[#FDF2F4] border border-[#F2DCE1] flex items-center justify-center text-[#7B1E32] group-hover:bg-[#7B1E32] group-hover:text-white transition-colors shrink-0">
                                <qp.icon size={15} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-bold text-[#0A0A0A] truncate">
                                  {qp.label}
                                </p>
                                <p className="text-[10px] text-gray-500 truncate">
                                  {qp.caption}
                                </p>
                              </div>
                            </button>
                          ))}
                        </div>

                        <Link
                          to="/search"
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl bg-white border border-[#E7DCE0] hover:border-[#7B1E32]/45 text-xs font-semibold text-[#7B1E32] transition-colors"
                        >
                          <span>Browse all verified listings</span>
                          <ArrowUpRight size={14} />
                        </Link>
                      </div>
                    )}

                    {loading && (
                      <div className="flex gap-2.5 items-center">
                        <div className="w-8 h-8 rounded-xl bg-[#7B1E32] text-[#FAF3EC] flex items-center justify-center shrink-0 font-heading text-xs font-extrabold">
                          7
                        </div>
                        <div className="bg-white border border-[#E7DCE0] rounded-2xl rounded-bl-sm px-3.5 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm text-gray-600">
                          <span className="inline-flex gap-1" aria-hidden="true">
                            <span className="w-1.5 h-1.5 rounded-full bg-[#7B1E32] animate-bounce [animation-delay:-0.2s]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#7B1E32] animate-bounce [animation-delay:-0.1s]" />
                            <span className="w-1.5 h-1.5 rounded-full bg-[#7B1E32] animate-bounce" />
                          </span>
                          <span>Finding matching stays...</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Pinned Bottom Quick Chips + Elevated Composer */}
                <div className="shrink-0 bg-white border-t border-[#EAE0E3]">
                  {messages.length > 1 && (
                    <div className="max-w-4xl mx-auto w-full px-4 sm:px-8 pt-2 pb-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                      {FOLLOWUP_CHIPS.map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => send(chip.prompt)}
                          className="px-3.5 py-1.5 rounded-full border border-[#E5D5DA] bg-[#FAF7F8] hover:border-[#7B1E32] hover:bg-[#FDF2F4] text-[11px] sm:text-xs font-semibold text-[#5C1725] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="max-w-4xl mx-auto w-full px-4 sm:px-8 py-2.5 pb-[calc(0.65rem+env(safe-area-inset-bottom))]">
                    <div className="flex items-center gap-2 rounded-2xl border border-[#DDD0D4] bg-[#FAF8F8] pl-4 pr-1.5 py-1.5 focus-within:border-[#7B1E32] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#7B1E32]/12 transition-all">
                      <input
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && send()}
                        placeholder="Ask about Old GRA, villas, budgets..."
                        className="flex-1 h-10 bg-transparent text-base sm:text-sm text-[#0A0A0A] placeholder:text-gray-400 focus:outline-none min-w-0"
                      />
                      <button
                        type="button"
                        aria-label="Send message"
                        onClick={() => send()}
                        disabled={loading || !input.trim()}
                        className="w-10 h-10 rounded-xl bg-gradient-to-b from-[#8E0224] to-[#61010C] hover:from-[#9E052A] hover:to-[#700210] active:scale-95 text-white flex items-center justify-center shadow-xs transition-all duration-150 disabled:opacity-35 disabled:cursor-not-allowed shrink-0 cursor-pointer"
                      >
                        <Send size={15} />
                      </button>
                    </div>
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
            ? 'bg-gradient-to-b from-[#8E0224] to-[#61010C] text-white border-[#61010C] shadow-sm'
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
