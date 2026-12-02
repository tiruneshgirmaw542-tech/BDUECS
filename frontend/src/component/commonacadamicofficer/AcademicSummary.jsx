import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, CheckCircle2, Clock3, Eye, RefreshCw, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AcademicStatCards from './AcademicStatCards.jsx';
import API from '../../utils/api.jsx';
import { formatDate, getStatusBadgeClass } from '../../utils/AcademicHelper.jsx';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const emptyStats = { totalRequests: 0, pending: 0, approved: 0, rejected: 0, completed: 0 };

const AcademicSummary = () => {
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState({ stats: emptyStats, recentRequests: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get('/academic/dashboard-stats');
      setDashboardData({ stats: { ...emptyStats, ...(response.data?.stats || {}) }, recentRequests: response.data?.recentRequests || [] });
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to load the academic dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStats(); }, []);

  const stats = dashboardData.stats;
  const statuses = [
    { label: 'Pending', value: stats.pending, color: 'bg-amber-500', icon: Clock3 },
    { label: 'Approved', value: stats.approved, color: 'bg-emerald-500', icon: CheckCircle2 },
    { label: 'Returned', value: stats.rejected, color: 'bg-rose-500', icon: XCircle },
    { label: 'Completed', value: stats.completed, color: 'bg-blue-600', icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-6 p-6 bg-slate-50 min-h-screen">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-600">Academic command center</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Clearance overview</h1>
          <p className="mt-1 text-sm text-slate-600">Monitor requests and keep academic approvals moving.</p>
        </div>
        <button type="button" onClick={fetchStats} disabled={loading} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-60">
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />Refresh data
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <span className="flex items-center gap-2"><AlertCircle size={17} />{error}</span>
          <button type="button" onClick={fetchStats} className="font-semibold underline">Retry</button>
        </div>
      )}

      <AcademicStatCards stats={loading ? undefined : stats} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.8fr)]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 p-5">
            <div>
              <h2 className="text-base font-bold text-slate-900">Recent clearance queue</h2>
              <p className="mt-1 text-xs text-slate-500">The latest requests requiring attention.</p>
            </div>
            <button type="button" onClick={() => navigate('/academic-dashboard/clearance')} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700">
              View all <ArrowRight size={14} />
            </button>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">{[1, 2, 3, 4].map((row) => <div key={row} className="h-12 animate-pulse rounded-lg bg-slate-100" />)}</div>
          ) : dashboardData.recentRequests.length === 0 ? (
            <div className="flex flex-col items-center px-5 py-14 text-center">
              <CheckCircle2 size={30} className="text-slate-400" />
              <p className="mt-3 text-sm font-semibold text-slate-700">No clearance requests yet</p>
              <p className="mt-1 text-xs text-slate-500">New requests will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-[680px] w-full text-left text-sm">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Employee</th>
                    <th className="px-5 py-3">Department</th>
                    <th className="px-5 py-3">Requested</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dashboardData.recentRequests.map((request) => {
                    const empName = request.employee?.name || request.employeeId || 'N/A';
                    const empCode = request.employee?.employeeId || '';
                    return (
                      <tr key={request._id || request.id} className="transition hover:bg-slate-50/80">
                        <td className="px-5 py-4 font-semibold text-slate-800">
                          {empName}
                          {empCode && <span className="mt-1 block text-xs font-normal text-slate-500">{empCode}</span>}
                        </td>
                        <td className="px-5 py-4 text-slate-600">{request.department || 'N/A'}</td>
                        <td className="whitespace-nowrap px-5 py-4 text-slate-500">{formatDate(request.requestDate || request.date || request.createdAt)}</td>
                        <td className="px-5 py-4">
                          <span className={`rounded-full border px-2.5 py-1 text-[11px] ${getStatusBadgeClass(displayClearanceStatus(request.status))}`}>{displayClearanceStatus(request.status || 'Pending')}</span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button type="button" onClick={() => navigate(`/academic-dashboard/clearance?request=${request._id}`)} aria-label="View request details" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:border-blue-500 hover:bg-blue-50 hover:text-blue-600">
                            <Eye size={14} />View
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

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Status breakdown</h2>
              <p className="mt-1 text-xs text-slate-500">Current academic workflow.</p>
            </div>
            <span className="text-2xl font-bold text-slate-900">{loading ? '-' : stats.totalRequests}</span>
          </div>
          <div className="mt-5 space-y-5">
            {statuses.map(({ label, value, color, icon: Icon }) => {
              const percent = stats.totalRequests ? Math.round((value / stats.totalRequests) * 100) : 0;
              return (
                <div key={label}>
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-700">
                      <Icon size={14} className="text-slate-400" />{label}
                    </span>
                    <span className="font-semibold text-slate-700">{value} <span className="text-slate-400">({percent}%)</span></span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                    <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${percent}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};

export default AcademicSummary;