import React from 'react';

const AcademicStatCards = ({ stats }) => {
  const cardData = [
    { label: "Total Requests", count: stats?.totalRequests ?? 0, color: "text-blue-600", bg: "bg-blue-50 border-blue-100" },
    { label: "Pending", count: stats?.pending ?? 0, color: "text-amber-600", bg: "bg-amber-50 border-amber-100" },
    { label: "Approved", count: stats?.approved ?? 0, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-100" },
    { label: "Returned", count: stats?.rejected ?? 0, color: "text-rose-600", bg: "bg-rose-50 border-rose-100" },
    { label: "Completed", count: stats?.completed ?? 0, color: "text-indigo-600", bg: "bg-indigo-50 border-indigo-100" }
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {cardData.map((item, idx) => (
        <div key={idx} className={`p-4 rounded-xl border ${item.bg} shadow-sm`}>
          <p className="text-xs text-slate-500 font-medium">{item.label}</p>
          <p className={`text-2xl font-bold mt-1 ${item.color}`}>{item.count}</p>
        </div>
      ))}
    </div>
  );
};

export default AcademicStatCards;