/**
 * Host Messages — chat with guests
 */
import { useState, useEffect, useRef } from 'react';
import { Send, Loader2, Search, ArrowLeft, UserCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { api } from '@/services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function HostMessages() {
  const [conversations, setConversations] = useState<any[]>([]);
  const [activeConv, setActiveConv] = useState<string | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMsg, setNewMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [view, setView] = useState<'list' | 'chat'>('list');
  const chatRef = useRef<HTMLDivElement>(null);
  const user = api.getStoredUser();

  useEffect(() => {
    api.getHostMessages().then(data => setConversations(data.conversations || [])).finally(() => setLoading(false));
  }, []);

  const openConversation = async (convId: string) => {
    setActiveConv(convId);
    setView('chat');
    try {
      const data = await api.getHostConversation(convId);
      setMessages(data.messages || []);
      setTimeout(() => chatRef.current?.scrollTo(0, chatRef.current.scrollHeight), 100);
    } catch (err) { console.error(err); }
  };

  const sendMessage = async () => {
    if (!newMsg.trim() || !activeConv) return;
    setSending(true);
    try {
      const conv = conversations.find((c: any) => c.id === activeConv);
      const recipientId = conv?.guest_id;
      const data = await api.sendHostMessage({
        conversation_id: activeConv,
        content: newMsg,
        recipient_id: recipientId,
      });
      setMessages(prev => [...prev, data.message]);
      setNewMsg('');
      setTimeout(() => chatRef.current?.scrollTo(0, chatRef.current.scrollHeight), 100);
    } catch (err) { console.error(err); }
    finally { setSending(false); }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2 className="animate-spin text-orange-500" size={32} />
      </div>
    );
  }

  return (
    <div className="flex gap-6 h-[calc(100vh-200px)] min-h-[500px]">
      {/* Conversations List */}
      <div className={cn(
        "bg-white rounded-2xl border border-gray-100 overflow-hidden flex flex-col",
        view === 'chat' ? 'hidden sm:flex sm:w-80' : 'w-full sm:w-80'
      )}>
        <div className="p-4 border-b border-gray-100">
          <h3 className="font-bold text-slate-900">Messages</h3>
        </div>
        <div className="overflow-y-auto flex-1">
          {conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-6">
              <UserCircle size={40} className="text-gray-300 mb-3" />
              <p className="text-sm text-gray-500 text-center">No conversations yet</p>
              <p className="text-xs text-gray-400 text-center mt-1">Messages from guests will appear here</p>
            </div>
          ) : (
            conversations.map((c: any) => (
              <button key={c.id} onClick={() => openConversation(c.id)}
                className={cn("w-full text-left p-4 hover:bg-gray-50 transition-colors border-b border-gray-50",
                  activeConv === c.id && "bg-orange-50 border-l-2 border-l-orange-500")}>
                <p className="font-semibold text-sm text-slate-900 truncate">{c.subject || 'Conversation'}</p>
                <p className="text-xs text-gray-400 mt-1 truncate">{c.last_message || 'No messages'}</p>
              </button>
            ))
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className={cn(
        "flex-1 bg-white rounded-2xl border border-gray-100 flex flex-col overflow-hidden",
        view === 'list' && 'hidden sm:flex'
      )}>
        {activeConv ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-gray-100 flex items-center gap-3">
              <button onClick={() => setView('list')} className="sm:hidden p-1 rounded-lg hover:bg-gray-100">
                <ArrowLeft size={18} className="text-gray-500" />
              </button>
              <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                <UserCircle size={18} className="text-orange-600" />
              </div>
              <p className="font-bold text-sm text-slate-900">{conversations.find(c => c.id === activeConv)?.subject || 'Chat'}</p>
            </div>

            {/* Messages */}
            <div ref={chatRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m: any) => {
                const isMe = m.sender_id === user?.id;
                return (
                  <div key={m.id} className={cn("flex", isMe ? "justify-end" : "justify-start")}>
                    <div className={cn("max-w-[75%] px-4 py-2.5 rounded-2xl text-sm",
                      isMe ? "bg-orange-500 text-white rounded-br-md" : "bg-gray-100 text-slate-800 rounded-bl-md")}>
                      {m.content}
                      <p className={cn("text-xs mt-1", isMe ? "text-orange-100" : "text-gray-400")}>
                        {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Input */}
            <form onSubmit={e => { e.preventDefault(); sendMessage(); }}
              className="p-4 border-t border-gray-100 flex gap-2">
              <Input value={newMsg} onChange={e => setNewMsg(e.target.value)}
                placeholder="Type a message..." className="flex-1 h-11 rounded-xl border-gray-200"
                onKeyDown={e => e.key === 'Enter' && !e.shiftKey && sendMessage()} />
              <Button type="submit" disabled={sending || !newMsg.trim()}
                className="bg-orange-500 hover:bg-orange-600 text-white rounded-xl px-4">
                {sending ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
              </Button>
            </form>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full">
            <UserCircle size={64} className="text-gray-200 mb-4" />
            <p className="text-lg font-semibold text-gray-400">Select a conversation</p>
            <p className="text-sm text-gray-300 mt-1">Choose a conversation from the list to start chatting</p>
          </div>
        )}
      </div>
    </div>
  );
}
