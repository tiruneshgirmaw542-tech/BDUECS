import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/authContext'
import { Bell, User, LogOut, Menu } from 'lucide-react'
import logo from '../../assets/bdu-logo.png'
import PreferenceControls from '../PreferenceControls.jsx';
import { useApp } from '../../context/AppContext.jsx';

const resolveProfileImageUrl = (value) => {
  if (!value) return ''
  if (value.startsWith('data:') || /^https?:\/\//i.test(value)) return value
  const filename = value.split('/').filter(Boolean).pop()
  return filename ? `/uploads/${filename}` : ''
}

const Navbar = ({ onLogoutClick, onMenuClick }) => {
  const { user } = useAuth()
  const { translateMenuLabel, t } = useApp()
  const navigate = useNavigate()
  const profileImageUrl = resolveProfileImageUrl(user?.profileImage)
  const [imageError, setImageError] = useState(false)
  const notificationPath = window.location.pathname.startsWith('/library/') ? '/library/notifications' : '/library-dashboard/notifications'

  useEffect(() => {
    setImageError(false)
  }, [profileImageUrl])

  return (
  <header className="bg-emerald-700 text-white shadow-md border-b border-emerald-800">
      {/* Primary University Header Bar */}
    <div className="px-6 py-2.5 flex justify-between items-center bg-emerald-800 border-b border-emerald-900">
        <div className="flex items-center space-x-3">
          <button type="button" onClick={onMenuClick} aria-label="Open library navigation" className="rounded-lg p-2 text-slate-300 hover:bg-slate-800 md:hidden"><Menu className="h-5 w-5" /></button>
          <img src={logo} alt="BDU Logo" className="w-10 h-10" />
          <div>
            <h1 className="text-sm md:text-base font-extrabold tracking-wider text-amber-400 uppercase">
             {t.universityName} {translateMenuLabel('Employee Clearance System')}
            </h1>
          </div>
          </div>

     
      <div className="px-6 py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-slate-300 bg-slate-800/80 px-3 py-1 rounded-full border border-slate-700">
            {user?.role ? user.role.toUpperCase() : 'LIBRARY OFFICER'}
          </span>
          <button
            type="button"
            onClick={() => navigate('/admin-dashboard')}
            className="hidden md:flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300 hover:bg-blue-500/10 px-2.5 py-1.5 rounded-md transition-colors"
            title="Navigate to Admin Dashboard"
          >
          
          </button>
        </div>

        {/* Action Controls & User Info */}
        <div className="flex items-center gap-5">
          <PreferenceControls />
          <button
            type="button"
            onClick={() => navigate(notificationPath)}
            aria-label="Open notifications"
            className="relative text-slate-300 hover:text-teal-400 transition-colors p-1.5 rounded-full hover:bg-slate-800"
            title={translateMenuLabel('Notifications')}
          >
            <Bell className="w-4 h-4" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-teal-500 rounded-full animate-pulse" />
          </button>

          <div className="h-4 w-px bg-slate-700" />

          {/* User Profile Summary */}
          <div className="flex items-center gap-2.5">
            {profileImageUrl && !imageError ? (
              <img
                src={profileImageUrl}
                alt={`${user?.name || 'Library Officer'} profile`}
                onError={() => setImageError(true)}
                className="h-8 w-8 rounded-full border border-teal-500/60 object-cover"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-xs font-bold text-white shadow">
                {user?.name ? user.name.charAt(0) : <User className="h-4 w-4" />}
              </div>
            )}
            <div className="hidden sm:block text-left">
              <p className="text-xs font-semibold leading-none text-slate-100">
                {user?.name || 'Library Officer'}
              </p>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                {user?.email || 'library@bdu.edu.et'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogoutClick}
            className="flex items-center gap-1.5 text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 px-2.5 py-1.5 rounded-md transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden md:inline">{t.ui.common.logout}</span>
          </button>
        </div>
      </div>
      </div>
    </header>
  )
}

export default Navbar