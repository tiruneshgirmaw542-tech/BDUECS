import React, { useState, useEffect } from 'react';
import API from '../utils/api.jsx';
import { Plus, Save, CheckCircle2, XCircle } from 'lucide-react';

const AdminUserRoleManagement = () => {
  const [activeTab, setActiveTab] = useState('UsersList'); // 'UsersList' or 'RolesPermissions'
  const [users, setUsers] = useState([]);
  const [selectedRole, setSelectedRole] = useState('HR');
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);

  // New User Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    role: 'hr_officer',
  });

  // Permissions Matrix State
  const [permissionsMatrix, setPermissionsMatrix] = useState({});

  const modules = ['Dashboard', 'User Management', 'HR Management', 'Finance Management', 'ICT Management'];
  const actions = ['view', 'add', 'edit', 'delete', 'approve', 'export'];

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [usersResponse, rolesResponse] = await Promise.all([
        API.get('/admin/users'),
        API.get('/admin/roles'),
      ]);
      if (usersResponse.data.success) setUsers(usersResponse.data.users);
      if (rolesResponse.data.success) {
        const loadedRoles = rolesResponse.data.roles || [];
        setRoles(loadedRoles);
        setPermissionsMatrix(Object.fromEntries(loadedRoles.map((role) => [
          role.roleName,
          normalizePermissions(role.permissions),
        ])));
        if (loadedRoles.length) setSelectedRole(loadedRoles[0].roleName);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load users and roles.');
    } finally {
      setLoading(false);
    }
  };

  const normalizePermissions = (permissions) => {
    if (!permissions) return {};
    return Object.fromEntries(Object.entries(permissions).map(([module, values]) => [
      module,
      { ...values },
    ]));
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    try {
      const res = await API.post('/admin/users/create', formData);
      if (res.data.success) {
        alert('User created successfully!');
        setShowModal(false);
        setFormData({ name: '', email: '', password: '', role: 'hr_officer' });
        fetchData();
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Error creating user');
    }
  };

  const handleCheckboxChange = (module, action) => {
    setPermissionsMatrix(prev => {
      const currentRolePerms = prev[selectedRole] || {};
      const currentModulePerms = currentRolePerms[module] || {};
      return {
        ...prev,
        [selectedRole]: {
          ...currentRolePerms,
          [module]: { ...currentModulePerms, [action]: !currentModulePerms[action] }
        }
      };
    });
  };

  const handleSavePermissions = async () => {
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const response = await API.put(`/admin/roles/permissions/${encodeURIComponent(selectedRole)}`, {
        permissions: permissionsMatrix[selectedRole]
      });
      const savedRole = response.data.role;
      setRoles((currentRoles) => currentRoles.map((role) => role.roleName === selectedRole ? savedRole : role));
      setMessage(`Permissions for ${selectedRole} updated successfully.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save permissions.');
    } finally {
      setSaving(false);
    }
  };

  const selectedRoleData = roles.find((role) => role.roleName === selectedRole);

  return (
    <div className="p-6 bg-slate-50 min-h-screen">
      {error && <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}
      {message && <div className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-900">User & Role Management</h1>
        <div className="flex gap-2">
          <button onClick={() => setActiveTab('UsersList')} className={`px-4 py-2 rounded-lg font-medium text-sm ${activeTab === 'UsersList' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border'}`}>Users List</button>
          <button onClick={() => setActiveTab('RolesPermissions')} className={`px-4 py-2 rounded-lg font-medium text-sm ${activeTab === 'RolesPermissions' ? 'bg-blue-600 text-white' : 'bg-white text-slate-600 border'}`}>Roles & Permissions</button>
        </div>
      </div>

      {activeTab === 'UsersList' && (
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-slate-800">Users List</h2>
            <button onClick={() => setShowModal(true)} className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2">
              <Plus className="w-4 h-4" /> Create New User
            </button>
          </div>

          {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading users...</p> : <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b text-xs font-semibold text-slate-500 bg-slate-50">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">Full Name</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y text-sm">
              {users.map((user, idx) => (
                <tr key={user._id || idx} className="hover:bg-slate-50">
                  <td className="py-3 px-4">{idx + 1}</td>
                  <td className="py-3 px-4 font-semibold">{user.name}</td>
                  <td className="py-3 px-4 text-slate-600">{user.email}</td>
                  <td className="py-3 px-4 uppercase text-blue-600 font-medium">{user.role}</td>
                  <td className="py-3 px-4 text-emerald-600">● {user.status || 'Active'}</td>
                </tr>
              ))}
            </tbody>
          </table>}
        </div>
      )}

      {activeTab === 'RolesPermissions' && (
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-800">Permissions Matrix</h2>
              <p className="text-sm text-slate-500">{selectedRoleData?.description || 'Manage access by role.'}</p>
            </div>
            <button onClick={handleSavePermissions} disabled={loading || saving || !selectedRole} className="bg-blue-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2">
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Permissions'}
            </button>
          </div>

          <div className="mb-6 flex flex-wrap gap-2">
            {roles.map((role) => <button key={role.roleName} onClick={() => setSelectedRole(role.roleName)} className={`rounded-lg border px-4 py-2 text-sm font-medium ${selectedRole === role.roleName ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-300'}`}>{role.roleName}</button>)}
            {!loading && !roles.length && <p className="text-sm text-slate-500">No roles have been configured yet.</p>}
          </div>

          {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading roles...</p> : <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b text-xs font-semibold text-slate-500 bg-slate-50">
                <th className="py-3 px-4">Module</th>
                {actions.map(action => <th key={action} className="py-3 px-4 text-center capitalize">{action}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y text-sm">
              {modules.map(module => {
                const modPerms = permissionsMatrix[selectedRole]?.[module] || {};
                return (
                  <tr key={module} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-medium">{module}</td>
                    {actions.map(action => (
                      <td key={action} className="py-3 px-4 text-center">
                        <button type="button" aria-label={`${module} ${action}`} onClick={() => handleCheckboxChange(module, action)} className="inline-flex items-center justify-center rounded p-1 hover:bg-slate-100">
                          {modPerms[action] ? <CheckCircle2 className="h-5 w-5 text-emerald-500" /> : <XCircle className="h-5 w-5 text-red-400" />}
                        </button>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>}
        </div>
      )}

      {/* Modal for Creating User */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center">
          <div className="bg-white p-6 rounded-xl w-96 shadow-lg">
            <h3 className="text-lg font-bold mb-4">Create New User</h3>
            <form onSubmit={handleCreateUser} className="space-y-4">
              <input type="text" placeholder="Full Name" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full p-2 border rounded" required />
              <input type="email" placeholder="Email" value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full p-2 border rounded" required />
              <input type="password" placeholder="Password" value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full p-2 border rounded" required />
              <select value={formData.role} onChange={e => setFormData({...formData, role: e.target.value})} className="w-full p-2 border rounded">
                <option value="hr_officer">HR Officer</option>
                <option value="finance_officer">Finance Officer</option>
                <option value="ict_officer">ICT Officer</option>
                <option value="library_officer">Library Officer</option>
              </select>
              <div className="flex justify-end gap-2 mt-4">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded text-slate-600">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUserRoleManagement;