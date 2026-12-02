import React, { useState, useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext';
import API from '../../utils/api.jsx';
import { ArrowRight, AlertCircle, CheckCircle2, Clock3, FileWarning, RefreshCw, XCircle } from 'lucide-react';

// Library Components
import LibrarySidebar from '../../component/commonlibrary/Sidebar';
import LibraryNavbar from '../../component/commonlibrary/Navbar';

// Library Views
import ClearanceRequests from '../../page/libraryOfficer/ClearanceRequests';
import VerifyRequest from '../../page/libraryOfficer/VerifyRequest';
import LibraryMaterials from './LibraryMaterials.jsx';
import ClearanceHistory from '../../page/libraryOfficer/ClearanceHistory';
import Reports from '../../page/libraryOfficer/Reports';
import Notifications from '../../page/libraryOfficer/Notifications';
import Profile from '../../page/libraryOfficer/Profile';


export default function LibraryDashboardPage() {
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [summaryData, setSummaryData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [summaryError, setSummaryError] = useState('');
  const navigate = useNavigate();
  const { logout } = useAuth();

  useEffect(() => {
    const fetchSummaryData = async () => {
      try {
        setSummaryError('');
        const response = await API.get('/library/summary');
        if (response.data?.success) {
          setSummaryData(response.data.data);
        } else {
          throw new Error(response.data?.error || 'Unable to load dashboard data.');
        }
      } catch (error) {
        console.error('Failed to fetch library summary:', error);
        setSummaryError(error.response?.data?.error || error.message || 'Unable to load dashboard data.');
        setSummaryData({
          totalRequests: 0,
          pendingRequests: 0,
          approvedRequests: 0,
          rejectedRequests: 0,
          completedRequests: 0,
          borrowedBooks: 0,
          overdueBooks: 0,
          unpaidFines: 0,
        });
      } finally {
        setLoading(false);
      }
    };

    fetchSummaryData();
  }, []);

  const handleOpenLogoutModal = () => setIsLogoutModalOpen(true);
  const handleCloseLogoutModal = () => setIsLogoutModalOpen(false);

  const handleLogout = () => {
    handleCloseLogoutModal();
    logout();
    navigate('/login');
  };

  const stats = summaryData ? {
    total: summaryData.totalRequests || 0,
    pending: summaryData.pendingRequests || 0,
    approved: summaryData.approvedRequests || 0,
    rejected: summaryData.rejectedRequests || 0,
    completed: summaryData.completedRequests || 0,
  } : null;

  return (
    <div className="app-layout flex h-screen w-full flex-col overflow-hidden bg-slate-100 font-sans text-slate-800">
      <div className="navbar w-full shrink-0">
        <LibraryNavbar onMenuClick={() => setSidebarOpen(true)} onLogoutClick={handleOpenLogoutModal} />
      </div>

      <div className="app-body flex min-h-0 w-full flex-1 overflow-hidden">
        <LibrarySidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="main-content min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-auto overscroll-contain bg-slate-50 p-4 sm:p-6">
          <Routes>
            {/* Default Route - Dashboard Overview */}
            <Route path="/" element={<Navigate to="dashboard" replace />} />

            {/* Dashboard Overview */}
            <Route
              path="dashboard"
              element={<LibraryOverview summaryData={summaryData} stats={stats} loading={loading} error={summaryError} navigate={navigate} />}
            />

            {/* Clearance Requests */}
            <Route path="requests" element={<ClearanceRequests />} />

            {/* Verify/Detail Request */}
            <Route path="requests/:id" element={<VerifyRequest />} />

            {/* Library Materials/Books Management */}
            <Route path="assets" element={<LibraryMaterials />} />

            {/* Notifications */}
            <Route path="notifications" element={<Notifications />} />

            {/* Approval History */}
            <Route path="history" element={<ClearanceHistory />} />

            {/* Reports */}
            <Route path="reports" element={<Reports />} />

            {/* Profile */}
            <Route path="profile" element={<Profile />} />

            {/* Fallback Route */}
            <Route path="*" element={<Navigate to="dashboard" replace />} />
          </Routes>
        </main>
      </div>

      {/* Logout Confirmation Dialog Modal */}
      {isLogoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl shadow-slate-900/20">
            <h2 className="text-xl font-semibold text-slate-900">Confirm Logout</h2>
            <p className="mt-3 text-sm text-slate-600">
              Are you sure you want to log out from the Library Officer dashboard?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseLogoutModal}
                className="rounded-full border border-slate-300 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const LibraryOverview = ({ summaryData, stats, loading, error, navigate }) => {
  const data = summaryData || {};
  const basePath = window.location.pathname.startsWith('/library/') ? '/library' : '/library-dashboard';
  const activities = data.recentActivities || [];
  const overdueItems = data.overdueItems || [];
  const fines = data.outstandingFines || [];
  const statusRows = [
    ['Pending', stats?.pending || 0, 'bg-blue-600'],
    ['Approved', stats?.approved || 0, 'bg-emerald-500'],
    ['Returned', stats?.rejected || 0, 'bg-rose-500'],
    ['Overdue Books', data.overdueBooks || 0, 'bg-orange-400'],
    ['Outstanding Fines', fines.length, 'bg-violet-600'],
  ];
  const totalStatus = statusRows.reduce((total, [, value]) => total + value, 0) || 1;
  const metricCards = [
    ['Pending Clearance', stats?.pending || 0, Clock3, 'text-blue-600', `${basePath}/requests`],
    ['Approved Clearance', stats?.approved || 0, CheckCircle2, 'text-emerald-600', `${basePath}/history`],
    ['Returned Clearance', stats?.rejected || 0, XCircle, 'text-rose-600', `${basePath}/history`],
    ['Overdue Books', data.overdueBooks || 0, FileWarning, 'text-orange-500', `${basePath}/assets`],
    ['Outstanding Fines', data.unpaidFineCount || 0, AlertCircle, 'text-violet-600', `${basePath}/assets`],
  ];
  return <div className="space-y-5">
    {error && <div role="alert" className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>Dashboard data could not be refreshed. Showing empty live-state values.</span><button type="button" onClick={() => window.location.reload()} className="font-semibold underline">Retry</button></div>}
    <div className="rounded-2xl bg-white p-6 shadow-sm"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">Library operations</p><h1 className="mt-1 text-3xl font-semibold text-slate-900">Welcome back, {data.userName || 'Library Officer'}!</h1><p className="mt-2 text-sm text-slate-600">Here is what is happening in the Library today.</p></div><p className="text-xs text-slate-500">{new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</p></div></div>
    {loading ? <div className="flex h-48 items-center justify-center gap-2 text-sm text-slate-500"><RefreshCw size={18} className="animate-spin" />Loading dashboard data...</div> : <>
      <section><h2 className="mb-3 text-lg font-semibold text-slate-900">Clearance Statistics</h2><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">{metricCards.map(([label, value, Icon, color, path]) => <button type="button" key={label} onClick={() => navigate(path)} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"><div><p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{label}</p><p className={`mt-1 text-2xl font-bold ${color}`}>{value}</p><span className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">View all <ArrowRight size={13} /></span></div><Icon className={`h-8 w-8 ${color}`} /></button>)}</div></section>
      <div className="grid gap-4 xl:grid-cols-2"><Panel title="Recent Activities" icon={FileWarning} action="View all" onAction={() => navigate(`${basePath}/requests`)}><div className="divide-y divide-slate-100">{activities.length ? activities.map((item) => <div key={item._id} className="grid grid-cols-[1.4fr_1fr_auto_auto] items-center gap-3 py-3 text-xs"><span className="font-medium text-slate-700">{item.activity}</span><span className="text-slate-500">{item.employee} <small className="block text-[10px]">{item.employeeId}</small></span><span className="text-slate-400">{new Date(item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><Badge status={item.status} /></div>) : <Empty text="No clearance activity yet." />}</div></Panel><Panel title="Overdue Books" icon={Clock3} action="View all" onAction={() => navigate(`${basePath}/assets`)}><div className="divide-y divide-slate-100">{overdueItems.length ? overdueItems.map((item) => <div key={item._id} className="flex items-center justify-between gap-3 py-3 text-xs"><div><p className="font-semibold text-slate-700">{item.title || 'Library material'}</p><p className="text-[10px] text-slate-500">{item.employee} · Due {new Date(item.dueDate).toLocaleDateString()}</p></div><span className="rounded-full bg-rose-50 px-2 py-1 font-semibold text-rose-600">{item.fineAmount || 0} ETB</span></div>) : <Empty text="No overdue books." />}</div></Panel><Panel title="Outstanding Fines" icon={AlertCircle} action="View all" onAction={() => navigate(`${basePath}/assets`)}><div className="divide-y divide-slate-100">{fines.length ? fines.map((item) => <div key={item._id} className="grid grid-cols-[1.4fr_1fr_auto] gap-3 py-3 text-xs"><span className="font-medium text-slate-700">{item.employee}<small className="block text-[10px] text-slate-400">{item.employeeId}</small></span><span className="text-slate-400">{new Date(item.updatedAt).toLocaleDateString()}</span><strong className="text-rose-600">{item.amount.toFixed(2)} ETB</strong></div>) : <Empty text="No outstanding fines." />}</div></Panel><Panel title="Clearance Status Overview" icon={CheckCircle2}><div className="space-y-3">{statusRows.map(([label, value, color]) => <div key={label} className="flex items-center gap-3 text-xs"><span className={`h-2.5 w-2.5 rounded-full ${color}`} /><span className="flex-1 text-slate-600">{label}</span><strong className="text-slate-800">{value}</strong><span className="w-10 text-right text-slate-400">{Math.round((value / totalStatus) * 100)}%</span></div>)}</div></Panel></div>
    </>}
  </div>;
};

const Panel = ({ title, icon: Icon, action, onAction, children }) => <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-2 flex items-center justify-between border-b border-slate-100 pb-3"><h2 className="flex items-center gap-2 text-sm font-bold text-slate-800"><Icon size={15} className="text-emerald-600" />{title}</h2>{action && <button type="button" onClick={onAction} className="text-[11px] font-semibold text-blue-600">{action} <ArrowRight size={12} className="inline" /></button>}</div>{children}</section>;
const Badge = ({ status }) => { const displayStatus = status === 'Rejected' ? 'Returned' : status; return <span className={`rounded px-2 py-1 text-[10px] font-semibold ${displayStatus === 'Returned' ? 'bg-rose-50 text-rose-600' : displayStatus === 'Pending' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>{displayStatus}</span>; };
const Empty = ({ text }) => <p className="py-8 text-center text-xs text-slate-400">{text}</p>;