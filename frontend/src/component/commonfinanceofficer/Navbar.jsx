import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/authContext';
import { Menu, LogOut } from 'lucide-react';
import API from '../../utils/api.jsx';
import PreferenceControls from '../PreferenceControls.jsx';
import { useApp } from '../../context/AppContext.jsx';

const resolveProfileImageUrl = (value) => {
  if (!value) return '';
  if (value.startsWith('data:') || /^https?:\/\//i.test(value)) return value;
  const imagePath = value.replace(/^\/+/, '').replace(/^uploads\/+/, '');
  return imagePath ? `/uploads/${imagePath}` : '';
};

export default function Navbar({ title = "FINANCE DASHBOARD", onMenuClick, onLogout }) {
  const { user } = useAuth();
  const { translateMenuLabel, t } = useApp();
  const [profileImage, setProfileImage] = useState(user?.profileImage || '');
  const [imageError, setImageError] = useState(false);
  const profileImageUrl = resolveProfileImageUrl(profileImage);

  useEffect(() => {
    if (user?.profileImage) {
      setProfileImage(user.profileImage);
      return;
    }

    let cancelled = false;
    API.get('/profile')
      .then((response) => {
        const image = response.data?.user?.profileImage;
        if (!cancelled && image) setProfileImage(image);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [user?.profileImage]);

  useEffect(() => {
    setImageError(false);
  }, [profileImageUrl]);

  return (
    <header className="bg-emerald-900 text-white shadow-md border-b border-emerald-800">
      {/* Primary University Header Bar */}
      <div className="flex items-center justify-between border-b border-emerald-800 bg-emerald-900 px-4 py-2.5 sm:px-6">
        <div className="flex min-w-0 items-center space-x-3">
          <button 
            type="button" 
            onClick={onMenuClick} 
            aria-label={translateMenuLabel('Open navigation menu')}
            className="rounded-lg p-2 text-emerald-200 hover:bg-emerald-800 hover:text-white lg:hidden"
          >
            <Menu size={18} />
          </button>
          <img src="/src/assets/bdu-logo.png" alt="BDU Logo" className="w-10 h-10" />
          <div>
            <h1 className="truncate text-sm font-extrabold uppercase tracking-wider text-amber-400 md:text-base">
              {t.universityName} {translateMenuLabel('Employee Clearance System')}
            </h1>
          </div>
        </div>

        {/* Dashboard Title / Welcome Message Centered */}
        <div className="flex-1 px-4 text-center hidden md:block">
          <h2 className="text-xs sm:text-sm font-bold tracking-wider uppercase text-emerald-100">
            {translateMenuLabel(title)}
          </h2>
        </div>

        <div className="flex items-center space-x-2 sm:space-x-4">
          <PreferenceControls />
          <div className="text-right hidden sm:block">
            <p className="text-xs font-semibold">{user?.name || 'Finance Officer'}</p>
            <p className="text-[10px] text-emerald-200">{user?.email || 'finance@bdu.edu.et'}</p>
          </div>
          {profileImageUrl && !imageError ? (
            <img
              src={profileImageUrl}
              alt={`${user?.name || 'Finance Officer'} profile`}
              onError={() => setImageError(true)}
              className="h-9 w-9 rounded-full border-2 border-emerald-500 object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-emerald-500 bg-emerald-700 text-xs font-bold">
              {user?.name?.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase() || 'FN'}
            </div>
          )}
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300/40 bg-emerald-800/60 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700"
          >
            <LogOut size={14} /> {t.ui.common.logout}
          </button>
        </div>
      </div>
    </header>
  );
}