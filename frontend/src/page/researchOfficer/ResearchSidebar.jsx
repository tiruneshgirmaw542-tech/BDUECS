import { NavLink, useLocation } from "react-router-dom";
import {
  BarChart3, Bell, ClipboardCheck, Handshake, History, LayoutDashboard, UserRound, X,
} from "lucide-react";
import { useApp } from "../../context/AppContext.jsx";

export default function ResearchSidebar({ open, onClose }) {
  const { translateMenuLabel } = useApp();
  const { pathname } = useLocation();
  const researchBase = pathname.startsWith("/research-dashboard") ? "/research-dashboard" : "/research-community";
  const isResearchModuleActive = [
    "/projects", "/community-engagement", "/community", "/publications", "/partnerships", "/equipment",
  ].some((route) => pathname === `/research-community${route}` || pathname === `/research-dashboard${route}`);

  return (
    <>
      {open && <button type="button" aria-label="Close navigation" onClick={onClose} className="fixed inset-x-0 bottom-0 top-[68px] z-30 bg-slate-950/60 lg:hidden" />}
      <aside className={`fixed bottom-0 left-0 top-[68px] z-40 flex w-64 flex-col bg-[#062b55] text-white shadow-xl transition-transform lg:static lg:h-full lg:w-[176px] lg:shrink-0 lg:translate-x-0 ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <button type="button" onClick={onClose} className="ml-auto rounded p-2 text-blue-200 lg:hidden" aria-label="Close navigation"><X size={18} /></button>
        <nav className="flex-1 space-y-1 p-3">
          <NavLink to="/research-community" end onClick={onClose} className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-3 text-sm font-semibold ${isActive ? "bg-blue-600 text-white" : "text-blue-100 hover:bg-blue-900/70"}`}><LayoutDashboard size={17} />{translateMenuLabel("Dashboard")}</NavLink>
          <NavLink to="/research-community/clearances" onClick={onClose} className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-3 text-sm font-semibold ${isActive ? "bg-blue-600 text-white" : "text-blue-100 hover:bg-blue-900/70"}`}><ClipboardCheck size={17} />{translateMenuLabel("Clearance Requests")}</NavLink>
          <NavLink to={`${researchBase}/projects`} end onClick={onClose} className={`flex items-center gap-3 rounded-md px-3 py-3 text-sm font-semibold ${isResearchModuleActive ? "bg-blue-600 text-white" : "text-blue-100 hover:bg-blue-900/70"}`}><Handshake size={17} /><span>{translateMenuLabel("Research and Community Engagement")}</span></NavLink>
          <NavLink to="/research-community/history" onClick={onClose} className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-3 text-sm font-semibold ${isActive ? "bg-blue-600 text-white" : "text-blue-100 hover:bg-blue-900/70"}`}><History size={17} />{translateMenuLabel("Clearance History")}</NavLink>
          <NavLink to="/research-community/notifications" onClick={onClose} className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-3 text-sm font-semibold ${isActive ? "bg-blue-600 text-white" : "text-blue-100 hover:bg-blue-900/70"}`}><Bell size={17} />{translateMenuLabel("Notifications")}</NavLink>
          <NavLink to="/research-community/reports" onClick={onClose} className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-3 text-sm font-semibold ${isActive ? "bg-blue-600 text-white" : "text-blue-100 hover:bg-blue-900/70"}`}><BarChart3 size={17} />{translateMenuLabel("Reports")}</NavLink>
          <NavLink to="/research-community/profile" onClick={onClose} className={({ isActive }) => `flex items-center gap-3 rounded-md px-3 py-3 text-sm font-semibold ${isActive ? "bg-blue-600 text-white" : "text-blue-100 hover:bg-blue-900/70"}`}><UserRound size={17} />{translateMenuLabel("My Profile")}</NavLink>
        </nav>
        <div className="border-t border-blue-900/60 p-4 text-[11px] leading-5 text-blue-200">Bahir Dar University<br />Knowledge for Development</div>
      </aside>
    </>
  );
}
