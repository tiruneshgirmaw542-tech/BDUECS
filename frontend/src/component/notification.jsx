import React, { useEffect, useState } from "react";
import { AlertCircle, Bell, CheckCheck, CheckCircle2, ChevronRight, Clock3, Loader2, RefreshCw, RotateCcw } from "lucide-react";
import APIClient from "../utils/api.jsx";

const styles = {
  success: { 
    icon: CheckCircle2, 
    panel: "border-emerald-200 bg-emerald-50/60", 
    iconBox: "bg-emerald-100 text-emerald-600", 
    title: "text-emerald-700", 
    count: "bg-emerald-100 text-emerald-700" 
  },
  warning: { 
    icon: Clock3, 
    panel: "border-amber-200 bg-amber-50/60", 
    iconBox: "bg-amber-100 text-amber-600", 
    title: "text-amber-700", 
    count: "bg-amber-100 text-amber-700" 
  },
  error: { 
    icon: RotateCcw, 
    panel: "border-rose-200 bg-rose-50/60", 
    iconBox: "bg-rose-100 text-rose-600", 
    title: "text-rose-700", 
    count: "bg-rose-100 text-rose-700" 
  }
};

const AdminNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [marking, setMarking] = useState("");

  const loadNotifications = async () => {
    setLoading(true); 
    setError("");
    try {
      const token = localStorage.getItem("token");
      const response = await APIClient.get("/admin/notifications", { 
        headers: { Authorization: `Bearer ${token}` } 
      });
      setNotifications(response.data.notifications || []);
      setUnreadCount(response.data.unreadCount || 0);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load admin notifications.");
    } finally { 
      setLoading(false); 
    }
  };

  useEffect(() => {
    loadNotifications();
    window.addEventListener("focus", loadNotifications);
    return () => window.removeEventListener("focus", loadNotifications);
  }, []);

  const markRead = async (notification) => {
    if (notification.isRead) return;

    setMarking(notification._id);
    setError("");
    setMessage("");
    
    try {
      const token = localStorage.getItem("token");
      await APIClient.put(
        `/notifications/${notification._id}/read`, 
        {}, 
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setNotifications((current) => 
        current.map((item) => item._id === notification._id ? { ...item, isRead: true } : item)
      );
      setUnreadCount((count) => Math.max(0, count - 1));
      setMessage("Marked as read.");
    } catch (requestError) { 
      setError(requestError.response?.data?.error || "Unable to update notification."); 
    } finally { 
      setMarking(""); 
    }
  };

  const markAllRead = async () => {
    setMarking("all");
    setError("");
    setMessage("");
    try { 
      const token = localStorage.getItem("token"); 
      await APIClient.put(
        "/notifications/read-all", 
        {}, 
        { headers: { Authorization: `Bearer ${token}` } }
      ); 
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true }))); 
      setUnreadCount(0); 
      setMessage("All notifications marked as read.");
    } catch (requestError) { 
      setError(requestError.response?.data?.error || "Unable to mark notifications as read."); 
    } finally { 
      setMarking(""); 
    }
  };

  return (
    <main className="min-h-full bg-slate-50 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-4xl space-y-5">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Bell className="text-blue-600" size={22} />
              <h1 className="text-2xl font-bold text-slate-900">Admin Notifications</h1>
              {unreadCount > 0 && (
                <span className="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-500">Stay updated with important system and clearance alerts.</p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={loadNotifications}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            <button
              type="button"
              onClick={markAllRead}
              disabled={marking === "all"}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-wait disabled:opacity-60"
            >
              {marking === "all" ? <Loader2 size={14} className="animate-spin" /> : <CheckCheck size={14} />}
              {marking === "all" ? "Updating..." : "Mark all as read"}
            </button>
          </div>
        </header>

        {error && (
          <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <span>{error}</span>
            <button type="button" onClick={loadNotifications} className="font-semibold underline">Retry</button>
          </div>
        )}

        {message && (
          <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {message}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center py-20 text-blue-600">
            <Loader2 className="animate-spin" size={28} />
          </div>
        ) : notifications.length ? (
          <div className="space-y-3">
            {notifications.map((notification) => (
              <NotificationCard
                key={notification._id}
                notification={notification}
                marking={marking === notification._id}
                onMarkRead={() => markRead(notification)}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white px-6 py-16 text-center">
            <AlertCircle className="mx-auto text-slate-300" size={36} />
            <h2 className="mt-3 text-sm font-bold text-slate-700">No notifications yet</h2>
            <p className="mt-1 text-xs text-slate-500">New clearance and system activity will appear here.</p>
          </div>
        )}
      </div>
    </main>
  );
};

const NotificationCard = ({ notification, marking, onMarkRead }) => {
  const baseStyle = styles[notification.kind] || styles.warning;
  const style = notification.isRead
    ? {
        ...baseStyle,
        panel: "border-slate-200 bg-slate-50",
        iconBox: "bg-slate-100 text-slate-500",
        title: "text-slate-600",
        count: "bg-slate-100 text-slate-600"
      }
    : baseStyle;
  const Icon = style.icon;

  return (
    <article className={`flex items-center gap-3 rounded-xl border p-4 shadow-sm ${style.panel}`}>
      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${style.iconBox}`}>
        <Icon size={23} />
      </span>
      <div className="min-w-0 flex-1">
        <strong className={`block text-sm font-bold ${style.title}`}>{notification.title}</strong>
        <span className="mt-1 block text-xs text-slate-600">{notification.message}</span>
        <span className="mt-2 block text-[10px] text-slate-500">
          {notification.createdAt ? new Date(notification.createdAt).toLocaleString() : ""}
        </span>
      </div>
      {marking ? (
        <Loader2 className="animate-spin text-slate-500" size={18} />
      ) : notification.isRead ? (
        <span className={`rounded-full px-2 py-1 text-xs font-bold ${style.count}`}>Read</span>
      ) : (
        <button
          type="button"
          onClick={onMarkRead}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
        >
          <CheckCircle2 size={14} />
          Mark as read
        </button>
      )}
      {notification.count !== undefined && (
        <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${style.count}`}>
          {notification.count}
        </span>
      )}
      <ChevronRight className="shrink-0 text-slate-400" size={19} />
    </article>
  );
};

export default AdminNotifications;