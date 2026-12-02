import React, { useState, useEffect } from 'react';
import { AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api.jsx';
import HRStatCards from './HRStatCards.jsx';
import HRStatusChart from './HRStatusChart.jsx';
import StatusBadge from './StatusBadge.jsx';
import { formatDate } from '../../utils/HRHelper.jsx';

const displayHRStatus = (status) => status === 'Rejected' ? 'Returned' : status;

export default function HrSummary() {
  const navigate = useNavigate();
  const [stats, setStats] = useState({ totalEmployees: 0, totalRequests: 0, pendingRequests: 0, approvedRequests: 0, rejectedRequests: 0 });
  const [recentRequests, setRecentRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    try { setLoading(true); setError(''); const response = await API.get('/hr/dashboard-stats'); setStats(response.data?.stats || stats); setRecentRequests(response.data?.recentRequests || []); }
    catch (requestError) { setError(requestError.response?.data?.error || 'Unable to load HR dashboard data.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadDashboard(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between"><div><h1 className="mt-1 text-2xl font-bold text-slate-900">HR Officer Dashboard</h1></div><button type="button" onClick={loadDashboard} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm hover:border-teal-500 disabled:opacity-60"><RefreshCw size={15} className={loading ? 'animate-spin' : ''} />Refresh</button></div>
      {error && <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} />{error}</div>}

      {/* KPI Cards */}
      <HRStatCards stats={stats} />

      {/* Main Grid Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-5 rounded-xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-bold text-slate-700 text-sm">Recent HR Requests</h2>
            <button type="button" onClick={() => navigate('/hr-dashboard/requests')} className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
              View All Requests <ArrowRight size={14} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b">
                <tr>
                  <th className="p-3">No</th>
                  <th className="p-3">Employee ID</th>
                  <th className="p-3">Department</th>
                  <th className="p-3">Requested On</th>
                  <th className="p-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  [1, 2, 3, 4].map((id) => <tr key={id}><td colSpan="5" className="p-3"><div className="h-8 animate-pulse rounded bg-slate-100" /></td></tr>)
                ) : recentRequests.length > 0 ? (
                  recentRequests.map((req, idx) => (
                    <tr key={req._id || idx} className="hover:bg-slate-50">
                      <td className="p-3">{idx + 1}</td>
                      <td className="p-3 font-semibold text-slate-800">{req.employeeCode || req.employee?.employeeId || 'N/A'}</td>
                      <td className="p-3">{req.department || 'N/A'}</td>
                      <td className="p-3">{formatDate(req.requestDate)}</td>
                      <td className="p-3"><StatusBadge status={displayHRStatus(req.status)} /></td>
                    </tr>
                  ))
                ) : <tr><td colSpan="5" className="p-8 text-center text-sm text-slate-400">No recent HR requests found.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* Status Donut Summary Component */}
        <HRStatusChart stats={stats} />
      </div>
    </div>
  );
}