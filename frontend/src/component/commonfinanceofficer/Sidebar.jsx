import React from "react";
import { NavLink } from "react-router-dom";
import { useApp } from "../../context/AppContext.jsx";

export default function Sidebar() {
  const { translateMenuLabel } = useApp();
  const navItems = [
    { name: "Dashboard", path: "/finance/dashboard", icon: "📊" },
    { name: "Clearance Requests", path: "/finance/requests", icon: "📑" },
    { name: "Notifications", path: "/finance/notifications", icon: "🔔" },
    { name: "Clearance History", path: "/finance/history", icon: "📜" },
    { name: "Reports", path: "/finance/reports", icon: "📈" },
    { name: "My Profile", path: "/finance/profile", icon: "👤" },
  ];

  const linkClass = (isActive) => `flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-xs font-medium transition-all ${isActive ? "bg-blue-600 text-white font-semibold shadow-md" : "text-slate-300 hover:bg-slate-800 hover:text-white"}`;
  const primary = navItems.slice(0, 2);
  const secondary = navItems.slice(2);
  return (
    <aside className="finance-sidebar sticky top-0 h-full w-64 shrink-0 self-start overflow-y-auto bg-slate-900 text-slate-300 border-r border-slate-800">
      <div className="py-4">
     {/* Menu Navigation */}
        <nav className="space-y-1 px-3">
          {primary.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.path === "/finance/dashboard"}
              className={({ isActive }) => linkClass(isActive)}
            >
              <span className="text-base">{item.icon}</span>
              <span>{translateMenuLabel(item.name)}</span>
            </NavLink>
          ))}
          <NavLink to="/finance/records" end className={({ isActive }) => linkClass(isActive)}>
            <span className="text-base">🧾</span><span>{translateMenuLabel("Financial Records")}</span>
          </NavLink>
          {secondary.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => linkClass(isActive)}
            >
              <span className="text-base">{item.icon}</span>
              <span>{translateMenuLabel(item.name)}</span>
            </NavLink>
          ))}
        </nav>
      </div>

    </aside>
  );
}