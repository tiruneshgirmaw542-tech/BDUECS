import React from "react";
import { Bell, ClipboardCheck, FileBarChart, History, LayoutDashboard, Trophy, UserRound, X } from "lucide-react";
import { NavLink } from "react-router-dom";
import { useApp } from "../../context/AppContext.jsx";

const items = [
  ["Dashboard", "/sport-dashboard", LayoutDashboard],
  ["Clearance Requests", "/sport-dashboard/requests", ClipboardCheck],
  ["Sport Equipment", "/sport-dashboard/equipment", Trophy],
  ["Notifications", "/sport-dashboard/notifications", Bell],
  ["Reports", "/sport-dashboard/reports", FileBarChart],
  ["Clearance History", "/sport-dashboard/history", History],
  ["My Profile", "/sport-dashboard/profile", UserRound],
];

export default function SportSidebar({ open, onClose }) {
  const { translateMenuLabel } = useApp();
  return <>
    {open && <button type="button" aria-label="Close navigation" onClick={onClose} className="fixed inset-x-0 bottom-0 top-[68px] z-30 bg-slate-950/60 lg:hidden" />}
    <aside className={`fixed bottom-0 left-0 top-[68px] z-40 flex w-64 flex-col bg-[#062b55] text-white shadow-xl transition-transform lg:static lg:h-full lg:shrink-0 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
      <div className="flex items-center justify-end border-b border-blue-900/60 px-4 lg:hidden">
        <button type="button" onClick={onClose} className="rounded p-1 text-blue-200 hover:bg-blue-900 lg:hidden" aria-label="Close navigation"><X size={18} /></button>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {items.map(([label, path, Icon]) => <NavLink key={path} to={path} end={path === "/sport-dashboard"} onClick={onClose} className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-3 text-sm font-semibold transition ${isActive ? "bg-blue-600 text-white shadow" : "text-blue-100 hover:bg-blue-900/70"}`}><Icon size={17} /><span>{translateMenuLabel(label)}</span></NavLink>)}
      </nav>
      <div className="border-t border-blue-900/60 p-4 text-[11px] leading-5 text-blue-200">Healthy Employees<br />Stronger University</div>
    </aside>
  </>;
}
