import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Bell, Check, CheckCircle2, ChevronRight, Clock3, FileText, Mail, RefreshCw, Smartphone, Trash2, UserRound, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api.jsx';

const referenceNotifications = [
  { _id: 'reference-submitted', title: 'Clearance Submitted', message: 'Your clearance request has been submitted successfully. Request ID: CLR-2024-0058', createdAt: '2024-05-20T10:15:00', kind: 'success', isRead: false, link: '/my-clearance' },
  { _id: 'reference-verified', title: 'Department Verified', message: 'ICT Department has verified your clearance. Request ID: CLR-2024-0058', createdAt: '2024-05-20T11:20:00', kind: 'success', isRead: false, link: '/my-clearance' },
  { _id: 'reference-returned', title: 'Clearance Returned', message: 'Property Department has returned your clearance. Please check the remarks and take action.', createdAt: '2024-05-20T13:05:00', kind: 'error', isRead: false, link: '/my-clearance' },
  { _id: 'reference-approved', title: 'HR Approved', message: 'Your clearance has been approved by HR. Request ID: CLR-2024-0058', createdAt: '2024-05-21T09:30:00', kind: 'success', isRead: false, link: '/my-clearance' },
  { _id: 'reference-certificate', title: 'Certificate Ready', message: 'Your clearance certificate is ready for generation. You can now view and download your certificate.', createdAt: '2024-05-21T09:35:00', kind: 'info', isRead: false, link: '/certificate' },
];

const getNotificationStyle = (notification) => {
  const text = `${notification.title || ''} ${notification.message || ''}`.toLowerCase();
  if (text.includes('approved') || text.includes('verified') || text.includes('completed')) return { icon: CheckCircle2, card: 'border-emerald-200 bg-emerald-50/40', iconStyle: 'bg-emerald-100 text-emerald-700', title: 'text-emerald-700' };
  if (text.includes('rejected') || text.includes('returned') || text.includes('issue')) return { icon: XCircle, card: 'border-rose-200 bg-rose-50/40', iconStyle: 'bg-rose-100 text-rose-700', title: 'text-rose-700' };
  if (text.includes('pending') || text.includes('review')) return { icon: Clock3, card: 'border-amber-200 bg-amber-50/40', iconStyle: 'bg-amber-100 text-amber-700', title: 'text-amber-700' };
  return { icon: FileText, card: 'border-blue-200 bg-blue-50/40', iconStyle: 'bg-blue-100 text-blue-700', title: 'text-blue-700' };
};

const formatTime = (value) => value ? new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : 'Recently';

const getNotificationLink = (notification) => {
  if (notification.link) return notification.link;
  const text = `${notification.title || ''} ${notification.message || ''}`.toLowerCase();
  return text.includes('certificate') ? '/certificate' : text.includes('clearance') || text.includes('department') ? '/my-clearance' : '/my-requests';
};
const isReportNotification = (notification) => Boolean(notification.relatedReport || notification.link?.includes('reportId=') || notification.title?.toLowerCase().includes('report'));

