import React from 'react';
import { NavLink } from 'react-router-dom';
import { Award, X, FileCheck, History } from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';

export default function Sidebar({ mobileOpen, onClose }) {
  const { translateMenuLabel } = useApp();
  const navItems = [
    { label: 'Dashboard', path: '/hr-dashboard', icon: '📊' },
    { label: 'Employees', path: '/hr-dashboard/employees', icon: '👥' },
    { label: 'Clearance Requests', path: '/hr-dashboard/requests', icon: '📝' },
    { label: 'Clearance Verification & Final Approval', path: '/hr-dashboard/clearance-verification', icon: <FileCheck size={18} /> },
    { label: 'Clearance History', path: '/hr-dashboard/history', icon: <History size={18} /> },
    { label: 'Certificates', path: '/hr-dashboard/certificates', icon: <Award size={18} /> },
    { label: 'Notifications', path: '/hr-dashboard/notifications', icon: '🔔' },
    { label: 'Reports', path: '/hr-dashboard/reports', icon: '📈' },
    { label: 'My Profile', path: '/hr-dashboard/profile', icon: '👤' },
  ];

  return (
    <>
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close HR navigation"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-950/60 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex h-screen w-64 flex-col overflow-y-auto bg-slate-900 p-4 text-slate-300 shadow-xl transition-transform duration-300 lg:static lg:h-full lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="mb-4 flex justify-end lg:hidden">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800"
          >
            <X size={18} />
          </button>
        </div>
        <div className="space-y-6">
          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                onClick={onClose}
                key={item.path}
                to={item.path}
                end={item.path === '/hr-dashboard'}
                className={({ isActive }) =>
                  `flex items-center space-x-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors ${
                    isActive
                      ? 'bg-teal-700 text-white font-semibold shadow-sm'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`
                }
              >
                <span className="text-sm flex items-center justify-center w-5 h-5">
                  {typeof item.icon === 'string' ? item.icon : item.icon}
                </span>
                <span>{translateMenuLabel(item.label)}</span>
              </NavLink>
            ))}
          </nav>
        </div>
      </aside>
    </>
  );
}