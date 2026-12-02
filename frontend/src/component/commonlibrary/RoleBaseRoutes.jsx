import React from 'react'
import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

const RoleBaseRoutes = ({ allowedRoles }) => {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-600 font-medium text-xs">
        Checking authorizations...
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  const hasAccess = allowedRoles.includes(user.role)

  return hasAccess ? <Outlet /> : <Navigate to="/unauthorized" replace />
}

export default RoleBaseRoutes