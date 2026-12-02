import React from 'react';

const SummaryCard = ({ icon, text, number, iconBg = 'bg-blue-100', textColor = 'text-blue-600' }) => {
  return (
    <div className="flex items-center gap-4 bg-white p-4 rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-shadow">
      {/* Icon Circle */}
      <div className={`p-3 rounded-xl ${iconBg} ${textColor} flex items-center justify-center shrink-0`}>
        {icon}
      </div>

      {/* Content */}
      <div>
        <p className={`text-2xl font-bold ${textColor}`}>{number}</p>
        <p className="text-xs font-medium text-slate-500 mt-0.5">{text}</p>
      </div>
    </div>
  );
};

export default SummaryCard;