import React from "react";
import { useApp } from '../../context/AppContext.jsx';

export default function DashboardOverview() {
  const { translateMenuLabel } = useApp();
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">{translateMenuLabel('Dashboard Overview')}</h1>
      <p className="mt-2 text-sm text-slate-600">{translateMenuLabel('Welcome to the HR dashboard overview.')}</p>
    </div>
  );
}
