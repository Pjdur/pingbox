'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { useRouter } from 'next/navigation';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function OwnerDashboard() {
  const [user, setUser] = useState<any>(null);
  const [site, setSite] = useState<any>(null);
  const [threads, setThreads] = useState<any[]>([]);
  const [selectedThread, setSelectedThread] = useState<any | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  // Customization state
  const [accentColor, setAccentColor] = useState('#2563eb');
  const [welcomeMessage, setWelcomeMessage] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);
  const [savedConfig, setSavedConfig] = useState(false);

  const router = useRouter();

  useEffect(() => {
    async function initDashboard() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push('/login');
        return;
      }
      setUser(user);

      let { data: userSites } = await supabase
        .from('sites')
        .select('*')
        .eq('owner_id', user.id)
        .limit(1);

      let currentSite = userSites?.[0];

      if (!currentSite) {
        const { data: newSite } = await supabase
          .from('sites')
          .insert({ owner_id: user.id, site_name: `${user.email?.split('@')[0]}'s Site` })
          .select('*')
          .single();
        currentSite = newSite;
      }

      setSite(currentSite);
      if (currentSite) {
        setAccentColor(currentSite.accent_color || '#2563eb');
        setWelcomeMessage(
          currentSite.welcome_message || "Send a message and we'll reply directly to your tracking link."
        );

        const { data: siteThreads } = await supabase
          .from('threads')
          .select('*')
          .eq('site_id', currentSite.id)
          .order('created_at', { ascending: false });

        setThreads(siteThreads || []);
      }
      setLoading(false);
    }

    initDashboard();
  }, [router]);

  useEffect(() => {
    if (!site) return;

    const threadChannel = supabase
      .channel('owner-threads')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'threads', filter: `site_id=eq.${site.id}` },
        (payload) => {
          setThreads((prev) => [payload.new, ...prev]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(threadChannel);
    };
  }, [site]);

  useEffect(() => {
    if (!selectedThread) return;

    const messageChannel = supabase
      .channel(`owner-messages-${selectedThread.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages', filter: `thread_id=eq.${selectedThread.id}` },
        (payload) => {
          setMessages((prev) => {
            if (prev.some((m) => m.id === payload.new.id)) return prev;
            return [...prev, payload.new];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(messageChannel);
    };
  }, [selectedThread]);

  const selectThread = async (thread: any) => {
    setSelectedThread(thread);
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('thread_id', thread.id)
      .order('created_at', { ascending: true });

    setMessages(data || []);
  };

  const sendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedThread) return;

    const bodyText = replyText.trim();
    setReplyText('');

    await supabase.from('messages').insert({
      thread_id: selectedThread.id,
      sender_type: 'owner',
      body: bodyText,
    });
  };

  const saveWidgetSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!site) return;
    setSavingConfig(true);

    const { error } = await supabase
      .from('sites')
      .update({
        accent_color: accentColor,
        welcome_message: welcomeMessage,
      })
      .eq('id', site.id);

    setSavingConfig(false);
    if (!error) {
      setSavedConfig(true);
      setTimeout(() => setSavedConfig(false), 2000);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push('/login');
  };

  const embedCode = `<iframe src="${typeof window !== 'undefined' ? window.location.origin : ''}/widget?site_id=${site?.id}" width="100%" height="450px" style="border:none; border-radius:12px;"></iframe>`;

  const copyEmbedCode = () => {
    navigator.clipboard.writeText(embedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return <div className="p-12 text-center text-gray-400 font-sans">Loading your inbox...</div>;
  }

  return (
    <div className="flex h-screen bg-gray-50 font-sans">
      {/* Sidebar Inbox List */}
      <div className="w-80 bg-white border-r flex flex-col">
        <div className="p-4 border-b flex items-center justify-between">
          <div>
            <h1 className="text-sm font-bold text-gray-900 truncate">{site?.site_name}</h1>
            <p className="text-[11px] text-gray-500 truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="text-xs text-gray-500 hover:text-red-600 font-medium px-2 py-1 border rounded transition"
          >
            Log out
          </button>
        </div>

        {/* Embed Code Box with Copy Button */}
        <div className="p-3 bg-gray-50 border-b">
          <div className="flex items-center justify-between mb-1">
            <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Your Embed Code</span>
            <button
              onClick={copyEmbedCode}
              className="text-[10px] bg-blue-50 text-blue-600 hover:bg-blue-100 font-medium px-2 py-0.5 rounded transition"
            >
              {copied ? 'Copied!' : 'Copy Code'}
            </button>
          </div>
          <code className="text-[10px] text-gray-600 bg-white p-1.5 rounded border block select-all truncate">
            {embedCode}
          </code>
        </div>

        {/* Widget Appearance Customizer */}
        <form onSubmit={saveWidgetSettings} className="p-3 bg-white border-b space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wider">Widget Style</span>
            <a
              href={`/widget?site_id=${site?.id}`}
              target="_blank"
              rel="noreferrer"
              className="text-[10px] text-blue-600 hover:underline font-medium"
            >
              Preview ↗
            </a>
          </div>

          <div className="flex items-center justify-between gap-2">
            <label className="text-xs text-gray-600">Accent Color</label>
            <div className="flex items-center gap-1.5">
              <input
                type="color"
                value={accentColor}
                onChange={(e) => setAccentColor(e.target.value)}
                className="w-6 h-6 rounded border cursor-pointer p-0 bg-transparent"
              />
              <span className="text-[11px] font-mono text-gray-500 uppercase">{accentColor}</span>
            </div>
          </div>

          <div>
            <label className="text-xs text-gray-600 block mb-1">Greeting Text</label>
            <input
              type="text"
              value={welcomeMessage}
              onChange={(e) => setWelcomeMessage(e.target.value)}
              placeholder="Say hello..."
              className="w-full px-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="w-full py-1.5 bg-gray-900 hover:bg-gray-800 text-white text-xs font-medium rounded transition disabled:opacity-50"
          >
            {savingConfig ? 'Saving...' : savedConfig ? 'Saved!' : 'Save Style'}
          </button>
        </form>

        {/* Threads List */}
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
            <div className="p-6 text-center text-xs text-gray-400 leading-relaxed">
              No messages yet. Drop your widget snippet onto your website to start chatting with visitors!
            </div>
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
                <p className="text-xs text-gray-500">{selectedThread.visitor_email || 'Anonymous visitor'}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {messages.map((m, idx) => {
                const isOwner = m.sender_type === 'owner';
                return (
                  <div key={idx} className={`flex flex-col ${isOwner ? 'items-end' : 'items-start'}`}>
                    <div
                      style={isOwner ? { backgroundColor: accentColor } : undefined}
                      className={`max-w-md p-3 rounded-2xl text-sm shadow-sm ${
                        isOwner
                          ? 'text-white rounded-br-none'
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
                placeholder="Write a reply..."
                className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                style={{ backgroundColor: accentColor }}
                className="hover:opacity-90 text-white px-5 py-2 rounded-lg text-sm font-medium transition shadow-sm"
              >
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
            Select a conversation from the sidebar to view messages
          </div>
        )}
      </div>
    </div>
  );
}