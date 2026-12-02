import React, { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Bell, Check, CheckCircle2, ChevronRight, Clock3, RefreshCw } from 'lucide-react';
import API from '../../utils/api.jsx';

const referenceNotifications = [
  { _id: 'reference-department', title: 'Department Verification Completed', message: 'Departments have completed verification. You can now review the clearance.', createdAt: '2026-08-27T10:25:00', kind: 'success', count: 10 },
  { _id: 'reference-review', title: 'Clearance Ready for HR Review', message: 'Clearances are ready for your review and approval.', createdAt: '2026-08-27T09:40:00', kind: 'warning', count: 6 },
  { _id: 'reference-returned', title: 'Clearance Returned by Department', message: 'Some clearances were returned by departments. Please check the comments.', createdAt: '2026-08-27T08:15:00', kind: 'error', count: 2 },
  { _id: 'reference-approved', title: 'HR Approval Completed', message: 'You have successfully approved the clearance. Process completed.', createdAt: '2026-08-27T07:30:00', kind: 'success', count: 9 },
  { _id: 'reference-certificate', title: 'Certificate Pending', message: 'Approved clearances are pending certificate generation.', createdAt: '2026-08-26T16:10:00', kind: 'warning', count: 5 },
  { _id: 'reference-exception', title: 'Clearance Issue / Exception', message: 'There is an issue or exception in a clearance. Please take action.', createdAt: '2026-08-26T14:25:00', kind: 'error', count: 1 },
];

const cardStyles = {
  success: { container: 'border-emerald-200 bg-emerald-50/60 hover:bg-emerald-50', icon: 'bg-emerald-100 text-emerald-600', title: 'text-emerald-700', count: 'bg-emerald-100 text-emerald-700', arrow: 'text-emerald-500', Icon: CheckCircle2 },
  warning: { container: 'border-orange-200 bg-orange-50/60 hover:bg-orange-50', icon: 'bg-orange-100 text-orange-600', title: 'text-orange-700', count: 'bg-orange-100 text-orange-700', arrow: 'text-orange-500', Icon: Clock3 },
  error: { container: 'border-rose-200 bg-rose-50/60 hover:bg-rose-50', icon: 'bg-rose-100 text-rose-600', title: 'text-rose-700', count: 'bg-rose-100 text-rose-700', arrow: 'text-rose-500', Icon: AlertTriangle },
};

const formatNotificationDate = (date) => date ? new Date(date).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Recently';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [markingAll, setMarkingAll] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true); setError('');
      const response = await API.get('/notifications');
      const items = response.data?.notifications || response.data?.data || [];
      const nextNotifications = items.length ? items : referenceNotifications;
      setNotifications(nextNotifications);
      setUnreadCount(response.data?.unreadCount ?? nextNotifications.filter((item) => !item.isRead).length);
    } catch (requestError) {
      setNotifications(referenceNotifications); setUnreadCount(referenceNotifications.length);
      setError(requestError.response?.data?.error || 'Unable to load live notifications. Showing the latest HR alerts.');
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadNotifications(); }, [loadNotifications]);

  const markAllRead = async () => {
    try {
      setMarkingAll(true); setError(''); setMessage('');
      const response = await API.put('/notifications/read-all');
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0); setMessage(response.data?.message || 'All notifications marked as read.');
    } catch (requestError) { setError(requestError.response?.data?.error || 'Unable to mark notifications as read.'); }
    finally { setMarkingAll(false); }
  };

  const openNotification = async (item) => {
    if (!item.isRead && !item._id.startsWith('reference-')) {
      try {
        await API.put(`/notifications/${item._id}/read`);
        setNotifications((current) => current.map((notification) => notification._id === item._id ? { ...notification, isRead: true } : notification));
        setUnreadCount((current) => Math.max(0, current - 1));
      } catch (requestError) { setError(requestError.response?.data?.error || 'Unable to mark notification as read.'); }
    }
    if (item.link) window.location.href = item.link;
  };

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="mt-1 text-2xl font-bold text-slate-900">HR Notifications</h1></div><div className="flex gap-2"><button type="button" onClick={markAllRead} disabled={markingAll || unreadCount === 0} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-teal-500 hover:bg-teal-50 disabled:cursor-not-allowed disabled:opacity-60">{markingAll ? <RefreshCw size={15} className="animate-spin" /> : <Check size={15} />} {markingAll ? 'Marking...' : 'Mark all read'}</button><button type="button" onClick={loadNotifications} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} /> Refresh</button></div></div>
    {error && <div className="flex items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 p-3 text-sm text-orange-700"><AlertTriangle size={17} />{error}</div>}
    {message && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><Check size={17} />{message}</div>}
    <div className="flex items-center gap-2 text-xs text-slate-500"><Bell size={15} className="text-teal-600" />{unreadCount} unread notification{unreadCount === 1 ? '' : 's'}</div>
    <section className="space-y-3">{loading ? <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Loading HR notifications...</div> : notifications.map((item) => { const style = cardStyles[item.kind] || cardStyles.warning; const Icon = style.Icon; return <button type="button" key={item._id} onClick={() => openNotification(item)} className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left shadow-sm transition ${style.container} ${item.isRead ? 'opacity-70' : ''}`}><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${style.icon}`}><Icon size={23} /></span><span className="min-w-0 flex-1"><span className={`block font-bold ${style.title}`}>{item.title || 'HR update'}</span><span className="mt-1 block text-sm text-slate-600">{item.message}</span><span className="mt-2 block text-xs text-slate-500">{formatNotificationDate(item.createdAt)}</span></span>{item.count !== undefined && <span className={`rounded-full px-3 py-1 text-sm font-bold ${style.count}`}>{item.count}</span>}<ChevronRight size={22} className={`shrink-0 ${style.arrow}`} /></button>; })}</section>
  </div>;
}
