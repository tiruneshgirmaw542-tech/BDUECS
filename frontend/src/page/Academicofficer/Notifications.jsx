import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  Clock3,
  Eye,
  FileText,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  X,
  XCircle,
} from 'lucide-react';
import API from '../../utils/api.jsx';

const getNotificationStyle = (notification) => {
  const text = `${notification.title || ''} ${notification.message || ''}`.toLowerCase();

  if (text.includes('approved') || text.includes('verified') || text.includes('completed') || text.includes('cleared')) {
    return { icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-700 border-emerald-200', badge: 'bg-emerald-100 text-emerald-700', soft: 'bg-emerald-50' };
  }

  if (text.includes('rejected') || text.includes('returned') || text.includes('issue') || text.includes('correction')) {
    return { icon: XCircle, className: 'bg-rose-50 text-rose-700 border-rose-200', badge: 'bg-rose-100 text-rose-700', soft: 'bg-rose-50' };
  }

  if (text.includes('pending') || text.includes('review') || text.includes('reminder') || text.includes('in progress')) {
    return { icon: Clock3, className: 'bg-amber-50 text-amber-700 border-amber-200', badge: 'bg-amber-100 text-amber-700', soft: 'bg-amber-50' };
  }

  return { icon: FileText, className: 'bg-blue-50 text-blue-700 border-blue-200', badge: 'bg-blue-100 text-blue-700', soft: 'bg-blue-50' };
};

const formatDateTime = (value) => {
  if (!value) return 'Recently';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recently';
  return date.toLocaleString([], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatShortDate = (value) => {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const formatStatus = (notification) => {
  const text = `${notification.title || ''} ${notification.message || ''}`.toLowerCase();

  if (text.includes('rejected') || text.includes('returned')) return 'Returned';
  if (text.includes('approved') || text.includes('verified') || text.includes('completed') || text.includes('cleared')) return 'Cleared';
  if (text.includes('pending') || text.includes('review') || text.includes('in progress')) return 'In Progress';
  return 'Pending';
};

const statusClasses = {
  Pending: 'bg-amber-100 text-amber-700 border border-amber-200',
  'In Progress': 'bg-blue-100 text-blue-700 border border-blue-200',
  Returned: 'bg-rose-100 text-rose-700 border border-rose-200',
  Cleared: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
};
const notificationEmployee = (notification) => {
  const employee = notification.relatedClearance?.employeeId || {};
  const message = String(notification.message || '');
  const nameFromMessage = message.match(/^(.+?)(?:'s clearance| has submitted| clearance)/i)?.[1]?.trim();
  const idFromMessage = message.match(/\b(?:employee\s+)?(?:ID\s*)?([A-Za-z]{2,}-?\d{5,}|mau\d+)\b/i)?.[1];
  return {
    name: employee.userId?.name || employee.name || notification.employeeName || nameFromMessage || 'Employee',
    id: employee.employeeId || notification.employeeId || idFromMessage || 'N/A',
  };
};
const defaultCampuses = [
  'Main Campus (Peda)',
  'Polytechnic Campus (BiT)',
  'Business and Economics Campus',
  'Agriculture and Environmental Sciences Campus',
  'Medicine and Health Sciences Campus',
  'Zenzelma Campus',
  'Textile Campus (EiTEX)',
  'Maritime Academy Campus',
  'Wisdom Tower Campus',
];

export default function AcademicNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [selectedNotificationId, setSelectedNotificationId] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All Departments');
  const [campusFilter, setCampusFilter] = useState('All Campuses');
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState('');
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get('/notifications');
      const items = response.data?.notifications || response.data?.data || [];
      const sorted = Array.isArray(items) ? [...items].sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0)) : [];
      setNotifications(sorted);
      setSelectedNotificationId((current) => current || sorted[0]?._id || null);
    } catch (requestError) {
      console.error('Academic notification load error:', requestError);
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to load notifications.');
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = notifications.filter((item) => !item.isRead).length;
  const departments = [...new Set(notifications.map((item) => item.relatedClearance?.employeeId?.department?.dep_name).filter(Boolean))].sort();
  const campuses = [...new Set([
    ...defaultCampuses,
    ...notifications.map((item) => item.relatedClearance?.employeeId?.campus).filter(Boolean),
  ])].sort();

  const filteredNotifications = useMemo(() => {
    return notifications.filter((notification) => {
      const titleText = `${notification.title || ''} ${notification.message || ''}`.toLowerCase();
      const matchesSearch = !search.trim() || titleText.includes(search.trim().toLowerCase());
      const matchesStatus = statusFilter === 'All' || formatStatus(notification) === statusFilter;
      const department = notification.relatedClearance?.employeeId?.department?.dep_name || '';
      const campus = notification.relatedClearance?.employeeId?.campus || '';
      const matchesDepartment = departmentFilter === 'All Departments' || department === departmentFilter;
      const matchesCampus = campusFilter === 'All Campuses' || campus === campusFilter;

      if (!matchesSearch || !matchesStatus || !matchesDepartment || !matchesCampus) return false;

      if (dateFilter === 'Today') {
        const created = new Date(notification.createdAt || Date.now());
        const now = new Date();
        return created.toDateString() === now.toDateString();
      }

      if (dateFilter === 'This Week') {
        const created = new Date(notification.createdAt || Date.now());
        const now = new Date();
        const diffDays = (now - created) / (1000 * 60 * 60 * 24);
        return diffDays <= 7;
      }

      if (dateFilter === 'This Month') {
        const created = new Date(notification.createdAt || Date.now());
        const now = new Date();
        return created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
      }

      return true;
    });
  }, [notifications, search, statusFilter, dateFilter]);

  useEffect(() => {
    if (!filteredNotifications.length) {
      setSelectedNotificationId(null);
      return;
    }

    if (!selectedNotificationId || !filteredNotifications.some((item) => item._id === selectedNotificationId)) {
      setSelectedNotificationId(filteredNotifications[0]._id);
    }
  }, [filteredNotifications, selectedNotificationId]);

  const selectedNotification = detailsOpen
    ? filteredNotifications.find((item) => item._id === selectedNotificationId) || filteredNotifications[0] || null
    : null;

  const markAsRead = async (notification) => {
    if (!notification || notification.isRead) return;

    try {
      setWorking(notification._id);
      await API.put(`/notifications/${notification._id}/read`);
      setNotifications((current) =>
        current.map((item) => (item._id === notification._id ? { ...item, isRead: true } : item))
      );
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to mark as read.');
    } finally {
      setWorking('');
    }
  };

  const openNotification = async (notification) => {
    if (!notification) return;
    setSelectedNotificationId(notification._id);
    setDetailsOpen(true);
    if (!notification.isRead) await markAsRead(notification);
  };

  const markAllRead = async () => {
    if (!notifications.some((item) => !item.isRead)) return;

    try {
      setWorking('all');
      await API.put('/notifications/read-all');
      setNotifications((current) => current.map((item) => ({ ...item, isRead: true })));
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to mark all as read.');
    } finally {
      setWorking('');
    }
  };

  const requestDetails = selectedNotification?.relatedClearance || {};
  const employee = requestDetails.employeeId || {};
  const selectedEmployee = notificationEmployee(selectedNotification || {});
  const employeeName = selectedEmployee.name;
  const employeeId = selectedEmployee.id;
  const department = employee.department?.dep_name || requestDetails.departmentId?.dep_name || 'ICT';
  const position = employee.designation || 'System Analyst';
  const clearanceId = requestDetails._id || 'N/A';
  const requestDate = requestDetails.createdAt || selectedNotification?.createdAt;

  return (
    <div className="min-h-full min-w-0 max-w-full overflow-x-hidden bg-[#f4f7fb] text-slate-700">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-b border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
        </div>

        <div className="flex items-center gap-3">
          {unreadCount > 0 && (
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">
              {unreadCount}
            </div>
          )}
        </div>
      </header>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      <div className={`grid gap-4 ${selectedNotification ? 'xl:grid-cols-[minmax(0,1fr)_330px]' : ''}`}>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="grid gap-3 border-b border-slate-200 p-3 md:grid-cols-2 xl:grid-cols-[1.1fr_0.6fr_0.7fr_0.7fr_0.7fr_0.4fr]">
            <label className="relative block text-[11px] font-semibold text-slate-500">
              Search
              <div className="relative mt-1">
                <Search size={14} className="pointer-events-none absolute left-3 top-2.5 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search by employee or clearance..."
                  className="h-9 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none transition focus:border-blue-500"
                />
              </div>
            </label>

            <label className="text-[11px] font-semibold text-slate-500">
              Status Filter
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-blue-500"
              >
                <option value="All">All</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Returned">Returned</option>
                <option value="Cleared">Cleared</option>
              </select>
            </label>

            <label className="text-[11px] font-semibold text-slate-500">
              Date Filter
              <select
                value={dateFilter}
                onChange={(event) => setDateFilter(event.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-blue-500"
              >
                <option value="All">All</option>
                <option value="This Week">This Week</option>
                <option value="This Month">This Month</option>
                <option value="Today">Today</option>
              </select>
            </label>

            <label className="text-[11px] font-semibold text-slate-500">
              Department
              <select
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-blue-500"
              >
                <option value="All Departments">All Departments</option>
                {departments.map((department) => <option key={department} value={department}>{department}</option>)}
              </select>
            </label>

            <label className="text-[11px] font-semibold text-slate-500">
              Campus
              <select
                value={campusFilter}
                onChange={(event) => setCampusFilter(event.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-blue-500"
              >
                <option value="All Campuses">All Campuses</option>
                {campuses.map((campus) => <option key={campus} value={campus}>{campus}</option>)}
              </select>
            </label>

            <div className="flex items-end">
              <button
                type="button"
                onClick={markAllRead}
                disabled={loading || unreadCount === 0 || working === 'all'}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {working === 'all' ? <RefreshCw size={14} className="animate-spin" /> : <Check size={14} />}
                {working === 'all' ? 'Updating...' : 'Mark all read'}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h2 className="text-sm font-bold text-slate-800">All Notifications</h2>
            <button
              type="button"
              onClick={loadNotifications}
              disabled={loading}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-600 hover:border-slate-300 disabled:opacity-50"
            >
              <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
          </div>

          {loading ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-500">
              <RefreshCw size={16} className="mr-2 animate-spin text-blue-600" />
              Loading notifications...
            </div>
          ) : filteredNotifications.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-center text-sm text-slate-500">
              No notifications match the current filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-[0.07em] text-slate-500">
                  <tr>
                    <th className="px-3 py-3">#</th>
                    <th className="px-3 py-3">Notifications</th>
                    <th className="px-3 py-3">Employee</th>
                    <th className="px-3 py-3">Clearance ID</th>
                    <th className="px-3 py-3">Date & Time</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                  {filteredNotifications.map((notification, index) => {
                    const style = getNotificationStyle(notification);
                    const Icon = style.icon;
                    const status = formatStatus(notification);

                    return (
                      <tr
                        key={notification._id}
                        className={`cursor-pointer transition ${selectedNotification?._id === notification._id ? 'bg-sky-50/60' : 'hover:bg-slate-50'}`}
                        onClick={() => {
                          setSelectedNotificationId(notification._id);
                          setDetailsOpen(true);
                        }}
                      >
                        <td className="px-3 py-3 text-center text-sm font-semibold text-slate-600">{index + 1}</td>
                        <td className="px-3 py-3">
                          <div className="flex items-start gap-3">
                            <span className={`mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg border ${style.className}`}>
                              <Icon size={15} />
                            </span>
                            <div className="min-w-0">
                              <div className="truncate text-sm font-semibold text-slate-800">{notification.title || 'Clearance Update'}</div>
                              <div className="mt-1 line-clamp-2 text-xs text-slate-500">{notification.message || 'No details available.'}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-sm text-slate-600">
                          {notificationEmployee(notification).name}
                          <div className="text-[11px] text-slate-400">{notificationEmployee(notification).id}</div>
                        </td>
                        <td className="px-3 py-3 text-sm text-slate-600">{requestDetails._id || 'CLR-2026-0012'}</td>
                        <td className="px-3 py-3 text-sm text-slate-600">{formatDateTime(notification.createdAt)}</td>
                        <td className="px-3 py-3">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClasses[status] || statusClasses.Pending}`}>
                            {status}
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              openNotification(notification);
                            }}
                            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:border-blue-300 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                            disabled={working === notification._id}
                          >
                            {working === notification._id ? <RefreshCw size={12} className="animate-spin" /> : <Eye size={12} />}
                            {notification.isRead ? 'Viewed' : 'Mark as read'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {selectedNotification && <aside className="rounded-xl border border-slate-200 bg-white shadow-sm">
          {selectedNotification ? (
            <>
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <h2 className="text-lg font-bold text-slate-800">Notification Details</h2>
                <button type="button" onClick={() => setDetailsOpen(false)} className="text-slate-400 hover:text-slate-600" aria-label="Close details">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4 p-4">
                <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <span className={`flex h-11 w-11 items-center justify-center rounded-lg border ${getNotificationStyle(selectedNotification).className}`}>
                    {React.createElement(getNotificationStyle(selectedNotification).icon, { size: 20 })}
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">{selectedNotification.title || 'Notification'}</h3>
                    <p className="mt-1 text-[11px] text-slate-500">{formatDateTime(selectedNotification.createdAt)}</p>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <p className="text-sm leading-6 text-slate-700">{selectedNotification.message || 'No details available.'}</p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <UserRound size={15} className="text-blue-600" />
                    Employee Information
                  </div>

                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Employee ID</span><span className="font-medium text-slate-700">{employeeId}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Employee Name</span><span className="font-medium text-slate-700">{employeeName}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Department</span><span className="font-medium text-slate-700">{department}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Position</span><span className="font-medium text-slate-700">{position}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Clearance ID</span><span className="font-medium text-slate-700">{clearanceId}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Request Date</span><span className="font-medium text-slate-700">{formatShortDate(requestDate)}</span></div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <ShieldCheck size={15} className="text-blue-600" />
                    Academic Verification Summary
                  </div>

                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Clearance Status</span><span className="font-medium text-slate-700">{formatStatus(selectedNotification)}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Verification</span><span className="font-medium text-slate-700">{selectedNotification.isRead ? 'Verified' : 'Awaiting verification'}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Remarks</span><span className="font-medium text-slate-700">{selectedNotification.isRead ? 'Reviewed by academic officer' : 'Awaiting verification.'}</span></div>
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    type="button"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-slate-300"
                  >
                    View Details
                  </button>
                  <button
                    type="button"
                    onClick={() => markAsRead(selectedNotification)}
                    disabled={selectedNotification.isRead || working === selectedNotification._id}
                    className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {working === selectedNotification._id ? 'Updating...' : selectedNotification.isRead ? 'Marked Read' : 'Mark as Read'}
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="flex h-full items-center justify-center p-8 text-sm text-slate-500">
              Select a notification to review details.
            </div>
          )}
        </aside>}
      </div>
    </div>
  );
}