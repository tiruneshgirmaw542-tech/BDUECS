import React, { useEffect, useState } from 'react'
import { Camera, CheckCircle2, Eye, EyeOff, KeyRound, Loader2, Save, ShieldCheck, UserRound } from 'lucide-react'
import API from '../../utils/api.jsx'
import { useAuth } from '../../context/authContext.jsx'
import { validateProfileForm } from '../../utils/profileValidation'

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
}

const inputClass = 'mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100'
const imageUrl = (value) => value && (value.startsWith('http') || value.startsWith('data:')) ? value : value ? `/${value.replace(/^\/+/, '')}` : ''

const Profile = () => {
  const { user, login } = useAuth()
  const [profile, setProfile] = useState(user || {})
  const [form, setForm] = useState({ ...emptyForm, name: user?.name || '', email: user?.email || '' })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [photoSaving, setPhotoSaving] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const loaded = (await API.get('/profile')).data?.user || {}
        setProfile(loaded)
        login({ ...user, ...loaded })
        setForm((current) => ({
          ...current,
          name: loaded.name || '',
          email: loaded.email || '',
          phone: loaded.phone || '',
          address: loaded.address || '',
          gender: loaded.gender || '',
          dateOfBirth: loaded.dateOfBirth ? String(loaded.dateOfBirth).slice(0, 10) : '',
        }))
      } catch (requestError) {
        setError(requestError.response?.data?.error || 'Unable to load your profile.')
      } finally {
        setLoading(false)
      }
    }
    loadProfile()
  }, [])

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }))
  }

  const saveProfile = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('')

    const validationError = validateProfileForm(form)
    if (validationError) {
      setError(validationError)
      return
    }

    try {
      setSaving(true)
      const response = await API.put('/profile/update', {
        name: form.name,
        email: form.email,
        phone: form.phone,
        address: form.address,
        gender: form.gender,
        dateOfBirth: form.dateOfBirth,
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      })

      const updated = { ...profile, ...response.data.user, ...form }
      setProfile(updated)
      login({ ...user, ...updated })
      setForm((current) => ({ ...current, currentPassword: '', newPassword: '', confirmPassword: '' }))
      setMessage('Profile updated successfully.')
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to update your profile.')
    } finally {
      setSaving(false)
    }
  }

  const selectPhoto = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const extension = file.name.slice(file.name.lastIndexOf('.')).toLowerCase()
    const validType = ['.jpg', '.jpeg', '.png', '.webp'].includes(extension) || file.type?.startsWith('image/')

    if (!validType) {
      setError('Profile photo must be a JPG, PNG, or WEBP image.')
      event.target.value = ''
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Profile photo must be smaller than 10MB.')
      event.target.value = ''
      return
    }

    try {
      setPhotoSaving(true)
      setError('')
      setMessage('')

      const data = new FormData()
      data.append('profilePhoto', file)

      const response = await API.put('/profile/photo', data)
      const updated = { ...profile, ...response.data.user }
      setProfile(updated)
      login({ ...user, ...updated })
      setMessage('Profile photo updated successfully.')
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to update profile photo.')
    } finally {
      setPhotoSaving(false)
      event.target.value = ''
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 size={18} className="animate-spin" /> Loading profile...
      </div>
    )
  }

  const name = profile.name || 'Library Officer'
  const photo = imageUrl(profile.profileImage)

  return (
    <div className="mx-auto max-w-6xl space-y-4 pb-6">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">My Profile</h1>
        </div>
        <button
          type="submit"
          form="library-profile-form"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60"
        >
          <Save size={16} />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </header>

      {error && (
        <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {message && (
        <div role="status" className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          <CheckCircle2 size={16} />
          {message}
        </div>
      )}

      <form id="library-profile-form" onSubmit={saveProfile} className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-4">
          <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
            <SectionTitle icon={UserRound} title="Profile Information" />

            <div className="grid gap-5 md:grid-cols-[145px_1fr]">
              <div className="flex flex-col items-center">
                <div className="relative flex h-28 w-28 items-center justify-center overflow-hidden rounded-full border-4 border-teal-100 bg-teal-50 text-3xl font-bold text-teal-700">
                  {photo ? (
                    <img src={photo} alt={name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="select-none">{name.slice(0, 2).toUpperCase()}</span>
                  )}

                  <label
                    htmlFor="library-profile-photo"
                    title="Change profile photo"
                    className="absolute bottom-0 right-0 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-teal-600 text-white ring-2 ring-white"
                  >
                    <Camera size={15} />
                  </label>
                </div>

                <label
                  htmlFor="library-profile-photo"
                  className={`mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-teal-300 bg-teal-50 px-3 py-1.5 text-[11px] font-semibold text-teal-700 transition hover:bg-teal-100 ${photoSaving ? 'cursor-wait opacity-60' : ''}`}
                >
                  <Camera size={13} />
                  {photoSaving ? 'Uploading...' : 'Upload Photo'}
                </label>

                <input
                  id="library-profile-photo"
                  type="file"
                  accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
                  onChange={selectPhoto}
                  disabled={photoSaving}
                  className="hidden"
                />

                <p className="mt-2 text-[10px] text-slate-400">
                  {photoSaving ? 'Uploading...' : 'JPG, PNG or WEBP up to 10MB'}
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Full Name">
                  <input value={form.name} onChange={(event) => update('name', event.target.value)} className={inputClass} />
                </Field>

                <Field label="Employee ID">
                  <input value={profile.employeeId || 'Not available'} readOnly className={`${inputClass} bg-slate-50 text-slate-500`} />
                </Field>

                <Field label="Gender">
                  <select value={form.gender} onChange={(event) => update('gender', event.target.value)} className={inputClass}>
                    <option value="">Select gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </Field>

                <Field label="Date of Birth">
                  <input
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(event) => update('dateOfBirth', event.target.value)}
                    className={inputClass}
                  />
                </Field>
              </div>
            </div>
          </section>

          <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
            <SectionTitle icon={UserRound} title="Contact Information" />

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Email Address">
                <input type="email" value={form.email} onChange={(event) => update('email', event.target.value)} className={inputClass} />
              </Field>

              <Field label="Phone Number">
                <input value={form.phone} onChange={(event) => update('phone', event.target.value)} className={inputClass} />
              </Field>

              <Field label="Address" className="sm:col-span-2">
                <input value={form.address} onChange={(event) => update('address', event.target.value)} className={inputClass} />
              </Field>
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
            <SectionTitle icon={ShieldCheck} title="Account Information" />

            <div className="space-y-3">
              <ReadOnly label="Username" value={profile.username || user?.username || 'Library Officer'} />
              <ReadOnly label="Department" value={profile.department || 'Library Officer'} />
              <ReadOnly label="Role" value={profile.role || 'Library Officer'} />
              <ReadOnly label="Account Status" value={profile.status || 'ACTIVE'} />
            </div>
          </section>

          <section className="rounded-md border border-slate-200 bg-white p-5 shadow-sm">
            <SectionTitle icon={KeyRound} title="Security" />

            <div className="space-y-3">
              <PasswordField
                label="Current Password"
                value={form.currentPassword}
                visible={showPassword.current}
                onToggle={() => setShowPassword((current) => ({ ...current, current: !current.current }))}
                onChange={(event) => update('currentPassword', event.target.value)}
              />

              <PasswordField
                label="New Password"
                value={form.newPassword}
                visible={showPassword.new}
                onToggle={() => setShowPassword((current) => ({ ...current, new: !current.new }))}
                onChange={(event) => update('newPassword', event.target.value)}
              />

              <PasswordField
                label="Confirm Password"
                value={form.confirmPassword}
                visible={showPassword.confirm}
                onToggle={() => setShowPassword((current) => ({ ...current, confirm: !current.confirm }))}
                onChange={(event) => update('confirmPassword', event.target.value)}
              />
            </div>
          </section>
        </aside>
      </form>
    </div>
  )
}

const SectionTitle = ({ icon: Icon, title }) => (
  <h2 className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3 text-sm font-bold text-slate-800">
    <Icon size={17} className="text-teal-600" />
    {title}
  </h2>
)

const Field = ({ label, children, className = '' }) => (
  <label className={`block text-xs font-semibold text-slate-600 ${className}`}>
    {label}
    {children}
  </label>
)

const ReadOnly = ({ label, value }) => (
  <div className="rounded-md border border-slate-100 bg-slate-50 px-3 py-2">
    <p className="text-[10px] font-semibold text-slate-500">{label}</p>
    <p className="mt-1 text-sm font-medium text-slate-800">{value || 'Not available'}</p>
  </div>
)

const PasswordField = ({ label, value, visible, onToggle, onChange }) => (
  <label className="block text-xs font-semibold text-slate-600">
    {label}
    <div className="relative mt-1.5">
      <input
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        className={`${inputClass} pr-10`}
      />
      <button
        type="button"
        aria-label={`Show ${label}`}
        className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400"
        onClick={onToggle}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  </label>
)

export default Profile
