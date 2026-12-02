import React, { useEffect, useState } from "react";
import { Bell, CheckCheck, Trash2, RefreshCcw, AlertCircle, CheckCircle, Clock } from "lucide-react";
import API from "../../utils/api.jsx";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all"); // all, unread, pending, approved, rejected
  const [autoRefresh, setAutoRefresh] = useState(true);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await API.get("/notifications");
      const fetchedNotifications = response.data.notifications || [];
      setNotifications(fetchedNotifications);
    } catch (err) {
      console.error("Error loading notifications:", err);
      setError("Unable to load notifications. Please try again.");
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
    
    // Auto-refresh every 30 seconds if enabled
    let interval;
    if (autoRefresh) {
      interval = setInterval(fetchNotifications, 30000);
    }
    
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  const getNotificationIcon = (kind) => {
    switch (kind) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-emerald-600" />;
      case "error":
        return <AlertCircle className="h-5 w-5 text-rose-600" />;
      case "warning":
      default:
        return <Clock className="h-5 w-5 text-amber-600" />;
    }
  };

  const getNotificationColor = (kind, isRead) => {
    if (isRead) return "border-slate-200 bg-white";
    switch (kind) {
      case "success":
        return "border-emerald-200 bg-emerald-50/40";
      case "error":
        return "border-rose-200 bg-rose-50/40";
      case "warning":
      default:
        return "border-amber-200 bg-amber-50/40";
    }
  };

  const getIconBoxColor = (kind, isRead) => {
    if (isRead) return "bg-slate-100 text-slate-500";
    switch (kind) {
      case "success":
        return "bg-emerald-100 text-emerald-600";
      case "error":
        return "bg-rose-100 text-rose-600";
      case "warning":
      default:
        return "bg-amber-100 text-amber-600";
    }
  };

  const markAsRead = async (id) => {
    try {
      if (!id.startsWith("mock_")) {
        await API.put(`/notifications/${id}/read`);
      }
      setNotifications((current) => current.map((item) =>
        item._id === id ? { ...item, isRead: true } : item
      ));
    } catch (err) {
      setError(err.response?.data?.error || "Failed to mark notification as read.");
    }
  };

  const markAllAsRead = async () => {
    try {
      await API.put("/notifications/read-all").catch(() => {});
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
    } catch (err) {
      setError(err.response?.data?.error || "Failed to mark notifications as read.");
    }
  };

  const deleteNotification = async (id) => {
    try {
      if (!id.startsWith("mock_")) {
        await API.delete(`/notifications/${id}`);
      }
      setNotifications((current) => current.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.response?.data?.error || "Failed to delete notification.");
    }
  };

  const getFilteredNotifications = () => {
    let filtered = notifications;
    
    switch (filter) {
      case "unread":
        filtered = notifications.filter((n) => !n.isRead);
        break;
      case "pending":
        filtered = notifications.filter((n) => n.kind === "warning");
        break;
      case "approved":
        filtered = notifications.filter((n) => n.kind === "success");
        break;
      case "rejected":
        filtered = notifications.filter((n) => n.kind === "error");
        break;
      default:
        filtered = notifications;
    }
    
    return filtered;
  };

  const filteredNotifications = getFilteredNotifications();
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="p-6 bg-slate-50 min-h-screen space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-600">Stay updated with clearance requests and approvals</p>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={fetchNotifications} 
            disabled={loading}
            className="px-4 py-2 bg-white border border-slate-300 text-slate-700 rounded-lg text-sm font-semibold hover:bg-slate-50 transition inline-flex items-center gap-2 disabled:opacity-50"
          >
            <RefreshCcw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
          {unreadCount > 0 && (
            <button 
              onClick={markAllAsRead} 
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition inline-flex items-center gap-2"
            >
              <CheckCheck className="h-4 w-4" /> Mark All as Read
            </button>
          )}
        </div>
      </div>

      {/* Auto-refresh toggle */}
      <div className="bg-white p-4 rounded-lg border border-slate-200 flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
          <input 
            type="checkbox" 
            checked={autoRefresh} 
            onChange={(e) => setAutoRefresh(e.target.checked)}
            className="rounded"
          />
          <span>Auto-refresh notifications every 30 seconds</span>
        </label>
        {unreadCount > 0 && (
          <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-red-100 text-red-700">
            {unreadCount} unread
          </span>
        )}
      </div>

      {/* Filter Buttons */}
      <div className="bg-white p-4 rounded-lg border border-slate-200">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilter("all")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              filter === "all"
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            All ({notifications.length})
          </button>
          <button
            onClick={() => setFilter("unread")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              filter === "unread"
                ? "bg-blue-600 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            Unread ({unreadCount})
          </button>
          <button
            onClick={() => setFilter("pending")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              filter === "pending"
                ? "bg-amber-600 text-white"
                : "bg-amber-100 text-amber-700 hover:bg-amber-200"
            }`}
          >
            Pending ({notifications.filter((n) => n.kind === "warning").length})
          </button>
          <button
            onClick={() => setFilter("approved")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              filter === "approved"
                ? "bg-emerald-600 text-white"
                : "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
            }`}
          >
            Approved ({notifications.filter((n) => n.kind === "success").length})
          </button>
          <button
            onClick={() => setFilter("rejected")}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
              filter === "rejected"
                ? "bg-rose-600 text-white"
                : "bg-rose-100 text-rose-700 hover:bg-rose-200"
            }`}
          >
            Rejected ({notifications.filter((n) => n.kind === "error").length})
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm">
          <AlertCircle className="inline h-4 w-4 mr-2" />
          {error}
        </div>
      )}
      
      {/* Notifications List */}
      <div className="space-y-3">
        {loading ? (
          <div className="bg-white p-12 rounded-xl text-center text-slate-500 shadow-sm">
            <Clock className="inline h-8 w-8 mb-2 animate-spin" />
            <p>Loading notifications...</p>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="bg-white p-12 rounded-xl text-center text-slate-500 shadow-sm">
            <Bell className="inline h-8 w-8 mb-2 text-slate-300" />
            <p className="text-lg font-semibold">No notifications {filter !== "all" ? `(${filter})` : ""}</p>
            <p className="text-sm text-slate-400 mt-1">You're all caught up!</p>
          </div>
        ) : (
          filteredNotifications.map((notification) => (
            <div 
              key={notification._id} 
              className={`bg-white p-4 rounded-lg border shadow-sm transition hover:shadow-md ${
                getNotificationColor(notification.kind, notification.isRead)
              }`}
            >
              <div className="flex gap-4">
                {/* Icon */}
                <div className={`p-3 rounded-lg mt-0.5 flex-shrink-0 ${getIconBoxColor(notification.kind, notification.isRead)}`}>
                  {getNotificationIcon(notification.kind)}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-900 text-sm">
                    {notification.title || "Notification"}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    {notification.message || notification.description || "No details available."}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <p className="text-xs text-slate-400">
                      {notification.createdAt 
                        ? new Date(notification.createdAt).toLocaleString() 
                        : ""}
                    </p>
                    {notification.link && (
                      <a 
                        href={notification.link}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-700 hover:underline"
                      >
                        View Details →
                      </a>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  {!notification.isRead && (
                    <button 
                      onClick={() => markAsRead(notification._id)} 
                      className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-100 rounded-lg hover:bg-blue-200 transition"
                    >
                      Mark Read
                    </button>
                  )}
                  <button 
                    onClick={() => deleteNotification(notification._id)} 
                    className="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                    title="Delete notification"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Summary */}
      {filteredNotifications.length > 0 && (
        <div className="bg-white p-4 rounded-lg border border-slate-200 text-sm text-slate-600">
          Showing {filteredNotifications.length} of {notifications.length} notifications
        </div>
      )}
    </div>
  );
}