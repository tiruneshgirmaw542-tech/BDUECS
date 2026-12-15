import React, { useEffect, useState } from "react";
import { AlertCircle, Camera, CheckCircle2, Mail, MapPin, Phone, Save, UserRound, X } from "lucide-react";
import API from "../../utils/api.jsx";
import { useAuth } from "../../context/authContext.jsx";
import { validateProfileForm } from "../../utils/profileValidation";

const emptyForm = {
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

const resolveProfileImageUrl = (value) => {
  if (!value) return "";
  if (value.startsWith("data:") || /^https?:\/\//i.test(value)) return value;
  const filename = value.split("/").filter(Boolean).pop();
  return filename ? `/uploads/${filename}` : "";
};

const inputClass =
  "w-full rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

export default function ResearchProfile() {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState(user || {});
  const [form, setForm] = useState({
    ...emptyForm,
    name: user?.name || "",
    email: user?.email || "",
    phone: user?.phone || "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const [profileResponse, employeeResponse] = await Promise.all([
          API.get("/profile"),
          API.get("/employee/me/profile").catch(() => ({ data: { employee: null } })),
        ]);
        const loadedUser = profileResponse.data?.user || {};
        const employee = employeeResponse.data?.employee || {};
        const merged = {
          ...loadedUser,
          ...employee,
          employeeId: employee.employeeId || loadedUser.employeeId || user?.employeeId,
          department: employee.department || loadedUser.department || user?.department,
          userId: employee.userId || loadedUser,
        };
        setProfile(merged);
        login({ ...user, ...loadedUser });
        setForm({
          ...emptyForm,
          name: loadedUser.name || employee.userId?.name || user?.name || "",
          email: loadedUser.email || employee.userId?.email || user?.email || "",
          phone: loadedUser.phone || employee.phone || user?.phone || "",
          address: loadedUser.address || employee.address || "",
          gender: loadedUser.gender || employee.gender || "",
          dateOfBirth: String(loadedUser.dateOfBirth || employee.dob || "").slice(0, 10),
        });
      } catch (requestError) {
        setError(requestError.response?.data?.message || requestError.response?.data?.error || "Unable to load your profile.");
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const selectPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WEBP profile photo.");
      event.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Profile photo must be 2 MB or smaller.");
      event.target.value = "";
      return;
    }

    try {
      setPhotoSaving(true);
      setError("");
      setMessage("");
      const data = new FormData();
      data.append("profilePhoto", file);
      const response = await API.put("/profile/photo", data);
      const updated = { ...profile, ...response.data.user };
      setProfile(updated);
      login({ ...user, ...updated });
      setMessage("Profile photo updated successfully.");
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || "Unable to upload profile photo.");
    } finally {
      setPhotoSaving(false);
      event.target.value = "";
    }
  };

  const save = async (event) => {
    event.preventDefault();
    const validationError = validateProfileForm(form, { allowMissingDemographics: true });
    if (validationError) {
      setError(validationError);
      return;
    }
    if (form.newPassword && form.newPassword !== form.confirmPassword) {
      setError("Passwords do not match.");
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
      const updated = { ...profile, ...response.data.user };
      setProfile(updated);
      login({ ...user, ...updated });
      setForm((current) => ({ ...current, currentPassword: "", newPassword: "", confirmPassword: "" }));
      setMessage("Profile updated successfully.");
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  const cancelChanges = () => {
    setForm({
      ...emptyForm,
      name: profile.name || user?.name || "",
      email: profile.email || user?.email || "",
      phone: profile.phone || user?.phone || "",
      address: profile.address || "",
      gender: profile.gender || "",
      dateOfBirth: String(profile.dateOfBirth || profile.dob || "").slice(0, 10),
    });
    setError("");
    setMessage("");
  };

  if (loading) {
    return <div className="flex h-64 items-center justify-center text-sm text-slate-500">Loading profile...</div>;
  }

  const profileImage = resolveProfileImageUrl(profile.profileImage || user?.profileImage);
  const displayName = form.name || profile.name || "Research Officer";
  const initials = displayName.split(" ").filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();

  return (
    <div className="mx-auto max-w-6xl space-y-4 pb-6">
      <header className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium text-blue-600">Directorate / Account</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">Edit Profile</h1>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={cancelChanges} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">
            <X size={15} /> Cancel
          </button>
          <button type="submit" form="research-profile-form" disabled={saving} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            <Save size={15} /> {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </header>

      {error && <div role="alert" className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} />{error}</div>}
      {message && <div role="status" className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={17} />{message}</div>}

      <form id="research-profile-form" onSubmit={save} className="grid gap-4 lg:grid-cols-[250px_1fr]">
        <section className="h-fit rounded-lg border border-slate-200 bg-white p-5 text-center shadow-sm">
          <h2 className="mb-4 border-b pb-3 text-left text-sm font-bold text-slate-800">Profile Photo</h2>
          <div className="mx-auto flex h-32 w-32 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-3xl font-bold text-blue-700 ring-4 ring-blue-100">
            {profileImage
              ? <img src={profileImage} alt={displayName} className="h-full w-full object-cover" />
              : initials || "RO"}
          </div>
          <label className={`mt-4 inline-flex cursor-pointer items-center gap-2 rounded-md border border-blue-300 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 ${photoSaving ? "pointer-events-none opacity-60" : ""}`}>
            <Camera size={14} /> {photoSaving ? "Uploading..." : "Change Photo"}
            <input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={selectPhoto} disabled={photoSaving} className="hidden" />
          </label>
          <p className="mt-2 text-[11px] text-slate-500">JPG, PNG or WEBP. Max size 2MB.</p>
        </section>

        <div className="space-y-4">
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 border-b pb-3 text-sm font-bold text-slate-800"><UserRound size={17} className="text-blue-600" />Personal Information</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full Name" icon={UserRound}><input required value={form.name} onChange={(event) => update("name", event.target.value)} className={inputClass} /></Field>
              <Field label="Username"><input value={profile.username || user?.username || ""} disabled className={`${inputClass} bg-slate-50`} /></Field>
              <Field label="Email" icon={Mail}><input required type="email" value={form.email} onChange={(event) => update("email", event.target.value)} className={inputClass} /></Field>
              <Field label="Phone Number" icon={Phone}><input value={form.phone} onChange={(event) => update("phone", event.target.value)} className={inputClass} /></Field>
              <Field label="Gender"><select value={form.gender} onChange={(event) => update("gender", event.target.value)} className={inputClass}><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option></select></Field>
              <Field label="Date of Birth"><input type="date" value={form.dateOfBirth} onChange={(event) => update("dateOfBirth", event.target.value)} className={inputClass} /></Field>
              <Field label="Address" icon={MapPin} className="sm:col-span-2"><input value={form.address} onChange={(event) => update("address", event.target.value)} className={inputClass} /></Field>
            </div>
          </section>
        </div>
      </form>
    </div>
  );
}

const Field = ({ label, icon: Icon, children, className = "" }) => (
  <label className={`block text-xs font-semibold text-slate-600 ${className}`}>
    <span className="mb-1.5 flex items-center gap-1.5">{Icon && <Icon size={14} className="text-blue-600" />}{label}</span>
    {children}
  </label>
);
