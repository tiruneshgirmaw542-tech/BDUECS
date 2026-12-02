import React, { useEffect, useState } from 'react';
import { AlertCircle, BriefcaseBusiness, CalendarDays, Camera, CheckCircle2, Eye, Info, KeyRound, LockKeyhole, Mail, MapPin, Phone, ShieldCheck, UserRound } from 'lucide-react';
import API from '../../utils/api.jsx';
import { useAuth } from '../../context/authContext.jsx';

const emptyForm = { name: '', email: '', phone: '', address: '', gender: '', dateOfBirth: '', currentPassword: '', newPassword: '', confirmPassword: '' };
const formatDate = (value, withTime = false) => value ? new Date(value).toLocaleString([], withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }) : 'Not available';
const resolveProfileImageUrl = (value) => {
  if (!value) return '';
  if (value.startsWith('data:') || /^https?:\/\//i.test(value)) return value;
  const filename = value.split('/').filter(Boolean).pop();
  return filename ? `/uploads/${filename}` : '';
};
const inputClass = 'w-full rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

export default function MyProfile() {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState(user || {});
  const [form, setForm] = useState({ ...emptyForm, name: user?.name || '', email: user?.email || '', phone: user?.phone || '' });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(Boolean(user?.twoFactorEnabled));
  const [showPasswords, setShowPasswords] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [employeeResponse, userResponse] = await Promise.all([API.get('/employee/me/profile'), API.get('/profile')]);
        const employee = employeeResponse.data?.employee || {};
        const loaded = userResponse.data?.user || {};
        setProfile({
          ...loaded,
          ...employee,
          employeeId: employee.employeeId || loaded.employeeId,
          department: employee.department || loaded.department,
          userId: employee.userId || loaded,
        });
        setTwoFactorEnabled(Boolean(loaded.twoFactorEnabled));
        setForm((current) => ({ ...current, name: loaded.name || employee.userId?.name || '', email: loaded.email || employee.userId?.email || '', phone: loaded.phone || employee.phone || '', address: loaded.address || '', gender: loaded.gender || employee.gender || '', dateOfBirth: (loaded.dateOfBirth || employee.dob) ? String(loaded.dateOfBirth || employee.dob).slice(0, 10) : '' }));
      } catch (requestError) { setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to load employee profile.'); }
      finally { setLoading(false); }
    };
    load();
  }, []);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));
  const saveProfile = async (event) => {
    event.preventDefault();
    const name = form.name.trim().replace(/\s+/g, ' ');
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();
    const birthDate = form.dateOfBirth ? new Date(form.dateOfBirth) : null;
    if (name.length < 2 || name.length > 100 || !/^[\p{L} ]+$/u.test(name)) { setError('Full name must contain only letters and spaces.'); return; }
    if (!['Male', 'Female', 'Other', 'Prefer not to say'].includes(form.gender)) { setError('Please select a valid gender.'); return; }
    if (!birthDate || Number.isNaN(birthDate.getTime())) { setError(form.dateOfBirth ? 'Please enter a valid date of birth.' : 'Date of birth is required.'); return; }
    if (birthDate > new Date()) { setError('Date of birth cannot be in the future.'); return; }
    if (!/^09\d{8}$|^\+2519\d{8}$/.test(phone)) { setError('Please enter a valid Ethiopian phone number.'); return; }
    if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Please enter a valid email address.'); return; }
    if (form.address.trim().length > 200) { setError('Please enter a valid address.'); return; }
    if (form.newPassword && (!form.currentPassword || form.newPassword.length < 8 || form.newPassword.length > 128 || !/[A-Z]/.test(form.newPassword) || !/[a-z]/.test(form.newPassword) || !/\d/.test(form.newPassword) || !/[^A-Za-z0-9]/.test(form.newPassword))) { setError(form.currentPassword ? 'Password must be 8-128 characters and include uppercase, lowercase, number, and special character.' : 'Current password is required.'); return; }
    if (form.newPassword && form.newPassword !== form.confirmPassword) { setError('Passwords do not match.'); return; }
    try {
      setSaving(true); setError(''); setMessage('');
      const response = await API.put('/profile/update', { name, email, phone, address: form.address.trim(), gender: form.gender, dateOfBirth: form.dateOfBirth, currentPassword: form.currentPassword, newPassword: form.newPassword });
      const updated = { ...profile, ...response.data.user, name: form.name, email: form.email, phone: form.phone, address: form.address, gender: form.gender, dateOfBirth: form.dateOfBirth };
      setProfile(updated); login({ ...user, ...updated }); setForm((current) => ({ ...current, currentPassword: '', newPassword: '', confirmPassword: '' })); setMessage('Profile updated successfully.');
    } catch (requestError) { setError(requestError.response?.data?.error || 'Unable to update profile.'); }
    finally { setSaving(false); }
  };

  const selectPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp'].includes(extension) || !['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) { setError('Only JPG, PNG, or WEBP images are allowed.'); event.target.value = ''; return; }
    if (file.size > 2 * 1024 * 1024) { setError('Profile photo must not exceed 2 MB.'); event.target.value = ''; return; }
    const image = new Image();
    image.onload = async () => {
      if (image.width > 2000 || image.height > 2000) { setError('Invalid or corrupted image file.'); event.target.value = ''; return; }
      try { setPhotoSaving(true); setError(''); const data = new FormData(); data.append('profilePhoto', file); const response = await API.put('/profile/photo', data); const updated = { ...profile, ...response.data.user }; setProfile(updated); login({ ...user, ...updated }); setMessage('Profile updated successfully.'); }
      catch (requestError) { setError(requestError.response?.data?.error || requestError.response?.data?.message || requestError.message || 'Unable to upload profile photo.'); }
      finally { setPhotoSaving(false); event.target.value = ''; }
    };
    image.onerror = () => { setError('Invalid or corrupted image file.'); event.target.value = ''; };
    image.src = URL.createObjectURL(file);
  };

  const toggleTwoFactor = async () => {
    try { const next = !twoFactorEnabled; const response = await API.patch('/profile/security', { twoFactorEnabled: next }); setTwoFactorEnabled(next); setProfile((current) => ({ ...current, ...response.data.user })); setMessage(`Two-factor authentication ${next ? 'enabled' : 'disabled'}.`); }
    catch (requestError) { setError(requestError.response?.data?.error || 'Unable to update security settings.'); }
  };

  if (loading) return <div className="flex h-64 items-center justify-center text-slate-500">Loading profile...</div>;
  const employee = profile.userId && profile.userId._id ? profile : { ...profile, userId: profile.userId || profile };
  const account = employee.userId || {};
  const name = profile.name || account.name || user?.name || 'Employee';
  const department = profile.department?.dep_name || profile.department || account.department || user?.department || 'Not assigned';
  const position = profile.designation || profile.position || account.designation || account.position || account.jobTitle || 'Employee';
  const role = String(profile.role || account.role || user?.role || 'Employee').replaceAll('_', ' ');
  const profileImage = resolveProfileImageUrl(profile.profileImage || account.profileImage);

  return <div className="mx-auto max-w-6xl space-y-4 pb-6"><header className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end"><div><h1 className="mt-1 text-2xl font-bold text-slate-900">My Profile</h1></div></header>{error && <div role="alert" className="flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} />{error}</div>}{message && <div role="status" className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={17} />{message}</div>}
    <form onSubmit={saveProfile} className="space-y-4"><section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><SectionTitle number="1" title="Personal Information" icon={UserRound} /><div className="grid gap-5 md:grid-cols-[150px_1fr]"><div className="flex flex-col items-center"><div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-blue-50 text-3xl font-bold text-blue-700 ring-4 ring-blue-100">{profileImage ? <img src={profileImage} alt={name} onError={(event) => { event.currentTarget.hidden = true; }} className="h-full w-full object-cover" /> : name.slice(0, 2).toUpperCase()}</div><label className="mt-3 inline-flex cursor-pointer items-center gap-1 rounded-md border border-blue-300 px-3 py-1.5 text-[11px] font-semibold text-blue-700"><Camera size={13} />{photoSaving ? 'Uploading...' : 'Upload Photo'}<input type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" onChange={selectPhoto} className="hidden" /></label></div><div className="grid gap-4 sm:grid-cols-2"><Field label="Full Name"><input value={form.name} onChange={(event) => update('name', event.target.value)} required className={inputClass} /></Field><ReadOnly label="Employee ID" value={profile.employeeId || account.employeeId || 'Not available'} icon={BriefcaseBusiness} /><Field label="Gender"><select value={form.gender} onChange={(event) => update('gender', event.target.value)} className={inputClass}><option value="">Select gender</option><option>Male</option><option>Female</option><option>Other</option></select></Field><Field label="Date of Birth"><input type="date" value={form.dateOfBirth} onChange={(event) => update('dateOfBirth', event.target.value)} className={inputClass} /></Field></div></div></section>
      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><SectionTitle number="2" title="Contact Information" icon={Phone} /><div className="grid gap-4 sm:grid-cols-2"><Field label="Phone Number" icon={Phone}><input value={form.phone} onChange={(event) => update('phone', event.target.value)} className={inputClass} /></Field><Field label="Email Address" icon={Mail}><input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} required className={inputClass} /></Field><Field label="Address" icon={MapPin} className="sm:col-span-2"><input value={form.address} onChange={(event) => update('address', event.target.value)} className={inputClass} /></Field></div></section>
      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><SectionTitle number="3" title="Employment Information" icon={BriefcaseBusiness} /><div className="grid gap-4 sm:grid-cols-2"><ReadOnly label="Department" value={department} /><ReadOnly label="Position / Job Title" value={position} /><ReadOnly label="Employee Type" value={profile.employmentType || 'Full-Time'} /><ReadOnly label="Employment Date" value={formatDate(profile.createdAt || account.createdAt)} icon={CalendarDays} /><ReadOnly label="Employee Status" value={profile.status || account.status || 'Active'} status /></div><Notice>Department, position, employee type, employment date and status are managed by Admin and cannot be changed.</Notice></section>
      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><SectionTitle number="4" title="Account Information" icon={UserRound} /><div className="grid gap-4 sm:grid-cols-2"><ReadOnly label="Username" value={profile.username || account.username || 'Not available'} /><ReadOnly label="Role" value={role} /><ReadOnly label="Account Status" value={profile.status || account.status || 'Active'} status /><ReadOnly label="Last Login" value={formatDate(profile.lastLogin || account.lastLogin, true)} /><ReadOnly label="Created Date" value={formatDate(profile.createdAt || account.createdAt, true)} /></div></section>
      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm sm:p-5"><SectionTitle number="5" title="Security" icon={ShieldCheck} /><div className="grid gap-4 sm:grid-cols-2"><Password label="Current Password" value={form.currentPassword} onChange={(event) => update('currentPassword', event.target.value)} show={showPasswords} /><Password label="New Password" value={form.newPassword} onChange={(event) => update('newPassword', event.target.value)} show={showPasswords} /><Password label="Confirm New Password" value={form.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} show={showPasswords} /><button type="button" onClick={() => setShowPasswords((current) => !current)} className="text-left text-xs font-semibold text-blue-700">{showPasswords ? 'Hide passwords' : 'Show passwords'}</button></div><div className="mt-4 flex flex-wrap items-center justify-between gap-3"><button type="button" onClick={toggleTwoFactor} className="flex items-center gap-3 text-xs font-semibold text-slate-600"><span className={`flex h-5 w-9 items-center rounded-full p-0.5 ${twoFactorEnabled ? 'bg-blue-600' : 'bg-slate-300'}`}><span className={`h-4 w-4 rounded-full bg-white ${twoFactorEnabled ? 'ml-auto' : ''}`} /></span>Two-Factor Authentication (2FA)</button><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{saving ? 'Updating...' : <><KeyRound size={16} />Update Profile</>}</button></div></section><div className="flex gap-3 rounded-md border border-blue-200 bg-blue-50 p-4 text-xs text-slate-700"><Info size={18} className="shrink-0 text-blue-600" /><p><strong className="block text-slate-800">Important Note</strong><span className="mt-1 block">You can update your name, phone number, email, address, profile photo and password. Employment and account details are managed by Admin.</span></p></div>
    </form></div>;
}

