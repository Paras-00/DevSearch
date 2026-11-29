import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  CheckCheck,
  MessageSquare,
  MessageCircle,
  UserPlus,
  Sparkles,
  Clock,
  ArrowRight,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { PageShell, StaggerGrid, StaggerItem, EmptyState } from '../components/common/MotionPrimitives';
import { IconBadge, IconBellTech, IconMessages, IconSparkTech } from '../components/common/TechIcons';

export default function NotificationsPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/v1/notifications/');
      setNotifications(res.data.results || res.data || []);
    } catch (err) {
      console.error('Failed to load notifications:', err);
      toast.error('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const handleLiveNotification = () => fetchNotifications();
    window.addEventListener('ws:notification', handleLiveNotification);
    return () => window.removeEventListener('ws:notification', handleLiveNotification);
  }, [fetchNotifications]);

  const markAsRead = async (notification) => {
    if (!notification.is_read) {
      try {
        await api.patch(`/v1/notifications/${notification.id}/read/`);
        setNotifications((prev) => prev.map((n) => (n.id === notification.id ? { ...n, is_read: true } : n)));
        window.dispatchEvent(new Event('notifications:refresh'));
      } catch (err) {
        console.error('Error marking notification read:', err);
      }
    }
    if (notification.link) {
      navigate(notification.link);
    }
  };

  const markAllAsRead = async () => {
    try {
      await api.post('/v1/notifications/mark-all-read/');
      toast.success('All notifications marked as read');
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      window.dispatchEvent(new Event('notifications:refresh'));
    } catch {
      toast.error('Failed to mark all as read');
    }
  };

  const getIconForType = (type) => {
    switch (type) {
      case 'message':
        return <IconMessages className="w-3.5 h-3.5 text-cyan-500" />;
      case 'comment':
        return <MessageCircle className="w-3.5 h-3.5 text-emerald-500" />;
      case 'follow':
        return <UserPlus className="w-3.5 h-3.5 text-violet-500" />;
      case 'application':
      case 'application_status':
        return <IconSparkTech className="w-3.5 h-3.5 text-amber-500" />;
      default:
        return <IconBellTech className="w-3.5 h-3.5 text-cyan-500" />;
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <PageShell className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-200/80 dark:border-white/[0.08]">
        <div className="flex items-center gap-4">
          <IconBadge tone="violet" size="lg">
            <IconBellTech className="w-6 h-6" />
          </IconBadge>
          <div>
            <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-violet-600 dark:text-violet-400">
              SYS.EVENTS // ALERTS
            </span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white flex items-center gap-2.5 mt-0.5">
              <span>Notifications</span>
              {unreadCount > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-md bg-cyan-600 text-white font-mono font-bold">
                  {unreadCount} new
                </span>
              )}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Real-time alerts for project engagements, comments, team applications, and messages.
            </p>
          </div>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold surface-card hover:border-brand-500/40 text-zinc-700 dark:text-zinc-200 transition-all"
          >
            <CheckCheck className="w-3.5 h-3.5 text-brand-500" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 rounded-2xl shimmer-block" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="All caught up!"
          description="When developers message you, comment on your projects, or apply to collaborate, alerts will appear here."
        />
      ) : (
        <div className="surface-card rounded-2xl divide-y divide-zinc-100 dark:divide-white/[0.05] overflow-hidden">
          <StaggerGrid>
            {notifications.map((item) => (
              <StaggerItem key={item.id}>
                <div
                  onClick={() => markAsRead(item)}
                  className={`group p-4 sm:p-5 flex items-start gap-4 cursor-pointer transition-colors ${
                    !item.is_read
                      ? 'bg-brand-500/[0.06] hover:bg-brand-500/[0.1] border-l-2 border-brand-500'
                      : 'hover:bg-zinc-50 dark:hover:bg-white/[0.03]'
                  }`}
                >
                  <div className="relative flex-shrink-0">
                    <img
                      src={item.sender?.profile_image || '/static/images/profiles/user-default.png'}
                      alt="Actor"
                      className="w-10 h-10 rounded-full object-cover ring-1 ring-zinc-200 dark:ring-white/10"
                      onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                    />
                    <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-white dark:bg-obsidian-900 shadow-sm border border-zinc-200 dark:border-white/10">
                      {getIconForType(item.notification_type)}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h4
                        className={`text-xs ${
                          !item.is_read
                            ? 'font-bold text-zinc-900 dark:text-white'
                            : 'font-medium text-zinc-800 dark:text-zinc-200'
                        }`}
                      >
                        {item.title}
                      </h4>
                      <span className="text-[10px] font-mono text-zinc-400 flex items-center gap-1 flex-shrink-0">
                        <Clock className="w-3 h-3" />
                        {new Date(item.created).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    {item.description && (
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-2">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="self-center pl-2 text-zinc-400 flex-shrink-0">
                    <ArrowRight className="w-4 h-4 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all text-brand-500" />
                  </div>
                </div>
              </StaggerItem>
            ))}
          </StaggerGrid>
        </div>
      )}
    </PageShell>
  );
}
