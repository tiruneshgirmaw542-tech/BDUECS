import React, { useState } from 'react'
import { Navigate, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/authContext.jsx'
import ICTSidebar from '../../component/commonictOfficer/ICTSidebar.jsx'
import Navbar from '../../component/commonictOfficer/Navbar.jsx'

const ICTDashboard = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  if (!user) {
    return <Navigate to="/login" replace />
  }

  return (
    <div className="flex h-screen min-h-0 w-full max-w-full flex-col overflow-x-clip overflow-y-hidden bg-slate-100 text-slate-900">
      <div className="shrink-0"><Navbar
        user={user}
        onMenuClick={() => setSidebarOpen((current) => !current)}
        onCollapse={() => setSidebarCollapsed((current) => !current)}
          collapsed={sidebarCollapsed}
        onLogout={() => {
          logout()
          navigate('/login', { replace: true })
        }}
      /></div>

      <div className="flex min-h-0 min-w-0 max-w-full flex-1 overflow-hidden">
        <ICTSidebar
          collapsed={sidebarCollapsed}
          mobileOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <main className="min-h-0 min-w-0 w-0 max-w-full flex-1 overflow-x-hidden overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default ICTDashboard