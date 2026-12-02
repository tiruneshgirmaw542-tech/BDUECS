import React, { useState } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/authContext.jsx";
import SportSidebar from "./sportsidebar.jsx";
import SportNavbar from "./sportnavbar.jsx";

export default function SportLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const handleLogout = () => { logout(); navigate("/login", { replace: true }); };
  return <div className="flex h-screen flex-col overflow-hidden bg-slate-100 text-slate-900">
    <SportNavbar onMenuClick={() => setSidebarOpen(true)} onLogout={handleLogout} />
    <div className="flex min-h-0 flex-1 overflow-hidden">
      <SportSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6"><div className="mx-auto max-w-7xl"><Outlet /></div></main>
    </div>
  </div>;
}
