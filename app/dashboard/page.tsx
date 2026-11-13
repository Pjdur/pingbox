'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function OwnerDashboard() {
  const [threads, setThreads] = useState<any[]>([]);
  const [selectedThread, setSelectedThread] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');

  useEffect(() => {
    async function loadThreads() {
      const { data, error } = await supabase
        .from('threads')
        .select('*')
        .order('created_at', { ascending: false });

      if (!error && data) {
        setThreads(data);
      }
    }
    loadThreads();
  }, []);

  const selectThread = async (thread: any) => {
    setSelectedThread(thread);
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('thread_id', thread.id)
      .order('created_at', { ascending: true });
    
    if (data) setMessages(data);
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedThread) return;

    const bodyText = replyText.trim();
    setReplyText('');

    const { error } = await supabase.from('messages').insert({
      thread_id: selectedThread.id,
      sender_type: 'owner',
      body: bodyText,
    });

    if (!error) {
      setMessages((prev) => [...prev, { sender_type: 'owner', body: bodyText, created_at: new Date() }]);
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 font-sans">
      {/* Sidebar Inbox List */}
      <div className="w-80 bg-white border-r flex flex-col">
        <div className="p-4 border-b">
          <h1 className="text-lg font-bold text-gray-900">Owner Dashboard</h1>
          <p className="text-xs text-gray-500">Inbound static site messages</p>
        </div>
        <div className="flex-1 overflow-y-auto divide-y">
          {threads.map((t) => (
            <div
              key={t.id}
              onClick={() => selectThread(t)}
              className={`p-4 cursor-pointer transition ${
                selectedThread?.id === t.id ? 'bg-blue-50 border-l-4 border-blue-600' : 'hover:bg-gray-50'
              }`}
            >
              <p className="text-sm font-semibold text-gray-800 truncate">{t.subject || 'Inquiry'}</p>
              <p className="text-xs text-gray-500 truncate mt-0.5">{t.visitor_email || 'Anonymous visitor'}</p>
              <span className="text-[10px] text-gray-400 mt-2 block">
                {new Date(t.created_at).toLocaleDateString()}
              </span>
            </div>
          ))}
          {threads.length === 0 && (
            <div className="p-6 text-center text-sm text-gray-400">No messages yet. Try submitting one via `/widget`!</div>
          )}
        </div>
      </div>

      {/* Main Conversation Window */}
      <div className="flex-1 flex flex-col">
        {selectedThread ? (
          <>
            <div className="p-4 bg-white border-b flex items-center justify-between">
              <div>
                <h2 className="font-bold text-gray-800 text-sm">{selectedThread.subject}</h2>
                <p className="text-xs text-gray-500">{selectedThread.visitor_email || 'Anonymous'}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {messages.map((m, idx) => {
                const isOwner = m.sender_type === 'owner';
                return (
                  <div key={idx} className={`flex flex-col ${isOwner ? 'items-end' : 'items-start'}`}>
                    <div
                      className={`max-w-md p-3 rounded-2xl text-sm shadow-sm ${
                        isOwner
                          ? 'bg-blue-600 text-white rounded-br-none'
                          : 'bg-white border text-gray-800 rounded-bl-none'
                      }`}
                    >
                      {m.body}
                    </div>
                  </div>
                );
              })}
            </div>

            <form onSubmit={sendReply} className="p-4 bg-white border-t flex gap-2">
              <input
                type="text"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type your reply as site owner..."
                className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-lg text-sm font-medium transition"
              >
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
            Select a thread from the inbox to view the conversation
          </div>
        )}
      </div>
    </div>
  );
}