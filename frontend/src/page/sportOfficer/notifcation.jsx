import React, { useEffect, useState } from "react";
import { Bell, CheckCheck, RefreshCw, Trash2 } from "lucide-react";
import API from "../../utils/api.jsx";

const getError = (error) => error.response?.data?.error || error.response?.data?.message || "Unable to load notifications.";
const dateOf = (value) => value ? new Date(value).toLocaleString() : "-";

export default function SportNotifications() {
	const [notifications, setNotifications] = useState([]);
	const [unreadCount, setUnreadCount] = useState(0);
	const [showUnreadOnly, setShowUnreadOnly] = useState(false);
	const [loading, setLoading] = useState(true);
	const [workingId, setWorkingId] = useState("");
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");

	const loadNotifications = async () => {
		try {
			setLoading(true);
			setError("");
			const response = await API.get("/notifications");
			setNotifications(response.data?.notifications || []);
			setUnreadCount(response.data?.unreadCount || 0);
		} catch (requestError) {
			setError(getError(requestError));
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => { loadNotifications(); }, []);

	const markRead = async (notification) => {
		if (notification.isRead) return;
		try {
			setWorkingId(notification._id);
			await API.put(`/notifications/${notification._id}/read`);
			setNotifications((current) => current.map((item) => item._id === notification._id ? { ...item, isRead: true } : item));
			setUnreadCount((count) => Math.max(0, count - 1));
		} catch (requestError) {
			setError(getError(requestError));
		} finally {
			setWorkingId("");
		}
	};

	const markAllRead = async () => {
		try {
			setWorkingId("all");
			await API.put("/notifications/read-all");
			setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
			setUnreadCount(0);
			setSuccess("All notifications marked as read.");
		} catch (requestError) {
			setError(getError(requestError));
		} finally {
			setWorkingId("");
		}
	};

	const removeNotification = async (id) => {
		try {
			setWorkingId(id);
			const notification = notifications.find((item) => item._id === id);
			await API.delete(`/notifications/${id}`);
			setNotifications((current) => current.filter((item) => item._id !== id));
			if (!notification?.isRead) setUnreadCount((count) => Math.max(0, count - 1));
		} catch (requestError) {
			setError(getError(requestError));
		} finally {
			setWorkingId("");
		}
	};

	const visibleNotifications = showUnreadOnly ? notifications.filter((item) => !item.isRead) : notifications;

	return <div className="space-y-5">
		<header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3">
			<div><p className="text-xs text-blue-600">Sport Directorate / Updates</p><h1 className="mt-1 text-xl font-bold text-slate-900">Sport Notifications</h1><p className="mt-1 text-xs text-slate-500">Track clearance decisions and requests requiring sport review.</p></div>
			<div className="flex gap-2"><button type="button" onClick={loadNotifications} className="inline-flex items-center gap-2 rounded border bg-white px-3 py-2 text-xs"><RefreshCw size={14} /> Refresh</button><button type="button" disabled={!unreadCount || workingId === "all"} onClick={markAllRead} className="inline-flex items-center gap-2 rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><CheckCheck size={14} /> Mark all read</button></div>
		</header>
		{error && <div className="rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
		{success && <div className="rounded border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
		<div className="flex items-center justify-between rounded-lg border bg-white p-4 shadow-sm"><div><p className="text-sm font-semibold">{unreadCount} unread notification{unreadCount === 1 ? "" : "s"}</p><p className="mt-1 text-xs text-slate-500">Notifications are generated from live clearance activity.</p></div><label className="flex items-center gap-2 text-xs font-semibold text-slate-600"><input type="checkbox" checked={showUnreadOnly} onChange={(event) => setShowUnreadOnly(event.target.checked)} /> Unread only</label></div>
		<section className="overflow-hidden rounded-lg border bg-white shadow-sm">
			{loading ? <div className="p-10 text-center text-sm text-slate-500">Loading notifications...</div> : visibleNotifications.length ? <div className="divide-y">{visibleNotifications.map((notification) => <article key={notification._id} className={`flex items-start gap-3 p-4 ${notification.isRead ? "" : "bg-blue-50/50"}`}><span className={`mt-1 rounded-full p-2 ${notification.isRead ? "bg-slate-100 text-slate-500" : "bg-emerald-100 text-emerald-700"}`}><Bell size={16} /></span><button type="button" disabled={workingId === notification._id} onClick={() => markRead(notification)} className="min-w-0 flex-1 text-left"><div className="flex flex-wrap items-center gap-2"><h2 className="text-sm font-semibold text-slate-900">{notification.title}</h2>{!notification.isRead && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">Unread</span>}</div><p className="mt-1 text-xs leading-5 text-slate-600">{notification.message}</p><p className="mt-2 text-[10px] text-slate-400">{dateOf(notification.createdAt)}</p></button><button type="button" disabled={workingId === notification._id} onClick={() => removeNotification(notification._id)} aria-label="Delete notification" className="rounded p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"><Trash2 size={15} /></button></article>)}</div> : <div className="p-10 text-center"><Bell className="mx-auto text-slate-300" size={30} /><p className="mt-3 text-sm font-semibold text-slate-600">No notifications found</p><p className="mt-1 text-xs text-slate-400">New sport clearance activity will appear here.</p></div>}
		</section>
	</div>;
}
