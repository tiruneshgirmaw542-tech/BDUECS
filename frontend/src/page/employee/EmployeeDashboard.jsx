import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext.jsx';
import Sidebar from '../../component/employeecommon/Sidebar.jsx';
import Navbar from '../../component/employeecommon/Navbar.jsx';
import API from '../../utils/api';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';
import { useApp } from '../../context/AppContext.jsx';
import {
  CheckCircle2,
  Clock,
  XCircle,
  ArrowRight,
  Building2,
  BellRing,
  TrendingUp,
} from 'lucide-react';

const normalizeStatus = (value) => {
  const status = String(value || 'Pending').trim();
  const normalized = status.toLowerCase();

  if (['pending', 'pending dept head approval', 'pending department approval'].includes(normalized)) return 'Pending';
  if (['in progress', 'in-progress', 'processing', 'under review'].includes(normalized)) return 'In Progress';
  if (['approved', 'department approved', 'verified'].includes(normalized)) return 'Approved';
  if (['rejected', 'returned'].includes(normalized)) return 'Returned';
  if (['completed', 'completed successfully', 'cleared'].includes(normalized)) return 'Completed';

  return status;
};

const fallbackDepartments = [
  { departmentName: 'Department Head', status: 'Pending' },
  { departmentName: 'Library', status: 'Pending' },
  { departmentName: 'Finance', status: 'Pending' },
  { departmentName: 'Property', status: 'Pending' },
  { departmentName: 'ICT', status: 'Pending' },
  { departmentName: 'Sport', status: 'Pending' },
  { departmentName: 'HR', status: 'Pending' },
  { departmentName: 'Academic/Department', status: 'Pending' },
];

