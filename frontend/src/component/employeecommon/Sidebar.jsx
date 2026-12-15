import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileCheck,
  PlusCircle,
  FolderKanban,
  Bell,
  Award,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';

export default function Sidebar({ sidebarOpen, setSidebarOpen }) {
  const { translateMenuLabel } = useApp();
  // Excluded "Rejected Requests" and "Completed Requests" as specified
  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: <LayoutDashboard size={18} /> },
    { label: 'Start New Clearance', path: '/start-clearance', icon: <PlusCircle size={18} /> },
    { label: 'My Clearance', path: '/my-clearance', icon: <FileCheck size={18} /> },
    { label: 'My Material Requests', path: '/my-materials', icon: <FolderKanban size={18} /> },
    { label: 'My Requests', path: '/my-requests', icon: <FolderKanban size={18} /> },
   
  
   
    { label: 'Clearance Certificate', path: '/certificate', icon: <Award size={18} /> },
      { label: 'Notifications', path: '/notifications', icon: <Bell size={18} /> },

    { label: 'My Profile', path: '/profile', icon: <User size={18} /> },
   
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      {/* Main Sidebar Container */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex h-screen w-64 flex-col justify-between border-r border-slate-800/80 bg-[#0A192F] text-white shadow-xl transition-transform duration-300 ease-in-out lg:static lg:h-full lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
         <div className="flex flex-col h-full overflow-hidden">
          {/* 1. Header Brand Logo & Title */}
          <div className="flex items-center justify-between px-4 py-4 border-b border-slate-800/80 shrink-0">
            <div className="flex items-center gap-3">
             </div>
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
            >
              <X size={20} />
            </button>
          </div>
         
          <nav className="flex-1 py-3 px-3 space-y-1 text-xs overflow-y-auto">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between px-3 py-2.5 rounded-xl font-medium transition-all group ${
                    isActive
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                      : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                  }`
                }
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="transition-transform group-hover:scale-110">
                    {item.icon}
                  </span>
                  <span className="truncate">{translateMenuLabel(item.label)}</span>
                </div>
                {item.badge && (
                  <span className="px-1.5 py-0.5 text-[10px] font-bold bg-rose-500 text-white rounded-full shadow-sm shadow-rose-500/30">
                    {item.badge}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

        </div>
      </aside>
    </>
  );
}