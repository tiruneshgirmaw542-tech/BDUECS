import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BriefcaseBusiness,
  Camera,
  CalendarDays,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  Loader2,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import API from '../../utils/api.jsx';
import { useAuth } from '../../context/authContext.jsx';
import { validateProfileForm } from '../../utils/profileValidation';

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  address: '',
  gender: '',
  dateOfBirth: '',
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

const formatDate = (value, withTime = false) => {
  if (!value) return 'Not available';
  return new Date(value).toLocaleString([], withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' });
};

const Field = ({ label, icon: Icon, children, className = '' }) => (
  <label className={`block text-xs font-semibold text-slate-600 ${className}`}>
    <span className="mb-1.5 flex items-center gap-1.5">{Icon && <Icon size={14} className="text-blue-600" />}{label}</span>
    {children}
  </label>
);

const inputClass = 'w-full rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500';

const getEmployeeId = (profile, user) => {
  if (profile.employeeId || user?.employeeId) return profile.employeeId || user.employeeId;
  const usernameMatch = String(profile.username || user?.username || '').match(/^hruser(\d+)$/i);
  return usernameMatch ? `HR-${usernameMatch[1].padStart(4, '0')}` : 'HR Officer';
};

const getDepartmentName = (profile, user) => {
  if (profile.department?.dep_name) return profile.department.dep_name;
  if (profile.department || user?.department) return profile.department || user.department;
  const role = String(profile.role || user?.role || '').toLowerCase().replaceAll('_', '');
  return role === 'hr' || role === 'hrofficer' ? 'Human Resources' : 'Not assigned';
};

const resolveProfileImageUrl = (value) => {
  if (!value) return '';
  if (value.startsWith('http') || value.startsWith('data:')) return value;
  const normalized = value.replace(/^\/+/, '');
  const path = normalized.startsWith('uploads/') ? normalized : `uploads/${normalized}`;
  return `/${path}`;
};

const normalizeGender = (value) => {
  const normalized = String(value || '').trim().toLowerCase();
  if (normalized === 'female' || normalized === 'f') return 'Female';
  if (normalized === 'male' || normalized === 'm') return 'Male';
  if (normalized === 'other') return 'Other';
  return '';
};

const getDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
};

const ReadOnlyField = ({ label, value, icon: Icon, status = false }) => (
  <div className="min-w-0">
    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">{Icon && <Icon size={14} className="text-blue-600" />}{label}</p>
    <div className={`${inputClass} flex min-h-[42px] items-center justify-between gap-2`}>
      {status ? <span className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{value}</span> : <span className="truncate">{value || 'Not available'}</span>}
      <LockKeyhole size={14} className="shrink-0 text-slate-400" />
    </div>
  </div>
);

