import React, { useEffect, useState } from "react";
import { useAuth } from "../../context/authContext";
import PreferenceControls from "../PreferenceControls.jsx";
import { useApp } from "../../context/AppContext.jsx";

const Navbar = ({ onOpenLogout }) => {
  const { user } = useAuth();
  const { translateMenuLabel, t } = useApp();
  const profileImage = user?.profileImage;
  const profileImageUrl = profileImage
    ? profileImage.startsWith("data:") || /^https?:\/\//i.test(profileImage)
      ? profileImage
      : `/uploads/${profileImage.split("/").filter(Boolean).pop()}`
    : "";
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [profileImageUrl]);

  return (
    // 🟢 የባክግራውንድ ከለር ወደ አረንጓዴ (Emerald/Green Theme) ተቀይሯል
    <header className="bg-emerald-950 text-white shadow-md border-b border-emerald-900">
      {/* Primary University Header Bar */}
      <div className="px-6 py-2.5 flex justify-between items-center bg-emerald-900 border-b border-emerald-800">
        <div className="flex items-center space-x-3">
          <img src="/src/assets/bdu-logo.png" alt="BDU Logo" className="w-10 h-10" />
          <div>
            <p className="text-sm md:text-base font-extrabold tracking-wider text-amber-400 uppercase">
              {t.universityName} {translateMenuLabel('Employee Clearance System')}
            </p>
          </div>
        </div>
         
        {/* Brand Title */}
        <div>
          {/* 🟢 ሎጊን ብሎ የገባውን ዩዘር ስም (user?.name) እዚህ እንዲያሳይ ተደርጓል */}
          <h1 className="text-lg font-bold text-cyan-300">
            {translateMenuLabel('Welcome')}, {user?.name || "Property Officer"}
          </h1>
        </div>

        {/* User Info & Actions */}
        <div className="flex items-center space-x-4">
          <PreferenceControls />
          <div className="text-right hidden sm:block">
            <span className="text-[10px] bg-emerald-900 text-cyan-200 border border-emerald-700 px-2 py-0.5 rounded-full font-mono">
              {user?.role || "Property Department"}
            </span>
          </div>

          {profileImageUrl && !imageError ? (
            <img
              src={profileImageUrl}
              alt={`${user?.name || "Property Officer"} profile`}
              onError={() => setImageError(true)}
              className="h-9 w-9 rounded-full border border-emerald-500/60 object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-emerald-500/60 bg-emerald-700 text-xs font-bold text-white">
              {(user?.name || "P").charAt(0).toUpperCase()}
            </div>
          )}

          <button
            onClick={onOpenLogout}
            className="text-xs text-rose-300 hover:text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 px-3 py-1.5 rounded transition flex items-center gap-1.5"
            title={translateMenuLabel('Logout')}
          >
            <span>🚪</span>
            <span className="hidden md:inline">{t.ui.common.logout}</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;