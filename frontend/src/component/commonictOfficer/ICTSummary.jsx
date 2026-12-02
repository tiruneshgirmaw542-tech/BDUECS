import React, { useEffect, useMemo, useState } from 'react';
import API from '../../utils/api.jsx';
import { useAuth } from '../../context/authContext.jsx';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';
import {
  AlertCircle,
  CheckCircle2,
  CheckSquare,
  Clock3,
  Laptop,
  Loader2,
  Search,
  Users,
  X,
  XCircle,
  TrendingUp,
  Bell,
  ArrowRight,
  Zap,
} from 'lucide-react';

const ICTSummary = () => {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [assets, setAssets] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [comment, setComment] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    cleared: 0,
    actionRequired: 0,
    completedToday: 0,
  });

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError('');
      const [requestResponse, notificationResponse, assetResponse] = await Promise.all([
        API.get('/ict/clearance'),
        API.get('/notifications'),
        API.get('/ict/assets'),
      ]);
      const data = (requestResponse.data?.data || []).map((request) => ({ ...request, status: displayClearanceStatus(request.status) }));
      const uniqueEmployeeIds = new Set(data.map((request) => request.employee?._id || request.employee?.employeeId).filter(Boolean));
      setRequests(data);
      setAssets(assetResponse.data?.data || []);
      setNotifications(notificationResponse.data?.notifications || notificationResponse.data?.data || []);

      // Calculate statistics
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      setStats({
        total: uniqueEmployeeIds.size,
        pending: data.filter((r) => r.status === 'Pending').length,
        cleared: data.filter((r) => r.status === 'Approved' || r.status === 'Completed').length,
        actionRequired: data.filter((r) => r.status === 'Returned' || (r.status === 'Pending' && !r.approvals?.ict?.verified)).length,
        completedToday: data.filter((r) => {
          const verifiedDate = new Date(r.verifiedDate || r.createdAt);
          verifiedDate.setHours(0, 0, 0, 0);
          return verifiedDate.getTime() === today.getTime() && (r.status === 'Completed' || r.status === 'Approved');
        }).length,
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load ICT dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const filteredRequests = useMemo(() => {
    return requests
      .filter((request) => {
        const employee = request.employee || {};
        const haystack = `${employee.name} ${employee.employeeId} ${employee.email} ${request.department}`.toLowerCase();
        return haystack.includes(query.toLowerCase()) && (statusFilter === 'All' || request.status === statusFilter);
      })
      .slice(0, 5);
  }, [query, requests, statusFilter]);

  const updateRequest = async (status) => {
    if (!selectedRequest) return;
    try {
      setActionLoading(true);
      await API.patch(`/ict/clearance/${selectedRequest._id}/status`, { status, comments: comment });
      setRequests((current) =>
        current.map((request) =>
          request._id === selectedRequest._id
            ? {
                ...request,
                status: displayClearanceStatus(status),
                approvals: {
                  ...request.approvals,
                  ict: { ...request.approvals?.ict, status, reason: comment },
                },
              }
            : request
        )
      );
      setSelectedRequest(null);
      setComment('');
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update this clearance request.');
    } finally {
      setActionLoading(false);
    }
  };

  const statusStyle = {
    Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
    Approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    Completed: 'bg-purple-50 text-purple-700 ring-purple-200',
    Returned: 'bg-rose-50 text-rose-700 ring-rose-200',
    'In Progress': 'bg-blue-50 text-blue-700 ring-blue-200',
  };

  const statCards = [
    {
      label: 'Total Employees',
      value: stats.total,
      icon: Users,
      color: { bg: 'bg-blue-50', text: 'text-blue-600', icon: 'bg-blue-100' },
      link: 'View all employees',
    },
    {
      label: 'Pending Verification',
      value: stats.pending,
      icon: Clock3,
      color: { bg: 'bg-amber-50', text: 'text-amber-600', icon: 'bg-amber-100' },
      link: 'View pending',
    },
    {
      label: 'Cleared',
      value: stats.cleared,
      icon: CheckCircle2,
      color: { bg: 'bg-emerald-50', text: 'text-emerald-600', icon: 'bg-emerald-100' },
      link: 'View cleared',
    },
    {
      label: 'Action Required',
      value: stats.actionRequired,
      icon: AlertCircle,
      color: { bg: 'bg-rose-50', text: 'text-rose-600', icon: 'bg-rose-100' },
      link: 'View action required',
    },
    {
      label: 'Completed Today',
      value: stats.completedToday,
      icon: TrendingUp,
      color: { bg: 'bg-purple-50', text: 'text-purple-600', icon: 'bg-purple-100' },
      link: "View today's completed",
    },
  ];

  const verificationTotal = requests.length;
  const verifiedRequests = requests.filter((request) => request.approvals?.ict?.verified || ['Approved', 'Completed'].includes(request.status)).length;
  const verificationPercentage = verificationTotal ? Math.round((verifiedRequests / verificationTotal) * 100) : 0;
  const verificationProgress = [
    { label: 'Hardware Verification', percentage: verificationPercentage, completed: verifiedRequests, total: verificationTotal },
    { label: 'Overall ICT Clearance', percentage: verificationPercentage, completed: verifiedRequests, total: verificationTotal },
  ];

  const quickActions = [
    { label: 'Verify Hardware', icon: Laptop, color: 'bg-blue-600', action: 'verification' },
    { label: 'View Pending Requests', icon: Clock3, color: 'bg-amber-600', action: 'all-requests' },
    { label: 'Generate Report', icon: TrendingUp, color: 'bg-purple-600', action: 'reports' },
  ];

  const recentNotifications = notifications.slice(0, 4).map((notification) => ({
    id: notification._id,
    title: notification.title || notification.message || 'New ICT notification',
    time: notification.createdAt ? new Date(notification.createdAt).toLocaleString() : '-',
    icon: 'bg-blue-100 text-blue-600',
  }));

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6 rounded-lg shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Welcome back, {user?.name || 'User'}!</h1>
            <p className="text-blue-100 mt-1">ICT Officer Dashboard</p>
          </div>
          <div className="text-right text-sm text-blue-100">
            <div className="font-mono">{new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</div>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((card) => {
          const { icon: Icon, color } = card;
          return (
            <div key={card.label} className={`${card.color.bg} border border-slate-200 rounded-lg p-5 shadow-sm hover:shadow-md transition`}>
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-slate-600 font-medium">{card.label}</p>
                  <p className={`text-3xl font-bold ${card.color.text} mt-2`}>
                    {loading ? <Loader2 className="animate-spin" size={24} /> : card.value}
                  </p>
                </div>
                <div className={`${card.color.icon} p-3 rounded-lg`}>
                  <Icon size={20} className={card.color.text} />
                </div>
              </div>
              <button className={`text-xs ${card.color.text} font-medium mt-3 hover:opacity-75`}>
                {card.link} →
              </button>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
        {[
          ['Total ICT Assets', assets.length, Laptop],
          ['Available', assets.filter((asset) => ['Available', 'Returned', 'Repaired'].includes(asset.status)).length, CheckCircle2],
          ['Assigned', assets.filter((asset) => asset.status === 'Assigned').length, Users],
          ['Under Maintenance', assets.filter((asset) => asset.status === 'Under Maintenance').length, Clock3],
          ['Lost / Damaged', assets.filter((asset) => ['Lost', 'Damaged'].includes(asset.status)).length, AlertCircle],
        ].map(([label, value, Icon]) => (
          <div key={label} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <Icon size={18} className="text-blue-600" />
            <p className="mt-3 text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-black text-slate-900">{loading ? <Loader2 className="animate-spin" size={22} /> : value}</p>
          </div>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Recent Requests */}
        <div className="lg:col-span-2 border border-slate-200 rounded-lg shadow-sm overflow-hidden bg-white">
          <div className="p-5 border-b border-slate-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Recent ICT Clearance Requests</h2>
                <p className="text-sm text-slate-500 mt-1">Latest clearance requests for verification</p>
              </div>
              <button className="text-blue-600 text-sm font-medium hover:text-blue-700">View all →</button>
            </div>
            <div className="flex gap-2">
              <div className="flex-1 flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-2 rounded-lg">
                <Search size={16} className="text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search employee, ID, email..."
                  className="bg-transparent text-sm outline-none text-slate-900 w-full"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 rounded-lg outline-none focus:border-blue-500"
              >
                <option>All</option>
                <option>Pending</option>
                <option>Approved</option>
                <option>Completed</option>
                <option>Returned</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((row) => (
                <div key={row} className="h-12 animate-pulse rounded bg-slate-100" />
              ))}
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CheckSquare size={32} className="text-slate-300" />
              <h3 className="mt-3 font-semibold text-slate-700">No pending requests</h3>
              <p className="text-sm text-slate-500 mt-1">All clearance requests are up to date.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-600 font-semibold">
                  <tr>
                    <th className="px-5 py-3 text-left">#</th>
                    <th className="px-5 py-3 text-left">Employee ID</th>
                    <th className="px-5 py-3 text-left">Employee Name</th>
                    <th className="px-5 py-3 text-left">Department</th>
                    <th className="px-5 py-3 text-left">Request Date</th>
                    <th className="px-5 py-3 text-left">Status</th>
                    <th className="px-5 py-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRequests.map((request, index) => {
                    const employee = request.employee || {};
                    return (
                      <tr key={request._id} className="hover:bg-blue-50 transition">
                        <td className="px-5 py-3 text-slate-600">{index + 1}</td>
                        <td className="px-5 py-3 font-mono text-xs text-slate-700">{employee.employeeId}</td>
                        <td className="px-5 py-3 font-semibold text-slate-900">{employee.name}</td>
                        <td className="px-5 py-3 text-slate-600">{request.department || 'N/A'}</td>
                        <td className="px-5 py-3 text-slate-600 whitespace-nowrap">
                          {new Date(request.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3">
                          <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ring-1 ${statusStyle[request.status]}`}>
                            {request.status}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-center">
                          <button
                            onClick={() => setSelectedRequest(request)}
                            className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                          >
                            Verify
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div className="bg-slate-50 border-t border-slate-200 px-5 py-3 text-xs text-slate-600">
            Showing 1 to 5 of {requests.length} entries
          </div>
        </div>

        {/* Right Column - Overview & Progress */}
        <div className="space-y-6">
          {/* ICT Clearance Overview */}
          <div className="border border-slate-200 rounded-lg shadow-sm overflow-hidden bg-white p-5">
            <h3 className="text-lg font-bold text-slate-900 mb-4">ICT Clearance Overview</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                <span className="text-sm font-medium text-slate-700">Cleared</span>
                <span className="text-xl font-bold text-emerald-700">{stats.cleared}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-amber-50 border border-amber-200 rounded-lg">
                <span className="text-sm font-medium text-slate-700">Pending</span>
                <span className="text-xl font-bold text-amber-700">{stats.pending}</span>
              </div>
              <div className="flex items-center justify-between p-3 bg-rose-50 border border-rose-200 rounded-lg">
                <span className="text-sm font-medium text-slate-700">Action Required</span>
                <span className="text-xl font-bold text-rose-700">{stats.actionRequired}</span>
              </div>
              <div className="mt-4 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <div className="text-xs text-slate-600 font-medium">Total Clearance Requests</div>
                <div className="text-3xl font-bold text-slate-900 mt-2">{stats.total}</div>
              </div>
            </div>
          </div>

          {/* Verification Progress */}
          <div className="border border-slate-200 rounded-lg shadow-sm overflow-hidden bg-white p-5">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Verification Progress</h3>
            <div className="space-y-4">
              {verificationProgress.map((item) => (
                <div key={item.label}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-semibold text-slate-900">{item.label}</span>
                    <span className="text-xs font-semibold text-slate-600">{item.percentage}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${item.percentage}%` }}
                    ></div>
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{item.completed}/{item.total}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Quick Actions */}
        <div className="border border-slate-200 rounded-lg shadow-sm overflow-hidden bg-white p-5">
          <h3 className="text-lg font-bold text-slate-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            {quickActions.map((action) => {
              const { icon: Icon } = action;
              return (
                <button
                  key={action.label}
                  className={`${action.color} text-white p-4 rounded-lg hover:opacity-90 transition flex flex-col items-center justify-center gap-2`}
                >
                  <Icon size={24} />
                  <span className="text-xs font-semibold text-center">{action.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recent Notifications */}
        <div className="border border-slate-200 rounded-lg shadow-sm overflow-hidden bg-white p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold text-slate-900">Recent Notifications</h3>
            <button className="text-blue-600 text-sm font-medium hover:text-blue-700">View all →</button>
          </div>
          <div className="space-y-3">
            {recentNotifications.map((notification) => (
              <div key={notification.id} className="flex gap-3 p-3 rounded-lg hover:bg-slate-50 transition">
                <div className={`${notification.icon} p-2 rounded-lg flex-shrink-0`}>
                  <Bell size={16} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-700 line-clamp-2">{notification.title}</p>
                  <p className="text-xs text-slate-500 mt-1">{notification.time}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Verification Modal */}
      {selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-lg bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between mb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-widest text-blue-600">ICT Verification</p>
                <h2 className="mt-1 text-xl font-bold text-slate-900">{selectedRequest.employee?.name}</h2>
                <p className="text-sm text-slate-500">
                  {selectedRequest.employee?.employeeId} · {selectedRequest.department}
                </p>
              </div>
              <button
                onClick={() => setSelectedRequest(null)}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <div className="bg-slate-50 rounded-lg p-4 mb-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700">Current Status</span>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ring-1 ${statusStyle[selectedRequest.status]}`}>
                  {selectedRequest.status}
                </span>
              </div>
            </div>

            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Verification Comments
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={4}
                placeholder="Enter verification comments..."
                className="mt-2 w-full resize-none rounded-lg border border-slate-200 p-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <div className="flex gap-2 mt-6 justify-end">
              <button
                disabled={actionLoading}
                onClick={() => setSelectedRequest(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                disabled={actionLoading}
                onClick={() => updateRequest('Approved')}
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2"
              >
                {actionLoading && <Loader2 size={16} className="animate-spin" />}
                Approve
              </button>
              <button
                disabled={actionLoading}
                onClick={() => updateRequest('Rejected')}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50 flex items-center gap-2"
              >
                {actionLoading && <Loader2 size={16} className="animate-spin" />}
                Return
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ICTSummary;
