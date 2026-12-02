import React from 'react';
import { CheckCircle2, Clock, XCircle, ArrowRight } from 'lucide-react';

// 1. Metric Stat Card (Approved, Pending, Rejected)
export const StatCard = ({ title, count, type }) => {
  const styles = {
    approved: { border: 'border-emerald-500', bg: 'bg-emerald-50', text: 'text-emerald-600', icon: CheckCircle2 },
    pending: { border: 'border-amber-500', bg: 'bg-amber-50', text: 'text-amber-600', icon: Clock },
    rejected: { border: 'border-rose-500', bg: 'bg-rose-50', text: 'text-rose-600', icon: XCircle },
  };

  const currentStyle = styles[type] || styles.approved;
  const Icon = currentStyle.icon;

  return (
    <div className={`bg-white p-5 rounded-xl border-l-4 ${currentStyle.border} shadow-sm flex items-center justify-between`}>
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <h3 className="text-3xl font-bold text-slate-800 mt-1">{count}</h3>
        <p className="text-xs text-slate-400 mt-1">Departments</p>
      </div>
      <div className={`p-3 rounded-full ${currentStyle.bg} ${currentStyle.text}`}>
        <Icon className="w-6 h-6" />
      </div>
    </div>
  );
};

// 2. Overall Progress Card (Donut Metric)
export const ProgressCard = ({ percentage = 70, status = "In-Progress" }) => (
  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
    <div>
      <p className="text-sm font-medium text-slate-500">Overall Progress</p>
      <h3 className="text-3xl font-bold text-blue-600 mt-1">{percentage}%</h3>
      <p className="text-xs text-blue-500 font-medium mt-1">{status}</p>
    </div>
    <div className="w-16 h-16 rounded-full border-4 border-blue-600 border-t-slate-200 flex items-center justify-center font-bold text-xs text-blue-600">
      {percentage}%
    </div>
  </div>
);

// 3. Quick Action Shortcut Card
export const QuickActionCard = ({ title, description, linkText, onClick, icon: Icon }) => (
  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between">
    <div>
      <div className="w-10 h-10 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
        {Icon && <Icon className="w-5 h-5" />}
      </div>
      <h4 className="font-semibold text-slate-800">{title}</h4>
      <p className="text-xs text-slate-500 mt-1">{description}</p>
    </div>
    <button 
      onClick={onClick}
      className="mt-4 inline-flex items-center text-xs font-semibold text-blue-600 hover:text-blue-700"
    >
      {linkText} <ArrowRight className="w-3.5 h-3.5 ml-1" />
    </button>
  </div>
);

// 4. Notification Line Item Card
export const NotificationItem = ({ title, time, dotColor = "bg-blue-500" }) => (
  <div className="flex items-start gap-3 p-3 hover:bg-slate-50 rounded-lg transition-colors">
    <div className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${dotColor}`} />
    <div className="flex-1 min-w-0">
      <p className="text-xs font-medium text-slate-700 truncate">{title}</p>
      <span className="text-[10px] text-slate-400">{time}</span>
    </div>
  </div>
);