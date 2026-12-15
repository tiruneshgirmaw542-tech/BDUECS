import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContext';
import axios from 'axios';
import {
  Bell,
  LogOut,
  Menu,
} from 'lucide-react';
import PreferenceControls from './PreferenceControls.jsx';
import { useApp } from '../context/AppContext.jsx';

const AdminNavbar = ({ setSidebarOpen, onOpenLogoutModal }) => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { translateMenuLabel, t } = useApp();
  const displayName = user?.name || user?.fullName || user?.username || 'Admin';
  const displayId = user?.employeeId || user?.empId || user?.username || 'Admin';
  const roleLabel = user?.role ? translateMenuLabel(String(user.role).replaceAll('_', ' ')) : t.ui.menu.admin;
  const profileImage = user?.profileImage;
  const profileImageSrc = profileImage
    ? /^(https?:|data:)/i.test(profileImage)
      ? profileImage
      : `/uploads/${profileImage.replace(/^\/+/, '').replace(/^uploads\/+/, '')}`
    : '';
  
  const [notificationOpen, setNotificationOpen] = useState(false);
  const notificationRef = useRef(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const getAdminPath = (notification) => {
    if (notification.link?.startsWith('/admin-dashboard/')) return notification.link;
    const text = `${notification.title} ${notification.message}`.toLowerCase();
    if (text.includes('certificate')) return '/admin-dashboard/certificates';
    if (text.includes('clearance')) return '/admin-dashboard/clearance';
    if (text.includes('system') || text.includes('configuration')) return '/admin-dashboard/settings';
    return '/admin-dashboard/notifications';
  };

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        const token = localStorage.getItem('token');
        const response = await axios.get('/api/admin/notifications', { headers: { Authorization: `Bearer ${token}` } });
        if (response.data.success) {
          setNotifications(response.data.notifications || []);
          setUnreadCount(response.data.unreadCount || 0);
        }
      } catch {
        setNotifications([]);
      }
    };
    loadNotifications();
  }, []);

  const openNotification = async (notification) => {
    if (!notification.isRead) {
      const token = localStorage.getItem('token');
      await axios.put(`/api/notifications/${notification._id}/read`, {}, { headers: { Authorization: `Bearer ${token}` } }).catch(() => {});
      setNotifications((current) => current.map((item) => item._id === notification._id ? { ...item, isRead: true } : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    }
    setNotificationOpen(false);
    navigate(getAdminPath(notification));
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notificationRef.current && !notificationRef.current.contains(e.target)) {
        setNotificationOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="admin-navbar-motion sticky top-0 z-50 shrink-0 border-b border-emerald-900 bg-emerald-700 text-white shadow-md">
      {/* Primary University Header Bar */}
      <div className="grid min-h-16 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-emerald-800 bg-emerald-700 px-4 py-2.5 sm:px-6">
        
        {/* Left Section - Mobile Menu Toggle & BDU Logo/Title */}
        <div className="flex min-w-0 items-center space-x-3">
          <button
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="rounded-lg p-2 text-emerald-100 transition hover:bg-emerald-800 hover:text-white lg:hidden"
            aria-label="Toggle sidebar"
          >
            <Menu className="w-6 h-6" />
          </button>
          
          <div className="flex min-w-0 items-center gap-2.5"><img src="/src/assets/bdu-logo.png" alt="Bahir Dar University" className="h-9 w-9 shrink-0 object-contain" /><div className="min-w-0"><h1 className="whitespace-nowrap text-xs font-extrabold uppercase tracking-wide text-white sm:text-sm">{t.universityName}</h1><p className="mt-0.5 hidden text-[9px] uppercase tracking-wider text-emerald-100 sm:block">{translateMenuLabel('Employee Clearance System')}</p></div></div>
        </div>

        {/* Center Welcome Text */}
        <div className="hidden justify-center md:flex"><p className="text-sm font-bold tracking-wider uppercase text-emerald-50">{translateMenuLabel('Welcome')}, {displayName}</p></div>

        {/* Right Section - Notifications, User Info & Logout Button */}
        <div className="flex items-center justify-end gap-2 sm:gap-3">
          <PreferenceControls />
          
          {/* System Status Indicator */}
          <div className="hidden items-center gap-2 rounded-full border border-emerald-500 bg-emerald-800/80 px-3 py-1 sm:flex">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-xs font-medium text-emerald-50">{translateMenuLabel('Live')}</span>
          </div>

          {/* Notifications Dropdown */}
          <div ref={notificationRef} className="relative">
            <button
              onClick={() => setNotificationOpen(!notificationOpen)}
              className="relative rounded-full p-2 text-emerald-100 transition hover:bg-emerald-800 hover:text-white"
              aria-label={translateMenuLabel('Open notifications')}
            >
              <Bell size={18} />
              {unreadCount > 0 && <span className="absolute -right-1 -top-1 min-w-4 rounded-full bg-rose-500 px-1 text-center text-[9px] text-white">{unreadCount}</span>}
            </button>

            {notificationOpen && (
              <div className="absolute right-0 mt-2 w-80 bg-white text-slate-900 rounded-lg shadow-xl border border-slate-200 overflow-hidden z-50">
                <div className="bg-gradient-to-r from-emerald-700 to-emerald-800 px-4 py-3">
                  <h3 className="text-white font-semibold flex items-center gap-2 text-sm">
                    <Bell className="w-4 h-4" />
                    {translateMenuLabel('Live Alerts')}
                  </h3>
                </div>
                <div className="max-h-96 overflow-y-auto">
                  {notifications.slice(0, 5).map((notif) => (
                    <div
                      key={notif._id}
                      onClick={() => openNotification(notif)}
                      className={`cursor-pointer border-b border-slate-100 px-4 py-3 transition-colors hover:bg-slate-50 ${!notif.isRead ? 'bg-emerald-50/50' : ''}`}
                    >
                      <p className="font-medium text-xs text-slate-900">{notif.title}</p>
                      <p className="text-[11px] text-slate-600 mt-0.5">{notif.message}</p>
                      <p className="text-[10px] text-slate-400 mt-1">{new Date(notif.createdAt).toLocaleString()}</p>
                    </div>
                  ))}
                  {!notifications.length && <p className="px-4 py-6 text-center text-xs text-slate-500">{t.ui.common.noNotifications}</p>}
                </div>
                <div className="bg-slate-50 px-4 py-2 border-t border-slate-200 text-center">
                  <button type="button" onClick={() => { setNotificationOpen(false); navigate('/admin-dashboard/notifications'); }} className="text-xs font-medium text-emerald-700 hover:underline">{t.ui.common.viewAllNotifications} -&gt;</button>
                </div>
              </div>
            )}
          </div>

          {/* User Info Text */}
          <div className="text-right hidden sm:block">
            <p className="text-xs font-semibold text-emerald-50">{displayName}</p>
            <p className="text-[10px] text-emerald-100">{roleLabel}</p>
            <p className="text-[10px] text-emerald-100/80">{displayId}</p>
          </div>

          <button
            type="button"
            onClick={() => navigate('/admin-dashboard/profile')}
            className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-emerald-200 bg-emerald-800 text-sm font-bold text-white shadow-sm transition hover:border-white"
            aria-label={translateMenuLabel('Open admin profile')}
            title={translateMenuLabel('Admin profile')}
          >
            {profileImageSrc ? (
              <img src={profileImageSrc} alt={displayName} className="h-full w-full object-cover" />
            ) : (
              displayName.trim().charAt(0).toUpperCase()
            )}
          </button>

          {/* Logout Button */}
          <button
            onClick={onOpenLogoutModal || logout}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-md text-xs font-medium transition shadow-sm"
            title={translateMenuLabel('Logout')}
          >
            <LogOut size={16} />
            <span className="hidden sm:inline">{t.ui.common.logout}</span>
          </button>

        </div>
      </div>
    </header>
  );
};

export default AdminNavbar;