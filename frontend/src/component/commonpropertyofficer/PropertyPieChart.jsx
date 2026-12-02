import React from "react";

const PropertyPieChart = ({ stats = { total: 145, pending: 28, approved: 85, rejected: 15, inProgress: 17 } }) => {
  const total = Math.max(stats.total || 1, 1);
  const pending = Number(stats.pending || 0);
  const approved = Number(stats.approved || 0);
  const rejected = Number(stats.rejected || 0);
  const inProgress = Number(stats.inProgress || 17);

  const segments = [
    { label: "Cleared", value: approved, color: "#10b981", percent: "58.62%" },
    { label: "Pending", value: pending, color: "#f59e0b", percent: "19.31%" },
    { label: "In Progress", value: inProgress, color: "#3b82f6", percent: "11.72%" },
    { label: "Returned", value: rejected, color: "#ef4444", percent: "10.34%" },
  ];

  const gradient = (() => {
    let current = 0;
    const colors = segments
      .filter((segment) => segment.value > 0)
      .map((segment) => {
        const start = current;
        current += (segment.value / total) * 100;
        return `${segment.color} ${start}% ${current}%`;
      });

    return colors.length ? `conic-gradient(${colors.join(", ")})` : "conic-gradient(#e2e8f0 0 100%)";
  })();

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm h-full flex flex-col justify-between">
      <div className="flex justify-between items-center mb-2 pb-3 border-b border-slate-100">
        <h2 className="text-sm font-bold text-slate-800 tracking-wide">Clearance Status Distribution</h2>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-around py-4 gap-6">
        {/* Donut Chart */}
        <div className="relative flex h-40 w-40 items-center justify-center rounded-full shadow-sm" style={{ background: gradient }}>
          <div className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-white text-center shadow-inner border border-slate-50">
            <div className="text-xl font-black text-slate-800">{total}</div>
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Total</div>
          </div>
        </div>

        {/* Legend / Status List */}
        <div className="space-y-2.5 text-xs">
          {segments.map((seg, i) => (
            <div key={i} className="flex items-center justify-between gap-6">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: seg.color }}></span>
                <span className="text-slate-600 font-medium">{seg.label}</span>
              </div>
              <span className="text-slate-800 font-bold">{seg.value} <span className="text-slate-400 font-normal">({seg.percent})</span></span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default PropertyPieChart;