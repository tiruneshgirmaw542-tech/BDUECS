import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, Bell, CheckCheck, CheckCircle2, ChevronRight, Clock3, Loader2, RefreshCw, RotateCcw } from "lucide-react";
import API from "../../utils/api.jsx";

const formatTime = (value) => value
  ? new Date(value).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
  : "Recently";

const getStyle = (item) => {
  const text = `${item.title || ""} ${item.message || ""}`.toLowerCase();
  if (text.includes("approved") || text.includes("completed") || text.includes("successful")) {
    return { panel: "border-emerald-200 bg-emerald-50/60", icon: "bg-emerald-100 text-emerald-600", title: "text-emerald-700", Icon: CheckCircle2 };
  }
  if (text.includes("rejected") || text.includes("returned") || text.includes("error") || text.includes("failed")) {
    return { panel: "border-rose-200 bg-rose-50/60", icon: "bg-rose-100 text-rose-600", title: "text-rose-700", Icon: RotateCcw };
  }
  if (text.includes("pending") || text.includes("review") || text.includes("requires")) {
    return { panel: "border-amber-200 bg-amber-50/60", icon: "bg-amber-100 text-amber-600", title: "text-amber-700", Icon: Clock3 };
  }
  return { panel: "border-blue-200 bg-blue-50/60", icon: "bg-blue-100 text-blue-600", title: "text-blue-700", Icon: Bell };
};

export default function ResearchNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadNotifications = useCallback(async (announceRefresh = false) => {
    try {
      setLoading(true);
      setError("");
      setMessage("");
      const response = await API.get("/notifications");
      const items = Array.isArray(response.data?.notifications)
        ? response.data.notifications
        : Array.isArray(response.data?.data) ? response.data.data : [];
      setNotifications(items);
      setUnreadCount(Number(response.data?.unreadCount ?? items.filter((item) => !item.isRead).length));
      if (announceRefresh) setMessage("Notifications refreshed.");
    } catch (requestError) {
      setNotifications([]);
      setUnreadCount(0);
      setError(requestError.response?.data?.message || requestError.response?.data?.error || "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markAsRead = async (notification) => {
    if (notification.isRead) return;
    try {
      setWorkingId(notification._id);
      setError("");
      setMessage("");
      await API.put(`/notifications/${notification._id}/read`);
      setNotifications((current) => current.map((item) => item._id === notification._id ? { ...item, isRead: true } : item));
      setUnreadCount((count) => Math.max(0, count - 1));
      setMessage("Notification marked as read.");
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || "Unable to mark notification as read.");
    } finally {
      setWorkingId("");
    }
  };

  const markAllRead = async () => {
    try {
      setWorkingId("all");
      setError("");
      setMessage("");
      const response = await API.put("/notifications/read-all");
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
      setUnreadCount(0);
      setMessage(response.data?.message || "All notifications marked as read.");
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || "Unable to mark notifications as read.");
    } finally {
      setWorkingId("");
    }
  };

  return (
    <main className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="text-blue-600" size={22} />
              <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
              {unreadCount > 0 && <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">{unreadCount}</span>}
            </div>
            <p className="mt-1 text-sm text-slate-500">Stay updated with directorate and clearance alerts.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => loadNotifications(true)} disabled={loading || Boolean(workingId)} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm hover:bg-slate-50 disabled:opacity-60">
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
            <button type="button" onClick={markAllRead} disabled={Boolean(workingId) || loading} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
              {workingId === "all" ? <Loader2 size={14} className="animate-spin" /> : <CheckCheck size={14} />}
              {workingId === "all" ? "Updating..." : "Mark all as read"}
            </button>
          </div>
        </header>

        {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span className="flex items-center gap-2"><AlertCircle size={17} />{error}</span><button type="button" onClick={() => loadNotifications()} className="font-semibold underline">Retry</button></div>}
        {message && <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}

        {loading ? (
          <div className="flex justify-center py-20 text-blue-600"><Loader2 className="animate-spin" size={28} /></div>
        ) : notifications.length ? (
          <div className="space-y-3">
            {notifications.map((notification) => {
              const style = getStyle(notification);
              const Icon = style.Icon;
              const marking = workingId === notification._id;
              const readStyle = notification.isRead
                ? "border-slate-200 bg-slate-50"
                : style.panel;
              return (
                <article key={notification._id} className={`flex items-center gap-3 rounded-xl border p-4 shadow-sm ${readStyle}`}>
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${notification.isRead ? "bg-slate-100 text-slate-500" : style.icon}`}>
                    <Icon size={23} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <strong className={`block text-sm font-bold ${notification.isRead ? "text-slate-600" : style.title}`}>{notification.title || "Directorate update"}</strong>
                    <span className="mt-1 block text-xs text-slate-600">{notification.message || "No additional details."}</span>
                    <span className="mt-2 block text-[10px] text-slate-500">{formatTime(notification.createdAt)}</span>
                  </div>
                  {marking ? (
                    <Loader2 className="animate-spin text-slate-500" size={18} />
                  ) : notification.isRead ? (
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">Read</span>
                  ) : (
                    <button type="button" disabled={Boolean(workingId)} onClick={() => markAsRead(notification)} className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-wait disabled:opacity-60">
                      <CheckCircle2 size={14} /> Mark as read
                    </button>
                  )}
                  <ChevronRight className="shrink-0 text-slate-400" size={19} />
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
            <AlertCircle className="mx-auto text-slate-300" size={36} />
            <h2 className="mt-3 text-sm font-bold text-slate-700">No notifications yet</h2>
            <p className="mt-1 text-xs text-slate-500">New clearance and directorate updates will appear here.</p>
          </div>
        )}
      </div>
    </main>
  );
}
