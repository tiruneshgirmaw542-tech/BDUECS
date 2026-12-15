import React, { useEffect, useState } from "react";
import { Bell, ChevronDown, LogOut, User as UserIcon } from "lucide-react";
import { useAuth } from "../../context/authContext.jsx";
import { useNavigate } from "react-router-dom";
import API from "../../utils/api.jsx";
import bduLogo from "../../assets/bdu-logo.png";
import PreferenceControls from "../PreferenceControls.jsx";
import { useApp } from "../../context/AppContext.jsx";

const resolveProfileImageUrl = (value) => {
	if (!value) return "";
	if (value.startsWith("data:") || /^https?:\/\//i.test(value)) return value;
	const localPath = value.replace(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/, "");
	const path = `/${localPath.replace(/^\/+/, "")}`.replace(/^\/public\/uploads\//, "/uploads/");
	return path.startsWith("/uploads/") ? path : `/uploads/${path.replace(/^\//, "")}`;
};

const SportNavbar = ({ onMenuClick, onLogout }) => {
	const { user } = useAuth();
	const { translateMenuLabel, t } = useApp();
	const navigate = useNavigate();
	const [notificationsOpen, setNotificationsOpen] = useState(false);
	const [profileOpen, setProfileOpen] = useState(false);
	const [profileImage, setProfileImage] = useState(user?.profileImage || "");
	const [imageError, setImageError] = useState(false);
	const userName = user?.name || user?.fullName || user?.username || "Sport Officer";
	const profileImageUrl = resolveProfileImageUrl(profileImage);

	useEffect(() => {
		if (user?.profileImage) {
			setProfileImage(user.profileImage);
			return;
		}

		let cancelled = false;
		API.get("/profile")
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
		<header className="flex items-center justify-between border-b border-emerald-700 bg-emerald-800 px-4 py-3 text-white shadow-md sm:px-6">
			<div className="flex min-w-0 items-center gap-3 sm:gap-4">
				<button type="button" aria-label="Open navigation menu" onClick={onMenuClick} className="rounded-lg p-2 text-emerald-100 hover:bg-emerald-700 lg:hidden">
					<span className="block h-5 w-5 text-lg leading-4">☰</span>
				</button>
				<img src={bduLogo} alt="BDU Logo" className="h-10 w-10 shrink-0 rounded-full bg-white p-1" />
				<div className="min-w-0"><p className="truncate text-xs font-bold uppercase tracking-wide sm:text-sm">{t.universityName} {translateMenuLabel("Employee Clearance System")}</p><p className="text-[10px] font-medium text-emerald-100 sm:text-xs">{translateMenuLabel("Sport Directorate")}</p></div>
			</div>

			<div className="flex items-center gap-2 sm:gap-3">
				<PreferenceControls />
				<div className="relative">
					<button type="button" onClick={() => setNotificationsOpen((current) => !current)} aria-label="Open notifications" className="relative rounded-lg p-2 text-emerald-200 hover:bg-emerald-700 hover:text-white">
						<Bell size={18} />
						<span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-amber-300 ring-2 ring-emerald-800" />
					</button>
					{notificationsOpen && <div className="absolute right-0 top-11 z-50 w-72 rounded-xl border border-emerald-700 bg-emerald-900 p-3 text-white shadow-2xl"><div className="flex items-center justify-between border-b border-emerald-800 pb-2"><p className="text-sm font-semibold">{translateMenuLabel("Notifications")}</p><span className="text-[10px] text-emerald-300">2 unread</span></div><button type="button" onClick={() => navigate("/sport-dashboard/notifications")} className="mt-2 w-full rounded-lg p-2 text-left text-xs text-emerald-100 hover:bg-emerald-800">A clearance request needs sport review.</button><button type="button" onClick={() => navigate("/sport-dashboard/history")} className="mt-1 w-full rounded-lg p-2 text-left text-xs text-emerald-100 hover:bg-emerald-800">Clearance history was updated today.</button></div>}
				</div>

				<div className="relative">
					<button type="button" onClick={() => setProfileOpen((current) => !current)} className="flex items-center gap-2 rounded-lg border border-emerald-700 bg-emerald-700/60 px-2.5 py-1.5 text-xs hover:bg-emerald-700"><UserIcon size={14} className="text-emerald-300" /><span className="hidden max-w-28 truncate font-medium text-emerald-100 sm:block">{userName}</span><ChevronDown size={14} className="text-emerald-300" /></button>
					{profileOpen && <div className="absolute right-0 top-11 z-50 w-40 rounded-xl border border-emerald-700 bg-emerald-900 p-2 text-white shadow-2xl"><button type="button" onClick={() => navigate("/sport-dashboard/profile")} className="w-full rounded-lg px-3 py-2 text-left text-xs text-emerald-100 hover:bg-emerald-800">{t.ui.common.myProfile}</button><button type="button" onClick={onLogout} className="w-full rounded-lg px-3 py-2 text-left text-xs text-rose-300 hover:bg-emerald-800">{t.ui.common.logOut}</button></div>}
				</div>
				{profileImageUrl && !imageError ? (
					<img src={profileImageUrl} alt={`${userName} profile`} onError={() => setImageError(true)} className="h-9 w-9 rounded-full border border-emerald-500 object-cover" />
				) : (
					<div className="flex h-9 w-9 items-center justify-center rounded-full border border-emerald-500 bg-emerald-700 text-xs font-bold text-white">
						{userName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase()}
					</div>
				)}

				<button type="button" onClick={onLogout} aria-label={translateMenuLabel("Log out")} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-200 transition hover:border-rose-400/60 hover:bg-rose-500/20 hover:text-white"><LogOut size={15} /><span className="hidden sm:inline">{t.ui.common.logout}</span></button>
			</div>
		</header>
	);
};

export default SportNavbar;
