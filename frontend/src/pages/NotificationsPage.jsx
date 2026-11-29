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
  ArrowRight
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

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
        setNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, is_read: true } : n));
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
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      window.dispatchEvent(new Event('notifications:refresh'));
    } catch {
      toast.error('Failed to mark all as read');
    }
  };

  const getIconForType = (type) => {
    switch (type) {
      case 'message':
        return <MessageSquare className="w-4 h-4 text-brand-500" />;
      case 'comment':
        return <MessageCircle className="w-4 h-4 text-emerald-500" />;
      case 'follow':
        return <UserPlus className="w-4 h-4 text-indigo-500" />;
      case 'application':
      case 'application_status':
        return <Sparkles className="w-4 h-4 text-amber-500" />;
      default:
        return <Bell className="w-4 h-4 text-brand-500" />;
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 animate-in fade-in-50 duration-200">
      
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-brand-500" />
            <span>Activity Notifications</span>
            {unreadCount > 0 && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-brand-500 text-white font-mono">
                {unreadCount} new
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Real-time alerts for project engagements, comments, team applications, and messages.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5 text-brand-500" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {/* Notifications List */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 animate-pulse">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="p-16 text-center space-y-3">
            <Bell className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto" />
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">All caught up!</h3>
            <p className="text-xs text-slate-400 max-w-xs mx-auto">
              You have no notifications right now. When other developers message you, like your work, or apply to join projects, you'll see them here.
            </p>
          </div>
        ) : (
          notifications.map(item => (
            <div
              key={item.id}
              onClick={() => markAsRead(item)}
              className={`group p-4 sm:p-5 flex items-start gap-4 cursor-pointer transition-colors ${
                !item.is_read
                  ? 'bg-brand-500/5 dark:bg-brand-500/10 hover:bg-brand-500/10'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <div className="relative flex-shrink-0">
                <img
                  src={item.sender?.profile_image || '/static/images/profiles/user-default.png'}
                  alt="Actor"
                  className="w-10 h-10 rounded-full object-cover bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  onError={(e) => { e.target.src = '/static/images/profiles/user-default.png'; }}
                />
                <span className="absolute -bottom-1 -right-1 p-1 rounded-full bg-white dark:bg-slate-900 shadow-sm border border-slate-100 dark:border-slate-800">
                  {getIconForType(item.notification_type)}
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h4 className={`text-xs ${!item.is_read ? 'font-bold text-slate-900 dark:text-white' : 'font-medium text-slate-800 dark:text-slate-200'}`}>
                    {item.title}
                  </h4>
                  <span className="text-[10px] text-slate-400 flex items-center gap-1 flex-shrink-0">
                    <Clock className="w-3 h-3" />
                    {new Date(item.created).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {item.description && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="self-center pl-2 text-slate-400 flex-shrink-0">
                <ArrowRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </div>
          ))
        )}
      </div>

    </div>
  );
}
