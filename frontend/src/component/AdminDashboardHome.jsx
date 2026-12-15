import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, AlertCircle, Building2, CheckCircle2, Clock3, Eye, FileText, Trophy, Users, XCircle } from 'lucide-react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import API from '../utils/api';
import { displayClearanceStatus } from '../utils/clearanceStatus.js';
import { useApp } from '../context/AppContext.jsx';

const statusColors = ['#f59e0b', '#2563eb', '#16a34a', '#ef4444', '#06b6d4', '#f97316', '#8b5cf6'];
const iconStyles = { blue: 'bg-blue-500', purple: 'bg-violet-500', amber: 'bg-amber-500', green: 'bg-emerald-500', red: 'bg-red-500', cyan: 'bg-cyan-500' };
const activityStyles = { blue: 'bg-blue-50 text-blue-600', green: 'bg-emerald-50 text-emerald-600', red: 'bg-red-50 text-red-600', purple: 'bg-violet-50 text-violet-600', cyan: 'bg-cyan-50 text-cyan-600' };
const emptyStats = { totalEmployees: 0, totalDepartments: 0, pendingClearances: 0, approvedClearances: 0, rejectedClearances: 0, completedClearances: 0, clearanceStats: [], departmentProgress: [], todayRequests: 0, overdueRequests: 0, awaitingDepartmentAction: 0, awaitingHrApproval: 0, averageProcessingDays: 0, trend: 0, employeeTrend: 0, departmentTrend: 0, clearanceTrends: {} };
const fallbackStats = emptyStats;
const emptyRequests = [];
const emptyActivities = [];

