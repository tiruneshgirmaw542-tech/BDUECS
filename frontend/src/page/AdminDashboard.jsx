import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useAuth } from '../context/authContext'
import AdminSidebar from '../component/AdminSidebar.jsx'
import AdminNavbar from '../component/AdminNavbar.jsx'

const AdminDashboard = () => {
  const { user } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-slate-800">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-lg font-medium">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen min-h-0 flex-col overflow-hidden bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Navbar */}
      <AdminNavbar setSidebarOpen={() => setSidebarOpen((current) => !current)} />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Sidebar */}
        <AdminSidebar 
          isOpen={sidebarOpen} 
          onClose={() => setSidebarOpen(false)} 
        />

        {/* Main Content Area */}
        <main className="admin-page-motion min-h-0 flex-1 scroll-smooth overflow-y-auto overscroll-contain">
          <div className="border-b border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 sm:px-8">
            <span className="font-medium text-blue-600">Dashboard</span><span className="mx-2 text-slate-300">›</span><span>Role &amp; Permissions</span>
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  )
}

export default AdminDashboard