export default function MyProfile() {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState(user || {});
  const [form, setForm] = useState({ ...emptyForm, name: user?.name || '', email: user?.email || '', phone: user?.phone || '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showPasswords, setShowPasswords] = useState({ current: false, next: false, confirm: false });
  const [photoSaving, setPhotoSaving] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(Boolean(user?.twoFactorEnabled));

  useEffect(() => {
    API.get('/profile').then((response) => {
      const loadedProfile = response.data?.user;
      if (loadedProfile) {
        const profileData = { ...user, ...loadedProfile };
        setProfile(profileData);
        setTwoFactorEnabled(Boolean(profileData.twoFactorEnabled));
        setForm((current) => ({
          ...current,
          name: profileData.name || '',
          email: profileData.email || '',
          phone: profileData.phone || profileData.phoneNumber || user?.phone || '',
          address: profileData.address || user?.address || '',
          gender: normalizeGender(profileData.gender || user?.gender),
          dateOfBirth: getDateInputValue(profileData.dateOfBirth || profileData.dob || user?.dateOfBirth || user?.dob),
        }));
      }
    }).catch((requestError) => setError(requestError.response?.data?.error || 'Unable to load profile.')).finally(() => setLoading(false));
  }, []);

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const selectPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp'].includes(extension) && !file.type.startsWith('image/')) { setError('Profile photos must be JPG, PNG, or WEBP images.'); return; }
    if (file.size > 2 * 1024 * 1024) { setError('Profile photo must be smaller than 2MB.'); return; }
    try {
      setPhotoSaving(true); setError(''); setMessage('');
      const data = new FormData(); data.append('profilePhoto', file);
      const response = await API.put('/profile/photo', data);
      const updatedProfile = { ...profile, ...response.data.user };
      setProfile(updatedProfile); login({ ...user, ...updatedProfile }); setMessage('Profile photo updated successfully.');
    } catch (requestError) { setError(requestError.response?.data?.error || requestError.response?.data?.message || requestError.message || 'Unable to upload profile photo.'); } finally { setPhotoSaving(false); event.target.value = ''; }
  };
  const toggleTwoFactor = async () => {
    const nextValue = !twoFactorEnabled;
    try {
      setError(''); setMessage('');
      const response = await API.patch('/profile/security', { twoFactorEnabled: nextValue });
      setTwoFactorEnabled(nextValue); const updatedProfile = { ...profile, ...response.data.user }; setProfile(updatedProfile); login({ ...user, ...updatedProfile }); setMessage(`Two-factor authentication ${nextValue ? 'enabled' : 'disabled'}.`);
    } catch (requestError) { setError(requestError.response?.data?.error || 'Unable to update security settings.'); }
  };
  const saveProfile = async (event) => {
    event.preventDefault();
    const validationError = validateProfileForm(form);
    if (validationError) { setError(validationError); return; }
    try {
      setSaving(true); setError(''); setMessage('');
      const payload = { name: form.name, email: form.email, phone: form.phone, address: form.address, gender: form.gender, dateOfBirth: form.dateOfBirth, currentPassword: form.currentPassword, newPassword: form.newPassword };
      const response = await API.put('/profile/update', payload);
      const updatedProfile = { ...profile, ...response.data.user, phone: form.phone, address: form.address, gender: form.gender, dateOfBirth: form.dateOfBirth };
      setProfile(updatedProfile); login({ ...user, ...updatedProfile });
      setForm((current) => ({ ...current, currentPassword: '', newPassword: '', confirmPassword: '' }));
      setMessage('Profile updated successfully.');
    } catch (requestError) { setError(requestError.response?.data?.error || 'Unable to update profile.'); } finally { setSaving(false); }
  };

  const passwordInput = (field, label, key, placeholder) => (
    <Field label={label} icon={KeyRound}>
      <div className="relative"><input type={showPasswords[key] ? 'text' : 'password'} value={form[field]} onChange={(event) => updateField(field, event.target.value)} placeholder={placeholder} className={`${inputClass} pr-10`} /><button type="button" aria-label={`Show ${label}`} onClick={() => setShowPasswords((current) => ({ ...current, [key]: !current[key] }))} className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-blue-600">{showPasswords[key] ? <EyeOff size={16} /> : <Eye size={16} />}</button></div>
    </Field>
  );

  const profilePhoto = resolveProfileImageUrl(profile.profileImage || user?.profileImage);

  return <div className="mx-auto max-w-6xl space-y-4 pb-4">
    <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end"><div><h1 className="mt-2 text-2xl font-bold text-slate-900">My Profile</h1></div><span className="inline-flex items-center gap-2 self-start rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white sm:self-auto"><UserRound size={15} /> HR Officer</span></div>
    {error && <div role="alert" className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} />{error}</div>}
    {message && <div role="status" className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={17} />{message}</div>}
    <form onSubmit={saveProfile} autoComplete="on" className="space-y-3">
      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><SectionTitle number="1" icon={UserRound} title="Personal Information" /><div className="grid gap-5 md:grid-cols-[125px_1fr]"><div className="flex flex-col items-center"><div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-blue-50 text-2xl font-bold text-blue-700 ring-4 ring-blue-100">{profilePhoto ? <img src={profilePhoto} alt="Profile" className="h-full w-full object-cover" /> : (form.name || 'HR').slice(0, 2).toUpperCase()}<label className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-blue-600 text-white ring-2 ring-white" title="Upload profile photo"><Camera size={15} /><input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={selectPhoto} disabled={photoSaving} className="hidden" /></label></div><label className={`mt-3 inline-flex items-center gap-1.5 rounded-md border border-blue-300 px-3 py-1.5 text-[11px] font-semibold text-blue-700 ${photoSaving ? 'cursor-wait opacity-60' : 'cursor-pointer hover:bg-blue-50'}`}><Camera size={13} />{photoSaving ? 'Uploading...' : 'Upload Photo'}<input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={selectPhoto} disabled={photoSaving} className="hidden" /></label><span className="mt-1 text-center text-[10px] font-semibold text-slate-500">JPG, PNG or WEBP. Max 2MB.</span></div><div className="grid gap-4 sm:grid-cols-2"><Field label="Full Name"><input value={form.name} onChange={(event) => updateField('name', event.target.value)} required className={inputClass} /></Field><ReadOnlyField label="Employee ID" value={getEmployeeId(profile, user)} icon={BriefcaseBusiness} /><Field label="Gender"><select value={form.gender} onChange={(event) => updateField('gender', event.target.value)} className={inputClass}><option value="">Select gender</option><option>Female</option><option>Male</option><option>Other</option></select></Field><Field label="Date of Birth" icon={CalendarDays}><input type="date" value={form.dateOfBirth} onChange={(event) => updateField('dateOfBirth', event.target.value)} className={inputClass} /></Field></div></div></section>
      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><SectionTitle number="2" icon={Phone} title="Contact Information" /><div className="grid gap-4"><Field label="Phone Number" icon={Phone}><input value={form.phone} onChange={(event) => updateField('phone', event.target.value)} className={inputClass} /></Field><Field label="Email Address" icon={Mail}><input type="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} required className={inputClass} /></Field><Field label="Address" icon={MapPin}><input value={form.address} onChange={(event) => updateField('address', event.target.value)} className={inputClass} /></Field></div></section>
      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><SectionTitle number="3" icon={BriefcaseBusiness} title="Employment Information" /><div className="grid gap-4 sm:grid-cols-2"><ReadOnlyField label="Department" value={getDepartmentName(profile, user)} icon={BriefcaseBusiness} /><ReadOnlyField label="Employment Date" value={formatDate(profile.createdAt)} icon={CalendarDays} /><ReadOnlyField label="Position / Job Title" value="HR Officer" icon={BriefcaseBusiness} /><ReadOnlyField label="Employee Status" value={profile.status || 'Active'} status /><ReadOnlyField label="Employee Type" value="Full-Time" /></div><Notice>Department, position, employee type, employment date and status are managed by Admin and cannot be changed.</Notice></section>
      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><SectionTitle number="4" icon={ShieldCheck} title="Account Information" /><div className="grid gap-4 sm:grid-cols-2"><ReadOnlyField label="Username" value={profile.username || user?.username} icon={UserRound} /><ReadOnlyField label="Account Status" value={profile.status || 'Active'} status /><ReadOnlyField label="Role" value={String(profile.role || user?.role || 'HR').replaceAll('_', ' ')} icon={ShieldCheck} /><ReadOnlyField label="Last Login" value={formatDate(profile.lastLogin, true)} icon={CalendarDays} /><ReadOnlyField label="Created Date" value={formatDate(profile.createdAt, true)} icon={CalendarDays} /></div><Notice>Role and account status are managed by Admin.</Notice></section>
      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><SectionTitle number="5" icon={LockKeyhole} title="Security - Change Password" /><div className="grid gap-4 sm:grid-cols-2">{passwordInput('currentPassword', 'Current Password', 'current', 'Enter current password')}{passwordInput('newPassword', 'New Password', 'next', 'Enter new password')}{passwordInput('confirmPassword', 'Confirm New Password', 'confirm', 'Confirm new password')}<button type="button" onClick={toggleTwoFactor} className="flex items-center gap-3 self-end text-left text-xs font-semibold text-slate-600"><span className={`flex h-5 w-9 items-center rounded-full p-0.5 transition ${twoFactorEnabled ? 'bg-blue-600' : 'bg-slate-300'}`}><span className={`h-4 w-4 rounded-full bg-white transition ${twoFactorEnabled ? 'ml-auto' : ''}`} /></span>Two-Factor Authentication (2FA): {twoFactorEnabled ? 'On' : 'Off'}</button></div><p className="mt-3 text-[11px] text-slate-500">Password must be at least 8 characters and include a number and a special character.</p><button type="submit" disabled={loading || saving} className="mt-4 inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60">{saving ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />}Update Profile</button></section>
      <div className="flex gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-xs text-slate-700"><ShieldCheck size={19} className="shrink-0 text-emerald-600" /><p><strong className="block text-slate-800">Important Note</strong><span className="mt-1 block">You can view and edit your personal phone number, email, address, profile photo and password. Employment and account details are managed by Admin.</span></p></div>
    </form>
  </div>;
}

const SectionTitle = ({ number, icon: Icon, title }) => <h2 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-bold text-slate-800"><Icon size={18} className="text-blue-600" />{number}. {title}</h2>;
const Notice = ({ children }) => <div className="mt-4 flex items-center gap-2 rounded border border-blue-200 bg-blue-50 px-3 py-2.5 text-[11px] text-blue-700"><Info size={14} className="shrink-0" />{children}</div>;
