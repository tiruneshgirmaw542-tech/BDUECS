import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/authContext";

export default function RoleBaseRoutes({ requiredRole = "finance" }) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="p-8 text-center text-xs font-semibold text-slate-500">Verifying authorization...</div>;
  }

  if (!user || user.role !== requiredRole) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}