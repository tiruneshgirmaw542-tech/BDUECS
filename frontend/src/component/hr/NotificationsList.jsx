import React from "react";

export default function NotificationsList() {
  const notifications = [
    { id: 401, message: 'New clearance request submitted', time: '10m ago' },
    { id: 402, message: 'Department approval received', time: '1h ago' }
  ];

  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Notifications</h1>
      <p className="mt-2 text-sm text-slate-600">HR alerts and system messages.</p>
      <div className="mt-6 space-y-2">
        {notifications.map((notification) => (
          <div key={notification.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-900">{notification.message}</p>
            <p className="text-xs text-slate-500">{notification.time}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
