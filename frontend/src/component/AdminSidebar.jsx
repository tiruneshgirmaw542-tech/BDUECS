import React, { useState, useEffect } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import axios from 'axios';
import {
  LayoutDashboard,
  Building2,
  FileCheck,
  FileText,
  UserCheck,
  User,
  Settings,
  Bell,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

const navItems = [
  { 
    name: 'Dashboard', 
    path: '/admin-dashboard', 
    icon: LayoutDashboard,
    badge: null
  },
  { 
    name: 'Users', 
    path: '/admin-dashboard/users', 
    icon: UserCheck,
    badge: null
  },
  { 
    name: 'Roles & Permissions', 
    path: '/admin-dashboard/roles-permissions', 
    icon: ShieldCheck,
    badge: null
  },
  { 
    name: 'Department', 
    path: '/admin-dashboard/departments', 
    icon: Building2,
    badge: null
  },
  { 
    name: 'Clearance Requests', 
    path: '/admin-dashboard/clearance', 
    icon: FileCheck,
    badge: null
  },
 
  
  { 
    name: 'Reports', 
    path: '/admin-dashboard/reports', 
    icon: FileText,
    badge: null
  },
  { 
    name: 'Profile', 
    path: '/admin-dashboard/profile', 
    icon: User,
    badge: null
  },
  { 
    name: 'Settings', 
    path: '/admin-dashboard/settings', 
    icon: Settings,
    badge: null
  },
  {
    name: 'Notifications',
    path: '/admin-dashboard/notifications',
    icon: Bell,
    badge: null
  },
];

const AdminSidebar = ({ isOpen, onClose }) => {
  const { translateMenuLabel } = useApp();
  const location = useLocation();
  const [collapsed] = useState(false);
  const [pendingClearances, setPendingClearances] = useState(0);

  useEffect(() => {
    const loadPendingClearances = async () => {
      try {
        const response = await axios.get('/api/admin/stats', {
          headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
        });
        setPendingClearances(Number(response.data?.data?.pendingClearances || 0));
      } catch {
        setPendingClearances(0);
      }
    };

    loadPendingClearances();
    window.addEventListener('focus', loadPendingClearances);
    return () => window.removeEventListener('focus', loadPendingClearances);
  }, [location.pathname]);

  // Close sidebar on mobile when navigating
  useEffect(() => {
    onClose?.();
  }, [location.pathname, onClose]);

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-64 flex-col border-r border-slate-800 bg-black text-slate-200 shadow-xl transition-all duration-300 lg:sticky lg:top-0 lg:h-full lg:shrink-0 ${
          !isOpen ? 'hidden lg:flex' : 'flex'
        }`}
      >
        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1.5 overscroll-contain">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                end={item.path === '/admin-dashboard'}
                className={({ isActive: linkActive }) => `
                  flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium 
                  transition-all duration-300 group relative overflow-hidden
                  ${
                      linkActive
                        ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-950/30 lg:translate-x-1'
                        : 'text-slate-300 hover:bg-emerald-700 hover:text-white lg:hover:translate-x-1'
                  }
                `}
              >
                {/* Background glow effect for active state */}
                <Icon className="w-5 h-5 shrink-0" />
                
                {!collapsed && (
                  <>
                    <span className="flex-1">{translateMenuLabel(item.name)}</span>
                    {item.name === 'Clearance Requests' && pendingClearances > 0 && (
                      <span className="px-2 py-0.5 bg-red-500/20 border border-red-500/50 rounded-full text-xs font-bold text-red-400">
                        {pendingClearances}
                      </span>
                    )}
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>


      </aside>
    </>
  );
};

export default AdminSidebar;