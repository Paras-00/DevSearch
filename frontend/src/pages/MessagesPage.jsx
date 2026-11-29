import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Mail,
  Send,
  Inbox,
  Trash2,
  Plus,
  Reply,
  X,
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  PageShell,
  ModalShell,
  ConfirmDialog,
} from '../components/common/MotionPrimitives';
import { IconBadge, IconMessages } from '../components/common/TechIcons';

const getErrorMessage = (err, fallback) =>
  err?.response?.data?.error?.message || err?.response?.data?.detail || fallback;

export default function MessagesPage() {
  const { user } = useAuth();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tab, setTab] = useState('inbox');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [unreadOnly, setUnreadOnly] = useState(false);

  const [composeModalOpen, setComposeModalOpen] = useState(false);
  const [composeData, setComposeData] = useState({ recipient_id: '', recipient_name: '', subject: '', body: '' });
  const [developers, setDevelopers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState(null);

  const openMessage = useCallback(async (msg) => {
    try {
      const res = await api.get(`/v1/messages/${msg.id}/`);
      setSelectedMessage(res.data);
      setMessages((prev) => prev.map((m) => (m.id === msg.id ? { ...m, is_read: true } : m)));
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
      const devList = (res.data.results || res.data || []).filter((d) => d.id !== user?.id);
      setDevelopers(devList);
    } catch (err) {
      console.error('Error fetching devs:', err);
    }
  }, [user?.id]);

  useEffect(() => {
    fetchMessages();
    fetchDevelopers();
  }, [fetchMessages, fetchDevelopers]);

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

  useEffect(() => {
    const toId = searchParams.get('to');
    if (toId) {
      setComposeData((prev) => ({ ...prev, recipient_id: toId }));
      setComposeModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleDelete = async () => {
    if (!deleteTargetId) return;
    try {
      await api.delete(`/v1/messages/${deleteTargetId}/`);
      toast.info('Message deleted');
      setMessages((prev) => prev.filter((m) => m.id !== deleteTargetId));
      if (selectedMessage?.id === deleteTargetId) {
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
      body: `\n\n--- On ${new Date(msg.created).toLocaleString()} wrote ---\n> ${msg.body.slice(0, 150)}...`,
    });
    setComposeModalOpen(true);
  };

  const inputCls =
    'w-full bg-zinc-50 dark:bg-obsidian-950 border border-zinc-200 dark:border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15';

  return (
    <PageShell className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div className="flex items-center gap-4">
          <IconBadge tone="cyan" size="lg">
            <IconMessages className="w-6 h-6" />
          </IconBadge>
          <div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-cyan-600 dark:text-cyan-400">
              SYS.COMMS // WSS INBOX
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5 mt-0.5">
              Developer Messaging
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Direct communication with creators, collaborators, and builders across DevSearch.
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setComposeData({ recipient_id: '', recipient_name: '', subject: '', body: '' });
            setComposeModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl btn-aurora font-semibold text-xs transition-all self-start sm:self-auto active:scale-[0.97]"
        >
          <Plus className="w-4 h-4" />
          <span>Compose Message</span>
        </button>
      </div>

      {/* Tabs & Controls */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-zinc-100/80 dark:bg-white/[0.04] border border-zinc-200/80 dark:border-white/[0.06]">
          {[
            { id: 'inbox', label: 'Inbox', icon: Inbox },
            { id: 'sent', label: 'Sent', icon: Send },
          ].map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  setTab(t.id);
                  setSelectedMessage(null);
                }}
                className={`relative px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors ${
                  active ? 'text-zinc-950 dark:text-white' : 'text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="messages-active-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-lg bg-white dark:bg-obsidian-800 border border-zinc-200/80 dark:border-white/10 shadow-sm"
                  />
                )}
                <span className="relative z-10 flex items-center gap-2">
                  <Icon className={`w-3.5 h-3.5 ${active ? 'text-brand-500' : ''}`} />
                  <span>{t.label}</span>
                </span>
              </button>
            );
          })}
        </div>

        {tab === 'inbox' && (
          <label className="flex items-center gap-2 text-xs text-zinc-500 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={unreadOnly}
              onChange={(e) => setUnreadOnly(e.target.checked)}
              className="rounded border-zinc-400 text-brand-600 focus:ring-brand-500"
            />
            <span>Unread only</span>
          </label>
        )}
      </div>

      {/* Two-Pane Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[540px]">
        {/* List */}
        <div className="lg:col-span-5 surface-card rounded-2xl overflow-hidden flex flex-col">
          <div className="px-4 py-3 bg-zinc-50/80 dark:bg-white/[0.02] border-b border-zinc-200/80 dark:border-white/[0.06] text-[11px] font-mono font-semibold uppercase tracking-wider text-zinc-500">
            {tab === 'inbox' ? 'Received' : 'Sent'} ({messages.length})
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-white/[0.05] overflow-y-auto max-h-[600px] flex-1">
            {loading ? (
              <div className="p-6 space-y-3">
                {[1, 2, 3].map((i) => <div key={i} className="h-16 rounded-xl shimmer-block" />)}
              </div>
            ) : messages.length === 0 ? (
              <div className="p-12 text-center text-xs text-zinc-400 space-y-2">
                <Mail className="w-8 h-8 text-zinc-300 dark:text-zinc-700 mx-auto" />
                <p>No messages in {tab}.</p>
              </div>
            ) : (
              messages.map((msg) => {
                const partner = tab === 'inbox' ? msg.sender : msg.recipient;
                const isSelected = selectedMessage?.id === msg.id;
                return (
                  <button
                    key={msg.id}
                    onClick={() => openMessage(msg)}
                    className={`w-full text-left p-4 transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'bg-brand-500/10 border-l-2 border-brand-500'
                        : 'hover:bg-zinc-50 dark:hover:bg-white/[0.03]'
                    }`}
                  >
                    <img
                      src={partner?.profile_image || '/static/images/profiles/user-default.png'}
                      alt={partner?.name || 'User'}
                      className="w-9 h-9 rounded-full object-cover flex-shrink-0 ring-1 ring-zinc-200 dark:ring-white/10"
                      onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span
                          className={`text-xs truncate ${
                            !msg.is_read && tab === 'inbox'
                              ? 'font-bold text-zinc-900 dark:text-white'
                              : 'font-medium text-zinc-700 dark:text-zinc-300'
                          }`}
                        >
                          {partner?.name || partner?.username || msg.name || 'Developer'}
                        </span>
                        <span className="text-[10px] font-mono text-zinc-400 flex-shrink-0">
                          {new Date(msg.created).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                      <p
                        className={`text-xs truncate ${
                          !msg.is_read && tab === 'inbox'
                            ? 'font-semibold text-zinc-900 dark:text-zinc-100'
                            : 'text-zinc-600 dark:text-zinc-400'
                        }`}
                      >
                        {msg.subject || '(No subject)'}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">{msg.body}</p>
                    </div>

                    {!msg.is_read && tab === 'inbox' && (
                      <span className="w-2 h-2 rounded-full bg-brand-500 flex-shrink-0 mt-1.5" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Reader */}
        <div className="lg:col-span-7 surface-card rounded-2xl p-6 flex flex-col justify-between">
          {selectedMessage ? (
            <div className="space-y-6 flex-1">
              <div className="flex items-start justify-between pb-4 border-b border-zinc-200/70 dark:border-white/[0.06]">
                <div className="flex items-center gap-3">
                  <img
                    src={(tab === 'inbox' ? selectedMessage.sender : selectedMessage.recipient)?.profile_image || '/static/images/profiles/user-default.png'}
                    alt="Avatar"
                    className="w-12 h-12 rounded-xl object-cover ring-1 ring-zinc-200 dark:ring-white/10"
                    onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                  />
                  <div>
                    <h2 className="font-display font-bold text-base text-zinc-900 dark:text-white">
                      {selectedMessage.subject || '(No subject)'}
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {tab === 'inbox' ? 'From: ' : 'To: '}
                      <Link
                        to={`/profile/${(tab === 'inbox' ? selectedMessage.sender : selectedMessage.recipient)?.id}`}
                        className="font-semibold text-brand-600 dark:text-brand-400 hover:underline"
                      >
                        {(tab === 'inbox' ? selectedMessage.sender : selectedMessage.recipient)?.name || selectedMessage.name}
                      </Link>
                      {' '}&bull; <span className="font-mono text-[11px]">{new Date(selectedMessage.created).toLocaleString()}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => handleReply(selectedMessage)}
                    className="p-2 rounded-xl text-zinc-500 hover:text-brand-500 hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition-colors"
                    title="Reply"
                  >
                    <Reply className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTargetId(selectedMessage.id)}
                    className="p-2 rounded-xl text-zinc-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                    title="Delete message"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-sm text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap leading-relaxed">
                {selectedMessage.body}
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-zinc-400 space-y-3">
              <Mail className="w-10 h-10 text-zinc-300 dark:text-zinc-700" />
              <p className="text-sm">Select a message from the list to read it.</p>
            </div>
          )}
        </div>
      </div>

      {/* Compose Modal */}
      <ModalShell open={composeModalOpen} onClose={() => setComposeModalOpen(false)} maxWidth="max-w-lg">
        <div className="p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-zinc-900 dark:text-white flex items-center gap-2">
              <Send className="w-4 h-4 text-brand-500" />
              <span>Compose Message</span>
            </h3>
            <button
              onClick={() => setComposeModalOpen(false)}
              className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSendMessage} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Recipient Developer *
              </label>
              <select
                value={composeData.recipient_id}
                onChange={(e) => setComposeData({ ...composeData, recipient_id: e.target.value })}
                required
                className={inputCls}
              >
                <option value="">Select a developer...</option>
                {developers.map((d) => (
                  <option key={d.id} value={d.id}>{d.name || d.username} (@{d.username})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Subject
              </label>
              <input
                type="text"
                placeholder="e.g. Question regarding your React project"
                value={composeData.subject}
                onChange={(e) => setComposeData({ ...composeData, subject: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1">
                Message Content *
              </label>
              <textarea
                rows={6}
                placeholder="Write your direct message here..."
                value={composeData.body}
                onChange={(e) => setComposeData({ ...composeData, body: e.target.value })}
                required
                className={inputCls}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setComposeModalOpen(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-md disabled:opacity-50 flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? 'Sending...' : 'Send Message'}</span>
              </button>
            </div>
          </form>
        </div>
      </ModalShell>

      <ConfirmDialog
        open={Boolean(deleteTargetId)}
        onClose={() => setDeleteTargetId(null)}
        onConfirm={handleDelete}
        title="Delete Message?"
        description="This message will be permanently deleted from your mailbox."
        confirmText="Delete Message"
      />
    </PageShell>
  );
}
