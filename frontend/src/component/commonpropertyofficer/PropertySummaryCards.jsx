import React from "react";

const PropertySummaryCards = ({
  stats = { total: 0, pending: 0, approved: 0, rejected: 0 },
  onCardClick,
}) => {
  const cards = [
    {
      title: "Total Clearance Requests",
      value: stats.total,
      subText: "All time requests",
      color: "text-slate-800",
      bgClass: "bg-white border-slate-100",
      iconBg: "bg-blue-50 text-blue-600 border-blue-100",
      icon: "📋",
      route: "/property/requests/all",
    },
    {
      title: "Pending Verification",
      value: stats.pending,
      subText: "Awaiting your action",
      color: "text-amber-600",
      bgClass: "bg-amber-50/40 border-amber-100",
      iconBg: "bg-amber-100/80 text-amber-700 border-amber-200",
      icon: "⏳",
      route: "/property/requests/Pending",
    },
    {
      title: "In Progress",
      value: stats.inProgress || 0,
      subText: "Under verification",
      color: "text-blue-600",
      bgClass: "bg-sky-50/40 border-sky-100",
      iconBg: "bg-sky-100/80 text-sky-700 border-sky-200",
      icon: "🔄",
      route: "/property/requests/In Progress",
    },
    {
      title: "Cleared",
      value: stats.approved,
      subText: "Successfully cleared",
      color: "text-emerald-600",
      bgClass: "bg-emerald-50/40 border-emerald-100",
      iconBg: "bg-emerald-100/80 text-emerald-700 border-emerald-200",
      icon: "✅",
      route: "/property/requests/Approved",
    },
    {
      title: "Returned",
      value: stats.rejected,
      subText: "Returned for correction",
      color: "text-rose-600",
      bgClass: "bg-rose-50/40 border-rose-100",
      iconBg: "bg-rose-100/80 text-rose-700 border-rose-200",
      icon: "↩️",
      route: "/property/requests/Returned",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
      {cards.map((card, idx) => (
        <button
          type="button"
          key={idx}
          onClick={() => onCardClick?.(card.route)}
          className={`${card.bgClass} p-5 rounded-2xl border shadow-sm flex items-center justify-between transition hover:shadow-md text-left`}
        >
          <div>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider">
              {card.title}
            </p>
            <h3 className={`text-3xl font-black mt-1 ${card.color}`}>
              {card.value}
            </h3>
            <span className="text-[11px] text-slate-400 mt-1 block">
              {card.subText}
            </span>
          </div>
          <div
            className={`w-11 h-11 rounded-xl border flex items-center justify-center text-xl shadow-sm ${card.iconBg}`}
          >
            {card.icon}
          </div>
        </button>
      ))}
    </div>
  );
};

export default PropertySummaryCards;