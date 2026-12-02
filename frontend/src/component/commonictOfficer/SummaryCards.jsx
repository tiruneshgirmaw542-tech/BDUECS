import React from 'react';
import { 
  FileText, 
  Clock, 
  RefreshCw, 
  CheckCircle2, 
  XCircle, 
  CheckCheck 
} from 'lucide-react';

const SummaryCards = ({ data }) => {
  //  DEFAULT DUMMY DATA BASED ON IMAGE (SCREEN 1 & 10)
  const stats = data || {
    total: 156,
    pending: 32,
    inProgress: 28,
    approved: 65,
    rejected: 31,
    completed: 0,
  };

  const cards = [
    {
      title: 'Total Requests',
      value: stats.total,
      color: 'text-slate-100',
      bgColor: 'bg-slate-800',
      borderColor: 'border-slate-700',
      icon: <FileText className="text-teal-400" size={18} />,
    },
    {
      title: 'Pending',
      value: stats.pending,
      color: 'text-amber-400',
      bgColor: 'bg-slate-800',
      borderColor: 'border-slate-700',
      icon: <Clock className="text-amber-400" size={18} />,
    },
    {
      title: 'In Progress',
      value: stats.inProgress,
      color: 'text-blue-400',
      bgColor: 'bg-slate-800',
      borderColor: 'border-slate-700',
      icon: <RefreshCw className="text-blue-400" size={18} />,
    },
    {
      title: 'Approved',
      value: stats.approved,
      color: 'text-emerald-400',
      bgColor: 'bg-slate-800',
      borderColor: 'border-slate-700',
      icon: <CheckCircle2 className="text-emerald-400" size={18} />,
    },
    {
      title: 'Returned',
      value: stats.rejected,
      color: 'text-rose-400',
      bgColor: 'bg-slate-800',
      borderColor: 'border-slate-700',
      icon: <XCircle className="text-rose-400" size={18} />,
    },
    {
      title: 'Completed',
      value: stats.completed,
      color: 'text-emerald-500',
      bgColor: 'bg-slate-800',
      borderColor: 'border-slate-700',
      icon: <CheckCheck className="text-emerald-500" size={18} />,
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
      {cards.map((card, index) => (
        <div
          key={index}
          className={`${card.bgColor} p-3.5 rounded-lg border ${card.borderColor} flex flex-col justify-between shadow-sm hover:border-slate-600 transition`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-medium text-slate-400">{card.title}</span>
            {card.icon}
          </div>
          <div className="flex items-baseline justify-between">
            <span className={`text-2xl font-bold ${card.color}`}>{card.value}</span>
          </div>
        </div>
      ))}
    </div>
  );
};

export default SummaryCards;