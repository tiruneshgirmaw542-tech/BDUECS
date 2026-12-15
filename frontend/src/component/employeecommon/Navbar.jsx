import React, { useEffect, useState } from 'react';
import { Menu, LogOut, Bell } from 'lucide-react';
import PreferenceControls from '../PreferenceControls.jsx';
import { useApp } from '../../context/AppContext.jsx';

const resolveProfileImageUrl = (value) => {
  if (!value) return '';
  if (value.startsWith('data:') || /^https?:\/\//i.test(value)) return value;
  const filename = value.split('/').filter(Boolean).pop();
  return filename ? `/uploads/${filename}` : '';
};

export default function Navbar({ setSidebarOpen, onOpenLogoutModal, user }) {
  const { translateMenuLabel, t } = useApp();
  const [imageError, setImageError] = useState(false);
  const profileImageUrl = resolveProfileImageUrl(user?.profileImage);

  useEffect(() => {
    setImageError(false);
  }, [profileImageUrl]);

  return (
    <header className="bg-emerald-950 text-white shadow-md border-b border-emerald-900 sticky top-0 z-50">
      {/* Primary University Header Bar */}
      <div className="grid min-h-16 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-emerald-800 bg-emerald-900 px-4 py-2.5 sm:px-6">
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="lg:hidden p-2 hover:bg-emerald-800 rounded-lg transition text-emerald-200"
            aria-label={translateMenuLabel('Toggle sidebar')}
          >
            <Menu className="w-6 h-6" />
          </button>
          
          <img src="/src/assets/bdu-logo.png" alt="BDU Logo" className="w-10 h-10 object-contain" />
          <div>
            <h1 className="text-sm md:text-base font-extrabold tracking-wider text-amber-400 uppercase">
              {t.universityName} {translateMenuLabel('Employee Clearance System')}
            </h1>
          </div>
        </div>

        <div className="hidden justify-center md:flex">
          <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-100 sm:text-sm">
            {translateMenuLabel('Welcome')}, {user?.name || 'Employee'}
          </h2>
        </div>

        <div className="flex items-center justify-end gap-2 sm:gap-4">
          <PreferenceControls />
          {/* Notification Icon */}
          <button className="relative p-2 rounded-full hover:bg-emerald-800 text-emerald-200 hover:text-white transition">
            <Bell size={18} />
            <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full" />
          </button>

          {/* User Info */}
          <div className="text-right hidden sm:block">
            <p className="text-xs font-semibold text-emerald-100">{user?.name || 'Employee'}</p>
            <p className="text-[10px] text-emerald-300">{user?.employeeId || user?.empId || 'Employee ID unavailable'}</p>
          </div>

          {profileImageUrl && !imageError ? (
            <img
              src={profileImageUrl}
              alt={`${user.name || 'Employee'} profile`}
              className="w-8 h-8 rounded-full border border-emerald-500/60 object-cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="flex h-8 w-8 items-center justify-center rounded-full border border-emerald-500/60 bg-emerald-700 text-xs font-bold text-white shadow-sm">
              {(user?.name || 'E').charAt(0).toUpperCase()}
            </div>
          )}

          {/* Logout Button */}
          <button
            onClick={onOpenLogoutModal}
            className="hidden md:inline-flex items-center gap-2 rounded-lg bg-rose-600 hover:bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white transition shadow-sm"
          >
            <LogOut size={14} />
            <span>{t.ui.common.logout}</span>
          </button>
        </div>
      </div>
    </header>
  );
}