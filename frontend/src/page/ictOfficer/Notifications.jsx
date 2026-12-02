import React, { useEffect, useState, useCallback } from 'react';
import { AlertCircle, CheckCircle2, Clock, AlertTriangle, Laptop, Mail, Bell, Eye, Trash2, Check } from 'lucide-react';
import api from '../../utils/api.jsx';

const getNotificationIcon = (kind) => {
  switch (kind) {
    case 'success':
      return <CheckCircle2 className="h-5 w-5" />;
    case 'error':
      return <AlertTriangle className="h-5 w-5" />;
    case 'warning':
      return <AlertCircle className="h-5 w-5" />;
    case 'info':
      return <Laptop className="h-5 w-5" />;
    default:
      return <Bell className="h-5 w-5" />;
  }
};

const getNotificationStyles = (kind) => {
  switch (kind) {
    case 'success':
      return {
        bg: 'bg-emerald-50',
        border: 'border-emerald-200',
        icon: 'text-emerald-600',
        text: 'text-emerald-900',
        badge: 'bg-emerald-100 text-emerald-800',
      };
    case 'error':
      return {
        bg: 'bg-rose-50',
        border: 'border-rose-200',
        icon: 'text-rose-600',
        text: 'text-rose-900',
        badge: 'bg-rose-100 text-rose-800',
      };
    case 'warning':
      return {
        bg: 'bg-amber-50',
        border: 'border-amber-200',
        icon: 'text-amber-600',
        text: 'text-amber-900',
        badge: 'bg-amber-100 text-amber-800',
      };
    case 'info':
      return {
        bg: 'bg-blue-50',
        border: 'border-blue-200',
        icon: 'text-blue-600',
        text: 'text-blue-900',
        badge: 'bg-blue-100 text-blue-800',
      };
    default:
      return {
        bg: 'bg-slate-50',
        border: 'border-slate-200',
        icon: 'text-slate-600',
        text: 'text-slate-900',
        badge: 'bg-slate-100 text-slate-800',
      };
  }
};

const getStatusBadgeText = (title) => {
  const safeTitle = String(title || '');
  if (safeTitle.includes('New')) return 'New';
  if (safeTitle.includes('In Progress')) return 'Pending';
  if (safeTitle.includes('Completed')) return 'Completed';
  if (safeTitle.includes('Returned')) return 'Returned';
  if (safeTitle.includes('Asset Issue')) return 'Attention';
  if (safeTitle.includes('Account')) return 'System';
  return 'Update';
};

const formatRelativeTime = (date) => {
  if (!date) return 'N/A';
  const now = new Date();
  const createdDate = new Date(date);
  const diffMs = now - createdDate;
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  return createdDate.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('All');

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const response = await api.get('/notifications');
      const items = response.data?.notifications || [];
      setNotifications(items.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
      setUnreadCount(response.data?.unreadCount || 0);
      setError('');
    } catch (err) {
      console.error('Notifications load error:', err);
      setError(err.response?.data?.error || 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const handleMarkAsRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(notifications.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
      setUnreadCount(Math.max(0, unreadCount - 1));
    } catch (err) {
      console.error('Error marking notification as read:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const handleDeleteNotification = async (id) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications(notifications.filter((n) => n._id !== id));
    } catch (err) {
      console.error('Error deleting notification:', err);
    }
  };

  const filteredNotifications =
    filter === 'All' ? notifications : notifications.filter((n) => !n.isRead);

  return (
    <div className="min-h-screen bg-slate-50 p-4 sm:p-6">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          
          </div>
          <div className="flex items-center gap-3">
            {unreadCount > 0 && (
              <div className="flex items-center gap-2 rounded-full bg-blue-100 px-4 py-2 text-sm font-medium text-blue-700">
                <Bell className="h-4 w-4" />
                {unreadCount} unread
              </div>
            )}
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <Check className="h-4 w-4" />
                Mark all as read
              </button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 rounded-lg bg-white p-3 shadow-sm border border-slate-200">
          {['All', 'Unread'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                filter === tab
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Error Message */}
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Loading State */}
        {loading && (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-24 rounded-lg border border-slate-200 bg-slate-100 animate-pulse"
              />
            ))}
          </div>
        )}

        {/* Notifications List */}
        {!loading && (
          <>
            {filteredNotifications.length > 0 ? (
              <div className="space-y-3">
                {filteredNotifications.map((notification) => {
                  const styles = getNotificationStyles(notification.kind);
                  const badgeText = getStatusBadgeText(notification.title);
                  return (
                    <div
                      key={notification._id}
                      className={`rounded-xl border p-4 transition ${
                        notification.isRead ? 'opacity-75' : 'shadow-md'
                      } ${styles.bg} ${styles.border} ${!notification.isRead ? 'ring-2 ring-blue-200' : ''}`}
                    >
                      <div className="flex items-start gap-4">
                        {/* Icon */}
                        <div className={`mt-1 flex-shrink-0 ${styles.icon}`}>
                          {getNotificationIcon(notification.kind)}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                              <h3 className={`text-sm font-semibold ${styles.text}`}>
                                {notification.title || 'Notification update'}
                              </h3>
                              <p className={`mt-1 text-sm leading-relaxed ${styles.text} opacity-90`}>
                                {notification.message}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 flex-shrink-0">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${styles.badge}`}
                              >
                                {badgeText}
                              </span>
                            </div>
                          </div>

                          {/* Footer */}
                          <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                            <span>{formatRelativeTime(notification.createdAt)}</span>
                            <div className="flex items-center gap-2">
                              {!notification.isRead && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkAsRead(notification._id)}
                                  className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 font-medium"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Mark as read
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteNotification(notification._id)}
                                className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-600 transition"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center rounded-lg border border-slate-200 bg-white p-12">
                <Bell className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                <p className="text-slate-600 font-medium">
                  {filter === 'Unread' ? 'No unread notifications' : 'No notifications yet'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  You're all caught up!
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Notifications;
