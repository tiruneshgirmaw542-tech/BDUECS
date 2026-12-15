import React, { useEffect, useState } from 'react';
import { Bell, LogOut } from 'lucide-react';
import { useAuth } from '../../context/authContext.jsx';
import PreferenceControls from '../PreferenceControls.jsx';
import { useApp } from '../../context/AppContext.jsx';

const resolveProfileImageUrl = (value) => {
  if (!value) return '';
  if (value.startsWith('data:') || /^https?:\/\//i.test(value)) return value;
  const filename = value.split('/').filter(Boolean).pop();
  return filename ? `/uploads/${filename}` : '';
};

const Navbar = ({ onLogoutClick, user: propUser }) => {
  const { user: authUser } = useAuth();
  const { translateMenuLabel, t } = useApp();
  const user = propUser || authUser;
  const profileImageUrl = resolveProfileImageUrl(user?.profileImage);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [profileImageUrl]);

  return (
    <header className="bg-emerald-950 text-white shadow-md border-b border-emerald-900">
      {/* Primary University Header Bar */}
      <div className="px-6 py-2.5 flex justify-between items-center bg-emerald-900 border-b border-emerald-800">
        <div className="flex items-center space-x-3">
          <img src="/src/assets/bdu-logo.png" alt="BDU Logo" className="w-10 h-10 object-contain" />
          <div>
            <h1 className="text-sm md:text-base font-extrabold tracking-wider text-amber-400 uppercase">
              {t.universityName} {translateMenuLabel('Employee Clearance System')}
            </h1>
          </div>
       
        </div>

        {/* User Info & Quick Actions */}
        <div className="flex items-center space-x-4">
          <PreferenceControls />
          <div className="hidden md:flex items-center space-x-2 bg-emerald-950/60 px-3 py-1.5 rounded-lg border border-emerald-800/40">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-xs font-medium text-emerald-100">
              {translateMenuLabel('Welcome')}, <span className="font-semibold text-white">{user?.name || user?.email || 'User'}</span>
            </span> 
          </div>

          {/* Notifications Button */}
          <button 
            aria-label={translateMenuLabel('Open notifications')}
            className="p-2 text-emerald-200 hover:text-white hover:bg-emerald-800/60 rounded-full transition-colors relative"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-amber-400 rounded-full"></span>
          </button>

          {profileImageUrl && !imageError ? (
            <img
              src={profileImageUrl}
              alt={`${user?.name || 'Department Head'} profile`}
              onError={() => setImageError(true)}
              className="h-9 w-9 rounded-full border border-emerald-500/60 object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-emerald-500/60 bg-emerald-700 text-xs font-bold text-white">
              {(user?.name || 'D').charAt(0).toUpperCase()}
            </div>
          )}

          {/* Quick Logout Trigger */}
          <button
            onClick={onLogoutClick}
            className="flex items-center space-x-2 px-4 py-2 text-sm font-semibold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-all duration-200 shadow-md hover:shadow-lg"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.ui.common.logout}</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;