import React, { useState, useEffect } from 'react';
import SummaryCard from '../../component/deptHead/SummaryCard';
import ClearanceChart from '../../component/deptHead/ClearanceChart';
import StatusBadge from '../commonhr/StatusBadge';
import api from '../../utils/api';

const DeptHeadSummary = () => {
  const [stats, setStats] = useState({ 
    totalRequests: 0, 
    pendingRequests: 0, 
    approvedRequests: 0, 
    rejectedRequests: 0, 
    resubmittedRequests: 0 
  });
  const [recentRequests, setRecentRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await api.get('/dept-head/summary');
        if (res.data.success) {
          setStats(res.data.stats);
          setRecentRequests(res.data.recentRequests || []);
        }
      } catch (err) {
        console.error('Summary Fetch Error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, []);

  if (loading) return <div className="p-8 text-center text-sm font-medium text-gray-500">Loading Dashboard...</div>;

  return (
    <div className="space-y-6">
      <SummaryCard stats={stats} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Requests Table */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-gray-100 p-5">
          <h3 className="text-sm font-bold text-gray-800 mb-4">Recent Requests</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-gray-600 font-semibold border-b border-gray-100">
                <tr>
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Employee</th>
                  <th className="py-2.5 px-3">Department</th>
                  <th className="py-2.5 px-3">Time</th>
                  <th className="py-2.5 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {recentRequests.map((req, index) => (
                  <tr key={req._id || index} className="hover:bg-slate-50/50">
                    <td className="py-3 px-3 font-semibold">{index + 1}</td>
                    <td className="py-3 px-3 font-medium text-gray-800">{req.employeeName}</td>
                    <td className="py-3 px-3 text-gray-500">{req.department}</td>
                    <td className="py-3 px-3 text-gray-400">{req.timeAgo || 'Recently'}</td>
                    <td className="py-3 px-3"><StatusBadge status={req.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Clearance Chart Widget */}
        <ClearanceChart stats={stats} />
      </div>
    </div>
  );
};

export default DeptHeadSummary;