const SectionTitle = ({ number, title, icon: Icon }) => <h2 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-bold text-slate-800"><Icon size={18} className="text-blue-600" />{number}. {title}</h2>;
const Field = ({ label, icon: Icon, children, className = '' }) => <label className={`block text-xs font-semibold text-slate-600 ${className}`}><span className="mb-1.5 flex items-center gap-1.5">{Icon && <Icon size={14} className="text-blue-600" />}{label}</span>{children}</label>;
const ReadOnly = ({ label, value, icon: Icon, status = false }) => <div><p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">{Icon && <Icon size={14} className="text-blue-600" />}{label}</p><div className="flex min-h-[42px] items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700">{status ? <span className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{value}</span> : <span>{value || 'Not available'}</span>}<LockKeyhole size={14} className="text-slate-400" /></div></div>;
const Password = ({ label, value, onChange, show }) => <Field label={label} icon={KeyRound}><div className="relative"><input type={show ? 'text' : 'password'} value={value} onChange={onChange} placeholder={label} className={`${inputClass} pr-9`} /><Eye size={15} className="absolute right-3 top-3 text-slate-400" /></div></Field>;
const Notice = ({ children }) => <div className="mt-4 flex items-center gap-2 rounded border border-blue-200 bg-blue-50 px-3 py-2.5 text-[11px] text-blue-700"><Info size={14} />{children}</div>;
