import React, { useState } from 'react';
import API from '../../utils/api';

const Settings = () => {
  const [passwords, setPasswords] = useState({ oldPassword: '', newPassword: '', confirmPassword: '' });
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (passwords.newPassword !== passwords.confirmPassword) {
      setMessage('New password and confirmation password do not match.');
      return;
    }

    if (!passwords.oldPassword || !passwords.newPassword) {
      setMessage('Please fill in all password fields.');
      return;
    }

    setIsSubmitting(true);
    setMessage('');

    try {
      const res = await API.put('/setting/change-password', {
        oldPassword: passwords.oldPassword,
        newPassword: passwords.newPassword,
      });

      setMessage(res.data.message || 'Password changed successfully.');
      setPasswords({ oldPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setMessage(err.response?.data?.error || err.response?.data?.message || 'Password change failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md bg-white p-6 rounded-xl shadow-sm border border-slate-200">
      <h2 className="text-xl font-bold text-slate-800 mb-4">Change Password</h2>
      {message && <p className="mb-4 text-sm text-blue-600 font-medium">{message}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Current Password</label>
          <input
            type="password"
            required
            className="w-full p-2 border rounded-lg"
            value={passwords.oldPassword}
            onChange={(e) => setPasswords({ ...passwords, oldPassword: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">New Password</label>
          <input
            type="password"
            required
            className="w-full p-2 border rounded-lg"
            value={passwords.newPassword}
            onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-600 mb-1">Confirm New Password</label>
          <input
            type="password"
            required
            className="w-full p-2 border rounded-lg"
            value={passwords.confirmPassword}
            onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
          />
        </div>
        <button type="submit" disabled={isSubmitting} className="w-full bg-blue-600 text-white font-medium py-2 rounded-lg hover:bg-blue-700 disabled:opacity-60">
          {isSubmitting ? 'Updating...' : 'Update Password'}
        </button>
      </form>
    </div>
  );
};

export default Settings;