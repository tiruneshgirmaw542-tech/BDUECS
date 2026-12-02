import React, { useState } from "react";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/authContext";
import PropertySidebar from "../../component/commonpropertyofficer/Sidebar";
import PropertyNavbar from "../../component/commonpropertyofficer/Navbar";
import PropertySummary from "../../component/commonpropertyofficer/PropertySummary";
import AllRequests from "./ClearanceRequests.jsx";
import AllEmployees from "../hrOfficer/AllEmployees.jsx";

import AllAssets from "./PropertyAssetManagement.jsx";
import Notifications from "./Notifications";
import ApprovalHistory from "./ClearanceHistory";
import ClearanceDecision from "./ClearanceDecision";
import { AssetReport, ClearanceReport } from "./report";
import MyProfile from "./MyProfile";
import Settings from "../Settings.jsx";

const PropertyDashboardLayout = () => {
  const { user, logout, loading } = useAuth();
  const navigate = useNavigate();
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);

  const handleOpenLogoutModal = () => setIsLogoutModalOpen(true);
  const handleCloseLogoutModal = () => setIsLogoutModalOpen(false);

  const handleLogout = () => {
    handleCloseLogoutModal();
    logout();
    navigate('/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white">
        Loading property officer dashboard...
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-950 font-sans">
      <div className="shrink-0">
        <PropertyNavbar onOpenLogout={handleOpenLogoutModal} />
      </div>

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <PropertySidebar onOpenLogout={handleOpenLogoutModal} />

        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain bg-white p-6 text-slate-900">
          <Routes>
            <Route path="/" element={<Navigate to="/property/dashboard" replace />} />
            <Route path="dashboard" element={<PropertySummary />} />
            <Route path="requests/all" element={<AllRequests />} />
            <Route path="requests/:status" element={<AllRequests />} />
            <Route path="clearance-decision/:id" element={<ClearanceDecision />} />
            <Route path="employees" element={<AllEmployees />} />
            <Route path="assets" element={<AllAssets />} />
            <Route path="assets/all" element={<AllAssets />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="approval-history" element={<ApprovalHistory />} />
            <Route path="reports" element={<AssetReport />} />
            <Route path="reports/asset" element={<Navigate to="/property/reports" replace />} />
            <Route path="reports/clearance" element={<ClearanceReport />} />
            <Route path="reports/*" element={<Navigate to="/property/reports" replace />} />
            <Route path="profile" element={<MyProfile />} />
            <Route path="settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/property/dashboard" replace />} />
          </Routes>
        </main>
      </div>

      {isLogoutModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl shadow-slate-900/20">
            <h2 className="text-xl font-semibold text-slate-900">Confirm Logout</h2>
            <p className="mt-3 text-sm text-slate-600">
              Are you sure you want to log out from the Property Officer dashboard?
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCloseLogoutModal}
                className="rounded-full border border-slate-300 px-4 py-2 text-sm text-slate-700 transition hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="rounded-full bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700"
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

export default PropertyDashboardLayout;