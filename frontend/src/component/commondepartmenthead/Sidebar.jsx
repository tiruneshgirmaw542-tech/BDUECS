import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileCheck,
  Users,
  Bell,
  History,
  FileText,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.jsx';

const Sidebar = () => {
  const { translateMenuLabel } = useApp();

  const menuItems = [
    { name: 'Dashboard', path: '/dept-head/dashboard', icon: LayoutDashboard },
    { name: 'Clearance Requests', path: '/dept-head/requests', icon: FileCheck },
    { name: ' Employees', path: '/dept-head/employees', icon: Users },
  

    { name: 'clearance History', path: '/dept-head/history', icon: History },
    
    { name: 'Notifications', path: '/dept-head/notifications', icon: Bell },
    
    { name: 'Reports', path: '/dept-head/reports', icon: FileText },
    { name: 'Profile', path: '/dept-head/profile', icon: User },
   
  ];

  return (
    <aside className="h-full w-64 shrink-0 bg-[#0f172a] text-slate-300 flex flex-col justify-between border-r border-slate-800 select-none">
      <div>
        

        {/* Navigation Links */}
        <nav className="p-3 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-teal-600/20 text-teal-400 font-semibold border-l-4 border-teal-500 rounded-l-none'
                      : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{translateMenuLabel(item.name)}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

    </aside>
  );
};

export default Sidebar;