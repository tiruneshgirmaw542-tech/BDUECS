import React, { useEffect, useMemo, useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import axios from 'axios';
import { Bell, CheckCircle2, ChevronLeft, ChevronRight, CircleAlert, CircleDollarSign, Clock3, FileText, Filter, RefreshCw, RotateCcw, Search, XCircle } from 'lucide-react';
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { useAuth } from '../../context/authContext.jsx';
import { useApp } from '../../context/AppContext.jsx';
import FinanceSidebar from '../../component/commonfinanceofficer/Sidebar.jsx';
import Navbar from '../../component/commonfinanceofficer/Navbar.jsx';

const API = '/api';
const money = (value) => Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const date = (value) => value ? new Date(value).toLocaleDateString('en-GB') : '-';
const displayStatus = (status) => status === 'Rejected' ? 'Returned' : status;
const displayDecisionText = (text) => typeof text === 'string' ? text.replace(/rejected/gi, 'returned') : text;
const statusClass = (status) => status === 'Approved' || status === 'Completed' ? 'bg-emerald-50 text-emerald-700' : ['Rejected', 'Returned'].includes(status) ? 'bg-violet-50 text-violet-700' : 'bg-amber-50 text-amber-700';

function Card({ title, value, icon: Icon, tone }) {
  return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-medium text-slate-500">{title}</p><p className="mt-2 text-xl font-bold text-slate-800">{value}</p></div><span className={`flex h-10 w-10 items-center justify-center rounded-full ${tone}`}><Icon className="h-5 w-5" /></span></div></div>;
}

const FinanceDashboard = () => {
  const { user, logout, loading: authLoading } = useAuth();
  const { translateMenuLabel } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, approved: 0, rejected: 0, returned: 0, financialSummary: { outstanding: 0, cleared: 0, advances: 0, loans: 0, other: 0 } });
  const [requests, setRequests] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [activities, setActivities] = useState([]);
  const [filters, setFilters] = useState({ search: '', status: '', department: '', fromDate: '', toDate: '' });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const limit = 5;

  const fetchDashboardData = async () => {
    try {
      setLoading(true); setError('');
      const token = localStorage.getItem('token');
      const config = { headers: { Authorization: token ? `Bearer ${token}` : undefined } };
      const [dashboard, pending, notificationResponse, history] = await Promise.allSettled([
        axios.get(`${API}/finance/dashboard-stats`, config),
        axios.get(`${API}/finance/requests?status=ALL&page=1&limit=100`, config),
        axios.get(`${API}/notifications`, config),
        axios.get(`${API}/finance/approval-history`, config),
      ]);
      const failures = [];
      if (dashboard.status === 'fulfilled') {
        const dashboardStats = dashboard.value.data.stats || {};
        const returnedCount = Number(dashboardStats.rejected || 0) + Number(dashboardStats.returned || 0);
        setStats({ ...dashboardStats, rejected: returnedCount, returned: 0, financialSummary: dashboardStats.financialSummary || { outstanding: 0, cleared: 0, advances: 0, loans: 0, other: 0 } });
      } else failures.push(`dashboard: ${dashboard.reason.response?.data?.message || 'service unavailable'}`);
      if (pending.status === 'fulfilled') setRequests((pending.value.data?.requests || []).map((request) => ({ ...request, status: displayStatus(request.status) })));
      else failures.push(`payment requests: ${pending.reason.response?.data?.message || 'service unavailable'}`);
      if (notificationResponse.status === 'fulfilled') setNotifications((notificationResponse.value.data?.notifications || []).slice(0, 5));
      else failures.push(`notifications: ${notificationResponse.reason.response?.data?.message || 'service unavailable'}`);
      if (history.status === 'fulfilled') setActivities((history.value.data?.history || []).slice(0, 5));
      else failures.push(`approval history: ${history.reason.response?.data?.message || 'service unavailable'}`);
      if (failures.length) setError(`Some finance data could not be loaded: ${failures.join('; ')}`);
    } catch (requestError) {
      console.error('Finance dashboard fetch error:', requestError);
      setError(requestError.response?.data?.message || 'Unable to load dashboard data. Please check your connection and try again.');
    } finally { setLoading(false); }
  };

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login', { replace: true });
      return;
    }
    fetchDashboardData();
  }, [authLoading, user, navigate]);
  const departments = [...new Set(requests.map((request) => request.department).filter(Boolean))].sort();
  const filteredRequests = useMemo(() => requests.filter((request) => {
    const query = filters.search.toLowerCase();
    const requestDate = request.requestDate ? new Date(request.requestDate) : null;
    return (!query || `${request.employeeName} ${request.empId} ${request._id}`.toLowerCase().includes(query))
      && (!filters.status || displayStatus(request.status) === filters.status)
      && (!filters.department || request.department === filters.department)
      && (!filters.fromDate || (requestDate && requestDate >= new Date(`${filters.fromDate}T00:00:00`)))
      && (!filters.toDate || (requestDate && requestDate <= new Date(`${filters.toDate}T23:59:59`)));
  }), [requests, filters]);
  const visibleRequests = filteredRequests.slice((page - 1) * limit, page * limit);
  const totalPages = Math.max(1, Math.ceil(filteredRequests.length / limit));
  const returnedTotal = Number(stats.rejected || 0) + Number(stats.returned || 0);
  const chartData = [{ name: 'Pending', value: stats.pending, color: '#3b82f6' }, { name: 'Approved', value: stats.approved, color: '#16a34a' }, { name: 'Returned', value: returnedTotal, color: '#8b5cf6' }].filter((item) => item.value);

  useEffect(() => { setPage(1); }, [filters]);
  const handleLogout = () => { logout(); navigate('/login', { replace: true }); };
  const isHomeDashboard = ['/finance', '/finance/', '/finance/dashboard'].includes(location.pathname);
  if (authLoading) return <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm font-medium text-slate-700">Loading finance dashboard...</div>;
  if (!user) return null;
  if (loading) return <div className="flex min-h-screen items-center justify-center bg-slate-100 text-sm font-medium text-slate-700">Loading finance dashboard...</div>;
  const financial = stats.financialSummary;
  const dashboardBody = <div className="space-y-4"><header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-xl font-bold text-slate-800">{translateMenuLabel('Finance Dashboard Overview')}</h1><p className="mt-1 text-xs text-slate-500">{translateMenuLabel('Welcome')}, {user.name || 'Finance Officer'}</p></div><button onClick={fetchDashboardData} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white"><RefreshCw className="h-3.5 w-3.5" />{translateMenuLabel('Refresh Data')}</button></header>{error && <div className="rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</div>}
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-6"><Card title="Total Clearance Requests" value={stats.total} icon={FileText} tone="bg-blue-50 text-blue-600" /><Card title="Pending Verification" value={stats.pending} icon={Clock3} tone="bg-amber-50 text-amber-600" /><Card title="In Progress" value={stats.inProgress} icon={RefreshCw} tone="bg-sky-50 text-sky-600" /><Card title="Approved" value={stats.approved} icon={CheckCircle2} tone="bg-emerald-50 text-emerald-600" /><Card title="Returned" value={returnedTotal} icon={RotateCcw} tone="bg-violet-50 text-violet-600" /><Card title="Outstanding Financial Amount" value={money(financial.outstanding)} icon={CircleDollarSign} tone="bg-amber-50 text-amber-600" /></section>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:hidden"><div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5"><label className="text-[10px] font-semibold text-slate-500">Search Employee / Request ID<div className="relative mt-1"><Search className="absolute left-2.5 top-2 h-4 w-4 text-slate-400" /><input value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} placeholder="Search by employee name or ID..." className="w-full rounded border border-slate-200 py-2 pl-8 pr-2 text-xs outline-none focus:border-blue-500" /></div></label><label className="text-[10px] font-semibold text-slate-500">Status<select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2 py-2 text-xs"><option value="">All Status</option>{['Pending', 'Approved', 'Returned'].map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-[10px] font-semibold text-slate-500">Department<select value={filters.department} onChange={(event) => setFilters((current) => ({ ...current, department: event.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2 py-2 text-xs"><option value="">All Departments</option>{departments.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-[10px] font-semibold text-slate-500">From Date<input type="date" value={filters.fromDate} onChange={(event) => setFilters((current) => ({ ...current, fromDate: event.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2 py-2 text-xs" /></label><label className="text-[10px] font-semibold text-slate-500">To Date<input type="date" value={filters.toDate} onChange={(event) => setFilters((current) => ({ ...current, toDate: event.target.value }))} className="mt-1 w-full rounded border border-slate-200 px-2 py-2 text-xs" /></label></div><div className="mt-3 flex justify-end gap-2"><button className="inline-flex items-center gap-1.5 rounded bg-blue-600 px-4 py-2 text-xs font-semibold text-white"><Filter className="h-3.5 w-3.5" />Filter</button><button onClick={() => setFilters({ search: '', status: '', department: '', fromDate: '', toDate: '' })} className="inline-flex items-center gap-1.5 rounded px-3 py-2 text-xs font-semibold text-slate-500"><RefreshCw className="h-3.5 w-3.5" />Reset</button></div></section>
    <section className="grid grid-cols-1 gap-4 xl:grid-cols-[1.15fr_.85fr]"><div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b px-4 py-3"><h2 className="text-sm font-bold">Pending Finance Clearances <span className="ml-1 rounded bg-blue-50 px-2 py-1 text-[10px] text-blue-600">{filteredRequests.length}</span></h2><button onClick={() => navigate('/finance/requests')} className="text-[10px] font-semibold text-blue-600">View All</button></div><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-[10px]"><thead className="bg-slate-50 font-bold text-slate-500"><tr>{['Request ID', 'Employee', 'Department', 'Reason', 'Submitted', 'Status', 'Action'].map((item) => <th key={item} className="px-3 py-2.5">{item}</th>)}</tr></thead><tbody>{visibleRequests.length ? visibleRequests.map((request) => <tr key={request._id} className="border-t border-slate-100"><td className="px-3 py-2">CLR-{String(request._id).slice(-8).toUpperCase()}</td><td className="px-3 py-2 font-semibold">{request.employeeName}</td><td className="px-3 py-2">{request.department}</td><td className="max-w-[100px] truncate px-3 py-2">{request.reason || '-'}</td><td className="px-3 py-2">{date(request.requestDate)}</td><td className="px-3 py-2"><span className={`rounded px-2 py-1 font-semibold ${statusClass(request.status)}`}>{request.status}</span></td><td className="px-3 py-2"><button onClick={() => navigate(`/finance/requests/${request._id}`)} className="rounded bg-blue-600 px-2 py-1 text-[10px] font-semibold text-white">Review</button></td></tr>) : <tr><td colSpan="7" className="py-10 text-center text-slate-400">No pending finance clearances.</td></tr>}</tbody></table></div><div className="flex items-center justify-between border-t px-3 py-2 text-[10px] text-slate-500"><span>Showing {visibleRequests.length ? (page - 1) * limit + 1 : 0} to {Math.min(page * limit, filteredRequests.length)} of {filteredRequests.length}</span><div className="flex gap-1"><button onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} className="rounded border p-1 disabled:opacity-40"><ChevronLeft className="h-3 w-3" /></button><span className="rounded bg-blue-600 px-2 py-1 text-white">{page}</span><button onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page === totalPages} className="rounded border p-1 disabled:opacity-40"><ChevronRight className="h-3 w-3" /></button></div></div></div><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-sm font-bold">Financial Status Overview</h2><div className="mt-3 grid grid-cols-2 gap-2 text-[10px]"><Mini label="No Outstanding Balance" value={stats.approved} icon={CheckCircle2} tone="text-emerald-600 bg-emerald-50" /><Mini label="Outstanding Balance" value={stats.pending} icon={CircleAlert} tone="text-amber-600 bg-amber-50" /><Mini label="Financial Issue" value={stats.rejected} icon={XCircle} tone="text-rose-600 bg-rose-50" /><Mini label="Under Verification" value={stats.inProgress} icon={RefreshCw} tone="text-blue-600 bg-blue-50" /></div><h3 className="mt-4 text-xs font-bold">Finance Clearance Statistics <span className="font-normal text-slate-400">(This Month)</span></h3><div className="h-48"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={chartData.length ? chartData : [{ name: 'No data', value: 1, color: '#cbd5e1' }]} dataKey="value" innerRadius={48} outerRadius={67}>{(chartData.length ? chartData : [{ name: 'No data', value: 1, color: '#cbd5e1' }]).map((item) => <Cell key={item.name} fill={item.color} />)}</Pie><Tooltip /><Legend iconType="circle" wrapperStyle={{ fontSize: '10px' }} /></PieChart></ResponsiveContainer></div></div></section>
    <section className="grid grid-cols-1 gap-4 xl:grid-cols-2"><Panel title="Financial Summary"><SummaryRow label="Total Outstanding Amount" value={`${money(financial.outstanding)} ETB`} danger /><SummaryRow label="Salary Advances" value={`${money(financial.advances)} ETB`} /><SummaryRow label="Loan Balances" value={`${money(financial.loans)} ETB`} /><SummaryRow label="Other Financial Obligations" value={`${money(financial.other)} ETB`} /><SummaryRow label="Cleared Amount" value={`${money(financial.cleared)} ETB`} good /></Panel><Panel title="Recent Notifications"><Feed items={notifications} empty="No recent notifications." icon={Bell} /></Panel><Panel title="Recent Finance Activities"><Feed items={activities} empty="No recent finance activities." icon={CheckCircle2} /></Panel></section>
  </div>;
  return <div className="flex h-screen min-h-0 flex-col overflow-hidden bg-slate-100"><div className="shrink-0"><Navbar title="FINANCE DASHBOARD" onLogout={handleLogout} /></div><div className="relative flex min-h-0 flex-1 overflow-hidden"><FinanceSidebar /><main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain bg-[#eef3f8] p-4 sm:p-6">{isHomeDashboard ? dashboardBody : <Outlet context={{ stats, requests, fetchDashboardData }} />}</main></div></div>;
};

function Mini({ label, value, icon: Icon, tone }) { const displayLabel = label === 'Financial Issue' ? 'Returned' : label; return <div className={`rounded-lg p-3 ${tone}`}><Icon className="h-4 w-4" /><p className="mt-2 font-semibold">{displayLabel}</p><p className="mt-1 text-lg font-bold">{value}</p></div>; }
function Panel({ title, children }) { return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-sm font-bold">{title}</h2><div className="mt-4 space-y-3">{children}</div></div>; }
function SummaryRow({ label, value, danger, good }) { return <div className="flex items-center justify-between border-b border-slate-100 pb-3 text-[11px]"><span className="text-slate-600">{label}</span><span className={`font-semibold ${danger ? 'text-rose-600' : good ? 'text-emerald-600' : 'text-blue-600'}`}>{value}</span></div>; }
function Feed({ items, empty, icon: DefaultIcon }) { return items.length ? items.map((item, index) => { const Icon = DefaultIcon; const title = item.title || `${item.action} for ${item.employeeName}`; const message = item.message || item.details || `${item.status} finance decision`; return <div key={item._id || index} className="flex items-start gap-2 text-[10px]"><Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-600" /><div className="min-w-0 flex-1"><p className="font-semibold text-slate-700">{displayDecisionText(title)}</p><p className="truncate text-slate-500">{displayDecisionText(message)}</p></div><span className="whitespace-nowrap text-slate-400">{date(item.createdAt || item.date)}</span></div>; }) : <p className="py-5 text-center text-xs text-slate-400">{empty}</p>; }

export default FinanceDashboard;