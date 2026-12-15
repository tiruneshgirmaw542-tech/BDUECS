import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Laptop,
  FileText,
  Bell,
  History,
  BarChart3,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';

const ICTSidebar = ({ collapsed, mobileOpen, onClose }) => {
  const { translateMenuLabel } = useApp();
  const location = useLocation();

  const menuItems = [
    { name: ' Dashboard', path: '/ict-officer', icon: <LayoutDashboard size={18} /> },
  
    { name: ' Clearance Requests', path: '/ict-officer/all-requests', icon: <FileText size={18} /> },
  
     { name: ' ICT Assets', path: '/ict-officer/assets', icon: <Laptop size={18} /> },

    { name: ' Notifications', path: '/ict-officer/notifications', icon: <Bell size={18} /> },
    { name: ' Clearance History', path: '/ict-officer/history', icon: <History size={18} /> },
    { name: ' Reports', path: '/ict-officer/reports', icon: <BarChart3 size={18} /> },
    { name: ' My Profile', path: '/ict-officer/profile', icon: <User size={18} /> },
  ];

  return (
    <>
      {mobileOpen && <button aria-label="Close navigation" onClick={onClose} className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden" />}
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-800 bg-slate-950 text-slate-100 transition-transform duration-300 lg:sticky lg:top-0 lg:z-auto lg:h-full lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} ${collapsed ? 'lg:w-20' : 'lg:w-64'}`}>
      <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4 lg:hidden">
        <span className="text-sm font-bold tracking-wide text-white">{translateMenuLabel('ICT Workspace')}</span>
        <button onClick={onClose} aria-label="Close navigation" className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"><X size={18} /></button>
      </div>
      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {menuItems.map((item, index) => {
          const isActive = item.path === '/ict-officer'
            ? location.pathname === item.path
            : location.pathname.startsWith(item.path);
          return (
            <Link
              key={index}
              to={item.path}
              onClick={onClose}
              title={collapsed ? item.name.trim() : undefined}
              className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${collapsed ? 'lg:justify-center' : ''} ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/30'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-white'
              }`}
            >
              {item.icon}
              <span className={collapsed ? 'lg:hidden' : ''}>{translateMenuLabel(item.name)}</span>
            </Link>
          );
        })}
      </div>
     
    </aside>
    </>
  );
};

export default ICTSidebar;