import React from "react";
import { NavLink } from "react-router-dom";
import { useApp } from "../../context/AppContext.jsx";

const Sidebar = () => {
  const { translateMenuLabel } = useApp();
  const navItems = [
    { label: "Dashboard", path: "/property/dashboard", icon: "📊" },
    { label: "Clearance Requests", path: "/property/requests/all", icon: "📋" },

    { label: "Asset Records", path: "/property/assets/all", icon: "📦" },
    { label: "Notifications", path: "/property/notifications", icon: "🔔" },
    { label: "Clearance History", path: "/property/approval-history", icon: "📜" },
    { label: "Report", path: "/property/reports", icon: "📈" },
  
    { label: "My Profile", path: "/property/profile", icon: "👤" },
   
  ];

  return (
    <aside className="h-full w-64 shrink-0 overflow-y-auto border-r border-slate-800 bg-slate-900 text-gray-300">
      <div className="p-4">
       
        <nav className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.label === "Asset Management"}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition ${
                  isActive
                    ? "bg-cyan-600/15 text-cyan-400 border-l-4 border-cyan-400 font-semibold"
                    : "hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              <span className="text-base">{item.icon}</span>
              <span>{translateMenuLabel(item.label)}</span>
            </NavLink>
          ))}
        </nav>
      </div>
    </aside>
  );
};

export default Sidebar;