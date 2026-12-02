import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/authContext.jsx';

const RoleBaseRoutes = ({ allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="w-8 h-8 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  const userRole = String(user.role || '').trim().toLowerCase().replace(/[\s_-]+/g, '');

  if (!allowedRoles.map((role) => String(role || '').trim().toLowerCase().replace(/[\s_-]+/g, '')).includes(userRole)) {
    if (userRole === 'admin') return <Navigate to="/admin-dashboard" replace />;
    if (userRole === 'depthead' || userRole === 'departmenthead' || userRole === 'head') return <Navigate to="/dept-head/dashboard" replace />;
    return <Navigate to="/employee-dashboard" replace />;
  }

  return <Outlet />;
};

export default RoleBaseRoutes;