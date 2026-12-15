import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileCheck,
  Laptop,
  History,
  BarChart3,
  Bell,
  User,

  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';

const AcademicSidebar = ({ collapsed, mobileOpen, onClose, _onCollapse }) => {
  const { translateMenuLabel } = useApp();
  const navItems = [
    { name: 'Dashboard', path: '/academic-dashboard', icon: LayoutDashboard },
    { name: 'Clearance Requests', path: '/academic-dashboard/clearance', icon: FileCheck },
  
    { name: 'Academic Assets', path: '/academic-dashboard/assets', icon: Laptop },
    
    { name: 'Notifications', path: '/academic-dashboard/notifications', icon: Bell },
    { name: 'Clearance History', path: '/academic-dashboard/history', icon: History },
    { name: 'Reports', path: '/academic-dashboard/reports', icon: BarChart3 },
    { name: 'My Profile', path: '/academic-dashboard/profile', icon: User },
   
  ];

  return (
    <>
      {mobileOpen && <button type="button" aria-label="Close academic navigation" onClick={onClose} className="fixed inset-0 z-30 bg-slate-950/70 lg:hidden" />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-800 bg-slate-900 p-4 text-slate-300 transition-transform duration-300 lg:sticky lg:top-0 lg:h-full lg:translate-x-0 ${mobileOpen ? 'translate-x-0' : '-translate-x-full'} ${collapsed ? 'lg:w-20' : 'lg:w-64'}`}>
        
          
          <button type="button" onClick={onClose} aria-label="Close navigation" className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"><X size={18} /></button>
          
        
        <div className="space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.name}
              to={item.path}
              end={item.path === '/academic-dashboard'}
              className={({ isActive }) =>
                `flex items-center space-x-3 rounded-xl px-3 py-2.5 text-xs font-medium transition ${collapsed ? 'lg:justify-center' : ''} ${
                  isActive
                    ? 'bg-blue-600 text-white font-semibold shadow-lg shadow-blue-600/20'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                }`
              }
            >
              <Icon size={16} />
              <span className={collapsed ? 'lg:hidden' : ''}>{translateMenuLabel(item.name)}</span>
            </NavLink>
          );
        })}
        </div>
      </aside>
    </>
  );
};

export default AcademicSidebar;