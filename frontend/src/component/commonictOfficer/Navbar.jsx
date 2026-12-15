import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/authContext.jsx";
import PreferenceControls from "../PreferenceControls.jsx";
import { useApp } from "../../context/AppContext.jsx";

const resolveProfileImageUrl = (value) => {
  if (!value) return "";
  if (value.startsWith("data:") || /^https?:\/\//i.test(value)) return value;
  const filename = value.split("/").filter(Boolean).pop();
  return filename ? `/uploads/${filename}` : "";
};

const Navbar = ({ user: propUser }) => {
  const navigate = useNavigate();
  const { user: authUser } = useAuth();
  const { translateMenuLabel, t } = useApp();
  const user = propUser || authUser;
  const profileImageUrl = resolveProfileImageUrl(user?.profileImage);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [profileImageUrl]);

  return (
    <header className="bg-emerald-900 text-white shadow-md border-b border-emerald-800">
      {/* Primary University Header Bar - 🟢 Background Green (bg-emerald-950) */}
      <div className="px-6 py-2.5 flex justify-between items-center bg-emerald-950 border-b border-emerald-800">
        <div className="flex items-center space-x-3">
          <img src="/src/assets/bdu-logo.png" alt="BDU Logo" className="w-10 h-10" />
          <div>
            <h1 className="text-sm md:text-base font-extrabold tracking-wider text-amber-400 uppercase">
              {t.universityName} {translateMenuLabel('Employee Clearance System')}
            </h1>
          </div>
        </div>
        <div className="flex items-center space-x-4">
          <PreferenceControls />
          {/* 🟢 የተጠቃሚው ስም እና ሮል ከ ዳታ/ሎካል ስቶሬጅ የሚመጣበት */}
          <div className="text-right">
            <span className="block text-sm font-semibold text-white">{user?.name || "ICT Officer"}</span>
            <span className="block text-xs font-medium text-emerald-300 capitalize">
              {String(user?.role || "ict_officer").replaceAll("_", " ")}
            </span>
          </div>
          {profileImageUrl && !imageError ? (
            <img
              src={profileImageUrl}
              alt={`${user?.name || "ICT Officer"} profile`}
              onError={() => setImageError(true)}
              className="h-9 w-9 rounded-full border border-emerald-500/60 object-cover"
            />
          ) : (
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-emerald-500/60 bg-emerald-700 text-xs font-bold text-white">
              {(user?.name || "I").charAt(0).toUpperCase()}
            </div>
          )}
          <button
            onClick={() => {
              localStorage.removeItem("user"); // ሉጋውት ሲደረግ ዴታውን ማጽዳት
              navigate('/login');
            }}
            className="bg-rose-600 hover:bg-rose-700 text-white text-xs px-3 py-1.5 rounded font-medium transition"
          >
            {t.ui.common.logout}
          </button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;