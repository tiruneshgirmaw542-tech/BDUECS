import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/authContext.jsx';
import { Bell, LogOut, User as UserIcon, ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PreferenceControls from '../PreferenceControls.jsx';
import { useApp } from '../../context/AppContext.jsx';

const resolveProfileImageUrl = (value) => {
  if (!value) return '';
  if (value.startsWith('data:') || /^https?:\/\//i.test(value)) return value;
  const filename = value.split('/').filter(Boolean).pop();
  return filename ? `/uploads/${filename}` : '';
};

const AcademicNavbar = ({ onMenuClick, onLogout }) => {
  const { user } = useAuth();
  const { translateMenuLabel, t } = useApp();
  const navigate = useNavigate();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [imageError, setImageError] = useState(false);
  const profileImageUrl = resolveProfileImageUrl(user?.profileImage);

  useEffect(() => {
    setImageError(false);
  }, [profileImageUrl]);

  return (
    <header className="bg-emerald-800 text-white px-6 py-3 flex justify-between items-center shadow-md border-b border-emerald-700">
      <div className="flex items-center space-x-4">
        <button
          type="button"
          aria-label="Open navigation menu"
          onClick={onMenuClick}
          className="rounded-lg p-2 text-emerald-100 hover:bg-emerald-700 lg:hidden"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>

        <div className="flex items-center space-x-3">
          <img src="/src/assets/bdu-logo.png" alt="BDU Logo" className="w-10 h-10" />
        </div>

        <div>
          <p className="text-sm font-bold tracking-wide uppercase">{t.universityName} {translateMenuLabel('Employee Clearance System')}</p>
        </div>

        <div>
          <span className="text-xs font-medium text-emerald-100">
            <h1 className="text-xs text-emerald-100 font-medium">{translateMenuLabel('Welcome')}, {user?.name || user?.fullName || user?.username || 'Academic Officer'}</h1>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <PreferenceControls />
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotificationsOpen((current) => !current)}
            aria-label="Open notifications"
            className="relative rounded-lg p-2 text-emerald-200 hover:bg-emerald-700 hover:text-white"
          >
            <Bell size={18} />
            <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-emerald-400 ring-2 ring-emerald-800" />
          </button>
          {notificationsOpen && (
            <div className="absolute right-0 top-11 w-72 rounded-xl border border-emerald-700 bg-emerald-900 p-3 shadow-2xl text-white z-50">
              <div className="flex items-center justify-between border-b border-emerald-800 pb-2">
                <p className="text-sm font-semibold">{translateMenuLabel('Notifications')}</p>
                <span className="text-[10px] text-emerald-300">2 unread</span>
              </div>
              <button
                type="button"
                onClick={() => navigate('/academic-dashboard/notifications')}
                className="mt-2 w-full rounded-lg p-2 text-left text-xs text-emerald-100 hover:bg-emerald-800"
              >
                Two clearance requests need academic review.
              </button>
              <button
                type="button"
                onClick={() => navigate('/academic-dashboard/history')}
                className="mt-1 w-full rounded-lg p-2 text-left text-xs text-emerald-100 hover:bg-emerald-800"
              >
                Approval history was updated today.
              </button>
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((current) => !current)}
            className="flex items-center gap-2 rounded-lg border border-emerald-700 bg-emerald-700/60 px-2.5 py-1.5 text-xs hover:bg-emerald-700"
          >
            <UserIcon size={14} className="text-emerald-300" />
            <span className="hidden max-w-28 truncate font-medium text-emerald-100 sm:block">
              {user?.name || 'Academic Officer'}
            </span>
            <ChevronDown size={14} className="text-emerald-300" />
          </button>
          {profileOpen && (
            <div className="absolute right-0 top-11 w-40 rounded-xl border border-emerald-700 bg-emerald-900 p-2 shadow-2xl text-white z-50">
              <button
                type="button"
                onClick={() => navigate('/academic-dashboard/profile')}
                className="w-full rounded-lg px-3 py-2 text-left text-xs text-emerald-100 hover:bg-emerald-800"
              >
                {t.ui.common.myProfile}
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full rounded-lg px-3 py-2 text-left text-xs text-rose-300 hover:bg-emerald-800"
              >
                {t.ui.common.logOut}
              </button>
            </div>
          )}
        </div>

        {profileImageUrl && !imageError ? (
          <img
            src={profileImageUrl}
            alt={`${user?.name || 'Academic Officer'} profile`}
            onError={() => setImageError(true)}
            className="h-9 w-9 rounded-full border border-emerald-500/60 object-cover"
          />
        ) : (
          <div className="flex h-9 w-9 items-center justify-center rounded-full border border-emerald-500/60 bg-emerald-700 text-xs font-bold text-white">
            {(user?.name || 'A').charAt(0).toUpperCase()}
          </div>
        )}

        <button
          type="button"
          onClick={onLogout}
          aria-label="Log out"
          className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:border-rose-400/60 hover:bg-rose-500/20 hover:text-white"
        >
          <LogOut size={15} />
          <span className="hidden sm:inline">{t.ui.common.logout}</span>
        </button>
      </div>
    </header>
  );
};

export default AcademicNavbar;
