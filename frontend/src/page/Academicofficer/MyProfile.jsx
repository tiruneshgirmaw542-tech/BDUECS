import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Bell, BriefcaseBusiness, CalendarDays, Camera, CheckCircle2, ChevronRight, Eye, EyeOff, Info, KeyRound, LockKeyhole, Mail, MapPin, Phone, ShieldCheck, UserRound } from 'lucide-react';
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

const formatShortDate = (value, withTime = false) => {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleString([], withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' });
};

const inputClass = 'w-full rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

export default function MyProfile() {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState(user || {});
  const [form, setForm] = useState({ 
    ...emptyForm, 
    name: user?.name || '', 
    email: user?.email || '', 
    phone: user?.phone || '',
    address: user?.address || '' 
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [photoSaving, setPhotoSaving] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [activity] = useState([]);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const [employeeResponse, profileResponse] = await Promise.all([
          API.get('/employee/me/profile'),
          API.get('/profile'),
        ]);

        const employee = employeeResponse.data?.employee || {};
        const loaded = profileResponse.data?.user || {};
        const merged = {
          ...loaded,
          ...employee,
          employeeId: employee.employeeId || loaded.employeeId,
          department: employee.department || loaded.department,
          role: loaded.role || employee.role || user?.role || 'academic_officer',
          status: loaded.status || employee.status || 'Active',
          username: loaded.username || employee.username || loaded.email?.split('@')[0] || 'academic_officer',
          profileImage: loaded.profileImage || employee.profileImage,
          address: employee.address || loaded.address || user?.address || '',
        };

        setProfile(merged);
  login({ ...user, ...loaded, profileImage: merged.profileImage });
        setForm((current) => ({
          ...current,
          name: merged.name || '',
          email: merged.email || '',
          phone: merged.phone || '',
          address: merged.address || '',
          gender: merged.gender || '',
          dateOfBirth: merged.dateOfBirth ? String(merged.dateOfBirth).slice(0, 10) : '',
        }));

      } catch (requestError) {
        setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to load academic profile.');
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [user?.role]);

  const updateField = (field, value) => setForm((current) => ({ ...current, [field]: value }));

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

      const updated = { ...profile, ...response.data.user, name: form.name, email: form.email, phone: form.phone, address: form.address, gender: form.gender, dateOfBirth: form.dateOfBirth };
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

  const selectPhoto = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Use a JPG, PNG, or WEBP image.');
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError('Profile photo must be smaller than 2MB.');
      return;
    }

    try {
      setPhotoSaving(true);
      setError('');
      const data = new FormData();
      data.append('profilePhoto', file);

      const response = await API.put('/profile/photo', data);
      const updated = { ...profile, ...response.data.user };
      setProfile(updated);
      login({ ...user, ...updated });
      setMessage('Profile photo updated successfully.');
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to update profile photo.');
    } finally {
      setPhotoSaving(false);
      event.target.value = '';
    }
  };

  const employeeProfile = useMemo(() => {
    const employee = profile.userId && profile.userId._id ? profile : { ...profile, userId: profile.userId || profile };
    const account = employee.userId || {};
    const name = profile.name || account.name || user?.name || 'Academic Officer';
    const department = profile.department?.dep_name || profile.department || account.department || user?.department || 'Academic Department';
    const position = profile.designation || profile.position || account.designation || account.position || account.jobTitle || 'Academic Officer';
    const role = String(profile.role || account.role || user?.role || 'academic_officer').replace(/[_-]+/g, ' ');
    const profileImage = profile.profileImage || account.profileImage;

    return { employee, account, name, department, position, role, profileImage };
  }, [profile, user]);

  if (loading) {
    return <div className="flex h-64 items-center justify-center text-slate-500">Loading profile...</div>;
  }

  const { name, department, position, role, profileImage } = employeeProfile;

  return (
    <div className="mx-auto max-w-7xl space-y-4 p-6 bg-slate-100 min-h-screen rounded-2xl">
      <header className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-bold text-[#0f1d3c]">My Profile</h1>
        </div>
        <button type="button" className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
          <UserRound size={16} />
          Edit Profile
        </button>
      </header>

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

      <div className="grid gap-4 xl:grid-cols-[1.6fr_0.9fr]">
        <form onSubmit={saveProfile} className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
              <UserRound size={18} className="text-blue-700" />
              1. Personal Information
            </h2>

            <div className="grid gap-5 md:grid-cols-[160px_1fr]">
              <div className="flex flex-col items-center">
                <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-blue-50 text-3xl font-bold text-blue-700 ring-4 ring-blue-100">
                  {profileImage ? (
                    <img src={profileImage.startsWith('http') ? profileImage : `${profileImage}`} alt={name} className="h-full w-full object-cover" />
                  ) : (
                    name.slice(0, 2).toUpperCase()
                  )}
                </div>
                <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-[11px] font-semibold text-blue-700">
                  <Camera size={13} />
                  {photoSaving ? 'Uploading...' : 'Change Photo'}
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} className="hidden" />
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full Name"><input value={form.name} onChange={(event) => updateField('name', event.target.value)} required className={inputClass} /></Field>
                <ReadOnly label="Employee ID" value={profile.employeeId || employeeProfile.account.employeeId || 'Not available'} />
                <Field label="Gender">
                  <select value={form.gender} onChange={(event) => updateField('gender', event.target.value)} className={inputClass}>
                    <option value="">Select gender</option>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Other</option>
                  </select>
                </Field>
                <Field label="Date of Birth"><input type="date" value={form.dateOfBirth} onChange={(event) => updateField('dateOfBirth', event.target.value)} className={inputClass} /></Field>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
              <Phone size={18} className="text-blue-700" />
              2. Contact Information
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone Number" icon={Phone}><input value={form.phone} onChange={(event) => updateField('phone', event.target.value)} className={inputClass} /></Field>
              <Field label="Email Address" icon={Mail}><input type="email" value={form.email} onChange={(event) => updateField('email', event.target.value)} required className={inputClass} /></Field>
              <Field label="Address" icon={MapPin} className="sm:col-span-2">
                <input value={form.address} onChange={(event) => updateField('address', event.target.value)} placeholder="Enter your address" className={inputClass} />
              </Field>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
              <BriefcaseBusiness size={18} className="text-blue-700" />
              3. Employment Information
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <ReadOnly label="Department" value={department} />
              <ReadOnly label="Position / Job Title" value={position} />
              <ReadOnly label="Employee Type" value={profile.employmentType || 'Regular'} />
              <ReadOnly label="Employment Date" value={formatShortDate(profile.createdAt || employeeProfile.account.createdAt)} icon={CalendarDays} />
              <ReadOnly label="Employee Status" value={profile.status || employeeProfile.account.status || 'Active'} status />
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
              <ShieldCheck size={18} className="text-blue-700" />
              6. Security
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <Password label="Current Password" value={form.currentPassword} onChange={(event) => updateField('currentPassword', event.target.value)} show={showPasswords} />
              <Password label="New Password" value={form.newPassword} onChange={(event) => updateField('newPassword', event.target.value)} show={showPasswords} />
              <Password label="Confirm New Password" value={form.confirmPassword} onChange={(event) => updateField('confirmPassword', event.target.value)} show={showPasswords} />
              <button type="button" onClick={() => setShowPasswords((current) => !current)} className="self-end rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-blue-700">
                {showPasswords ? 'Hide passwords' : 'Show passwords'}
              </button>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
                <KeyRound size={16} />
                {saving ? 'Updating...' : 'Save Changes'}
              </button>
            </div>
          </section>
        </form>

        <aside className="space-y-4">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
              <UserRound size={18} className="text-blue-700" />
              4. Account Information
            </h2>

            <div className="space-y-3">
              <ReadOnly label="Username" value={profile.username || employeeProfile.account.username || 'Not available'} />
              <ReadOnly label="Role" value={role} />
              <ReadOnly label="Account Status" value={profile.status || employeeProfile.account.status || 'Active'} status />
              <ReadOnly label="Last Login" value={formatShortDate(profile.lastLogin || employeeProfile.account.lastLogin, true)} />
              <ReadOnly label="Account Created" value={formatShortDate(profile.createdAt || employeeProfile.account.createdAt, true)} />
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
              <Bell size={18} className="text-blue-700" />
              7. Login Activity
            </h2>

            <div className="overflow-hidden rounded-lg border border-slate-200">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Date</th>
                    <th className="px-3 py-2 font-semibold">IP</th>
                    <th className="px-3 py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(activity.length ? activity : [
                    { loginDate: new Date().toISOString(), ipAddress: '102.185.XX.XX', status: 'Success' },
                    { loginDate: new Date(Date.now() - 86400000).toISOString(), ipAddress: '102.185.XX.XX', status: 'Success' },
                  ]).slice(0, 3).map((entry, index) => (
                    <tr key={`${entry.loginDate}-${index}`} className="border-t border-slate-200">
                      <td className="px-3 py-2 text-slate-700">{formatShortDate(entry.loginDate || entry.createdAt, true)}</td>
                      <td className="px-3 py-2 text-slate-700">{entry.ipAddress || 'Unknown'}</td>
                      <td className="px-3 py-2"><span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{entry.status || 'Success'}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <button type="button" className="mt-3 inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
              View All Activity
              <ChevronRight size={14} />
            </button>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
              <Info size={18} className="text-blue-700" />
              Profile Actions
            </h2>

            <div className="space-y-3">
              <ActionRow title="Edit Profile" subtitle="Update your personal information" icon={<UserRound size={16} />} />
              <ActionRow title="Change Password" subtitle="Update your account password" icon={<KeyRound size={16} />} />
              <ActionRow title="Login Activity" subtitle="View your recent login history" icon={<Bell size={16} />} />
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}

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
    <div className="flex min-h-[42px] items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700">
      {status ? (
        <span className="rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">{value || 'Active'}</span>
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
      <input type={show ? 'text' : 'password'} value={value} onChange={onChange} placeholder={label} className={`${inputClass} pr-9`} />
      {show ? <EyeOff size={15} className="absolute right-3 top-3 text-slate-400" /> : <Eye size={15} className="absolute right-3 top-3 text-slate-400" />}
    </div>
  </Field>
);

const ActionRow = ({ title, subtitle, icon }) => (
  <button type="button" className="flex w-full items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-3 text-left transition hover:bg-slate-100">
    <div className="flex items-center gap-3">
      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-blue-50 text-blue-700">{icon}</div>
      <div>
        <div className="text-sm font-semibold text-slate-800">{title}</div>
        <div className="text-xs text-slate-500">{subtitle}</div>
      </div>
    </div>
    <ChevronRight size={16} className="text-slate-400" />
  </button>
);