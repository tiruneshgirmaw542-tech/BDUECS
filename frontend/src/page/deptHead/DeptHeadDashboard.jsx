import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/authContext.jsx';
import DepartmentSidebar from '../../component/commondepartmenthead/Sidebar.jsx';
import Navbar from '../../component/commondepartmenthead/Navbar.jsx';

const DepartmentHeadDashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const handleOpenLogoutModal = () => setIsLogoutModalOpen(true);
  const handleCloseLogoutModal = () => setIsLogoutModalOpen(false);

  const handleLogout = () => {
    handleCloseLogoutModal();
    logout();
    navigate('/login');
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-800 font-medium">
        Loading department dashboard...
      </div>
    );
  }

  return (
    <div className="flex h-screen min-h-0 flex-col overflow-hidden bg-slate-50 font-sans">
      <Navbar onLogoutClick={handleOpenLogoutModal} user={user} />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <DepartmentSidebar onLogoutClick={handleOpenLogoutModal} />

        <main className="min-h-0 min-w-0 flex-1 overflow-x-auto overflow-y-auto overscroll-contain bg-slate-50 p-6">
          <Outlet />
        </main>
      </div>

      {isLogoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/70 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">Confirm Logout</h2>
            <p className="text-sm text-slate-700 mb-6">
              Are you sure you want to logout? You will be redirected to the login page.
            </p>
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseLogoutModal}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DepartmentHeadDashboard;