import React, { useEffect, useState } from "react";
import { Bell, ChevronDown, LogOut, UserRound } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/authContext.jsx";
import API from "../../utils/api.jsx";
import bduLogo from "../../assets/bdu-logo.png";
import PreferenceControls from "../../component/PreferenceControls.jsx";
import { useApp } from "../../context/AppContext.jsx";

export default function ResearchNavbar({ onMenuClick, onLogout }) {
  const { user } = useAuth();
  const { translateMenuLabel, t } = useApp();
  const navigate = useNavigate();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileImage, setProfileImage] = useState("");
  const userName = user?.name || user?.fullName || user?.username || "Directorate Officer";

  useEffect(() => {
    API.get("/profile").then((response) => setProfileImage(response.data?.user?.profileImage || "")).catch(() => {});
  }, []);

  const resolvedProfileImage = profileImage
    ? (/^https?:\/\//i.test(profileImage) || profileImage.startsWith("data:")
        ? profileImage
        : `/uploads/${profileImage.split("/").filter(Boolean).pop()}`)
    : "";

  return (
    <header className="flex h-[68px] items-center justify-between bg-teal-800 px-4 text-white shadow-md sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" aria-label="Open navigation menu" onClick={onMenuClick} className="rounded p-2 lg:hidden">☰</button>
        <img src={bduLogo} alt="BDU" className="h-10 w-10 rounded-full bg-white p-1" />
        <div className="min-w-0"><p className="truncate text-xs font-bold sm:text-sm">{t.universityName} {translateMenuLabel("Employee Clearance System")}</p><p className="truncate text-[10px] text-blue-200 sm:text-xs">{translateMenuLabel("Research and Community Engagement Directorate")}</p></div>
      </div>
      <div className="flex items-center gap-2">
        <PreferenceControls />
        <div className="relative">
          <button type="button" onClick={() => setNotificationsOpen((value) => !value)} className="relative rounded p-2"><Bell size={18} /><span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-rose-500" /></button>
          {notificationsOpen && <div className="absolute right-0 top-11 z-50 w-72 rounded-lg border bg-white p-3 text-slate-700 shadow-xl"><button type="button" onClick={() => navigate("/research-community/notifications")} className="w-full rounded p-2 text-left text-xs hover:bg-slate-50">{translateMenuLabel("Clearance and directorate updates")}</button></div>}
        </div>
        <div className="relative">
          <button type="button" onClick={() => setProfileOpen((value) => !value)} className="flex items-center gap-2 rounded border border-blue-700 px-2 py-1.5 text-xs"><span className="hidden sm:block">{userName}</span><ChevronDown size={13} /></button>
          {profileOpen && <div className="absolute right-0 top-11 z-50 w-40 rounded-lg border bg-white p-2 text-slate-700 shadow-xl"><button type="button" onClick={() => navigate("/research-community/profile")} className="flex w-full items-center gap-2 rounded px-3 py-2 text-xs hover:bg-slate-50"><UserRound size={14} />{t.ui.common.myProfile}</button><button type="button" onClick={onLogout} className="flex w-full items-center gap-2 rounded px-3 py-2 text-xs text-rose-600 hover:bg-rose-50"><LogOut size={14} />{t.ui.common.logOut}</button></div>}
        </div>
        {resolvedProfileImage ? <img src={resolvedProfileImage} alt="" className="h-9 w-9 rounded-full object-cover" /> : <div className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-xs font-bold">{userName.slice(0, 2).toUpperCase()}</div>}
        <button type="button" onClick={onLogout} className="hidden items-center gap-1 rounded border border-rose-400/40 px-3 py-2 text-xs font-semibold text-rose-200 sm:flex"><LogOut size={14} />{t.ui.common.logout}</button>
      </div>
    </header>
  );
}
