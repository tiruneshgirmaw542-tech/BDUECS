import React from 'react';

const statusStyles = {
  Pending: 'bg-yellow-100 text-yellow-800 border-yellow-300',
  Approved: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  Rejected: 'bg-rose-100 text-rose-800 border-rose-300',
  InProgress: 'bg-blue-100 text-blue-800 border-blue-300',
  Completed: 'bg-slate-100 text-slate-800 border-slate-300',
};

const StatusBadge = ({ status }) => {
  const normalized = status || 'Pending';
  const className = statusStyles[normalized] || statusStyles.Pending;

  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${className}`}
    >
      {normalized}
    </span>
  );
};

export default StatusBadge;
