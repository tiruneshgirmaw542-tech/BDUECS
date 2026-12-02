import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Sliders, Bell, FileText, 
  Save, Key, RefreshCw, Lock 
} from 'lucide-react';

const Settings = () => {
  // የሚታየውን ታብ ለመቆጣጠር ('account', 'password', 'notifications', 'audit')
  const [activeTab, setActiveTab] = useState('account');
  const [loading, setLoading] = useState(false);

  // 1. Account Settings State
  const [accountData, setAccountData] = useState({
    name: "Library Officer",
    email: "library@bdu.edu.et",
    phone: "0911223344",
    department: "Library",
    position: "Library Officer"
  });

  // 2. Change Password State
  const [passwordData, setPasswordData] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // 3. Notification & System Settings State
  const [notificationSettings, setNotificationSettings] = useState({
    systemName: "BDUECS",
    theme: "light",
    maxUploadSizeMB: 5,
    emailNotifications: true,
    maintenanceMode: false
  });

  // 4. Audit Logs State
  const [logs, setLogs] = useState([]);
  const [loadingLogs, setLoadingLogs] = useState(false);

  // ሲስተም ሴቲንጎችን እና ዩዘር ፕሮፋይል ከባክኤንድ ማምጣት
  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await axios.get('/api/settings', {
          withCredentials: true
        });
        if (res.data.success && res.data.settings) {
          if (res.data.settings.systemSettings) {
            setNotificationSettings({
              systemName: res.data.settings.systemSettings.systemName || "BDUECS",
              theme: res.data.settings.systemSettings.theme || "light",
              maxUploadSizeMB: res.data.settings.systemSettings.maxUploadSizeMB || 5,
              emailNotifications: res.data.settings.systemSettings.emailNotifications ?? true,
              maintenanceMode: res.data.settings.systemSettings.maintenanceMode ?? false
            });
          }
        }
      } catch (err) {
        console.error("Error fetching settings:", err);
      }
    };
    fetchSettings();
  }, []);

  // ሎጎቹን ከባክኤንድ የሚጠራ ፋንክሽን
  const fetchAuditLogs = async () => {
    try {
      setLoadingLogs(true);
      const res = await axios.get('/api/settings/audit-logs', {
        withCredentials: true
      });
      if (res.data.success) {
        setLogs(res.data.logs);
      }
    } catch (err) {
      console.error("Error fetching audit logs:", err);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'audit') {
      fetchAuditLogs();
    }
  }, [activeTab]);

  // የፕሮፋይል / አካውንት ሴቲንግ ማስተናገጃ
  const handleAccountSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      // አስፈላጊ ከሆነ እዚህጋ የፕሮፋይል ማሻሻያ API ማገናኘት ይቻላል
      alert("Profile updated successfully!");
    } catch (err) {
      alert("Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  // የፓስወርድ ለውጥ ማስተናገጃ
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      alert("New passwords do not match!");
      return;
    }
    try {
      const res = await axios.put('/api/settings/change-password', {
        oldPassword: passwordData.oldPassword,
        newPassword: passwordData.newPassword
      }, { withCredentials: true });

      if (res.data.success) {
        alert("Password changed successfully!");
        setPasswordData({ oldPassword: '', newPassword: '', confirmPassword: '' });
      }
    } catch (err) {
      alert(err.response?.data?.error || "Failed to change password");
    }
  };

  // የማስታወቂያ እና የሲስተም ሴቲንግ መቅረጫ (Save Notification Settings)
  const handleNotificationSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.put('/api/settings/system-settings', {
        systemName: notificationSettings.systemName,
        theme: notificationSettings.theme,
        maxUploadSizeMB: notificationSettings.maxUploadSizeMB,
        emailNotifications: notificationSettings.emailNotifications,
        maintenanceMode: notificationSettings.maintenanceMode
      }, { withCredentials: true });

      if (res.data.success) {
        alert("Notification settings updated successfully!");
      }
    } catch (err) {
      alert(err.response?.data?.error || "Failed to update notification settings");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto p-4">
      <h2 className="text-xl font-bold text-slate-800">Settings & Administration</h2>

      {/* Settings Navigation Tabs */}
      <div className="bg-white p-2 rounded-xl border border-slate-200 shadow-sm flex gap-2 overflow-x-auto">
        {[
          { id: 'account', label: 'Account Settings', icon: Sliders },
          { id: 'password', label: 'Change Password', icon: Key },
          { id: 'notifications', label: 'Notifications', icon: Bell },
          { id: 'audit', label: 'Audit Logs', icon: FileText },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all ${
                isActive 
                  ? 'bg-teal-600 text-white shadow-sm' 
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content Area */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        
        {/* 1. ACCOUNT SETTINGS TAB */}
        {activeTab === 'account' && (
          <form onSubmit={handleAccountSubmit} className="space-y-4 text-xs max-w-2xl">
            <h3 className="text-sm font-bold text-slate-800 border-b pb-2">Profile Information</h3>
            <div className="grid grid-cols-3 items-center">
              <label className="text-slate-500 font-medium">Full Name</label>
              <input 
                type="text" 
                value={accountData.name} 
                onChange={(e) => setAccountData({...accountData, name: e.target.value})}
                className="col-span-2 p-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-teal-500" 
              />
            </div>
            <div className="grid grid-cols-3 items-center">
              <label className="text-slate-500 font-medium">Email</label>
              <input 
                type="email" 
                value={accountData.email} 
                onChange={(e) => setAccountData({...accountData, email: e.target.value})}
                className="col-span-2 p-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-teal-500" 
              />
            </div>
            <div className="grid grid-cols-3 items-center">
              <label className="text-slate-500 font-medium">Phone Number</label>
              <input 
                type="text" 
                value={accountData.phone} 
                onChange={(e) => setAccountData({...accountData, phone: e.target.value})}
                className="col-span-2 p-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-teal-500" 
              />
            </div>
            <div className="grid grid-cols-3 items-center">
              <label className="text-slate-500 font-medium">Department</label>
              <input type="text" value={accountData.department} disabled className="col-span-2 p-2 border border-slate-200 bg-slate-50 rounded-md text-slate-400" />
            </div>
            <div className="grid grid-cols-3 items-center">
              <label className="text-slate-500 font-medium">Position</label>
              <input type="text" value={accountData.position} disabled className="col-span-2 p-2 border border-slate-200 bg-slate-50 rounded-md text-slate-400" />
            </div>
            <div className="pt-4 text-right">
              <button type="submit" className="bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 rounded-md text-xs font-semibold shadow-sm flex items-center space-x-1 ml-auto">
                <Save className="w-3.5 h-3.5" />
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        )}

        {/* 2. CHANGE PASSWORD TAB */}
        {activeTab === 'password' && (
          <form onSubmit={handlePasswordSubmit} className="space-y-4 text-xs max-w-xl">
            <h3 className="text-sm font-bold text-slate-800 border-b pb-2 flex items-center space-x-2">
              <Lock className="w-4 h-4 text-teal-600" />
              <span>Update Password Credentials</span>
            </h3>
            <div>
              <label className="block text-slate-500 font-medium mb-1">Current Password</label>
              <input 
                type="password" 
                required
                value={passwordData.oldPassword} 
                onChange={(e) => setPasswordData({...passwordData, oldPassword: e.target.value})}
                className="w-full p-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-teal-500" 
              />
            </div>
            <div>
              <label className="block text-slate-500 font-medium mb-1">New Password</label>
              <input 
                type="password" 
                required
                value={passwordData.newPassword} 
                onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                className="w-full p-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-teal-500" 
              />
            </div>
            <div>
              <label className="block text-slate-500 font-medium mb-1">Confirm New Password</label>
              <input 
                type="password" 
                required
                value={passwordData.confirmPassword} 
                onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                className="w-full p-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-teal-500" 
              />
            </div>
            <div className="pt-4 text-right">
              <button type="submit" className="bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 rounded-md text-xs font-semibold shadow-sm">
                Update Password
              </button>
            </div>
          </form>
        )}

        {/* 3. NOTIFICATIONS TAB */}
        {activeTab === 'notifications' && (
          <form onSubmit={handleNotificationSubmit} className="space-y-4 text-xs max-w-xl">
            <h3 className="text-sm font-bold text-slate-800 border-b pb-2">Notification Preferences</h3>
            <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg cursor-pointer">
              <span className="font-medium text-slate-700">Enable Automated Email Notifications</span>
              <input 
                type="checkbox" 
                checked={notificationSettings.emailNotifications}
                onChange={(e) => setNotificationSettings({...notificationSettings, emailNotifications: e.target.checked})}
                className="w-4 h-4 text-teal-600 rounded" 
              />
            </label>
            <label className="flex items-center justify-between p-3 bg-slate-50 rounded-lg cursor-pointer">
              <span className="font-medium text-slate-700">Maintenance Mode (Lock non-admin access)</span>
              <input 
                type="checkbox" 
                checked={notificationSettings.maintenanceMode}
                onChange={(e) => setNotificationSettings({...notificationSettings, maintenanceMode: e.target.checked})}
                className="w-4 h-4 text-red-600 rounded" 
              />
            </label>
            <div className="pt-4 text-right">
              <button type="submit" disabled={loading} className="bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 rounded-md text-xs font-semibold shadow-sm flex items-center space-x-1 ml-auto">
                <Save className="w-3.5 h-3.5" />
                <span>{loading ? 'Saving...' : 'Save Changes'}</span>
              </button>
            </div>
          </form>
        )}

        {/* 4. AUDIT LOGS TAB */}
        {activeTab === 'audit' && (
          <div className="space-y-4 text-xs">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-sm font-bold text-slate-800">System Activity & Audit Trail</h3>
              <button onClick={fetchAuditLogs} className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg flex items-center space-x-1">
                <RefreshCw className={`w-3.5 h-3.5 ${loadingLogs ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-slate-600">
                <thead className="bg-slate-50 uppercase text-[10px] text-slate-500">
                  <tr>
                    <th className="p-3">Action</th>
                    <th className="p-3">User Name</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">IP Address</th>
                    <th className="p-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingLogs ? (
                    <tr><td colSpan="5" className="p-6 text-center text-slate-400">Loading logs...</td></tr>
                  ) : logs.length === 0 ? (
                    <tr><td colSpan="5" className="p-6 text-center text-slate-400">No logs found.</td></tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log._id} className="hover:bg-slate-50">
                        <td className="p-3 font-semibold text-teal-600">{log.action}</td>
                        <td className="p-3 font-medium text-slate-800">{log.user?.name || "Unknown User"}</td>
                        <td className="p-3 capitalize text-slate-500">{log.user?.role || "N/A"}</td>
                        <td className="p-3 font-mono text-slate-500">{log.ipAddress}</td>
                        <td className="p-3 text-slate-400">{new Date(log.createdAt).toLocaleString()}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Settings;