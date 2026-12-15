import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard,
  FileCheck,
  Box,
  Bell,
  History,
  FileText,
  User,
} from 'lucide-react'
import { useApp } from '../../context/AppContext.jsx'

const navItems = [
  { name: 'Dashboard', path: 'dashboard', icon: LayoutDashboard },
  { name: 'Clearance Requests', path: 'requests', icon: FileCheck },
 
  { name: 'Library Materials', path: 'assets', icon: Box },
  { name: 'Clearance History', path: 'history', icon: History },
  { name: 'Notifications', path: 'notifications', icon: Bell },
  { name: 'Reports', path: 'reports', icon: FileText },
  { name: 'Profile', path: 'profile', icon: User },
]

const LibrarySidebar = ({ mobileOpen = false, onClose = () => {} }) => {
  const { translateMenuLabel } = useApp()
  const location = useLocation()
  const basePath = location.pathname.startsWith('/library/') ? '/library' : '/library-dashboard'

  const getPath = (path) => `${basePath}/${path}`
  const isActive = (path) => {
    return location.pathname === getPath(path) || location.pathname === `${basePath}/${path}`
  }

  return (
    <>
      {mobileOpen && <button type="button" aria-label="Close library navigation" onClick={onClose} className="fixed inset-0 z-30 bg-slate-950/60 md:hidden" />}
    <aside className={`fixed inset-y-0 left-0 z-40 w-64 min-w-64 bg-black text-slate-300 flex flex-col justify-between p-4 shadow-xl overflow-y-auto transition-transform duration-200 md:static md:self-stretch md:shrink-0 md:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}`}>
      <div>
        {/* Navigation Links */}
        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon
            const active = isActive(item.path)
            return (
              <NavLink
                key={item.name}
                to={getPath(item.path)}
                onClick={() => {
                  onClose()
                  window.scrollTo({ top: 0, behavior: 'smooth' })
                }}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 ease-in-out ${
                  active
                    ? 'bg-teal-600 text-white font-semibold shadow-md translate-x-1'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0 transition-transform duration-300" />
                <span>{translateMenuLabel(item.name)}</span>
              </NavLink>
            )
          })}
        </nav>
      </div>
    </aside>
    </>
  )
}

export default LibrarySidebar