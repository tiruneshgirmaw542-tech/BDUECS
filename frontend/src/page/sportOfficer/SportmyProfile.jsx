import React, { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, Award, Camera, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, LockKeyhole, Mail, MapPin, Phone, RefreshCw, Save, ShieldCheck, UserRound } from "lucide-react";
import API from "../../utils/api.jsx";
import { useAuth } from "../../context/authContext.jsx";
import { validateProfileForm } from "../../utils/profileValidation";

const EMPTY_FORM = { name: "", email: "", phone: "", address: "", currentPassword: "", newPassword: "", confirmPassword: "" };
const inputClass = "w-full rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100";
const getError = (error) => error.response?.data?.error || error.response?.data?.message || "Unable to update your profile.";
const formatDate = (value) => {
  if (!value) return "Not available";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not available" : date.toLocaleDateString();
};
const formatGender = (value) => {
  const gender = String(value || "").trim().toLowerCase();
  if (!gender) return "Not provided";
  if (gender === "male") return "Male";
  if (gender === "female") return "Female";
  if (gender === "prefer not to say" || gender === "prefernottosay") return "Prefer not to say";
  return gender === "other" ? "Other" : value;
};
const avatarFor = (value) => {
  if (!value) return null;
  const localPath = value.replace(/^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?/, "");
  if (/^https?:\/\//.test(localPath)) return localPath;
  const path = `/${localPath.replace(/^\/+/, "")}`.replace(/^\/public\/uploads\//, "/uploads/");
  return path.startsWith("/uploads/") ? path : `/uploads/${path.replace(/^\//, "")}`;
};
const Field = ({ label, icon: Icon, children }) => <label className="block text-xs font-semibold text-slate-600"><span className="mb-1.5 flex items-center gap-1.5">{Icon && <Icon size={14} className="text-emerald-600" />}{label}</span>{children}</label>;
const Readonly = ({ label, value, icon: Icon }) => <div><p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">{Icon && <Icon size={14} className="text-emerald-600" />}{label}</p><div className={`${inputClass} flex min-h-[42px] items-center justify-between bg-slate-50`}><span className="truncate">{value || "Not available"}</span><LockKeyhole size={14} className="text-slate-400" /></div></div>;

export default function SportMyProfile() {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState(user || {});
  const [form, setForm] = useState({ ...EMPTY_FORM, name: user?.name || "", email: user?.email || "", phone: user?.phone || "", address: user?.address || "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [visible, setVisible] = useState({ current: false, next: false, confirm: false });
  const avatarUrl = useMemo(() => {
    const url = avatarFor(profile.profileImage || user?.profileImage);
    return url ? `${url}${url.includes("?") ? "&" : "?"}v=${encodeURIComponent(profile.updatedAt || "latest")}` : null;
  }, [profile, user]);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const load = useCallback(async () => {
    try {
      setLoading(true); setError("");
      const response = await API.get("/profile");
      const loaded = { ...user, ...(response.data?.user || {}) };
      setProfile(loaded);
      setForm((current) => ({ ...current, name: loaded.name || current.name, email: loaded.email || current.email, phone: loaded.phone || current.phone, address: loaded.address || current.address || "" }));
    } catch (requestError) { setError(getError(requestError)); } finally { setLoading(false); }
  }, [user]);

  useEffect(() => { load(); }, [load]);

  const uploadPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 2 * 1024 * 1024) { setError("Choose a JPG, PNG, or WEBP image smaller than 2MB."); return; }
    try {
      setPhotoSaving(true); setError("");
      const data = new FormData(); data.append("profilePhoto", file);
      const response = await API.put("/profile/photo", data);
      const updated = { ...profile, ...response.data.user };
      setProfile(updated); login({ ...user, ...updated }); setMessage("Profile photo updated successfully.");
    } catch (requestError) { setError(getError(requestError)); } finally { setPhotoSaving(false); event.target.value = ""; }
  };

  const save = async (event) => {
    event.preventDefault();
    const validationError = validateProfileForm(form, { allowMissingDemographics: true });
    if (validationError) { setError(validationError); return; }
    if (form.newPassword && form.newPassword !== form.confirmPassword) { setError("New passwords do not match."); return; }
    try {
      setSaving(true); setError("");
      const { name, email, phone, address, currentPassword, newPassword } = form;
      const response = await API.put("/profile/update", { name, email, phone, address, currentPassword, newPassword });
      const updated = { ...profile, ...response.data.user };
      setProfile(updated); login({ ...user, ...updated }); setForm((current) => ({ ...current, currentPassword: "", newPassword: "", confirmPassword: "" })); setMessage("Sport profile updated successfully.");
    } catch (requestError) { setError(getError(requestError)); } finally { setSaving(false); }
  };

  const password = (field, label, key) => <Field label={label} icon={KeyRound}><div className="relative"><input type={visible[key] ? "text" : "password"} value={form[field]} onChange={(event) => update(field, event.target.value)} className={`${inputClass} pr-10`} placeholder="Optional" /><button type="button" aria-label={`Toggle ${label}`} onClick={() => setVisible((current) => ({ ...current, [key]: !current[key] }))} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400">{visible[key] ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></Field>;
  const displayName = form.name || profile.name || "Sport Officer";
  const initials = displayName.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "SO";

  if (loading) return <div className="flex min-h-[300px] items-center justify-center rounded-xl border bg-white text-sm text-slate-600"><Loader2 size={16} className="mr-2 animate-spin text-emerald-600" />Loading sport profile...</div>;

  return <div className="mx-auto max-w-6xl space-y-5 pb-6"><header className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-100 bg-white p-5 shadow-sm"><div><p className="text-xs text-emerald-700">Sport Directorate / Account</p><h1 className="mt-1 text-2xl font-bold text-slate-900">My Sport Profile</h1><p className="mt-1 text-xs text-slate-500">Manage your sport operations identity and account details.</p></div><button type="button" onClick={load} className="inline-flex items-center gap-2 rounded border bg-white px-3 py-2 text-xs"><RefreshCw size={14} /> Refresh</button></header>{error && <div role="alert" className="flex items-center gap-2 rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} />{error}</div>}{message && <div role="status" className="flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={17} />{message}</div>}
    <form onSubmit={save} className="space-y-4"><section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-col gap-5 md:flex-row md:items-center"><div className="flex flex-col items-center md:w-1/4"><div className="relative h-28 w-28 overflow-hidden rounded-full bg-emerald-50 ring-4 ring-emerald-100">{avatarUrl ? <img src={avatarUrl} alt="Sport profile" className="h-full w-full object-cover" onError={(event) => { event.currentTarget.style.display = "none"; }} /> : <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-emerald-700">{initials}</div>}<label className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-white"><Camera size={15} /><input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} disabled={photoSaving} className="hidden" /></label></div><label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700"><Camera size={14} />{photoSaving ? "Uploading..." : "Upload Photo"}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadPhoto} disabled={photoSaving} className="hidden" /></label><p className="mt-2 text-[10px] font-semibold uppercase text-slate-500">JPG, PNG, or WEBP up to 2MB</p></div><div className="grid flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"><Readonly label="Employee ID" value={profile.employeeId} icon={Award} /><Readonly label="Role" value={profile.role || "Sport Officer"} icon={ShieldCheck} /><Readonly label="Department" value={profile.department || "Sport Directorate"} icon={Award} /><Readonly label="Status" value={profile.status || "Active"} icon={ShieldCheck} /></div></div></section>
      <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]"><section className="rounded-xl border bg-white p-5 shadow-sm"><h2 className="mb-4 flex items-center gap-2 border-b pb-3 text-sm font-bold"><UserRound size={18} className="text-emerald-600" />1. Personal Information</h2><div className="grid gap-4 sm:grid-cols-2"><Field label="Full Name"><input required value={form.name} onChange={(event) => update("name", event.target.value)} className={inputClass} /></Field><Readonly label="Gender" value={formatGender(profile.gender)} icon={UserRound} /><Readonly label="Date of Birth" value={formatDate(profile.dateOfBirth || profile.dob)} icon={Award} /><Readonly label="Employment Status" value={profile.status || "Active"} icon={ShieldCheck} /></div></section><section className="rounded-xl border bg-white p-5 shadow-sm"><h2 className="mb-4 flex items-center gap-2 border-b pb-3 text-sm font-bold"><ShieldCheck size={18} className="text-emerald-600" />2. Account Information</h2><div className="space-y-4"><Readonly label="Username" value={profile.username} icon={UserRound} /><Readonly label="Email" value={profile.email} icon={Mail} /><Readonly label="Last Login" value={formatDate(profile.lastLogin)} icon={Phone} /></div></section></div>
      <div className="grid gap-4 xl:grid-cols-[1.1fr_1fr]"><section className="rounded-xl border bg-white p-5 shadow-sm"><h2 className="mb-4 flex items-center gap-2 border-b pb-3 text-sm font-bold"><Phone size={18} className="text-emerald-600" />3. Contact Information</h2><div className="space-y-4"><Field label="Phone Number"><input required value={form.phone} onChange={(event) => update("phone", event.target.value)} placeholder="09xxxxxxxx" className={inputClass} /></Field><Field label="Email Address"><input required type="email" value={form.email} onChange={(event) => update("email", event.target.value)} className={inputClass} /></Field><Field label="Address"><input value={form.address} onChange={(event) => update("address", event.target.value)} className={inputClass} /></Field></div></section><section className="rounded-xl border bg-white p-5 shadow-sm"><h2 className="mb-4 flex items-center gap-2 border-b pb-3 text-sm font-bold"><KeyRound size={18} className="text-emerald-600" />4. Security</h2><div className="space-y-4">{password("currentPassword", "Current Password", "current")}{password("newPassword", "New Password", "next")}{password("confirmPassword", "Confirm Password", "confirm")}</div></section></div>
      <section className="rounded-xl border bg-white p-5 shadow-sm"><h2 className="mb-4 flex items-center gap-2 border-b pb-3 text-sm font-bold"><MapPin size={18} className="text-emerald-600" />5. Sport Employment Information</h2><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><Readonly label="Directorate" value="Sport Directorate" icon={Award} /><Readonly label="Position" value={profile.designation || "Sport Officer"} icon={Award} /><Readonly label="Campus" value={profile.campus} icon={MapPin} /><Readonly label="Joined" value={formatDate(profile.employeeCreatedAt || profile.createdAt)} icon={Award} /></div></section><div className="flex justify-end border-t pt-4"><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} {saving ? "Saving..." : "Save Sport Profile"}</button></div>
    </form></div>;
}
