import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, Edit3, KeyRound, MoreVertical, Plus, Search, Shield, Trash2, UserRound, XCircle } from "lucide-react";
import API from "../../utils/api";

const formatRole = (value) => String(value || "").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
const roleKey = (value) => {
  const normalized = String(value || "").trim().toLowerCase().replace(/[^a-z0-9]/g, "");
  return ["depthead", "departmenthead"].includes(normalized) ? "departmenthead" : normalized;
};
const modules = ["Dashboard", "Users", "Roles", "Permissions", "Employees", "Departments", "Sports", "Clearance Requests", "Certificates", "Reports", "Audit Logs", "Settings"];
const actions = ["view", "create", "edit", "delete", "approve"];
const normalizePermissions = (permissions = {}) => Object.fromEntries(modules.map((module) => {
  const values = permissions[module] || {};
  return [module, { ...values, create: values.create ?? values.add ?? false }];
}));
const permissionCount = (role) => Object.values(normalizePermissions(role.permissions)).reduce((total, module) => total + actions.filter((action) => module[action]).length, 0);

const RoleList = () => {
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [selectedRoleId, setSelectedRoleId] = useState(null);
  const [activeTab, setActiveTab] = useState("roles");
  const [search, setSearch] = useState("");

  const loadRoles = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const [rolesResponse, usersResponse] = await Promise.all([API.get("/admin/roles"), API.get("/admin/users")]);
      const users = usersResponse.data?.users || [];
      const nextRoles = (rolesResponse.data?.roles || []).map((role) => {
        const assignedUsers = users.filter((user) => roleKey(user.role) === roleKey(role.roleName));
        return { ...role, assignedUsers, usersCount: assignedUsers.length };
      });
      setRoles(nextRoles);
      setSelectedRoleId((current) => current || nextRoles[0]?._id || null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load roles and assigned users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadRoles(); }, [loadRoles]);

  const deleteRole = async (role) => {
    if (!window.confirm(`Delete the ${formatRole(role.roleName)} role?`)) return;
    setDeletingId(role._id);
    try {
      await API.delete(`/admin/roles/${role._id}`);
      setRoles((current) => current.filter((item) => item._id !== role._id));
      setSelectedRoleId((current) => current === role._id ? null : current);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to delete role.");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredRoles = useMemo(() => roles.filter((role) => formatRole(role.roleName).toLowerCase().includes(search.toLowerCase())), [roles, search]);
  const selectedRole = roles.find((role) => role._id === selectedRoleId) || filteredRoles[0] || null;

  const togglePermission = async (module, action) => {
    if (!selectedRole) return;
    const permissions = normalizePermissions(selectedRole.permissions);
    permissions[module] = { ...permissions[module], [action]: !permissions[module][action] };
    setRoles((current) => current.map((role) => role._id === selectedRole._id ? { ...role, permissions } : role));
    try {
      await API.put(`/admin/roles/permissions/${encodeURIComponent(selectedRole.roleName)}`, { permissions });
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to save permission change.");
      loadRoles();
    }
  };

  return <div className="space-y-5 p-4 sm:p-8">
    <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center"><div><h1 className="text-2xl font-bold text-slate-900">Roles &amp; Permissions</h1><p className="mt-1 text-sm text-slate-500">Manage user roles and their permissions in the system.</p></div><Link to="/admin-dashboard/roles-permissions/add" className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"><Plus size={17} />Add New Role</Link></div>
    {error && <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>{error}</span><button type="button" onClick={loadRoles} className="font-semibold underline">Retry</button></div>}
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"><div className="flex border-b border-slate-200 px-5">{[["roles", "Roles", Shield], ["permissions", "Permissions", KeyRound]].map(([tab, label, Icon]) => <button type="button" key={tab} onClick={() => setActiveTab(tab)} className={`mr-7 inline-flex items-center gap-2 border-b-2 px-1 py-4 text-sm font-semibold ${activeTab === tab ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700"}`}><Icon size={16} />{label}</button>)}</div>
      <div className="grid min-h-[540px] grid-cols-1 lg:grid-cols-[280px_1fr]"><aside className="border-b border-slate-200 bg-slate-50/60 p-4 lg:border-b-0 lg:border-r"><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-bold text-slate-700">Roles ({roles.length})</h2><span className="text-xs text-slate-400">{loading ? "Loading..." : "Configured"}</span></div><label className="relative block"><Search size={15} className="absolute left-3 top-2.5 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search roles..." className="w-full rounded-md border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs outline-none focus:border-blue-500" /></label><div className="mt-3 space-y-1">{filteredRoles.map((role) => <button type="button" key={role._id || role.roleName} onClick={() => { setSelectedRoleId(role._id); setActiveTab("roles"); }} className={`w-full rounded-lg border px-3 py-3 text-left transition ${selectedRole?._id === role._id ? "border-blue-500 bg-blue-50" : "border-transparent hover:border-slate-200 hover:bg-white"}`}><span className="flex items-center gap-2 text-sm font-semibold text-slate-700"><UserRound size={16} className="text-blue-500" />{formatRole(role.roleName)}</span><span className="mt-1 flex items-center justify-between pl-6 text-[11px] text-slate-400"><span>{role.usersCount || 0} users</span><span className={role.status === "Inactive" ? "text-amber-600" : "text-emerald-600"}>{role.status || "Active"}</span></span></button>)}</div>{!loading && filteredRoles.length === 0 && <p className="px-2 py-8 text-center text-xs text-slate-400">No matching roles.</p>}</aside>
        <div className="min-w-0">{!selectedRole ? <div className="flex h-full items-center justify-center p-8 text-sm text-slate-400">No roles configured yet.</div> : <><div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-start"><div className="flex items-start gap-3"><span className="rounded-lg bg-blue-600 p-3 text-white"><Shield size={22} /></span><div><div className="flex flex-wrap items-center gap-2"><h2 className="text-lg font-bold text-slate-800">Role Details</h2><span className="rounded bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-600">{selectedRole.status || "Active"}</span></div><p className="mt-1 text-base font-semibold text-slate-700">{formatRole(selectedRole.roleName)}</p><p className="mt-1 max-w-xl text-xs text-slate-500">{selectedRole.description || "No description provided."}</p><p className="mt-2 flex items-center gap-1 text-xs text-slate-400"><UserRound size={13} />Users with this role: {selectedRole.usersCount || 0}</p></div></div><div className="flex items-center gap-2"><Link to="/admin-dashboard/roles-permissions/add" state={{ role: selectedRole }} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Edit3 size={14} />Edit Role</Link><button type="button" onClick={() => deleteRole(selectedRole)} disabled={deletingId === selectedRole._id} className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"><Trash2 size={14} />Delete Role</button><button type="button" aria-label="More role actions" className="rounded-md border border-slate-200 p-2 text-slate-500"><MoreVertical size={16} /></button></div></div><div className="flex border-b border-slate-100 px-5"><button type="button" onClick={() => setActiveTab("roles")} className={`border-b-2 px-1 py-3 text-xs font-semibold ${activeTab === "roles" ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500"}`}>Permissions ({permissionCount(selectedRole)})</button><button type="button" onClick={() => setActiveTab("permissions")} className={`ml-6 border-b-2 px-1 py-3 text-xs font-semibold ${activeTab === "permissions" ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500"}`}>Users with this role ({selectedRole.usersCount || 0})</button></div>{activeTab === "roles" ? <div className="overflow-x-auto"><table className="min-w-[650px] w-full text-left text-xs"><thead className="bg-slate-50 text-[11px] font-bold text-slate-500"><tr><th className="px-5 py-3">Module / Feature</th>{actions.map((action) => <th key={action} className="px-4 py-3 text-center capitalize">{action}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{modules.map((module) => <tr key={module} className="hover:bg-blue-50/30"><td className="px-5 py-3 font-semibold text-slate-600">{module}</td>{actions.map((action) => <td key={action} className="px-4 py-3 text-center"><button type="button" onClick={() => togglePermission(module, action)} aria-label={`${module} ${action}`} className="inline-flex rounded-full">{normalizePermissions(selectedRole.permissions)[module]?.[action] ? <CheckCircle2 size={18} className="text-emerald-500" /> : <XCircle size={18} className="text-rose-300" />}</button></td>)}</tr>)}</tbody></table></div> : <div className="p-8 text-center text-sm text-slate-500"><UserRound size={30} className="mx-auto mb-3 text-slate-300" />        <p className="mb-3">{selectedRole.usersCount || 0} users currently have the {formatRole(selectedRole.roleName)} role.</p>{selectedRole.assignedUsers?.length ? <ul className="mx-auto max-w-xl divide-y divide-slate-100 rounded-md border border-slate-200 text-left">{selectedRole.assignedUsers.map((user) => <li key={user._id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"><span className="font-semibold text-slate-700">{user.name || "Unnamed user"}</span><span className="text-xs text-slate-500">{user.username || user.email || "No login identifier"}</span></li>)}</ul> : <p className="mt-1 text-xs text-slate-400">No users are currently assigned to this role. Assign this role from the Users page.</p>}</div>}</>}</div></div>
+    </section>
+  </div>;
};

export default RoleList;
