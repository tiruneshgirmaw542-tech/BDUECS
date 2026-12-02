import React, { useEffect, useMemo, useState } from "react";
import {
  Bell,
  CheckCheck,
  ChevronRight,
  CircleAlert,
  CircleDashed,
  Clock3,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import api from "../../utils/api";

const getKindConfig = (kind = "warning") => {
  const normalized = String(kind).toLowerCase();

  if (normalized === "success") {
    return {
      card: "border-emerald-200 bg-emerald-50/60",
      indicator: "bg-emerald-500",
      iconBg: "bg-emerald-100 text-emerald-600",
      button: "border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50",
      label: "Verification Completed",
      icon: <ShieldCheck size={18} className="text-emerald-600" />,
    };
  }

  if (normalized === "error") {
    return {
      card: "border-rose-200 bg-rose-50/70",
      indicator: "bg-rose-500",
      iconBg: "bg-rose-100 text-rose-600",
      button: "border-rose-300 bg-white text-rose-700 hover:bg-rose-50",
      label: "Outstanding Asset",
      icon: <CircleAlert size={18} className="text-rose-600" />,
    };
  }

  if (normalized === "info") {
    return {
      card: "border-blue-200 bg-blue-50/60",
      indicator: "bg-blue-500",
      iconBg: "bg-blue-100 text-blue-600",
      button: "border-blue-300 bg-white text-blue-700 hover:bg-blue-50",
      label: "New Clearance Request",
      icon: <Bell size={18} className="text-blue-600" />,
    };
  }

  return {
    card: "border-amber-200 bg-amber-50/60",
    indicator: "bg-amber-500",
    iconBg: "bg-amber-100 text-amber-600",
    button: "border-amber-300 bg-white text-amber-700 hover:bg-amber-50",
    label: "Clearance Returned",
    icon: <Clock3 size={18} className="text-amber-600" />,
  };
};

const formatRelativeTime = (value) => {
  if (!value) return "just now";

  const now = new Date();
  const then = new Date(value);
  const diffMinutes = Math.max(0, Math.round((now - then) / 60000));

  if (diffMinutes < 1) return "just now";
  if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes === 1 ? "" : "s"} ago`;

  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? "" : "s"} ago`;

  const diffDays = Math.round(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
};

const buildActionText = (item) => {
  const kind = String(item?.kind || "warning").toLowerCase();

  if (kind === "success") return "View Clearance →";
  if (kind === "error") return "View Asset →";
  if (kind === "info") return "View Request →";
  return "Review →";
};

const Notifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState("");
  const navigate = useNavigate();

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const response = await api.get("/property/notifications");

      if (response.data.success) {
        setNotifications(response.data.notifications || response.data.data || []);
      } else {
        setNotifications(response.data || []);
      }
      setError("");
    } catch (err) {
      console.error("Error fetching notifications:", err);
      setError(err?.response?.data?.message || "Failed to load notifications.");
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      const matchesFilter =
        filter === "All" ||
        (filter === "Unread" && !item.isRead) ||
        (filter === "Clearance" && ["info", "warning", "success"].includes(String(item.kind || "warning").toLowerCase())) ||
        (filter === "System" && ["error", "info"].includes(String(item.kind || "warning").toLowerCase()));

      const haystack = `${item.title || ""} ${item.message || ""} ${item.kind || ""}`.toLowerCase();
      const matchesSearch = !search || haystack.includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [notifications, filter, search]);

  const markAsRead = async (id) => {
    try {
      setBusyId(id);
      await api.put(`/notifications/${id}/read`);
      setNotifications((current) =>
        current.map((item) => (item._id === id ? { ...item, isRead: true } : item))
      );
    } catch (err) {
      console.error("Error marking notification read:", err);
      setError(err?.response?.data?.message || "Unable to mark as read.");
    } finally {
      setBusyId("");
    }
  };

  const markAllAsRead = async () => {
    try {
      setBusyId("all");
      await api.put("/notifications/read-all");
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
    } catch (err) {
      console.error("Error marking all read:", err);
      setError(err?.response?.data?.message || "Unable to mark all notifications as read.");
    } finally {
      setBusyId("");
    }
  };

  const deleteNotification = async (id) => {
    try {
      setBusyId(id);
      await api.delete(`/notifications/${id}`);
      setNotifications((current) => current.filter((item) => item._id !== id));
    } catch (err) {
      console.error("Error deleting notification:", err);
      setError(err?.response?.data?.message || "Unable to delete notification.");
    } finally {
      setBusyId("");
    }
  };

  const handleAction = async (item) => {
    if (!item.isRead) {
      await markAsRead(item._id);
    }

    if (item.link) {
      navigate(item.link);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 p-5 text-slate-900">
      <div className="mx-auto max-w-[1500px] space-y-5">
        <header className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Notifications</h1>
           
          </div>

        
        </header>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap gap-2">
              {[
                { label: "All", count: notifications.length },
                { label: "Unread", count: unreadCount },
                { label: "Clearance", count: notifications.filter((item) => ["info", "warning", "success"].includes(String(item.kind || "warning").toLowerCase())).length },
                { label: "System", count: notifications.filter((item) => ["error", "info"].includes(String(item.kind || "warning").toLowerCase())).length },
              ].map((tab) => (
                <button
                  key={tab.label}
                  type="button"
                  onClick={() => setFilter(tab.label)}
                  className={`rounded-lg border px-4 py-2 text-sm font-medium transition ${
                    filter === tab.label
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>

            <div className="flex w-full max-w-[420px] items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <Search size={16} className="text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notifications..."
                className="w-full border-0 bg-transparent text-sm text-slate-700 outline-none placeholder:text-slate-400"
              />
            </div>

            <button
              type="button"
              onClick={markAllAsRead}
              disabled={busyId === "all" || unreadCount === 0}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CheckCheck size={16} />
              {busyId === "all" ? "Updating..." : "Mark All as Read"}
            </button>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <section className="space-y-4">
          {loading ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
              Loading notifications...
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No notifications match your current filters.
            </div>
          ) : (
            filteredNotifications.map((item) => {
              const config = getKindConfig(item.kind);
              return (
                <div
                  key={item._id}
                  className={`flex flex-col gap-3 rounded-xl border bg-white p-4 shadow-sm transition sm:flex-row sm:items-center sm:justify-between ${config.card} ${item.isRead ? "opacity-95" : "shadow-md"}`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`mt-1 flex h-12 w-12 items-center justify-center rounded-full ${config.iconBg}`}>
                      {config.icon}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        {!item.isRead && <span className={`h-2.5 w-2.5 rounded-full ${config.indicator}`} />}
                        <span className="text-sm font-medium text-slate-500">{config.label}</span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        <span className="text-xl font-bold text-slate-900">{item.title || "Property update"}</span>
                        {!item.isRead && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">Unread</span>}
                      </div>

                      <p className="mt-1 text-base text-slate-700">{item.message || "Latest property update is available."}</p>

                      <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                        <Clock3 size={14} />
                        <span>{formatRelativeTime(item.createdAt || item.updatedAt)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleAction(item)}
                      className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold transition ${config.button}`}
                    >
                      {buildActionText(item)}
                      <ChevronRight size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() => markAsRead(item._id)}
                      disabled={item.isRead || busyId === item._id}
                      className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label="Mark as read"
                    >
                      {item.isRead ? <CircleDashed size={16} /> : <CheckCheck size={16} />}
                    </button>

                    <button
                      type="button"
                      onClick={() => deleteNotification(item._id)}
                      disabled={busyId === item._id}
                      className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                      aria-label="Delete notification"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>

        <footer className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm text-sm text-slate-600">
          <span>Showing 1 to {filteredNotifications.length} of {notifications.length} notifications</span>
          <div className="flex items-center gap-2">
            <button className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-sm font-medium text-slate-600">1</button>
            <button className="rounded border border-slate-200 bg-white px-2 py-1 text-sm font-medium text-slate-600">2</button>
            <button className="rounded border border-slate-200 bg-white px-2 py-1 text-sm font-medium text-slate-600">3</button>
          </div>
        </footer>
      </div>
    </div>
  );
};

export default Notifications;