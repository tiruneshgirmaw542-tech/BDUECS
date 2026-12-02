import React, { useEffect, useMemo, useState } from "react";
import { AlertCircle, BriefcaseBusiness, Camera, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, LockKeyhole, Mail, MapPin, Phone, ShieldCheck, UserRound } from "lucide-react";
import API from "../../utils/api";
import { useAuth } from "../../context/authContext";
import { validateProfileForm } from "../../utils/profileValidation";

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  address: "",
  gender: "",
  dateOfBirth: "",
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
};

const formatDate = (value, withTime = false) => {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return date.toLocaleString([], withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" });
};

const getRoleLabel = (role) => {
  const normalized = String(role || "").replace(/[_-]/g, " ").trim();
  return normalized ? normalized.replace(/\b\w/g, (char) => char.toUpperCase()) : "Property Officer";
};

const toDateInputValue = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const normalizeGender = (value) => {
  const normalized = String(value || "").trim().toLowerCase().replace(/[_-]+/g, " ");
  const genders = {
    male: "Male",
    female: "Female",
    other: "Other",
    "prefer not to say": "Prefer not to say",
    prefernottosay: "Prefer not to say",
  };
  return genders[normalized] || "";
};

const getProfileImage = (profileImage) => {
  if (!profileImage) return null;
  if (profileImage.startsWith("data:")) return profileImage;

  try {
    const imageUrl = new URL(profileImage, window.location.origin);
    if (imageUrl.origin !== window.location.origin) return profileImage;

    const imagePath = imageUrl.pathname.replace(/\\/g, "/");
    const uploadPath = imagePath.startsWith("/uploads/")
      ? imagePath
      : `/uploads/${imagePath.split("/").filter(Boolean).pop() || ""}`;

    return `${uploadPath}${imageUrl.search}${imageUrl.hash}`;
  } catch {
    return null;
  }
};

const Field = ({ label, icon: Icon, children, className = "" }) => (
  <label className={`block text-xs font-semibold text-slate-600 ${className}`}>
    <span className="mb-1.5 flex items-center gap-1.5">
      {Icon && <Icon size={14} className="text-sky-600" />}
      {label}
    </span>
    {children}
  </label>
);

const inputClass =
  "w-full rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-700 outline-none transition focus:border-sky-500 focus:ring-2 focus:ring-sky-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500";

const ReadOnlyField = ({ label, value, icon: Icon, status = false }) => (
  <div className="min-w-0">
    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
      {Icon && <Icon size={14} className="text-sky-600" />}
      {label}
    </p>
    <div className={`${inputClass} flex min-h-[42px] items-center justify-between gap-2`}>
      {status ? (
        <span className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{value || "Active"}</span>
      ) : (
        <span className="truncate">{value || "Not available"}</span>
      )}
      <LockKeyhole size={14} className="shrink-0 text-slate-400" />
    </div>
  </div>
);

const MyProfile = () => {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState(user || {});
  const [form, setForm] = useState({
    ...EMPTY_FORM,
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
    address: user?.address || "",
    gender: normalizeGender(user?.gender),
    dateOfBirth: toDateInputValue(user?.dateOfBirth || user?.dob),
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showPasswords, setShowPasswords] = useState({ current: false, next: false, confirm: false });

  const avatarUrl = useMemo(() => getProfileImage(profile?.profileImage || user?.profileImage), [profile, user]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await API.get("/profile");
        const loadedProfile = response.data?.user || {};
        const mergedProfile = { ...user, ...loadedProfile };
        setProfile(mergedProfile);
        setForm((current) => ({
          ...current,
          name: loadedProfile.name || current.name || user?.name || "",
          email: loadedProfile.email || current.email || user?.email || "",
          phone: loadedProfile.phone || current.phone || user?.phone || "",
          address: loadedProfile.address || user?.address || current.address || "",
          gender: normalizeGender(loadedProfile.gender || user?.gender || current.gender),
          dateOfBirth: toDateInputValue(loadedProfile.dateOfBirth || loadedProfile.dob || user?.dateOfBirth || user?.dob || current.dateOfBirth),
        }));
      } catch (requestError) {
        console.error("Fetch profile failed:", requestError);
        setError(requestError.response?.data?.error || "Unable to load your profile information.");
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [user]);

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const selectPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please upload a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Profile image must be smaller than 2MB.");
      return;
    }

    try {
      setPhotoSaving(true);
      setError("");
      setMessage("");
      const data = new FormData();
      data.append("profilePhoto", file);
      const response = await API.put("/profile/photo", data);
      const updatedProfile = { ...profile, ...response.data.user };
      setProfile(updatedProfile);
      login({ ...user, ...updatedProfile });
      setAvatarFailed(false);
      setMessage("Profile photo updated successfully.");
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Unable to update profile photo.");
    } finally {
      setPhotoSaving(false);
      event.target.value = "";
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();

    const validationError = validateProfileForm(form, { allowMissingDemographics: true });
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        address: form.address,
        gender: form.gender,
        dateOfBirth: form.dateOfBirth,
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      };

      const response = await API.put("/profile/update", payload);
      const updatedProfile = { ...profile, ...response.data.user };
      setProfile(updatedProfile);
      login({ ...user, ...updatedProfile });
      setForm((current) => ({ ...current, currentPassword: "", newPassword: "", confirmPassword: "" }));
      setMessage("Profile updated successfully.");
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Unable to update your profile.");
    } finally {
      setSaving(false);
    }
  };

  const passwordField = (field, label, key, placeholder) => (
    <Field label={label} icon={KeyRound}>
      <div className="relative">
        <input
          type={showPasswords[key] ? "text" : "password"}
          value={form[field]}
          onChange={(event) => updateField(field, event.target.value)}
          placeholder={placeholder}
          className={`${inputClass} pr-10`}
        />
        <button
          type="button"
          aria-label={`Toggle ${label}`}
          onClick={() => setShowPasswords((current) => ({ ...current, [key]: !current[key] }))}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-sky-600"
        >
          {showPasswords[key] ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </Field>
  );

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-600 shadow-sm">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Loader2 size={16} className="animate-spin text-sky-600" />
          Loading profile...
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-6">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
         
          <h1 className="mt-1 text-3xl font-bold text-slate-900">My Profile</h1>
         
        </div>
        <span className="inline-flex items-center gap-2 self-start rounded-full bg-sky-100 px-3 py-1.5 text-xs font-semibold text-sky-700 ring-1 ring-sky-200 sm:self-auto">
          <UserRound size={14} />
          {getRoleLabel(profile.role || user?.role || "property_officer")}
        </span>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {message && (
        <div role="status" className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          <CheckCircle2 size={17} />
          {message}
        </div>
      )}

      <form onSubmit={saveProfile} className="space-y-4">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center">
            <div className="flex flex-col items-center md:w-1/4">
              <div className="relative h-28 w-28 overflow-hidden rounded-full bg-sky-50 ring-4 ring-sky-100">
                {avatarUrl && !avatarFailed ? (
                  <img src={avatarUrl} alt="Profile" onError={() => setAvatarFailed(true)} className="h-full w-full object-cover" />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-2xl font-bold text-sky-700">
                    {(form.name || profile.name || "PO").slice(0, 2).toUpperCase()}
                  </div>
                )}
                <label className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-sky-600 text-white ring-2 ring-white transition hover:bg-sky-700" title="Change profile photo">
                  <Camera size={15} />
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} disabled={photoSaving} className="hidden" />
                </label>
              </div>
              <p className="mt-2 text-center text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {photoSaving ? "Uploading..." : "Profile Photo"}
              </p>
            </div>

            <div className="grid flex-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <ReadOnlyField label="Employee ID" value={profile.employeeId || user?.employeeId || "Property Officer"} icon={BriefcaseBusiness} />
              <ReadOnlyField label="Role" value={getRoleLabel(profile.role || user?.role || "property_officer")} icon={ShieldCheck} />
              <ReadOnlyField label="Department" value={profile.department || user?.department || "Property Department"} icon={BriefcaseBusiness} />
              <ReadOnlyField label="Account Status" value={profile.status || user?.status || "Active"} icon={ShieldCheck} status />
            </div>
          </div>
        </section>

        <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-bold text-slate-800">
              <UserRound size={18} className="text-sky-600" />
              1. Personal Information
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full Name">
                <input value={form.name} onChange={(event) => updateField("name", event.target.value)} className={inputClass} required />
              </Field>
              <ReadOnlyField label="Gender" value={normalizeGender(profile.gender || form.gender)} icon={UserRound} />
              <ReadOnlyField label="Date of Birth" value={formatDate(profile.dateOfBirth || profile.dob || form.dateOfBirth)} icon={UserRound} />
              <Field label="Employee Status">
                <input value={profile.status || user?.status || "Active"} readOnly className={`${inputClass} bg-slate-50`} />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-bold text-slate-800">
              <ShieldCheck size={18} className="text-sky-600" />
              4. Account Information
            </h2>
            <div className="space-y-4">
              <ReadOnlyField label="Username" value={profile.username || user?.username || "property.officer"} icon={UserRound} />
              <ReadOnlyField label="Email" value={profile.email || user?.email || "Not available"} icon={Mail} />
              <ReadOnlyField label="Last Login" value={formatDate(profile.lastLogin || user?.lastLogin, true)} icon={Phone} />
              <ReadOnlyField label="Account Created" value={formatDate(profile.createdAt || user?.createdAt, true)} icon={BriefcaseBusiness} />
            </div>
          </section>
        </div>

        <div className="grid gap-4 xl:grid-cols-[1.1fr_1fr]">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-bold text-slate-800">
              <Phone size={18} className="text-sky-600" />
              2. Contact Information
            </h2>
            <div className="grid gap-4">
              <Field label="Phone Number">
                <input value={form.phone} onChange={(event) => updateField("phone", event.target.value)} className={inputClass} />
              </Field>
              <Field label="Email Address">
                <input type="email" value={form.email} onChange={(event) => updateField("email", event.target.value)} className={inputClass} required />
              </Field>
              <Field label="Address">
                <input value={form.address} onChange={(event) => updateField("address", event.target.value)} className={inputClass} />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-bold text-slate-800">
              <KeyRound size={18} className="text-sky-600" />
              3. Security
            </h2>
            <div className="space-y-4">
              {passwordField("currentPassword", "Current Password", "current", "Enter current password")}
              {passwordField("newPassword", "New Password", "next", "Enter new password")}
              {passwordField("confirmPassword", "Confirm New Password", "confirm", "Confirm new password")}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-sky-600 to-sky-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:from-sky-700 hover:to-sky-800 disabled:opacity-60"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}
                Update Password & Profile
              </button>
            </div>
          </section>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-bold text-slate-800">
            <MapPin size={18} className="text-sky-600" />
            5. Employment Information
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <ReadOnlyField label="Department" value={profile.department || user?.department || "Property Department"} icon={BriefcaseBusiness} />
            <ReadOnlyField label="Position / Job Title" value={profile.designation || user?.designation || "Property Officer"} icon={BriefcaseBusiness} />
            <ReadOnlyField label="Employment Type" value={profile.employeeType || "Full Time"} icon={BriefcaseBusiness} />
            <ReadOnlyField label="Employment Date" value={formatDate(profile.employeeCreatedAt || profile.createdAt || user?.createdAt)} icon={BriefcaseBusiness} />
          </div>
        </section>
      </form>
    </div>
  );
};

export default MyProfile;