import React from "react";
import { NavLink, useLocation } from "react-router-dom";

const pages = [
  ["Research Projects", "projects"],
  ["Community Engagement", "community"],
  ["Research Publications", "publications"],
  ["Partnerships", "partnerships"],
  ["Research Equipment & Resources", "equipment"],
];

export default function ResearchManagementNav() {
  const { pathname } = useLocation();
  const dashboardBase = pathname.startsWith("/research-dashboard");
  const base = dashboardBase ? "/research-dashboard" : "/research-community";

  return (
    <nav aria-label="Research management pages" className="overflow-x-auto rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm">
      <div className="flex min-w-max gap-1">
        {pages.map(([label, section]) => {
          const route = section === "community"
            ? dashboardBase ? "community" : "community-engagement"
            : section;
          return (
            <NavLink
              key={section}
              to={`${base}/${route}`}
              end
              className={({ isActive }) => `whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition-colors ${isActive ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}
            >
              {label}
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}
