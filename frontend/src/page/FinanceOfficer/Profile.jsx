import React, { useEffect, useState, useCallback } from "react";
import API from "../../utils/api.jsx";
import { useAuth } from "../../context/authContext.jsx";
import { Camera, Edit2, Save, X, Lock, Shield, Eye, EyeOff, Loader, AlertCircle, CheckCircle } from "lucide-react";
import { validateProfileForm } from "../../utils/profileValidation";

export default function Profile() {
  const { updateUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [passwordUpdating, setPasswordUpdating] = useState(false);
  const [photoUpdating, setPhotoUpdating] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSuccess, setPasswordSuccess] = useState("");
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState("profile"); // profile, security, notifications, activity

  // Profile State
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    gender: "",
    address: "",
    designation: "",
    department: "",
    employeeId: "",
    role: "",
    status: "Active",
  });

  // Form State
  const [formData, setFormData] = useState({ ...profile });
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false,
  });

  // Security & Activity State
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [activities, setActivities] = useState([]);
  const [notificationPreferences, setNotificationPreferences] = useState({
    newClearanceRequest: true,
    departmentActionRequired: true,
    clearanceCompleted: true,
    securityAlerts: true,
    systemAlerts: false,
    emailNotifications: true,
    inAppNotifications: true,
  });

  // Fetch Profile Data
  const fetchProfile = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      
      const response = await API.get("/profile", {
        timeout: 10000
      });
      
      if (response.data && (response.data.success || response.data.user)) {
        const userData = response.data.user || response.data;
        setProfile(userData);
        setFormData(userData);
        setTwoFactorEnabled(Boolean(userData.twoFactorEnabled));
        
        try {
          const overviewResponse = await API.get("/profile/overview", {
            timeout: 10000
          });
          if (overviewResponse.data) {
            setActivities(overviewResponse.data.activities || []);
            if (overviewResponse.data.preferences) {
              setNotificationPreferences(overviewResponse.data.preferences);
            }
          }
        } catch (overviewErr) {
          console.warn("Could not load activity overview:", overviewErr);
        }
      } else {
        setError(response.data?.error || "Failed to load profile");
      }
    } catch (err) {
      console.error("Profile fetch error:", err);
      setError(err.response?.data?.error || err.message || "Failed to load profile");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  // Handle Profile Input Change
  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please upload a JPG, PNG, or WEBP image.");
      e.target.value = "";
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Profile photo must be smaller than 2MB.");
      e.target.value = "";
      return;
    }
    try {
      setPhotoUpdating(true);
      setError("");
      const data = new FormData();
      data.append("profilePhoto", file);
      const response = await API.put("/profile/photo", data);
      const updatedUser = response.data?.user || {};
      setProfile((current) => ({ ...current, ...updatedUser }));
      setFormData((current) => ({ ...current, ...updatedUser }));
      if (updatedUser.profileImage) updateUser({ profileImage: updatedUser.profileImage });
      setSuccess("Profile photo updated successfully!");
      setTimeout(() => setSuccess(""), 3000);
    } catch (uploadError) {
      setError(uploadError.response?.data?.error || "Unable to update profile photo.");
    } finally {
      setPhotoUpdating(false);
      e.target.value = "";
    }
  };

  // Handle Password Input Change
  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData((prev) => ({ ...prev, [name]: value }));
  };

  // Update Profile Information (Password removed from here)
  const handleUpdateProfile = async (e) => {
    e.preventDefault();

    const validationError = validateProfileForm(formData);
    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setUpdating(true);
      setError("");
      
      const updateData = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        dateOfBirth: formData.dateOfBirth,
        gender: formData.gender,
        address: formData.address,
      };

      const response = await API.put("/profile/update", updateData);
      
      if (response.data.success || response.data.user) {
        const updatedUser = response.data.user || response.data;
        setProfile(updatedUser);
        setFormData(updatedUser);
        setIsEditing(false);
        setSuccess("Profile updated successfully!");
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError(response.data.error || "Failed to update profile");
      }
    } catch (err) {
      console.error("Update error:", err);
      setError(err.response?.data?.error || err.message || "Failed to update profile");
    } finally {
      setUpdating(false);
    }
  };

  // Update Password Separately (Dedicated Handler)
  const handleUpdatePassword = async (e) => {
    e.preventDefault();
    setPasswordError("");
    setPasswordSuccess("");

    if (!passwordData.currentPassword || !passwordData.newPassword || !passwordData.confirmPassword) {
      setPasswordError("All password fields are required");
      return;
    }

    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setPasswordError("New passwords do not match");
      return;
    }

    if (passwordData.newPassword.length < 8) {
      setPasswordError("Password must be at least 8 characters");
      return;
    }

    try {
      setPasswordUpdating(true);
      
      const response = await API.put("/profile/update", {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });

      if (response.data.success || response.data.user) {
        setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
        setPasswordSuccess("Password updated successfully!");
        setTimeout(() => setPasswordSuccess(""), 3000);
      } else {
        setPasswordError(response.data.error || "Failed to update password");
      }
    } catch (err) {
      console.error("Password update error:", err);
      setPasswordError(err.response?.data?.error || err.message || "Failed to update password");
    } finally {
      setPasswordUpdating(false);
    }
  };

  // Update Security Settings (2FA)
  const handleTwoFactorToggle = async () => {
    const nextValue = !twoFactorEnabled;
    try {
      setError("");
      const response = await API.patch("/profile/security", { 
        twoFactorEnabled: nextValue 
      });
      
      if (response.data) {
        setTwoFactorEnabled(nextValue);
        setSuccess(`Two-Factor Authentication ${nextValue ? "enabled" : "disabled"}`);
        setTimeout(() => setSuccess(""), 3000);
      } else {
        setError("Failed to update security settings");
      }
    } catch (err) {
      console.error("Security update error:", err);
      setError(err.response?.data?.error || err.message || "Failed to update security settings");
    }
  };

  // Update Notification Preferences
  const handleNotificationToggle = async (key) => {
    const newPreferences = { ...notificationPreferences, [key]: !notificationPreferences[key] };
    setNotificationPreferences(newPreferences);
    
    try {
      const response = await API.patch("/profile/notification-preferences", newPreferences);
      if (response.data && !response.data.success && response.data.error) {
        setError(response.data.error);
        setNotificationPreferences((prev) => ({ ...prev, [key]: !prev[key] }));
      }
    } catch (err) {
      console.warn("Notification preference update error:", err);
      setNotificationPreferences((prev) => ({ ...prev, [key]: !prev[key] }));
    }
  };

  if (loading) {
    return (
      <div className="p-6 bg-slate-50 min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="w-12 h-12 rounded-full border-4 border-slate-200 border-t-blue-600 animate-spin mx-auto"></div>
          <p className="text-slate-600 font-semibold">Loading your profile...</p>
          <p className="text-xs text-slate-500">Please wait while we fetch your information</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">My Profile</h1>
          <p className="text-sm text-slate-600 mt-1">Manage your account settings and preferences</p>
        </div>
        {!isEditing && activeTab === "profile" && (
          <button
            onClick={() => setIsEditing(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            <Edit2 size={16} /> Edit Profile
          </button>
        )}
      </div>

      {/* Alert Messages */}
      {error && (
        <div className="mb-4 p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
          <button
            onClick={() => fetchProfile()}
            className="px-3 py-1 text-sm font-semibold bg-rose-100 hover:bg-rose-200 rounded transition"
          >
            Retry
          </button>
        </div>
      )}
      {success && (
        <div className="mb-4 p-4 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg flex items-center gap-2">
          <CheckCircle size={18} />
          {success}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 border-b border-slate-200">
        <div className="flex gap-6">
          {["profile", "security", "notifications", "activity"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-3 font-semibold text-sm border-b-2 transition ${
                activeTab === tab
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Profile Tab */}
      {activeTab === "profile" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm flex flex-col items-center text-center">
            <div className="relative mb-14">
              <div className="w-24 h-24 overflow-hidden rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white font-bold text-3xl">
                {profile.profileImage ? <img src={profile.profileImage.startsWith("http") ? profile.profileImage : `${profile.profileImage}`} alt="Profile" className="h-full w-full object-cover" /> : profile.name?.split(" ").map((n) => n[0]).join("") || "U"}
              </div>
              <label className="absolute -bottom-10 left-1/2 flex -translate-x-1/2 cursor-pointer items-center gap-1.5 rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-md hover:bg-blue-700">
                {photoUpdating ? <Loader size={14} className="animate-spin" /> : <Camera size={14} />}
                {photoUpdating ? "Uploading..." : "Upload Photo"}
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handlePhotoChange} disabled={photoUpdating} className="hidden" />
              </label>
            </div>
            <h2 className="text-lg font-bold text-slate-900">{profile.name}</h2>
            <p className="text-sm text-slate-600 mt-1">{profile.designation || profile.role}</p>
            <p className="text-sm text-slate-500 mt-2">{profile.department}</p>
            <p className="text-xs text-slate-400 mt-1">{profile.email}</p>
            <div className="mt-4 pt-4 border-t border-slate-200 w-full text-left text-xs space-y-2">
              <div>
                <span className="text-slate-500">Employee ID:</span>
                <p className="font-semibold text-slate-900">{profile.employeeId || "N/A"}</p>
              </div>
              <div>
                <span className="text-slate-500">Status:</span>
                <p className="font-semibold text-emerald-600">{profile.status}</p>
              </div>
            </div>
          </div>

          <div className="md:col-span-2 bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Full Name *</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleInputChange}
                  readOnly={!isEditing}
                  className={`w-full px-3 py-2 border rounded-lg text-sm ${
                    isEditing ? "border-slate-300 bg-white" : "border-slate-200 bg-slate-50 text-slate-600"
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  readOnly={!isEditing}
                  className={`w-full px-3 py-2 border rounded-lg text-sm ${
                    isEditing ? "border-slate-300 bg-white" : "border-slate-200 bg-slate-50 text-slate-600"
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  readOnly={!isEditing}
                  className={`w-full px-3 py-2 border rounded-lg text-sm ${
                    isEditing ? "border-slate-300 bg-white" : "border-slate-200 bg-slate-50 text-slate-600"
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Gender</label>
                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                  disabled={!isEditing}
                  className={`w-full px-3 py-2 border rounded-lg text-sm ${
                    isEditing ? "border-slate-300 bg-white" : "border-slate-200 bg-slate-50 text-slate-600"
                  }`}
                >
                  <option value="">Select Gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Date of Birth</label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={formData.dateOfBirth ? formData.dateOfBirth.split("T")[0] : ""}
                  onChange={handleInputChange}
                  readOnly={!isEditing}
                  className={`w-full px-3 py-2 border rounded-lg text-sm ${
                    isEditing ? "border-slate-300 bg-white" : "border-slate-200 bg-slate-50 text-slate-600"
                  }`}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Address</label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleInputChange}
                  readOnly={!isEditing}
                  rows="2"
                  className={`w-full px-3 py-2 border rounded-lg text-sm ${
                    isEditing ? "border-slate-300 bg-white" : "border-slate-200 bg-slate-50 text-slate-600"
                  }`}
                />
              </div>

              {isEditing && (
                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={updating}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
                  >
                    {updating ? <Loader size={16} className="animate-spin" /> : <Save size={16} />}
                    Save Changes
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(false);
                      setFormData(profile);
                      setError("");
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100 transition"
                  >
                    <X size={16} /> Cancel
                  </button>
                </div>
              )}
            </form>
          </div>
        </div>
      )}

      {/* Security Tab (Dedicated Change Password & 2FA Section) */}
      {activeTab === "security" && (
        <div className="max-w-2xl space-y-6">
          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm space-y-4">
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-1">Change Password</h3>
              <p className="text-sm text-slate-600">Update your account password securely</p>
            </div>

            {passwordError && (
              <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-sm flex items-center gap-2">
                <AlertCircle size={16} />
                <span>{passwordError}</span>
              </div>
            )}
            {passwordSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg text-sm flex items-center gap-2">
                <CheckCircle size={16} />
                <span>{passwordSuccess}</span>
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Current Password</label>
                <div className="relative">
                  <input
                    type={showPasswords.current ? "text" : "password"}
                    name="currentPassword"
                    value={passwordData.currentPassword}
                    onChange={handlePasswordChange}
                    placeholder="Enter current password"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => ({ ...prev, current: !prev.current }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                  >
                    {showPasswords.current ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">New Password</label>
                <div className="relative">
                  <input
                    type={showPasswords.new ? "text" : "password"}
                    name="newPassword"
                    value={passwordData.newPassword}
                    onChange={handlePasswordChange}
                    placeholder="Minimum 8 characters"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => ({ ...prev, new: !prev.new }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                  >
                    {showPasswords.new ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Confirm New Password</label>
                <div className="relative">
                  <input
                    type={showPasswords.confirm ? "text" : "password"}
                    name="confirmPassword"
                    value={passwordData.confirmPassword}
                    onChange={handlePasswordChange}
                    placeholder="Re-enter new password"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => ({ ...prev, confirm: !prev.confirm }))}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500"
                  >
                    {showPasswords.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={passwordUpdating}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition disabled:opacity-50"
              >
                {passwordUpdating ? <Loader size={16} className="animate-spin" /> : <Lock size={16} />}
                Update Password
              </button>
            </form>
          </div>

          <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="space-y-1">
              <h4 className="text-sm font-semibold text-slate-900">Two-Factor Authentication (2FA)</h4>
              <p className="text-xs text-slate-500">Add an extra layer of security to your account during login.</p>
            </div>
            <button
              type="button"
              onClick={handleTwoFactorToggle}
              className={`flex h-6 w-11 items-center rounded-full p-1 transition ${twoFactorEnabled ? 'bg-blue-600' : 'bg-slate-300'}`}
            >
              <span className={`h-4 w-4 rounded-full bg-white transition transform ${twoFactorEnabled ? 'translate-x-5' : 'translate-x-0'}`} />
            </button>
          </div>
        </div>
      )}

      {/* Notifications Tab */}
      {activeTab === "notifications" && (
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm max-w-2xl space-y-6">
          <div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Notification Preferences</h3>
            <p className="text-sm text-slate-600">Choose what updates you want to receive</p>
          </div>

          <div className="space-y-4">
            {Object.entries(notificationPreferences).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-none">
                <span className="text-sm text-slate-700 capitalize">
                  {key.replace(/([A-Z])/g, ' $1')}
                </span>
                <button
                  type="button"
                  onClick={() => handleNotificationToggle(key)}
                  className={`flex h-6 w-11 items-center rounded-full p-1 transition ${value ? 'bg-blue-600' : 'bg-slate-300'}`}
                >
                  <span className={`h-4 w-4 rounded-full bg-white transition transform ${value ? 'translate-x-5' : 'translate-x-0'}`} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Activity Tab */}
      {activeTab === "activity" && (
        <div className="bg-white p-6 rounded-lg border border-slate-200 shadow-sm max-w-2xl space-y-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900 mb-1">Recent Activity</h3>
            <p className="text-sm text-slate-600">Log of recent actions associated with your account</p>
          </div>

          {activities.length === 0 ? (
            <p className="text-sm text-slate-500 py-4 text-center">No recent activity found.</p>
          ) : (
            <div className="space-y-3">
              {activities.map((act, index) => (
                <div key={index} className="flex justify-between items-center p-3 bg-slate-50 rounded-lg text-sm">
                  <span className="text-slate-800">{act.description || act.action}</span>
                  <span className="text-xs text-slate-400">{new Date(act.timestamp || act.createdAt).toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}