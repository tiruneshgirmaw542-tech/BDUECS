import React from 'react';
import { FileText, Clock, CheckCircle, XCircle, RefreshCw } from 'lucide-react';

const DepartmentHeadSummary = () => {
  // Department-specific metrics
  const stats = [
    { label: 'Dept Requests', count: 18, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Pending Review', count: 5, icon: Clock, color: 'text-amber-600', bg: 'bg-amber-50' },
    { label: 'Approved', count: 10, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Rejected', count: 2, icon: XCircle, color: 'text-rose-600', bg: 'bg-rose-50' },
    { label: 'Resubmitted', count: 1, icon: RefreshCw, color: 'text-indigo-600', bg: 'bg-indigo-50' },
  ];

  const recentRequests = [
    { name: 'Abebe Bikila', role: 'Lecturer', status: 'Pending', time: '10 mins ago' },
    { name: 'Kebede Chala', role: 'Lab Assistant', status: 'Approved', time: '1 hour ago' },
    { name: 'Tigist Assefa', role: 'Assistant Lecturer', status: 'Pending', time: '2 hours ago' },
    { name: 'Mulugeta Serwadda', role: 'Technical Assistant', status: 'Rejected', time: '1 day ago' },
  ];

  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
        {stats.map((s, idx) => {
          const Icon = s.icon;
          return (
            <div key={idx} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-3">
              <div className={`p-3 rounded-lg ${s.bg}`}>
                <Icon className={`w-5 h-5 ${s.color}`} />
              </div>
              <div>
                <p className="text-xl font-bold text-slate-800">{s.count}</p>
                <p className="text-[11px] text-slate-500 font-medium">{s.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Department Clearance Requests List */}
        <div className="md:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-bold text-slate-800">Pending Department Clearances</h3>
            <span className="text-[11px] text-indigo-600 font-semibold cursor-pointer hover:underline">
              View All Requests
            </span>
          </div>
          <div className="space-y-3">
            {recentRequests.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-100 text-xs">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center font-bold text-slate-600 text-xs">
                    {item.name.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800">{item.name}</p>
                    <p className="text-[10px] text-slate-400">{item.role}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                    item.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' :
                    item.status === 'Pending' ? 'bg-amber-100 text-amber-700' :
                    'bg-rose-100 text-rose-700'
                  }`}>
                    {item.status}
                  </span>
                  <span className="text-slate-400 text-[11px]">{item.time}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Status Breakdown / Doughnut Chart */}
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm flex flex-col items-center justify-center">
          <h3 className="text-sm font-bold text-slate-800 mb-4 self-start">Approval Status</h3>
          <div className="w-32 h-32 rounded-full border-8 border-indigo-500 border-t-amber-400 border-r-emerald-500 border-l-rose-500 flex items-center justify-center font-bold text-slate-700 text-sm">
            18 Total
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span> Pending: 5</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> Approved: 10</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> Rejected: 2</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-indigo-500"></span> Resubmitted: 1</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DepartmentHeadSummary;