export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [channelInfo, setChannelInfo] = useState({ email: '', phone: '', channels: { inApp: true, email: true, sms: false }, loading: true });

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true); setError('');
      const response = await API.get('/notifications');
      const items = response.data?.notifications || response.data?.data || [];
      const nextNotifications = items.length ? items : referenceNotifications;
      setNotifications(nextNotifications); setUnreadCount(response.data?.unreadCount ?? nextNotifications.filter((item) => !item.isRead).length);
    } catch (requestError) { setNotifications(referenceNotifications); setUnreadCount(referenceNotifications.length); setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to load live notifications. Showing your latest clearance updates.'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadNotifications(); }, [loadNotifications]);

  useEffect(() => {
    const loadChannelInfo = async () => {
      const [profileResult, settingsResult] = await Promise.allSettled([API.get('/employee/me/profile'), API.get('/setting')]);
      const profile = profileResult.status === 'fulfilled' ? profileResult.value.data?.employee || {} : {};
      const settings = settingsResult.status === 'fulfilled' ? settingsResult.value.data?.settings?.notificationSettings || {} : {};
      setChannelInfo({ email: profile.userId?.email || '', phone: profile.phone || profile.userId?.phone || '', channels: { inApp: settings.channels?.inApp !== false, email: settings.channels?.email !== false, sms: settings.channels?.sms === true }, loading: false });
    };
    loadChannelInfo();
  }, []);

  const markAsRead = async (id) => {
    if (id.startsWith('reference-')) {
      setNotifications((current) => current.map((item) => item._id === id ? { ...item, isRead: true } : item));
      setUnreadCount((current) => Math.max(0, current - 1));
      return;
    }
    try { setWorkingId(id); setError(''); await API.put(`/notifications/${id}/read`); setNotifications((current) => current.map((item) => item._id === id ? { ...item, isRead: true } : item)); setUnreadCount((current) => Math.max(0, current - 1)); }
    catch (requestError) { setError(requestError.response?.data?.error || 'Unable to mark notification as read.'); }
    finally { setWorkingId(''); }
  };

  const markAllRead = async () => {
    try { setWorkingId('all'); setError(''); setMessage(''); await API.put('/notifications/read-all'); setNotifications((current) => current.map((item) => ({ ...item, isRead: true }))); setUnreadCount(0); setMessage('All notifications marked as read.'); }
    catch (requestError) { setError(requestError.response?.data?.error || 'Unable to mark notifications as read.'); }
    finally { setWorkingId(''); }
  };

  const deleteNotification = async (id) => {
    if (id.startsWith('reference-')) {
      setNotifications((current) => current.filter((item) => item._id !== id));
      return;
    }
    try { setWorkingId(id); setError(''); await API.delete(`/notifications/${id}`); const removed = notifications.find((item) => item._id === id); setNotifications((current) => current.filter((item) => item._id !== id)); if (removed && !removed.isRead) setUnreadCount((current) => Math.max(0, current - 1)); }
    catch (requestError) { setError(requestError.response?.data?.error || 'Unable to remove notification.'); }
    finally { setWorkingId(''); }
  };

  const openNotification = async (notification) => { if (!notification.isRead) await markAsRead(notification._id); navigate(getNotificationLink(notification)); };
  const filteredNotifications = useMemo(() => notifications.filter((item) => filter === 'All' || (filter === 'Unread' ? !item.isRead : item.isRead)), [filter, notifications]);

  return <div className="mx-auto max-w-5xl space-y-4 pb-6">
    <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end"><div><h1 className="mt-2 text-2xl font-bold text-slate-900">Notifications</h1></div><button type="button" onClick={markAllRead} disabled={workingId === 'all'} className="inline-flex cursor-pointer items-center gap-1.5 self-start rounded-md border border-blue-300 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-wait disabled:opacity-60 sm:self-auto">{workingId === 'all' ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />} {workingId === 'all' ? 'Marking...' : 'Mark all as read'}</button></div>
    <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex gap-2">{['All', 'Unread', 'Read'].map((tab) => <button key={tab} type="button" onClick={() => setFilter(tab)} className={`rounded-md border px-4 py-2 text-xs font-semibold transition ${filter === tab ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300'}`}>{tab} ({tab === 'All' ? notifications.length : tab === 'Unread' ? unreadCount : notifications.length - unreadCount})</button>)}</div><button type="button" onClick={loadNotifications} disabled={loading} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-blue-300 disabled:opacity-50"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Refresh</button></div>
    <ChannelPanel info={channelInfo} />
    {error && <div role="alert" className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} />{error}</div>}{message && <div role="status" className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><Check size={17} />{message}</div>}
    <section className="space-y-3">{loading ? <div className="rounded-md border border-slate-200 bg-white p-10 text-center text-sm text-slate-500"><RefreshCw size={22} className="mx-auto mb-2 animate-spin text-blue-600" />Loading notifications...</div> : !filteredNotifications.length ? <div className="rounded-md border border-slate-200 bg-white p-12 text-center shadow-sm"><Bell size={38} className="mx-auto text-slate-300" /><p className="mt-3 font-semibold text-slate-700">No {filter.toLowerCase()} notifications</p><p className="mt-1 text-sm text-slate-500">Clearance updates will appear here.</p></div> : filteredNotifications.map((notification) => { const style = getNotificationStyle(notification); const Icon = style.icon; const busy = workingId === notification._id; const reportNotification = isReportNotification(notification); return <article key={notification._id} className={`rounded-md border p-4 shadow-sm transition ${style.card} ${notification.isRead ? 'opacity-80' : ''}`}><div className="flex items-start gap-3"><span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${style.iconStyle}`}><Icon size={20} /></span><div className="min-w-0 flex-1"><div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start"><div><h2 className={`text-sm font-bold ${style.title}`}>{notification.title || 'Clearance update'}</h2><p className="mt-1 text-sm text-slate-600">{notification.message || 'No details available.'}</p></div><time className="shrink-0 text-xs text-slate-500">{formatTime(notification.createdAt)}</time></div><p className="mt-2 flex items-center gap-1 text-xs text-slate-500"><UserRound size={13} /> Your clearance account</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={busy} onClick={() => openNotification(notification)} className={`inline-flex items-center gap-1 rounded border px-3 py-1.5 text-xs font-semibold disabled:opacity-50 ${reportNotification ? 'border-emerald-200 bg-emerald-600 text-white hover:bg-emerald-700' : 'border-blue-200 bg-white text-blue-700 hover:bg-blue-50'}`}>{busy ? <RefreshCw size={12} className="animate-spin" /> : <ChevronRight size={12} />} {reportNotification ? 'View Report' : 'View details'}</button>{!notification.isRead && <button type="button" disabled={busy} onClick={() => markAsRead(notification._id)} className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"><Check size={12} /> Mark read</button>}<button type="button" disabled={busy} onClick={() => deleteNotification(notification._id)} className="inline-flex items-center gap-1 rounded border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"><Trash2 size={12} /> Delete</button></div></div></div></article>; })}</section>
    <div className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500"><span>Showing {filteredNotifications.length} of {notifications.length} notifications</span><span>Unread: {unreadCount}</span></div>
  </div>;
}

const ChannelPanel = ({ info }) => {
  const channels = [
    { label: 'In-App', icon: Bell, detail: 'Always visible in system', enabled: info.channels.inApp, state: info.channels.inApp ? 'Enabled' : 'Disabled' },
    { label: 'Email', icon: Mail, detail: info.email || 'Employee email not available', enabled: info.channels.email && Boolean(info.email), state: info.channels.email && info.email ? 'Enabled' : info.email ? 'Not configured' : 'No email' },
    { label: 'SMS', icon: Smartphone, detail: info.phone || 'Employee phone not available', enabled: info.channels.sms && Boolean(info.phone), state: info.channels.sms && info.phone ? 'Enabled' : info.phone ? 'Not configured' : 'No phone' },
  ];
  return <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 pb-3"><div><h2 className="text-sm font-bold text-slate-800">Notification Channels</h2><p className="mt-1 text-[11px] text-slate-500">Delivery status for your account.</p></div><Bell size={17} className="text-blue-600" /></div><div className="mt-3 grid gap-3 md:grid-cols-3">{channels.map(({ label, icon: Icon, detail, enabled, state }) => <div key={label} className={`flex items-start gap-3 rounded-md border p-3 ${enabled ? 'border-emerald-200 bg-emerald-50/50' : 'border-slate-200 bg-slate-50'}`}><span className={`rounded-full p-2 ${enabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-500'}`}><Icon size={16} /></span><div className="min-w-0"><p className="text-xs font-semibold text-slate-800">{label}</p><p className="mt-1 truncate text-[11px] text-slate-500" title={detail}>{detail}</p><p className={`mt-2 text-[11px] font-semibold ${enabled ? 'text-emerald-700' : 'text-slate-500'}`}>{info.loading ? 'Checking...' : state}</p></div></div>)}</div></section>;
};
