import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { Search, Trash2, Mail, Phone, Calendar, RefreshCw, Tag } from 'lucide-react';

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  message: string;
  created_at: string;
}

// Parses "Subject: XYZ\n\nActual message..." into { subject, body }
function parseMessage(raw: string): { subject: string; body: string } {
  if (!raw) return { subject: '', body: '' };
  const subjectPrefix = 'Subject: ';
  if (raw.startsWith(subjectPrefix)) {
    const newlineIdx = raw.indexOf('\n\n');
    if (newlineIdx !== -1) {
      const subject = raw.slice(subjectPrefix.length, newlineIdx).trim();
      const body = raw.slice(newlineIdx + 2).trim();
      return { subject, body };
    }
  }
  return { subject: '', body: raw };
}

export default function ContactManager() {
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchMessages = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('contact_messages')
      .select('id, name, email, phone, message, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      showToast(`Failed to load messages: ${error.message}`, 'error');
    } else {
      setMessages(data || []);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchMessages();

    // Set up Realtime subscription to automatically refresh messages
    const channel = supabase
      .channel('public:contact_messages')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'contact_messages' }, () => {
        fetchMessages();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const deleteMessage = async (id: string) => {
    const confirmDelete = window.confirm('Are you sure you want to delete this message?');
    if (!confirmDelete) return;

    const { error } = await supabase
      .from('contact_messages')
      .delete()
      .eq('id', id);

    if (error) {
      showToast(error.message, 'error');
    } else {
      showToast('Message deleted successfully', 'success');
      setMessages(messages.filter((m) => m.id !== id));
    }
  };

  const filteredMessages = messages.filter((m) => {
    const query = searchQuery.toLowerCase();
    const { subject, body } = parseMessage(m.message);
    return (
      m.name?.toLowerCase().includes(query) ||
      m.email?.toLowerCase().includes(query) ||
      m.phone?.toLowerCase().includes(query) ||
      subject.toLowerCase().includes(query) ||
      body.toLowerCase().includes(query)
    );
  });

  return (
    <div className="relative">
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-6 py-3 rounded-xl shadow-lg text-white font-semibold flex items-center gap-2 animate-in slide-in-from-top-2 ${toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'}`}>
          {toast.message}
        </div>
      )}

      <div className="flex items-center justify-between mb-8">
        <h1 className="text-4xl font-bold">Contact Messages</h1>
        <button
          onClick={fetchMessages}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 rounded-xl border border-[#1A2340] text-white/70 hover:text-white hover:bg-white/5 transition-all disabled:opacity-50"
          title="Refresh messages"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="mb-6 p-6 border rounded-3xl bg-[#0D1426] border-[#1A2340] shadow-sm">
        <div className="relative">
          <Search className="absolute left-4 top-3.5 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search by name, email, phone, subject, or message..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full border border-[#1E2D4A] rounded-xl pl-12 pr-4 py-3 bg-[#050816] text-white placeholder-gray-400 outline-none focus:border-brand-purple focus:ring-2 focus:ring-brand-purple/20 transition-all shadow-inner"
          />
        </div>
      </div>

      <div className="mb-4 text-sm text-white/40">
        {loading ? 'Loading...' : `${filteredMessages.length} message${filteredMessages.length !== 1 ? 's' : ''} found`}
      </div>

      {loading ? (
        <div className="text-center py-16 text-white/50">Loading messages...</div>
      ) : (
        <div className="space-y-4">
          {filteredMessages.map((msg) => {
            const { subject, body } = parseMessage(msg.message);
            const date = new Date(msg.created_at);
            const dateStr = date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
            const timeStr = date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });

            return (
              <div
                key={msg.id}
                className="border border-[#1A2340] rounded-3xl p-6 bg-[#0D1426] hover:border-[#1E2D4A] transition-colors shadow-sm flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-xl font-bold text-white mb-1">{msg.name}</h3>

                    {subject && (
                      <div className="flex items-center gap-2 mb-3">
                        <Tag size={13} className="text-brand-purple shrink-0" />
                        <span className="text-sm font-semibold text-brand-purple">{subject}</span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-4 text-sm text-white/60 bg-[#050816] p-4 rounded-xl border border-[#1A2340]">
                      <div className="flex items-center gap-2">
                        <Mail size={14} className="text-brand-purple" />
                        <a
                          href={`mailto:${msg.email}`}
                          className="hover:text-brand-purple transition-colors truncate block max-w-[200px]"
                          title={msg.email}
                        >
                          {msg.email}
                        </a>
                      </div>
                      {msg.phone && (
                        <div className="flex items-center gap-2">
                          <Phone size={14} className="text-brand-pink" />
                          <a href={`tel:${msg.phone}`} className="hover:text-brand-pink transition-colors">
                            {msg.phone}
                          </a>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <Calendar size={14} className="text-brand-orange" />
                        <span>{dateStr}</span>
                        <span className="text-white/30">·</span>
                        <span>{timeStr}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteMessage(msg.id)}
                    className="p-2.5 rounded-xl border border-red-500/20 text-red-400 bg-red-500/10 hover:bg-red-500/20 hover:text-red-300 transition-all flex items-center justify-center shrink-0"
                    title="Delete message"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>

                <div className="bg-[#050816] p-5 rounded-2xl border border-[#1A2340]/60 text-sm leading-relaxed text-white/80 whitespace-pre-wrap">
                  {body || msg.message}
                </div>
              </div>
            );
          })}

          {filteredMessages.length === 0 && (
            <div className="text-center py-16 border border-[#1A2340] rounded-3xl bg-[#0D1426] text-white/50 shadow-sm">
              No messages found.
            </div>
          )}
        </div>
      )}
    </div>
  );
}