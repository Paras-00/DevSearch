import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { 
  Mail, 
  Send, 
  Inbox, 
  Trash2, 
  PlusCircle, 
  Reply, 
  X
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.detail || fallback;

export default function MessagesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState('inbox'); // 'inbox' | 'sent'
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [unreadOnly, setUnreadOnly] = useState(false);

  // New / Reply Modal
  const [composeModalOpen, setComposeModalOpen] = useState(false);
  const [composeData, setComposeData] = useState({ recipient_id: '', recipient_name: '', subject: '', body: '' });
  const [developers, setDevelopers] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const openMessage = useCallback(async (msg) => {
    try {
      const res = await api.get(`/v1/messages/${msg.id}/`);
      setSelectedMessage(res.data);
      setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, is_read: true } : m));
      window.dispatchEvent(new Event('notifications:refresh'));
    } catch {
      setSelectedMessage(msg);
    }
  }, []);

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('box', tab);
      if (unreadOnly) params.append('unread', 'true');
      const res = await api.get(`/v1/messages/?${params.toString()}`);
      const list = res.data.results || res.data || [];
      setMessages(list);
      if (list.length > 0) {
        openMessage(list[0]);
      } else {
        setSelectedMessage(null);
      }
    } catch (err) {
      console.error('Error fetching messages:', err);
      toast.error(getErrorMessage(err, 'Failed to load messages'));
    } finally {
      setLoading(false);
    }
  }, [tab, unreadOnly, openMessage]);

  const fetchDevelopers = useCallback(async () => {
    try {
      const res = await api.get('/v1/users/profiles/');
      const devList = (res.data.results || res.data || []).filter(d => d.id !== user?.id);
      setDevelopers(devList);
    } catch (err) {
      console.error('Error fetching devs:', err);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchMessages();
    fetchDevelopers();
  }, [fetchMessages, fetchDevelopers]);

  // Listen to WebSocket new_message pushes
  useEffect(() => {
    const handleNewWsMessage = (e) => {
      if (tab === 'inbox' && e.detail) {
        setMessages((prev) => {
          if (prev.some((m) => m.id === e.detail.id)) return prev;
          return [e.detail, ...prev];
        });
      }
    };
    window.addEventListener('ws:new_message', handleNewWsMessage);
    return () => window.removeEventListener('ws:new_message', handleNewWsMessage);
  }, [tab]);

  // Pre-open compose modal if ?to=<profile_id> is present in URL
  useEffect(() => {
    const toId = searchParams.get('to');
    if (toId) {
      setComposeData((prev) => ({ ...prev, recipient_id: toId }));
      setComposeModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleDelete = async (msgId) => {
    if (!window.confirm('Are you sure you want to delete this message?')) return;
    try {
      await api.delete(`/v1/messages/${msgId}/`);
      toast.info('Message deleted');
      setMessages(prev => prev.filter(m => m.id !== msgId));
      if (selectedMessage?.id === msgId) {
        setSelectedMessage(null);
      }
      window.dispatchEvent(new Event('notifications:refresh'));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete message'));
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!composeData.recipient_id) {
      toast.error('Please select a recipient');
      return;
    }
    if (!composeData.body.trim()) {
      toast.error('Message content cannot be blank');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/v1/messages/', {
        recipient_id: composeData.recipient_id,
        subject: composeData.subject || '(No Subject)',
        body: composeData.body,
      });
      toast.success('Message sent successfully!');
      setComposeModalOpen(false);
      setComposeData({ recipient_id: '', recipient_name: '', subject: '', body: '' });
      if (tab === 'sent') fetchMessages();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to send message'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleReply = (msg) => {
    const otherUser = tab === 'inbox' ? msg.sender : msg.recipient;
    setComposeData({
      recipient_id: otherUser?.id || '',
      recipient_name: otherUser?.name || otherUser?.username || '',
      subject: msg.subject?.startsWith('Re:') ? msg.subject : `Re: ${msg.subject || ''}`,
      body: `\n\n--- On ${new Date(msg.created).toLocaleString()} wrote ---\n> ${msg.body.slice(0, 150)}...`
    });
    setComposeModalOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-in fade-in-50 duration-200">
      
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Mail className="w-6 h-6 text-brand-500" />
            <span>Developer Messaging</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Direct communication with creators, collaborators, and recruiters across DevSearch.
          </p>
        </div>

        <button
          onClick={() => {
            setComposeData({ recipient_id: '', recipient_name: '', subject: '', body: '' });
            setComposeModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold text-xs shadow-md transition-all self-start sm:self-auto"
        >
          <PlusCircle className="w-4 h-4" />
          <span>Compose Message</span>
        </button>
      </div>

      {/* Tabs & Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setTab('inbox'); setSelectedMessage(null); }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              tab === 'inbox'
                ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Inbox className="w-3.5 h-3.5" />
            <span>Inbox</span>
          </button>
          <button
            onClick={() => { setTab('sent'); setSelectedMessage(null); }}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all ${
              tab === 'sent'
                ? 'bg-brand-500/10 text-brand-600 dark:text-brand-400 border border-brand-500/20'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Sent Messages</span>
          </button>
        </div>

        {tab === 'inbox' && (
          <label className="flex items-center gap-2 text-xs text-slate-500 cursor-pointer">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
              className="rounded border-slate-700 text-brand-600 focus:ring-brand-500"
            />
            <span>Unread only</span>
          </label>
        )}
      </div>

      {/* Message Two-Pane Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[550px]">
        
        {/* Messages List Column */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500">
            {tab === 'inbox' ? 'Received Messages' : 'Sent Messages'} ({messages.length})
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 overflow-y-auto max-h-[600px] flex-1">
            {loading ? (
              <div className="p-8 text-center text-xs text-slate-400 animate-pulse">
                Loading messages...
              </div>
            ) : messages.length === 0 ? (
              <div className="p-12 text-center text-xs text-slate-400 space-y-2">
                <Mail className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
                <p>No messages in {tab}.</p>
              </div>
            ) : (
              messages.map(msg => {
                const partner = tab === 'inbox' ? msg.sender : msg.recipient;
                const isSelected = selectedMessage?.id === msg.id;
                return (
                  <button
                    key={msg.id}
                    onClick={() => openMessage(msg)}
                    className={`w-full text-left p-4 transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'bg-brand-500/10 dark:bg-brand-500/15 border-l-4 border-brand-500'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <img
                      src={partner?.profile_image || '/static/images/profiles/user-default.png'}
                      alt={partner?.name || 'User'}
                      className="w-9 h-9 rounded-full object-cover bg-slate-200 dark:bg-slate-800 flex-shrink-0"
                      onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className={`text-xs truncate ${!msg.is_read && tab === 'inbox' ? 'font-bold text-slate-900 dark:text-white' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
                          {partner?.name || partner?.username || msg.name || 'Developer'}
                        </span>
                        <span className="text-[10px] text-slate-400 flex-shrink-0">
                          {new Date(msg.created).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <p className={`text-xs truncate ${!msg.is_read && tab === 'inbox' ? 'font-semibold text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-400'}`}>
                        {msg.subject || '(No subject)'}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate">
                        {msg.body}
                      </p>
                    </div>

                    {!msg.is_read && tab === 'inbox' && (
                      <span className="w-2 h-2 rounded-full bg-brand-500 flex-shrink-0 mt-1" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Selected Message Detail Column */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between">
          {selectedMessage ? (
            <div className="space-y-6 flex-1">
              <div className="flex items-start justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <img
                    src={(tab === 'inbox' ? selectedMessage.sender : selectedMessage.recipient)?.profile_image || '/static/images/profiles/user-default.png'}
                    alt="Avatar"
                    className="w-12 h-12 rounded-full object-cover bg-slate-200 dark:bg-slate-800"
                    onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                  />
                  <div>
                    <h2 className="font-bold text-base text-slate-900 dark:text-white">
                      {selectedMessage.subject || '(No subject)'}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {tab === 'inbox' ? 'From: ' : 'To: '}
                      <Link
                        to={`/profile/${(tab === 'inbox' ? selectedMessage.sender : selectedMessage.recipient)?.id}`}
                        className="font-medium text-brand-500 hover:underline"
                      >
                        {(tab === 'inbox' ? selectedMessage.sender : selectedMessage.recipient)?.name || selectedMessage.name}
                      </Link>
                      {' '}&bull; {new Date(selectedMessage.created).toLocaleString()}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleReply(selectedMessage)}
                    className="p-2 rounded-lg text-slate-500 hover:text-brand-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Reply"
                  >
                    <Reply className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(selectedMessage.id)}
                    className="p-2 rounded-lg text-slate-500 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    title="Delete message"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                {selectedMessage.body}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400 space-y-3">
              <Mail className="w-12 h-12 text-slate-300 dark:text-slate-700" />
              <p className="text-sm">Select a message from the list to view its contents.</p>
            </div>
          )}
        </div>

      </div>

      {/* Compose Message Modal */}
      {composeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in-50">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Send className="w-4 h-4 text-brand-500" />
                <span>Compose Message</span>
              </h3>
              <button
                onClick={() => setComposeModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSendMessage} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Recipient Developer *
                </label>
                <select
                  value={composeData.recipient_id}
                  onChange={(e) => setComposeData({ ...composeData, recipient_id: e.target.value })}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                >
                  <option value="">Select a developer...</option>
                  {developers.map(d => (
                    <option key={d.id} value={d.id}>{d.name || d.username} (@{d.username})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  placeholder="e.g. Question regarding your React project"
                  value={composeData.subject}
                  onChange={(e) => setComposeData({ ...composeData, subject: e.target.value })}
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Message Content *
                </label>
                <textarea
                  rows={6}
                  placeholder="Write your direct message here..."
                  value={composeData.body}
                  onChange={(e) => setComposeData({ ...composeData, body: e.target.value })}
                  required
                  className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl p-3 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setComposeModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-md disabled:opacity-50 flex items-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
