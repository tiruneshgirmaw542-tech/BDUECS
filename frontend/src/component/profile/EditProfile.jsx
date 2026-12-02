import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, Check, Eye, EyeOff, Loader2, Save, Upload, X } from "lucide-react";
import { useAuth } from "../../context/authContext";
import API from "../../utils/api";

const EditProfile = () => {
  const navigate = useNavigate();
  const { updateUser } = useAuth();
  const [profile, setProfile] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [form, setForm] = useState({ name: "", username: "", email: "", phone: "", dateOfBirth: "", gender: "", address: "", department: "", profileImage: "", currentPassword: "", newPassword: "", confirmPassword: "" });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [error, setError] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const [profileResponse, departmentResponse] = await Promise.all([API.get("/profile"), API.get("/department")]);
        const user = profileResponse.data.user;
        setProfile(user);
        setDepartments(departmentResponse.data.departments || []);
        setForm({ name: user.name || "", username: user.username || "", email: user.email || "", phone: user.phone || "", dateOfBirth: user.dateOfBirth ? user.dateOfBirth.slice(0, 10) : "", gender: user.gender || "", address: user.address || "", department: user.departmentId || "", profileImage: user.profileImage || "", currentPassword: "", newPassword: "", confirmPassword: "" });
      } catch (requestError) {
        setError(requestError.response?.data?.error || "Unable to load profile.");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const selectPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowed = ["image/jpeg", "image/png", "image/webp"];
    const ext = file.name?.split(".").pop()?.toLowerCase();
    if (!allowed.includes(file.type) || !["jpg", "jpeg", "png", "webp"].includes(ext)) {
      setError("Only JPG, PNG, or WEBP images are allowed.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Profile photo must be smaller than 2MB.");
      event.target.value = "";
      return;
    }

    try {
      setPhotoSaving(true);
      setError("");
      const data = new FormData();
      data.append("profilePhoto", file);

      const response = await API.put("/profile/photo", data, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const uploadedImage = response.data?.user?.profileImage || form.profileImage;
      setForm((current) => ({ ...current, profileImage: uploadedImage }));
      setProfile((current) => (current ? { ...current, profileImage: uploadedImage } : current));
      updateUser({ profileImage: uploadedImage });
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Unable to upload profile photo.");
    } finally {
      setPhotoSaving(false);
      event.target.value = "";
    }
  };
  const save = async (event) => {
    event.preventDefault();
    setError("");
    if (form.newPassword && form.newPassword !== form.confirmPassword) return setError("New passwords do not match.");
    if (form.newPassword && (!form.currentPassword || form.newPassword.length < 8)) return setError("Enter the current password and use at least 8 characters.");
    setSaving(true);
    try {
      await API.put("/profile/update", form);
      navigate("/admin-dashboard/profile");
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Unable to update profile.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex h-64 items-center justify-center text-slate-500"><Loader2 size={20} className="mr-2 animate-spin" /> Loading profile...</div>;
  if (!profile) return <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-rose-700">{error || "Profile not found."}</div>;
  const role = String(profile.role || "").replaceAll("_", " ");

  return <div className="space-y-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">Account</p><h1 className="mt-1 text-2xl font-bold text-slate-900">Edit Profile</h1><p className="mt-1 text-sm text-slate-500">Update your personal and account information.</p></div><div className="flex gap-2"><button type="button" onClick={() => navigate("/admin-dashboard/profile")} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"><X size={16} /> Cancel</button><button form="profile-form" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"><Save size={16} /> {saving ? "Saving..." : "Save Changes"}</button></div></div>{error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}<form id="profile-form" onSubmit={save} className="space-y-5"><section className="grid gap-5 lg:grid-cols-[205px_1fr]"><div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-bold text-slate-800">Profile Photo</h2><label className="mt-4 block cursor-pointer text-center"><div className="relative mx-auto h-32 w-32 overflow-hidden rounded-full bg-blue-50 text-blue-600 ring-4 ring-blue-100">{form.profileImage ? <img src={form.profileImage.startsWith("http") || form.profileImage.startsWith("data:") ? form.profileImage : `/uploads/${form.profileImage.replace(/^\/+/, "")}`} alt="Profile preview" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center"><Upload size={32} /></div>}<span className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-white ring-4 ring-white"><Camera size={16} /></span></div><span className="mt-4 block text-xs text-slate-500">JPG, PNG or WEBP. Max size 2MB.</span><span className="mt-3 inline-flex items-center gap-1 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700"><Upload size={14} /> Change Photo</span><input type="file" accept="image/png,image/jpeg,image/gif" onChange={selectPhoto} className="hidden" /></label></div><Panel title="Personal Information"><div className="grid gap-4 sm:grid-cols-2"><Field label="Full Name" name="name" value={form.name} onChange={update} required /><Field label="Username" name="username" value={form.username} disabled /><Field label="Email" name="email" type="email" value={form.email} onChange={update} required /><Field label="Phone Number" name="phone" value={form.phone} onChange={update} required /><Field label="Gender" name="gender" value={form.gender} onChange={update} /><Field label="Date of Birth" name="dateOfBirth" type="date" value={form.dateOfBirth} onChange={update} /><Field label="Address" name="address" value={form.address} onChange={update} className="sm:col-span-2" /></div></Panel></section><section className="grid gap-5 lg:grid-cols-2"><Panel title="Account Information"><div className="grid gap-4 sm:grid-cols-2"><Field label="Role" value={role} disabled /><label className="block text-xs font-semibold text-slate-600">Department<select name="department" value={form.department} onChange={update} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm capitalize outline-none focus:border-blue-500"><option value="">Select department</option>{departments.map((department) => <option key={department._id} value={department._id}>{department.dep_name}</option>)}</select></label><Field label="Employee / Admin ID" value={profile.employeeId || profile.username || "Not available"} disabled /><Field label="Join Date" value={profile.createdAt ? new Date(profile.createdAt).toLocaleDateString() : "Not available"} disabled /></div></Panel><Panel title="Change Password (Optional)"><div className="space-y-4"><PasswordField label="Current Password" name="currentPassword" value={form.currentPassword} onChange={update} show={showPasswords} /><PasswordField label="New Password" name="newPassword" value={form.newPassword} onChange={update} show={showPasswords} /><PasswordField label="Confirm New Password" name="confirmPassword" value={form.confirmPassword} onChange={update} show={showPasswords} /><button type="button" onClick={() => setShowPasswords((current) => !current)} className="inline-flex items-center gap-2 text-xs font-semibold text-blue-700">{showPasswords ? <EyeOff size={15} /> : <Eye size={15} />} {showPasswords ? "Hide passwords" : "Show passwords"}</button><div className="rounded-lg bg-blue-50 p-3 text-xs text-slate-600"><p className="font-semibold text-slate-800">Password must contain:</p><p className="mt-1 flex items-center gap-1"><Check size={13} /> At least 8 characters</p><p className="flex items-center gap-1"><Check size={13} /> One number and one special character</p></div></div></Panel></section></form></div>;
};

const Panel = ({ title, children }) => <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="border-b border-slate-100 pb-3 text-sm font-bold text-slate-800">{title}</h2><div className="pt-4">{children}</div></section>;
const Field = ({ label, className = "", name, ...props }) => <label className={`block text-xs font-semibold text-slate-600 ${className}`}>{label}{name === "gender" ? <select name={name} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" {...props}><option value="">Select gender</option><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option></select> : <input name={name} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:bg-slate-100 disabled:text-slate-500" {...props} />}</label>;
const PasswordField = ({ label, show, ...props }) => <Field label={label} type={show ? "text" : "password"} {...props} />;

export default EditProfile;