const EmployeeDashboard = () => {
  const { user, logout } = useAuth();
  const { translateMenuLabel } = useApp();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dashboard, setDashboard] = useState({
    profile: null,
    clearance: null,
    loading: true,
    notifications: [],
    summary: { approved: 0, pending: 0, rejected: 0, progress: 0 },
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [profileResponse, clearanceResponse] = await Promise.all([
          API.get('/employee/me/profile').catch(() => ({ data: { employee: null } })),
          API.get('/employee/me/clearance-status').catch(() => ({ data: { clearance: [] } })),
        ]);

        const profile = profileResponse.data?.employee || null;
        const clearanceList = Array.isArray(clearanceResponse.data?.clearance)
          ? clearanceResponse.data.clearance
          : [];
        const latestClearance = clearanceList[0] || null;

        const departmentStatuses = latestClearance?.departmentStatus?.length
          ? latestClearance.departmentStatus
          : fallbackDepartments;

        const approvedCount = departmentStatuses.filter((item) => ['approved', 'completed'].includes(normalizeStatus(item.status))).length;
        const rejectedCount = departmentStatuses.filter((item) => ['rejected', 'returned'].includes(normalizeStatus(item.status))).length;
        const pendingCount = departmentStatuses.length - approvedCount - rejectedCount;
        const progressValue = latestClearance?.progress ?? Math.round((approvedCount / Math.max(departmentStatuses.length, 1)) * 100);

        const notifications = departmentStatuses.map((item, index) => ({
          id: `${item.departmentName}-${index}`,
          status: normalizeStatus(item.status),
          title:
            normalizeStatus(item.status) === 'Approved'
              ? `${item.departmentName} approved your clearance.`
              : normalizeStatus(item.status) === 'Returned'
                ? `${item.departmentName} returned your clearance request.`
                : `${item.departmentName} is still reviewing your request.`,
          time:
            normalizeStatus(item.status) === 'Approved'
              ? `${index + 1} ${index === 0 ? 'minute' : 'minutes'} ago`
              : normalizeStatus(item.status) === 'Returned'
                ? 'Needs attention'
                : 'Waiting for review',
          color:
            normalizeStatus(item.status) === 'Approved'
              ? 'bg-emerald-400'
              : normalizeStatus(item.status) === 'Returned'
                ? 'bg-rose-400'
                : 'bg-amber-400',
        }));

        setDashboard({
          profile,
          clearance: latestClearance,
          loading: false,
          notifications: notifications.length ? notifications : [
            { id: 'start-clearance', title: 'No clearance request has been started yet.', time: 'Action needed', color: 'bg-blue-400' },
          ],
          summary: {
            approved: approvedCount,
            pending: pendingCount,
            rejected: rejectedCount,
            progress: progressValue,
          },
        });
      } catch (error) {
        console.error('Failed to load employee dashboard data:', error);
        setDashboard({
          profile: null,
          clearance: null,
          loading: false,
          notifications: [
            { id: 'dashboard-fallback', title: 'Unable to load recent updates right now.', time: 'Try again', color: 'bg-slate-400' },
          ],
          summary: { approved: 0, pending: 0, rejected: 0, progress: 0 },
        });
      }
    };

    fetchDashboardData();
  }, []);

  const profileName = dashboard.profile?.userId?.name || user?.name || 'Employee';
  const employeeId = dashboard.profile?.employeeId || user?.employeeId || 'Employee ID unavailable';
  const profileImage = dashboard.profile?.userId?.profileImage || user?.profileImage;
  const handleLogout = () => {
    logout();
    navigate('/login');
  };
  if (dashboard.loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900">
        <div className="rounded-2xl border border-slate-200 bg-white px-6 py-5 text-sm text-slate-700 shadow-sm">
          Loading your dashboard...
        </div>
      </div>
    );
  }

  const stats = {
    progress: dashboard.summary.progress,
    approved: dashboard.summary.approved,
    pending: dashboard.summary.pending,
    rejected: dashboard.summary.rejected,
  };
  const clearanceStatus = displayClearanceStatus(dashboard.clearance?.overallStatus || dashboard.clearance?.status || (stats.progress === 100 ? 'Completed' : stats.rejected > 0 ? 'Returned' : stats.approved > 0 ? 'In Progress' : 'Pending'));

  const clearanceList = (dashboard.clearance?.departmentStatus || fallbackDepartments).map((item) => ({
    name: item.departmentName || item.name || 'Department',
    status: displayClearanceStatus(item.status || 'Pending'),
    statusColor:
      item.status === 'Approved' || item.status === 'approved'
        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
        : ['Rejected', 'Returned', 'rejected', 'returned'].includes(item.status)
        ? 'bg-rose-50 text-rose-700 border-rose-200'
        : 'bg-amber-50 text-amber-700 border-amber-200',
  }));

  const recentUpdates = dashboard.notifications.length
    ? dashboard.notifications.map((item) => ({
        id: item.id,
        text: item.title,
        note: item.time,
      }))
    : [
        { id: 'empty-1', text: 'No updates are available yet.', note: 'Check back later' },
      ];

  return (
    <div className="flex h-screen min-h-0 flex-col overflow-hidden bg-slate-100 font-sans text-slate-900">
      <Navbar setSidebarOpen={setSidebarOpen} onOpenLogoutModal={handleLogout} user={{ ...user, name: profileName, employeeId, profileImage }} />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          sidebarOpen={sidebarOpen}
          setSidebarOpen={setSidebarOpen}
          onOpenLogoutModal={handleLogout}
          user={{ ...user, name: profileName, employeeId, profileImage }}
        />

        <main className="min-h-0 min-w-0 flex-1 scroll-smooth overflow-x-hidden overflow-y-auto overscroll-contain bg-slate-100 p-8 text-slate-900">
          <div className="max-w-7xl mx-auto space-y-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-[2rem] border border-slate-200 shadow-xl">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{translateMenuLabel('Employee Clearance Overview')}</h1>
                <p className="text-slate-500 text-sm mt-2 max-w-2xl">
                  Monitor your clearance progress across university departments with up-to-date status and next steps.
                </p>
              </div>
              <div className="flex items-center gap-2 bg-blue-600 px-4 py-2 rounded-full text-xs font-semibold text-white shadow-sm">
                <TrendingUp className="w-4 h-4" />
                <span>Status: {clearanceStatus}</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Overall Progress</span>
                  <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center text-blue-600 font-bold text-xs">
                    {stats.progress}%
                  </div>
                </div>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="text-3xl font-extrabold text-slate-900">{stats.progress}%</span>
                  <span className="text-xs font-medium text-slate-500">{clearanceStatus}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2 mt-3 overflow-hidden">
                  <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${stats.progress}%` }} />
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Approved</span>
                  <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center text-emerald-700">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-3xl font-extrabold text-slate-900">{stats.approved}</span>
                  <span className="text-xs text-slate-500 block mt-1">Departments</span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Pending</span>
                  <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700">
                    <Clock className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-3xl font-extrabold text-slate-900">{stats.pending}</span>
                  <span className="text-xs text-slate-500 block mt-1">Departments</span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Returned</span>
                  <div className="w-9 h-9 rounded-xl bg-rose-100 flex items-center justify-center text-rose-700">
                    <XCircle className="w-5 h-5" />
                  </div>
                </div>
                <div className="mt-4">
                  <span className="text-3xl font-extrabold text-slate-900">{stats.rejected}</span>
                  <span className="text-xs text-slate-500 block mt-1">Departments</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <h3 className="text-lg font-bold text-slate-800">Clearance Progress</h3>
                  <button className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors">
                    <span>View Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="space-y-3">
                  {clearanceList.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-4 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-600 shadow-sm">
                          <Building2 className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-slate-800">{item.name}</h4>
                          <p className="text-xs text-slate-500">Department review</p>
                        </div>
                      </div>

                      <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${item.statusColor}`}>
                        {item.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                    <BellRing className="w-5 h-5 text-blue-600" />
                    <span>Recent Updates</span>
                  </h3>
                  <button className="text-xs font-semibold text-blue-600 hover:text-blue-700">View All</button>
                </div>

                <div className="space-y-4">
                  {recentUpdates.map((up) => (
                    <div key={up.id} className="flex items-start gap-3 p-4 rounded-2xl bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors">
                      <div className="w-3 h-3 rounded-full bg-blue-500 mt-1.5 flex-shrink-0" />
                      <div className="space-y-1">
                        <p className="text-sm font-medium text-slate-800">{up.text}</p>
                        <span className="text-xs font-semibold text-slate-500 block">{up.note}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default EmployeeDashboard;