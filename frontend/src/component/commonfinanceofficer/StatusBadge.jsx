import React from "react";

export default function StatusBadge({ status }) {
  const getStyle = (st) => {
    switch (st?.toLowerCase()) {
      case "approved":
        return "bg-emerald-100 text-emerald-800 border-emerald-300";
      case "pending":
        return "bg-amber-100 text-amber-800 border-amber-300";
      case "rejected":
        return "bg-rose-100 text-rose-800 border-rose-300";
      case "completed":
        return "bg-indigo-100 text-indigo-800 border-indigo-300";
      case "unpaid":
        return "bg-pink-100 text-pink-800 border-pink-300";
      case "paid":
        return "bg-teal-100 text-teal-800 border-teal-300";
      case "ongoing":
        return "bg-blue-100 text-blue-800 border-blue-300";
      default:
        return "bg-slate-100 text-slate-800 border-slate-300";
    }
  };

  return (
    <span
      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border inline-block text-center ${getStyle(
        status
      )}`}
    >
      {status}
    </span>
  );
}