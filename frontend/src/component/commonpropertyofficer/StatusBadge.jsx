import React from "react";

const StatusBadge = ({ status }) => {
  if (!status) return <span className="text-gray-500">—</span>;

  const normalizedStatus = status.trim().toLowerCase();

  const statusStyles = {
    pending: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    approved: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    rejected: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    completed: "bg-cyan-500/15 text-cyan-400 border-cyan-500/30",
    assigned: "bg-teal-500/15 text-teal-300 border-teal-500/30",
    available: "bg-blue-500/15 text-blue-400 border-blue-500/30",
    lost: "bg-red-600/20 text-red-400 border-red-600/40",
    damaged: "bg-orange-500/15 text-orange-400 border-orange-500/30",
    returned: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  };

  const badgeClass =
    statusStyles[normalizedStatus] || "bg-slate-700 text-gray-300 border-slate-600";

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badgeClass}`}
    >
      <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 opacity-80" />
      {status}
    </span>
  );
};

export default StatusBadge;