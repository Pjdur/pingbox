'use client';

import { useState, useEffect, Suspense } from 'react';
import { useParams } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

interface Message {
  id: string;
  sender_type: 'visitor' | 'owner';
  body: string;
  created_at: string;
}

function ChatContent() {
  const params = useParams();
  const threadId = params.id as string;

  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!threadId) return;

    async function fetchMessages() {
      const { data, error } = await supabase
        .from('messages')
        .select('*')
        .eq('thread_id', threadId)
        .order('created_at', { ascending: true });

      if (!error && data) {
        setMessages(data);
      }
      setLoading(false);
    }

    fetchMessages();

    const channel = supabase
      .channel(`thread-${threadId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `thread_id=eq.${threadId}`,
        },
        (payload) => {
          setMessages((prev) => {
            // Prevent duplicate entries if optimistic update already added it
            if (prev.some(m => m.id === payload.new.id)) return prev;
            return [...prev, payload.new as Message];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [threadId]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !threadId) return;

    const bodyText = newMessage.trim();
    setNewMessage('');

    await supabase.from('messages').insert({
      thread_id: threadId,
      sender_type: 'visitor',
      body: bodyText,
    });
  };

  if (loading) {
    return <div className="p-12 text-center text-gray-400 font-sans">Loading conversation...</div>;
  }

  return (
    <div className="max-w-xl mx-auto p-4 flex flex-col h-screen font-sans">
      <header className="py-3 border-b mb-4 flex items-center justify-between">
        <h1 className="font-bold text-gray-800 text-md">Live Support Chat</h1>
        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Active Thread</span>
      </header>

      <div className="flex-1 overflow-y-auto space-y-3 pr-2 mb-4">
        {messages.map((msg) => {
          const isVisitor = msg.sender_type === 'visitor';
          return (
            <div key={msg.id || Math.random()} className={`flex flex-col ${isVisitor ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[80%] p-3 rounded-2xl text-sm shadow-sm ${
                  isVisitor
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-gray-100 text-gray-800 rounded-bl-none'
                }`}
              >
                {msg.body}
              </div>
              <span className="text-[10px] text-gray-400 mt-1 px-1">
                {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          );
        })}
      </div>

      <form onSubmit={handleSend} className="flex gap-2 bg-white p-2 border rounded-xl shadow-sm">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          placeholder="Type your message..."
          className="flex-1 px-3 py-2 text-sm focus:outline-none"
        />
        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition"
        >
          Send
        </button>
      </form>
    </div>
  );
}

export default function VisitorChatPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-gray-400 font-sans">Loading chat...</div>}>
      <ChatContent />
    </Suspense>
  );
}