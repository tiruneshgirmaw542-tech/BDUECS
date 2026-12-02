import React from 'react';

export default function HRStatCards({ stats }) {
  const cards = [
    { label: 'Employees', value: stats?.totalEmployees ?? 0, color: 'text-teal-700' },
    { label: 'HR Requests', value: stats?.totalRequests ?? 0, color: 'text-blue-700' },
    { label: 'Pending', value: stats?.pendingRequests ?? stats?.pending ?? 0, color: 'text-amber-600' },
    { label: 'Approved', value: stats?.approvedRequests ?? stats?.approved ?? 0, color: 'text-emerald-600' },
    { label: 'Returned', value: stats?.rejectedRequests ?? stats?.rejected ?? 0, color: 'text-rose-600' },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
      {cards.map((card, idx) => (
        <div key={idx} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{card.label}</p>
          <p className={`text-2xl font-black mt-1 ${card.color}`}>{card.value}</p>
        </div>
      ))}
    </div>
  );
}