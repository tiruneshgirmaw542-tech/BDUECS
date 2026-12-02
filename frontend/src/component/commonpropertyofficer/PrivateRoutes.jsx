import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/authContext";

const PrivateRoutes = ({ allowedRoles = [] }) => {
  const { user, loading } = useAuth();
  const token = localStorage.getItem("token");

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 text-cyan-400 flex items-center justify-center text-sm font-medium">
        Authenticating session...
      </div>
    );
  }

  // 1. Check if user token exists
  if (!token && !user) {
    return <Navigate to="/login" replace />;
  }

  // 2. Check role permission if specified
  if (allowedRoles.length > 0 && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
};

export default PrivateRoutes;