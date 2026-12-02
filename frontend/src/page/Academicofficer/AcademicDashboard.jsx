import React, { useState } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext';
import AcademicSidebar from '../../component/commonacadamicofficer/AcademicSidebar.jsx';
import Navbar from '../../component/commonacadamicofficer/AcademicNavbar.jsx';

const AcademicDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="flex h-screen min-h-0 flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* Top Navbar */}
      <div className="shrink-0"><Navbar
        onMenuClick={() => setSidebarOpen(true)}
        onLogout={() => setLogoutOpen(true)}
      /></div>

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Academic Sidebar */}
        <AcademicSidebar
          collapsed={sidebarCollapsed}
          mobileOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onCollapse={() => setSidebarCollapsed((current) => !current)}
        />

        {/* Main Dynamic Content Area */}
        <main className="min-h-0 min-w-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain bg-slate-950 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>

      {logoutOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4" role="dialog" aria-modal="true" aria-labelledby="academic-logout-title"><div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl"><h2 id="academic-logout-title" className="text-lg font-bold text-slate-100">Sign out of the academic workspace?</h2><p className="mt-2 text-sm text-slate-400">Your current session will be ended on this device.</p><div className="mt-6 flex justify-end gap-3"><button type="button" onClick={() => setLogoutOpen(false)} className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800">Cancel</button><button type="button" onClick={() => { logout(); setLogoutOpen(false); navigate('/login', { replace: true }); }} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-500">Log out</button></div></div></div>}

    </div>
  );
};

export default AcademicDashboard;