/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Send, X, Sparkles, ChevronRight, Home, MapPin, Search,
  Volume2, VolumeX, MessageSquare
} from 'lucide-react';
import { api } from '@/services/api';
import { cn } from '@/lib/utils';
import { cleanMarkdown, cleanForVoice } from '@/utils/text';

interface Msg {
  role: 'user' | 'assistant';
  content: string;
  propertyId?: string;
}

const WELCOME: Msg = {
  role: 'assistant',
  content: "I'm 7 — your 7even Homes concierge. Tell me what you're looking for in Port Harcourt and I'll find it.",
};

const QUICK_PROMPTS = [
  { icon: Home, label: 'Find a shortlet', prompt: 'Show me shortlets in Port Harcourt' },
  { icon: MapPin, label: 'Old GRA area', prompt: 'Properties in Old GRA' },
  { icon: Search, label: 'Under ₦5M', prompt: 'Properties under 5 million' },
];

function extractPropertyIds(text: string): string[] {
  return [...text.matchAll(/\(id:([0-9a-zA-Z-]+)\)/g)].map(m => m[1]);
}

function propertyLink(content: string): React.ReactNode[] {
  const parts = content.split(/(\(id:[0-9a-zA-Z-]+\))/g);
  return parts.map((part, i) => {
    const m = part.match(/^\(id:([0-9a-zA-Z-]+)\)$/);
    if (m) {
      return (
        <Link
          key={i}
          to={`/listing/${m[1]}`}
          className="inline-flex items-center gap-1 text-[#b94700] font-semibold hover:underline"
        >
          View property <ChevronRight size={12} />
        </Link>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

export default function Ask7Widget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([WELCOME]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, loading]);

  const speak = (text: string) => {
    if (!voiceEnabled || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(cleanForVoice(text));
    u.rate = 0.95;
    u.pitch = 1.05;
    window.speechSynthesis.speak(u);
  };

  const send = async (override?: string) => {
    const text = (override ?? input).trim();
    if (!text || loading) return;
    setInput('');
    const userMsg: Msg = { role: 'user', content: text };
    setMessages(prev => [...prev, userMsg]);
    setLoading(true);

    try {
      const { reply } = await api.aiChat(
        [...messages.filter(m => m !== WELCOME), userMsg].map(m => ({ role: m.role, content: m.content }))
      );
      const ids = extractPropertyIds(reply);
      const cleanReply = cleanMarkdown(reply);
      const botMsg: Msg = { role: 'assistant', content: cleanReply, propertyId: ids[0] };
      setMessages(prev => [...prev, botMsg]);
      speak(reply);
    } catch (e: any) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: `I hit a small snag — ${e.message || 'please try again'}.`,
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label="Ask 7 concierge"
        className={cn(
          "flex items-center gap-1.5 h-10 px-3.5 rounded-full text-xs font-semibold transition-colors whitespace-nowrap shrink-0 border cursor-pointer",
          open
            ? "bg-[#b94700] text-white border-[#b94700]"
            : "bg-white text-[#0A0A0A] border-gray-200 hover:bg-[#F8F7F4]"
        )}
      >
        <MessageSquare size={14} className={open ? "text-white" : "text-[#b94700]"} />
        <span className="hidden sm:inline">Ask 7</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 top-12 z-[90] w-[calc(100vw-2rem)] sm:w-[400px] max-h-[calc(100vh-120px)] flex flex-col bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#b94700] text-white flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Sparkles size={16} className="text-white" />
                </div>
                <div>
                  <p className="text-sm font-semibold leading-tight">7even Concierge</p>
                  <p className="text-xs text-white/85">Port Harcourt property guide</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={voiceEnabled ? 'Mute concierge voice' : 'Enable concierge voice'}
                  onClick={() => setVoiceEnabled(!voiceEnabled)}
                  className="p-2 rounded-lg hover:bg-white/15 text-white/85 hover:text-white transition-colors"
                >
                  {voiceEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </button>
                <button
                  type="button"
                  aria-label="Close concierge"
                  onClick={() => setOpen(false)}
                  className="p-2 rounded-lg hover:bg-white/15 text-white/85 hover:text-white transition-colors"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 min-h-[220px] bg-[#FDFDFC]">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={cn("flex gap-2", m.role === 'user' ? "justify-end" : "justify-start")}
                >
                  {m.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-lg bg-[#b94700] flex items-center justify-center shrink-0 mt-0.5 text-white text-xs font-bold">
                      7
                    </div>
                  )}
                  <div className={cn(
                    "max-w-[82%] px-3.5 py-2.5 text-[13px] leading-relaxed",
                    m.role === 'user'
                      ? "bg-[#2C3E50] text-white rounded-2xl rounded-br-sm"
                      : "bg-white border border-gray-200 text-gray-800 rounded-2xl rounded-bl-sm"
                  )}>
                    {m.role === 'assistant' ? propertyLink(m.content) : m.content}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#b94700] flex items-center justify-center shrink-0 mt-0.5 text-white text-xs font-bold">
                    7
                  </div>
                  <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-4 py-2.5 text-xs text-gray-500">
                    Searching listings...
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {messages.length <= 1 && (
              <div className="px-4 pb-3 space-y-2 bg-[#FDFDFC] shrink-0">
                {QUICK_PROMPTS.map((qp) => (
                  <button
                    key={qp.label}
                    type="button"
                    onClick={() => send(qp.prompt)}
                    className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white hover:bg-[#F8F7F4] transition-colors text-left"
                  >
                    <div className="w-7 h-7 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
                      <qp.icon size={14} className="text-[#b94700]" />
                    </div>
                    <span className="text-xs font-semibold text-gray-800">{qp.label}</span>
                    <ChevronRight size={12} className="text-gray-400 ml-auto" />
                  </button>
                ))}
              </div>
            )}

            <div className="p-3 border-t border-gray-200 bg-white flex gap-2 shrink-0">
              <input
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && send()}
                placeholder="Ask about homes, neighborhoods, pricing..."
                className="flex-1 h-10 px-3.5 rounded-xl border border-gray-200 text-[13px] focus:outline-none focus:border-[#b94700] bg-[#FDFDFC] focus:bg-white transition-colors"
              />
              <button
                type="button"
                aria-label="Send message"
                onClick={() => send()}
                disabled={loading || !input.trim()}
                className="w-10 h-10 rounded-xl bg-[#b94700] hover:bg-[#9e3c00] text-white flex items-center justify-center transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <Send size={15} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
