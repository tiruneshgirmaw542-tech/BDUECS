import React from 'react';

const StatusChartCard = ({ data }) => {
  const stats = data || {
    total: 156,
    pending: 32,
    inProgress: 28,
    approved: 65,
    rejected: 31,
    completed: 0,
  };

  // Percentages for CSS Conic Gradient Chart Simulation
  const pPending = (stats.pending / stats.total) * 100;
  const pProgress = (stats.inProgress / stats.total) * 100;
  const pApproved = (stats.approved / stats.total) * 100;
  const pRejected = (stats.rejected / stats.total) * 100;

  const degPending = pPending * 3.6;
  const degProgress = degPending + pProgress * 3.6;
  const degApproved = degProgress + pApproved * 3.6;

  // Inline styling for Donut Effect
  const donutStyle = {
    background: `conic-gradient(
      #f59e0b 0deg ${degPending}deg,
      #3b82f6 ${degPending}deg ${degProgress}deg,
      #10b981 ${degProgress}deg ${degApproved}deg,
      #f43f5e ${degApproved}deg 360deg
    )`,
  };

  const legendItems = [
    { label: 'Pending', count: stats.pending, color: 'bg-amber-500' },
    { label: 'In-Progress', count: stats.inProgress, color: 'bg-blue-500' },
    { label: 'Approved', count: stats.approved, color: 'bg-emerald-500' },
    { label: 'Returned', count: stats.rejected, color: 'bg-rose-500' },
    { label: 'Completed', count: stats.completed, color: 'bg-slate-500' },
  ];

  return (
    <div className="bg-slate-800 p-5 rounded-lg border border-slate-700 flex flex-col items-center justify-between shadow-sm">
      <h2 className="text-sm font-semibold text-slate-200 border-b border-slate-700/60 w-full pb-2 text-center">
        ICT Clearance Status
      </h2>

      {/* Donut Chart Container */}
      <div className="relative my-4 flex items-center justify-center">
        <div
          className="w-36 h-36 rounded-full flex items-center justify-center transition-all duration-500"
          style={donutStyle}
        >
          {/* Inner Circle cutout */}
          <div className="w-24 h-24 bg-slate-800 rounded-full flex flex-col items-center justify-center shadow-inner">
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-medium">Total</span>
            <span className="text-xl font-extrabold text-white">{stats.total}</span>
          </div>
        </div>
      </div>

      {/* Legend Items Breakdown */}
      <div className="w-full space-y-1.5 pt-2 border-t border-slate-700/50">
        {legendItems.map((item, idx) => (
          <div key={idx} className="flex items-center justify-between text-xs text-slate-300">
            <div className="flex items-center space-x-2">
              <span className={`w-2.5 h-2.5 rounded-full ${item.color}`}></span>
              <span>{item.label}</span>
            </div>
            <span className="font-semibold text-slate-100">{item.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatusChartCard;