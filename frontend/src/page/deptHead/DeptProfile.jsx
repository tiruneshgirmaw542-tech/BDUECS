import React, { useEffect, useMemo, useState } from 'react';
import { BriefcaseBusiness, Building2, Camera, CheckCircle2, Clock3, Edit3, KeyRound, LockKeyhole, Save, ShieldCheck, UserRound } from 'lucide-react';
import { useAuth } from '../../context/authContext.jsx';
import API from '../../utils/api.jsx';
import { validateProfileForm } from '../../utils/profileValidation';

const emptyForm = { name: '', email: '', phone: '', address: '', gender: '', dateOfBirth: '', currentPassword: '', newPassword: '', confirmPassword: '' };
const inputClass = 'w-full rounded border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-emerald-600 focus:ring-1 focus:ring-emerald-100';
const formatDate = (value, withTime = false) => value ? new Date(value).toLocaleString([], withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }) : 'Not available';
const normalizeGenderValue = (value) => {
  if (!value) return '';
  const lower = String(value).trim().toLowerCase();
  const mapping = { male: 'Male', female: 'Female', other: 'Other', 'prefer not to say': 'Prefer not to say', prefernottosay: 'Prefer not to say' };
  return mapping[lower] || String(value).trim();
};
const resolveProfileImageUrl = (value) => {
  if (!value) return '';
  if (value.startsWith('http') || value.startsWith('data:')) return value;
  const normalized = value.replace(/^\/+/, '');
  const path = normalized.startsWith('uploads/') ? normalized : `uploads/${normalized}`;
  return `/${path}`;
};

const DeptProfile = () => {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState(user || {});
  const [departmentEmployees, setDepartmentEmployees] = useState([]);
  const [form, setForm] = useState({ ...emptyForm, name: user?.name || '', email: user?.email || '', phone: user?.phone || '', address: user?.address || '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(Boolean(user?.twoFactorEnabled));
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const [profileResponse, employeesResponse] = await Promise.all([API.get('/profile'), API.get('/dept-head/employees')]);
        const loaded = profileResponse.data?.user || {};
        const normalizedGender = normalizeGenderValue(loaded.gender);
        setProfile(loaded); setDepartmentEmployees(employeesResponse.data?.employees?.length ? employeesResponse.data.employees : Array.from({ length: loaded.employeeCount || 0 })); setTwoFactorEnabled(Boolean(loaded.twoFactorEnabled));
        setForm((current) => ({ ...current, name: loaded.name || '', email: loaded.email || '', phone: loaded.phone || '', address: loaded.address || '', gender: normalizedGender, dateOfBirth: loaded.dateOfBirth ? String(loaded.dateOfBirth).slice(0, 10) : '' }));
      } catch (requestError) { setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to load profile information.'); }
      finally { setLoading(false); }
    };
    loadProfile();
  }, []);

  const account = { ...user, ...profile };
  const department = profile.departmentDetails || {};
  const name = account.name || 'Department Head';
  const role = String(account.role || 'Department Head').replaceAll('_', ' ');
  const initials = useMemo(() => name.split(' ').filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toUpperCase() || 'DH', [name]);
  const update = (field, value) => setForm((current) => ({ ...current, [field]: field === 'gender' ? normalizeGenderValue(value) : value }));
  const saveProfile = async (event) => {
    event.preventDefault();
    const normalizedForm = { ...form, gender: normalizeGenderValue(form.gender) };
    const validationError = validateProfileForm(normalizedForm);
    if (validationError) { setError(validationError); return; }
    try { setSaving(true); setError(''); setMessage(''); const response = await API.put('/profile/update', { ...normalizedForm, newPassword: normalizedForm.newPassword }); const updated = { ...profile, ...response.data.user, ...normalizedForm }; setProfile(updated); login({ ...user, ...updated }); setForm((current) => ({ ...current, ...normalizedForm, currentPassword: '', newPassword: '', confirmPassword: '' })); setMessage('Profile updated successfully.'); }
    catch (requestError) { setError(requestError.response?.data?.error || 'Unable to update profile.'); }
    finally { setSaving(false); }
  };
  const selectPhoto = async (event) => {
    const file = event.target.files?.[0]; if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Only JPG, PNG, or WEBP images are allowed.'); event.target.value = ''; return; }
    if (file.size > 2 * 1024 * 1024) { setError('Profile photo must not exceed 2 MB.'); event.target.value = ''; return; }
    const image = new Image(); image.onload = async () => {
      if (image.width > 2000 || image.height > 2000) { setError('Profile photo dimensions must not exceed 2000 × 2000 pixels.'); event.target.value = ''; return; }
      try {
        setPhotoSaving(true); setError('');
        const data = new FormData(); data.append('profilePhoto', file);
        const response = await API.put('/profile/photo', data);
        const savedImage = response.data?.user?.profileImage || profile.profileImage;
        const updated = { ...profile, ...response.data.user, profileImage: savedImage };
        setProfile(updated);
        login({ ...user, ...updated });
        setMessage('Profile photo updated successfully.');
      }
      catch (requestError) { setError(requestError.response?.data?.error || 'Unable to update profile photo.'); }
      finally { setPhotoSaving(false); event.target.value = ''; }
    }; image.onerror = () => { setError('Invalid or corrupted image file.'); event.target.value = ''; }; image.src = URL.createObjectURL(file);
  };
  const toggleTwoFactor = async () => {
    try { const next = !twoFactorEnabled; const response = await API.patch('/profile/security', { twoFactorEnabled: next }); setTwoFactorEnabled(next); setProfile((current) => ({ ...current, ...response.data.user })); setMessage(`Two-factor authentication ${next ? 'enabled' : 'disabled'}.`); }
    catch (requestError) { setError(requestError.response?.data?.error || 'Unable to update security settings.'); }
  };
  if (loading) return <div className="flex h-64 items-center justify-center text-sm text-slate-500">Loading profile...</div>;
  const photo = resolveProfileImageUrl(account.profileImage);
  const editableFields = [['Full Name', 'name', 'text'], ['Gender', 'gender', 'text'], ['Date of Birth', 'dateOfBirth', 'date'], ['Phone Number', 'phone', 'text'], ['Email Address', 'email', 'email'], ['Address', 'address', 'text']];

  return <div className="mx-auto max-w-6xl space-y-4 pb-6"><header className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4"><div><h1 className="flex items-center gap-2 text-2xl font-bold text-slate-900"><UserRound className="text-emerald-700" size={22} />My Profile</h1></div><button type="submit" form="dept-profile-form" className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white"><Edit3 size={14} />Edit Profile</button></header>{error && <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}{message && <div role="status" className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={16} />{message}</div>}<form id="dept-profile-form" onSubmit={saveProfile} className="grid gap-4 lg:grid-cols-[1.6fr_1fr]"><div className="space-y-4"><section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"><SectionTitle icon={UserRound} title="Profile Information" /><div className="grid gap-5 md:grid-cols-[145px_1fr]"><div className="flex flex-col items-center"><div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-emerald-100 bg-emerald-50 text-3xl font-bold text-emerald-700">{photo ? <img src={photo} alt={name} className="h-full w-full object-cover" /> : initials}<label title="Change profile photo" className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-emerald-700 text-white ring-2 ring-white"><Camera size={15} /><input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} className="hidden" /></label></div><p className="mt-2 text-[10px] text-slate-400">{photoSaving ? 'Uploading...' : 'JPG, PNG or WEBP up to 2MB'}</p></div><div className="grid gap-3 sm:grid-cols-2">{editableFields.map(([label, field, type]) => <label key={field} className="block text-[11px] text-slate-500"><span className="mb-1 block font-semibold">{label}</span><input type={type} value={form[field] || ''} onChange={(event) => update(field, event.target.value)} className={inputClass} /></label>)}<ReadOnly label="Employee ID" value={account.employeeId} /></div></div></section><section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"><SectionTitle icon={BriefcaseBusiness} title="Employment Information" /><div className="grid gap-3 sm:grid-cols-3"><ReadOnly label="Job Title" value={profile.designation || 'Department Head'} /><ReadOnly label="Department" value={department.dep_name || profile.department || 'Not assigned'} /><ReadOnly label="Department Code" value={department.dep_code} /><ReadOnly label="Employment Type" value="Full Time" /><ReadOnly label="Employee Status" value={account.status || 'Active'} status /><ReadOnly label="Date Joined" value={formatDate(profile.employeeCreatedAt || account.createdAt)} /><ReadOnly label="Head of Department Since" value={formatDate(profile.employeeCreatedAt || account.createdAt)} /></div></section><section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"><SectionTitle icon={Building2} title="Department Information" /><div className="grid gap-3 sm:grid-cols-3"><ReadOnly label="Department Name" value={department.dep_name || profile.department} /><ReadOnly label="Number of Employees" value={departmentEmployees.length} /><ReadOnly label="Department Code" value={department.dep_code} /><ReadOnly label="Department Contact" value={department.phone} /><ReadOnly label="Office Location" value={department.location} /></div></section></div><div className="space-y-4"><section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"><SectionTitle icon={UserRound} title="Account Information" /><ReadOnly label="Username" value={account.username} /><ReadOnly label="Role" value={role} /><ReadOnly label="Account Status" value={account.status || 'Active'} status /><ReadOnly label="Last Login" value={formatDate(account.lastLogin, true)} /><ReadOnly label="Account Created" value={formatDate(account.createdAt, true)} /></section><section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"><SectionTitle icon={ShieldCheck} title="Security Settings" /><div className="space-y-3"><div className="flex items-center justify-between border-b border-slate-100 pb-3 text-xs"><span className="font-semibold">Password</span><span className="text-slate-400">••••••••</span><button type="button" onClick={() => setShowPassword((current) => !current)} className="rounded border border-emerald-600 px-3 py-1 text-[11px] font-semibold text-emerald-700">{showPassword ? 'Hide' : 'Change'}</button></div>{showPassword && <div className="space-y-2"><input type="password" placeholder="Current password" value={form.currentPassword} onChange={(event) => update('currentPassword', event.target.value)} className={inputClass} /><input type="password" placeholder="New password" value={form.newPassword} onChange={(event) => update('newPassword', event.target.value)} className={inputClass} /><input type="password" placeholder="Confirm new password" value={form.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} className={inputClass} /></div>}<div className="flex items-center justify-between border-b border-slate-100 pb-3 text-xs"><span className="font-semibold">Two-Factor Authentication</span><button type="button" onClick={toggleTwoFactor} className={`rounded px-2 py-1 text-[11px] font-semibold ${twoFactorEnabled ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{twoFactorEnabled ? 'Enabled' : 'Disabled'}</button></div><div className="flex items-center justify-between text-xs"><span className="font-semibold">Email</span><span className="text-slate-500">{account.email || 'Not available'}</span></div></div></section><section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"><SectionTitle icon={KeyRound} title="Quick Actions" /><div className="grid grid-cols-2 gap-2"><button type="button" onClick={() => document.getElementById('dept-profile-form')?.requestSubmit()} className="flex flex-col items-center gap-1 rounded border border-slate-200 p-3 text-[11px] font-semibold text-slate-600"><Save size={18} className="text-emerald-700" />Save Profile</button><button type="button" onClick={() => setShowPassword(true)} className="flex flex-col items-center gap-1 rounded border border-slate-200 p-3 text-[11px] font-semibold text-slate-600"><LockKeyhole size={18} className="text-emerald-700" />Change Password</button><label className="flex cursor-pointer flex-col items-center gap-1 rounded border border-slate-200 p-3 text-[11px] font-semibold text-slate-600"><Camera size={18} className="text-emerald-700" />Change Photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} className="hidden" /></label><div className="flex flex-col items-center gap-1 rounded border border-slate-200 p-3 text-[11px] font-semibold text-slate-600"><Clock3 size={18} className="text-emerald-700" />Login Activity</div></div><p className="mt-3 rounded border border-emerald-200 bg-emerald-50 p-3 text-[11px] text-emerald-800">Some employment information is managed by HR and cannot be edited.</p></section></div><div className="flex justify-end gap-3 lg:col-span-2"><button type="reset" onClick={() => setForm((current) => ({ ...current, name: profile.name || '', email: profile.email || '', phone: profile.phone || '', address: profile.address || '', gender: profile.gender || '', dateOfBirth: profile.dateOfBirth ? String(profile.dateOfBirth).slice(0, 10) : '' }))} className="rounded-md border border-slate-300 bg-white px-6 py-2 text-sm text-slate-600">Cancel</button><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-md bg-emerald-700 px-6 py-2 text-sm font-semibold text-white"><Save size={16} />{saving ? 'Saving...' : 'Save Changes'}</button></div></form></div>;
};

const SectionTitle = ({ icon: Icon, title }) => <h2 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-bold text-slate-800"><Icon size={17} className="text-emerald-700" />{title}</h2>;
const ReadOnly = ({ label, value, status = false }) => <div className="border-b border-slate-100 py-2"><p className="text-[10px] font-semibold text-slate-500">{label}</p>{status ? <span className="mt-1 inline-flex rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">{value}</span> : <p className="mt-1 text-xs font-medium capitalize text-slate-800">{value === null || value === undefined || value === '' ? 'Not available' : value}</p>}</div>;

export default DeptProfile;
