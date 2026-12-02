import React, { useState } from 'react';
import { Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext.jsx';
import HrSidebar from '../../component/commonhrofficer/Sidebar.jsx';
import Navbar from '../../component/commonhrofficer/Navbar.jsx';

const HrDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);

  if (!user) return <Navigate to="/login" replace />;


  return (
    <div className="flex h-screen min-h-0 flex-col overflow-hidden bg-gray-100">
      <Navbar onMenuClick={() => setSidebarOpen(true)} onLogout={() => setLogoutOpen(true)} />

      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        <HrSidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <main className="min-h-0 min-w-0 flex-1 scroll-smooth overflow-x-hidden overflow-y-auto overscroll-contain bg-slate-100 p-4 sm:p-6">
          <Outlet />
        </main>
      </div>

      <footer className="flex min-h-9 shrink-0 items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-2 text-[11px] text-slate-500 sm:px-6">
        <span>© 2026 Bahir Dar University Employee Clearance System</span>
        <span>HR Management</span>
      </footer>

      {logoutOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4" role="dialog" aria-modal="true"><div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"><h2 className="text-lg font-bold text-slate-900">Are you sure you want to logout?</h2><p className="mt-2 text-sm text-slate-500">Your HR Officer session will be ended.</p><div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setLogoutOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button><button type="button" onClick={() => { logout(); navigate('/login', { replace: true }); }} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700">Yes, Logout</button></div></div></div>}
    </div>
  );
};

export default HrDashboard;