const AdminDashboardHome = () => {
  const navigate = useNavigate();
  const { translateMenuLabel } = useApp();
  const [stats, setStats] = useState(emptyStats);
  const [requests, setRequests] = useState(emptyRequests);
  const [activities, setActivities] = useState(emptyActivities);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setLoadError('');
      const config = { timeout: 7000 };
      const [statsResult, activitiesResult, clearanceResult] = await Promise.allSettled([API.get('/admin/stats', config), API.get('/admin/activities', config), API.get('/clearance', config)]);
      if (statsResult.status === 'fulfilled' && statsResult.value.data?.data) {
        const dashboardStats = statsResult.value.data.data;
        const departmentProgress = (dashboardStats.departmentProgress || []).filter(([name, value]) => name && Number.isFinite(Number(value))).map(([name, value]) => [name, Math.max(0, Math.min(100, Number(value))) ]);
        const clearanceStats = (dashboardStats.clearanceStats || []).map((item) => ({ ...item, status: displayClearanceStatus(item.status) }));
        setStats({ ...emptyStats, ...dashboardStats, clearanceStats, trend: Number.isFinite(Number(dashboardStats.trend)) ? Number(dashboardStats.trend) : 0, departmentProgress });
      }
      if (activitiesResult.status === 'fulfilled') setActivities((activitiesResult.value.data?.activities || []).slice(0, 5).map((item) => [item.details || item.action || 'System activity', item.timestamp ? new Date(item.timestamp).toLocaleString() : 'Recently', 'blue']));
      if (clearanceResult.status === 'fulfilled') setRequests((clearanceResult.value.data?.clearances || []).slice(0, 5).map((item) => [item._id?.slice(-12) || 'CLR-000000', item.employeeId?.userId?.name || 'Unknown employee', item.departmentId?.dep_name || 'N/A', new Date(item.createdAt || item.requestDate).toLocaleDateString(), displayClearanceStatus(item.currentStep || item.overallStatus || item.status || 'Pending'), displayClearanceStatus(item.overallStatus || item.status || 'Pending'), item._id]));
      const failedRequest = [statsResult, activitiesResult, clearanceResult].find((result) => result.status === 'rejected');
      if (failedRequest) setLoadError(failedRequest.reason?.response?.data?.message || failedRequest.reason?.message || 'Dashboard data could not be loaded.');
      if (statsResult.status === 'fulfilled' && !statsResult.value.data?.data) setLoadError(statsResult.value.data?.message || 'Dashboard statistics were not returned by the server.');
      setLoading(false);
    };
    loadDashboard().catch((error) => { console.error('Failed to refresh admin dashboard data:', error); setLoadError(error.message || 'Dashboard data could not be loaded.'); setLoading(false); });
  }, []);

  const chartData = stats.clearanceStats || [];
  const totalClearances = chartData.reduce((sum, item) => sum + Number(item.count || item.value || 0), 0);
  const cards = [[Users, 'Total Employees', stats.totalEmployees, 'Active Employees', 'blue'], [Building2, 'Total Departments', stats.totalDepartments, 'Departments', 'purple'], [Clock3, 'Pending Clearances', stats.pendingClearances, 'Awaiting Action', 'amber'], [CheckCircle2, 'Approved Clearances', stats.approvedClearances, 'This Period', 'green'], [XCircle, 'Returned Clearances', stats.rejectedClearances, 'This Period', 'red'], [Trophy, 'Completed Clearances', stats.completedClearances, 'This Period', 'cyan']];
  const summary = [['Average Processing Time', `${stats.averageProcessingDays} Days`, Clock3, 'blue'], ["Today's Requests", stats.todayRequests, FileText, 'cyan'], ['Overdue Requests', stats.overdueRequests, AlertCircle, 'red'], ['Awaiting Department Action', stats.awaitingDepartmentAction, Building2, 'green'], ['Awaiting HR Final Approval', stats.awaitingHrApproval, Users, 'purple']];
  return <div className="min-h-screen bg-slate-50 p-4 sm:p-6"><div className="mx-auto max-w-[1400px] space-y-5">
    {loading && <div className="rounded-md border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">Loading live dashboard data...</div>}
    {loadError && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{loadError}</div>}
    <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4"><h1 className="text-2xl font-bold text-slate-900">{translateMenuLabel('Admin Dashboard Overview')}</h1><button type="button" className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"><FileText size={16} /> {translateMenuLabel('Export Report')}</button></div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">{cards.map(([Icon, label, value, caption, color]) => <div key={label} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-start justify-between"><div className={`rounded-lg p-3 text-white ${iconStyles[color]}`}><Icon size={22} /></div></div><p className="mt-3 text-xs text-slate-500">{label}</p><p className="text-2xl font-bold text-slate-900">{value}</p><p className="mt-1 text-[11px] text-slate-400">{caption}</p></div>)}</div>
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-3"><section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-800">Clearance Statistics</h2><div className="grid grid-cols-2 items-center gap-3"><div className="relative h-56"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={chartData} dataKey="count" innerRadius={52} outerRadius={82} paddingAngle={2}>{chartData.map((item, index) => <Cell key={item.status} fill={statusColors[index % statusColors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><span className="absolute inset-0 flex flex-col items-center justify-center text-xl font-bold text-slate-800">{totalClearances}<small className="text-[10px] font-normal text-slate-500">Total</small></span></div><div className="space-y-2 text-xs">{chartData.map((item, index) => <div key={item.status} className="flex items-center justify-between gap-2"><span><i className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: statusColors[index % statusColors.length] }} />{item.status}</span><strong>{item.count}</strong></div>)}</div></div></section><section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-800">Department Clearance Progress</h2><div className="mt-5 space-y-5">{(stats.departmentProgress || fallbackStats.departmentProgress).map(([name, value]) => <div key={name}><div className="mb-1 text-xs text-slate-600"><span>{name}</span></div><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-blue-500" style={{ width: `${value}%` }} /></div></div>)}</div></section><section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-800">Processing Summary</h2><div className="mt-3 divide-y divide-slate-100">{summary.map(([label, value, Icon, color]) => <div key={label} className="flex items-center gap-3 py-3 text-xs"><Icon size={17} className={activityStyles[color].split(' ')[1]} /><span className="flex-1 text-slate-600">{label}</span><strong className={color === 'red' ? 'text-red-500' : 'text-slate-700'}>{value}</strong></div>)}</div></section></div>
    <div className="grid grid-cols-1 gap-5 xl:grid-cols-5"><section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm xl:col-span-3"><div className="flex items-center justify-between border-b border-slate-100 p-5"><h2 className="font-semibold text-slate-800">Recent Clearance Requests</h2><button type="button" onClick={() => navigate('/admin-dashboard/clearance')} className="text-xs font-semibold text-blue-600 hover:text-blue-800">View All</button></div><div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{['Request ID', 'Employee', 'Department', 'Date', 'Current Step', 'Status', 'Action'].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{requests.map((request) => <tr key={request[0]}><td className="px-3 py-3 font-medium text-blue-700">{request[0]}</td><td className="px-3 py-3">{request[1]}</td><td className="px-3 py-3">{request[2]}</td><td className="px-3 py-3">{request[3]}</td><td className="px-3 py-3">{request[4]}</td><td className="px-3 py-3"><span className={`rounded px-2 py-1 ${request[5] === 'Pending' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'}`}>{request[5]}</span></td><td className="px-3 py-3"><button type="button" aria-label={`View ${request[0]}`} onClick={() => navigate(request[6] ? `/admin-dashboard/clearance/${request[6]}` : '/admin-dashboard/clearance')} className="text-slate-500 hover:text-blue-600"><Eye size={15} /></button></td></tr>)}</tbody></table></div></section><section className="rounded-lg border border-slate-200 bg-white shadow-sm xl:col-span-2"><div className="flex items-center justify-between border-b border-slate-100 p-5"><h2 className="font-semibold text-slate-800">Recent System Activities</h2><button type="button" onClick={() => navigate('/admin-dashboard/notifications')} className="text-xs font-semibold text-blue-600 hover:text-blue-800">View All</button></div><div className="divide-y divide-slate-100 px-5">{activities.map(([text, time, color], index) => <div key={`${text}-${index}`} className="flex items-center gap-3 py-3 text-xs"><span className={`rounded-full p-2 ${activityStyles[color]}`}><Activity size={15} /></span><span className="flex-1 text-slate-600">{text}</span><span className="text-slate-400">{time}</span></div>)}</div></section></div>
    <footer className="flex flex-wrap justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-400"><span>© 2026 Bahir Dar University Employee Clearance System. All rights reserved.</span><span>Privacy Policy | Terms of Service</span></footer>
  </div></div>;
};

export default AdminDashboardHome;