import React from "react";
import { useLocation, useNavigate } from "react-router-dom";

const clearanceLinks = [
  ["Outstanding Payments", "/finance/clearance/payments"],
  ["Loans", "/finance/clearance/loans"],
  ["Advances", "/finance/clearance/advances"],
  ["Financial Obligations", "/finance/clearance/obligations"],
  
];

export default function ClearanceNavigation() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <div className="mb-4 flex gap-2 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
      {clearanceLinks.map(([label, path]) => (
        <button
          key={path}
          onClick={() => navigate(path)}
          className={`shrink-0 rounded-lg px-4 py-2 text-sm font-semibold ${location.pathname === path ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-100"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
