import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  CheckCircle2,
  Eye,
  Info,
  KeyRound,
  LockKeyhole,
  Mail,
  MapPin,
  Phone,
  Save,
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

const formatDate = (value, withTime = false) =>
  value
    ? new Date(value).toLocaleString([], withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' })
    : 'Not available';

const resolveProfileImageUrl = (value) => {
  if (!value) return '';
  if (value.startsWith('data:') || /^https?:\/\//i.test(value)) return value;
  const filename = value.split('/').filter(Boolean).pop();
  return filename ? `/uploads/${filename}` : '';
};

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

export default function MyProfile() {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState(user || {});
  const [form, setForm] = useState({
    ...emptyForm,
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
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
        const [profileResponse, employeeResponse] = await Promise.all([
          API.get('/profile'),
          API.get('/employee/me/profile').catch(() => ({ data: { employee: null } })),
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
        setTwoFactorEnabled(Boolean(loadedUser.twoFactorEnabled));
        setForm((current) => ({
          ...current,
          name: loadedUser.name || employee.userId?.name || user?.name || '',
          email: loadedUser.email || employee.userId?.email || user?.email || '',
          phone: loadedUser.phone || employee.phone || user?.phone || '',
          address: loadedUser.address || '',
          gender: loadedUser.gender || employee.gender || '',
          dateOfBirth: (loadedUser.dateOfBirth || employee.dob)
            ? String(loadedUser.dateOfBirth || employee.dob).slice(0, 10)
            : '',
        }));
      } catch (requestError) {
        setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to load employee profile.');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [user?.employeeId, user?.email, user?.name, user?.phone]);

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }));

  const selectPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPG, PNG, or WEBP photo.');
      event.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Profile photo must be 10 MB or smaller.');
      event.target.value = '';
      return;
    }

    try {
      setPhotoSaving(true);
      setError('');
      setMessage('');
      const data = new FormData();
      data.append('profilePhoto', file);
      const response = await API.put('/profile/photo', data);
      const updated = { ...profile, ...response.data.user };
      setProfile(updated);
      login({ ...user, ...response.data.user });
      setMessage('Profile photo updated successfully.');
    } catch (uploadError) {
      setError(uploadError.response?.data?.error || uploadError.response?.data?.message || 'Unable to upload profile photo.');
    } finally {
      setPhotoSaving(false);
      event.target.value = '';
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();

    const validationError = validateProfileForm(form);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setSaving(true);
      setError('');
      setMessage('');

      const response = await API.put('/profile/update', {
        name: form.name,
        email: form.email,
        phone: form.phone,
        address: form.address,
        gender: form.gender,
        dateOfBirth: form.dateOfBirth,
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });

      const updated = {
        ...profile,
        ...response.data.user,
        name: form.name,
        email: form.email,
        phone: form.phone,
        address: form.address,
        gender: form.gender,
        dateOfBirth: form.dateOfBirth,
      };

      setProfile(updated);
      login({ ...user, ...updated });
      setForm((current) => ({ ...current, currentPassword: '', newPassword: '', confirmPassword: '' }));
      setMessage('Profile updated successfully.');
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const toggleTwoFactor = async () => {
    try {
      const next = !twoFactorEnabled;
      const response = await API.patch('/profile/security', { twoFactorEnabled: next });
      setTwoFactorEnabled(next);
      setProfile((current) => ({ ...current, ...response.data.user }));
      setMessage(`Two-factor authentication ${next ? 'enabled' : 'disabled'}.`);
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to update security settings.');
    }
  };

  const employee = useMemo(() => {
    const baseUser = profile.userId || profile;
    const normalizedProfile = {
      ...profile,
      userId: baseUser,
    };
    return normalizedProfile;
  }, [profile]);

  const account = employee.userId || {};
  const name = profile.name || account.name || user?.name || 'ICT Officer';
  const department = profile.department?.dep_name || profile.department || account.department || user?.department || 'Not assigned';
  const position = profile.designation || profile.position || account.designation || account.position || account.jobTitle || 'ICT Officer';
  const role = String(profile.role || account.role || user?.role || 'ict_officer').replace(/_/g, ' ');
  const profileImage = resolveProfileImageUrl(profile.profileImage || account.profileImage);

  if (loading) {
    return (
      <div className="flex min-h-[220px] items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm font-medium text-slate-500 shadow-sm">
        Loading profile...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-6">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-sky-700 via-blue-700 to-indigo-700 px-5 py-5 text-white shadow-lg shadow-blue-200/40 sm:flex-row sm:items-center">
        <div>
         
          <h1 className="mt-1 text-2xl font-bold">My Profile</h1>
        </div>
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="inline-flex items-center justify-center rounded-lg border border-white/20 bg-white/10 px-3 py-2 text-sm font-medium text-white transition hover:bg-white/20"
        >
          Refresh data
        </button>
      </header>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle size={17} />
          {error}
        </div>
      )}

      {message && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          <CheckCircle2 size={17} />
          {message}
        </div>
      )}

      <form onSubmit={saveProfile} className="space-y-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="mb-5 flex items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <h2 className="flex items-center gap-2 text-lg font-bold text-slate-800">
              <UserRound size={18} className="text-blue-600" />
              Profile Overview
            </h2>
            
          </div>

          <div className="grid gap-5 md:grid-cols-[220px_1fr]">
            <div className="flex flex-col items-center justify-center rounded-2xl bg-slate-50 p-4">
              <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-blue-100 bg-blue-50 text-3xl font-bold text-blue-700 shadow-inner">
                {profileImage ? (
                  <img
                    src={profileImage}
                    alt={name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  name.slice(0, 2).toUpperCase()
                )}
              </div>
              <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-50">
                <Camera size={14} />
                {photoSaving ? 'Uploading...' : 'Upload Photo'}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={selectPhoto}
                  disabled={photoSaving}
                  className="hidden"
                />
              </label>
              <div className="mt-4 text-center">
                <p className="text-2xl font-bold text-slate-800">{name}</p>
                <p className="text-sm text-blue-700">{role}</p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full Name">
                <input value={form.name} onChange={(event) => update('name', event.target.value)} required className={inputClass} />
              </Field>

              <ReadOnly label="Employee ID" value={profile.employeeId || account.employeeId || 'Not available'} icon={BriefcaseBusiness} />

              <ReadOnly label="Gender" value={form.gender} />

              <ReadOnly label="Date of Birth" value={formatDate(form.dateOfBirth)} />

              <Field label="Phone Number" icon={Phone}>
                <input value={form.phone} onChange={(event) => update('phone', event.target.value)} className={inputClass} />
              </Field>

              <Field label="Email Address" icon={Mail}>
                <input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} required className={inputClass} />
              </Field>

              <Field label="Address" icon={MapPin} className="sm:col-span-2">
                <input value={form.address} onChange={(event) => update('address', event.target.value)} className={inputClass} />
              </Field>
            </div>
          </div>
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <SectionTitle number="2" title="Employment Information" icon={BriefcaseBusiness} />
            <div className="grid gap-4 sm:grid-cols-2">
              <ReadOnly label="Department" value={department} />
              <ReadOnly label="Position / Job Title" value={position} />
              <ReadOnly label="Employee Type" value={profile.employmentType || 'Full-Time'} />
              <ReadOnly label="Employment Date" value={formatDate(profile.createdAt || account.createdAt)} icon={CalendarDays} />
              <ReadOnly label="Employee Status" value={profile.status || account.status || 'Active'} status />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
            <SectionTitle number="3" title="Account Information" icon={UserRound} />
            <div className="grid gap-4 sm:grid-cols-2">
              <ReadOnly label="Username" value={profile.username || account.username || 'Not available'} />
              <ReadOnly label="Role" value={role} />
              <ReadOnly label="Account Status" value={profile.status || account.status || 'Active'} status />
              <ReadOnly label="Last Login" value={formatDate(profile.lastLogin || account.lastLogin, true)} />
              <ReadOnly label="Created Date" value={formatDate(profile.createdAt || account.createdAt, true)} />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <SectionTitle number="4" title="Security & Account Actions" icon={ShieldCheck} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Password label="Current Password" value={form.currentPassword} onChange={(event) => update('currentPassword', event.target.value)} show={showPasswords} />
            <Password label="New Password" value={form.newPassword} onChange={(event) => update('newPassword', event.target.value)} show={showPasswords} />
            <Password label="Confirm Password" value={form.confirmPassword} onChange={(event) => update('confirmPassword', event.target.value)} show={showPasswords} />
            <div className="flex items-end">
              <button
                type="button"
                onClick={() => setShowPasswords((current) => !current)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-semibold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
              >
                {showPasswords ? 'Hide passwords' : 'Show passwords'}
              </button>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={toggleTwoFactor}
              className="inline-flex items-center gap-3 text-sm font-semibold text-slate-700"
            >
              <span className={`flex h-6 w-11 items-center rounded-full p-1 ${twoFactorEnabled ? 'bg-blue-600' : 'bg-slate-300'}`}>
                <span className={`h-4 w-4 rounded-full bg-white transition ${twoFactorEnabled ? 'ml-auto' : ''}`} />
              </span>
              Two-Factor Authentication
            </button>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60"
            >
              <Save size={16} />
              {saving ? 'Updating...' : 'Update Profile'}
            </button>
          </div>
        </section>

        <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-700">
          <Info size={18} className="mt-0.5 shrink-0" />
          <p>
            You can update your personal information, contact details, password, and profile photo. Appointment and department details are maintained by the admin team.
          </p>
        </div>
      </form>
    </div>
  );
}

const SectionTitle = ({ number, title, icon: Icon }) => (
  <h2 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-bold text-slate-800">
    <Icon size={18} className="text-blue-600" />
    {number}. {title}
  </h2>
);

const Field = ({ label, icon: Icon, children, className = '' }) => (
  <label className={`block text-xs font-semibold text-slate-600 ${className}`}>
    <span className="mb-1.5 flex items-center gap-1.5">
      {Icon && <Icon size={14} className="text-blue-600" />}
      {label}
    </span>
    {children}
  </label>
);

const ReadOnly = ({ label, value, icon: Icon, status = false }) => (
  <div>
    <p className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
      {Icon && <Icon size={14} className="text-blue-600" />}
      {label}
    </p>
    <div className="flex min-h-[42px] items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700">
      {status ? (
        <span className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
          {value}
        </span>
      ) : (
        <span>{value || 'Not available'}</span>
      )}
      <LockKeyhole size={14} className="text-slate-400" />
    </div>
  </div>
);

const Password = ({ label, value, onChange, show }) => (
  <Field label={label} icon={KeyRound}>
    <div className="relative">
      <input
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={label}
        className={`${inputClass} pr-9`}
      />
      <Eye size={15} className="pointer-events-none absolute right-3 top-3 text-slate-400" />
    </div>
  </Field>
);