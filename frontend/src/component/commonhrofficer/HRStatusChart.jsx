import React from 'react';

export default function HRStatusChart({ stats }) {
  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200 flex flex-col items-center justify-between">
      <h3 className="font-bold text-slate-700 w-full text-sm border-b pb-2">HR Clearance Status</h3>
      
      <div className="relative w-36 h-36 rounded-full border-[10px] border-teal-600 border-t-amber-500 border-r-emerald-500 border-b-rose-500 flex items-center justify-center my-4">
        <div className="text-center">
          <span className="text-[10px] text-slate-400 uppercase block font-semibold">Total</span>
          <span className="text-base font-black text-slate-800">{stats?.totalRequests ?? 0}</span>
        </div>
      </div>

      <div className="w-full space-y-2 text-xs text-slate-600">
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 bg-amber-500 rounded-full"></span>Pending</span>
          <span className="font-bold">{stats?.pendingRequests ?? 0}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 bg-emerald-500 rounded-full"></span>Approved</span>
          <span className="font-bold">{stats?.approvedRequests ?? 0}</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="flex items-center gap-2"><span className="w-2.5 h-2.5 bg-rose-500 rounded-full"></span>Returned</span>
          <span className="font-bold">{stats?.rejectedRequests ?? 0}</span>
        </div>
      </div>
    </div>
  );
}