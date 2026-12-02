import React, { useState, useEffect } from 'react';
import axios from 'axios';

const SystemSettings = ({ initialData, onRefresh }) => {
  const [settings, setSettings] = useState({
    systemName: 'BDU Clearance System',
    theme: 'light',
    maxUploadSizeMB: 10,
    emailNotifications: true,
    maintenanceMode: false
  });
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    if (initialData) {
      setSettings({
        systemName: initialData.systemName || 'BDU Clearance System',
        theme: initialData.theme || 'light',
        maxUploadSizeMB: initialData.maxUploadSizeMB || 10,
        emailNotifications: initialData.emailNotifications ?? true,
        maintenanceMode: initialData.maintenanceMode ?? false
      });
    }
  }, [initialData]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setSettings({
      ...settings,
      [name]: type === 'checkbox' ? checked : value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMsg({ type: '', text: '' });

    try {
      const token = localStorage.getItem('token');
      const res = await axios.put(
        '/api/setting/system-settings',
        settings,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        setMsg({ type: 'success', text: 'System Settings updated successfully!' });
        if (onRefresh) onRefresh();
      }
    } catch (err) {
      setMsg({ type: 'error', text: err.response?.data?.error || 'Failed to update settings' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-3xl mx-auto pt-2">
      {msg.text && (
        <div className={`p-3 rounded-md text-sm ${msg.type === 'success' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
          {msg.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
        <label className="text-sm font-medium text-gray-700">System Name</label>
        <input
          type="text"
          name="systemName"
          value={settings.systemName}
          onChange={handleChange}
          className="md:col-span-2 p-2 border rounded-md text-sm focus:ring-teal-500 focus:border-teal-500"
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
        <label className="text-sm font-medium text-gray-700">Theme</label>
        <select
          name="theme"
          value={settings.theme}
          onChange={handleChange}
          className="md:col-span-2 p-2 border rounded-md text-sm focus:ring-teal-500 focus:border-teal-500"
        >
          <option value="light">Light</option>
          <option value="dark">Dark</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4">
        <label className="text-sm font-medium text-gray-700">Max File Size (MB)</label>
        <input
          type="number"
          name="maxUploadSizeMB"
          value={settings.maxUploadSizeMB}
          onChange={handleChange}
          className="md:col-span-2 p-2 border rounded-md text-sm focus:ring-teal-500 focus:border-teal-500"
        />
      </div>

      <div className="flex items-center space-x-3 pt-2">
        <input
          type="checkbox"
          id="emailNotifications"
          name="emailNotifications"
          checked={settings.emailNotifications}
          onChange={handleChange}
          className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
        />
        <label htmlFor="emailNotifications" className="text-sm font-medium text-gray-700">
          Enable Automated Email Notifications
        </label>
      </div>

      <div className="flex items-center space-x-3">
        <input
          type="checkbox"
          id="maintenanceMode"
          name="maintenanceMode"
          checked={settings.maintenanceMode}
          onChange={handleChange}
          className="h-4 w-4 text-teal-600 focus:ring-teal-500 border-gray-300 rounded"
        />
        <label htmlFor="maintenanceMode" className="text-sm font-medium text-gray-700">
          Maintenance Mode (Lock non-admin access)
        </label>
      </div>

      <div className="flex justify-end pt-4">
        <button
          type="submit"
          disabled={loading}
          className="bg-teal-600 hover:bg-teal-700 text-white font-medium px-6 py-2 rounded-md text-sm transition"
        >
          {loading ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </form>
  );
};

export default SystemSettings;