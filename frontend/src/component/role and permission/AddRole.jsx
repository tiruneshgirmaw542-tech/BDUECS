import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowRight, Check, Save, ShieldCheck, Eye } from "lucide-react";
import API from "../../utils/api";

const modules = [
  "Dashboard", 
  "Users",
  "Roles & Permissions", 
  "Employees", 
   
  "Departments", 
  "Clearance Requests", 
  "Clearance Verification",
  "Fanal Approval", 
  "Certificates", 
  "Notifications", 
  "Reports", 
  "Audit Logs", 
  "Settings", 
  "My Profile",
  "Sports"
];

const actions = ["view", "create", "edit", "delete", "approve","reject" ];
const emptyPermissions = () => Object.fromEntries(modules.map((module) => [module, Object.fromEntries(actions.map((action) => [action, false]))]));
const normalizePermissions = (permissions) => Object.fromEntries(modules.map((module) => [module, { ...emptyPermissions()[module], ...(permissions?.[module] || {}), create: permissions?.[module]?.create ?? permissions?.[module]?.add ?? false }]));

const AddRole = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const editingRole = location.state?.role;
  const [step, setStep] = useState(editingRole ? 2 : 1);
  const [form, setForm] = useState({ roleName: editingRole?.roleName || "", roleCode: editingRole?.roleCode || "", description: editingRole?.description || "", status: editingRole?.status || "Active" });
  const [permissions, setPermissions] = useState(normalizePermissions(editingRole?.permissions));
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState({ type: "", text: "" });

  useEffect(() => {
    if (!editingRole) return;
    setForm({ roleName: editingRole.roleName || "", roleCode: editingRole.roleCode || "", description: editingRole.description || "", status: editingRole.status || "Active" });
    setPermissions(normalizePermissions(editingRole.permissions));
  }, [editingRole]);

  const updateForm = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const togglePermission = (module, action) => setPermissions((current) => ({ ...current, [module]: { ...current[module], [action]: !current[module]?.[action] } }));

  const submitRole = async (event) => {
    event.preventDefault();
    setSaving(true);
    setNotice({ type: "", text: "" });
    try {
      const response = editingRole
        ? await API.put(`/admin/roles/${editingRole._id}`, form)
        : await API.post("/admin/roles", { ...form, permissions: emptyPermissions() });
      setForm((current) => ({ ...current, ...response.data.role }));
      if (!editingRole) setPermissions(emptyPermissions());
      setStep(2);
      setNotice({ type: "success", text: editingRole ? "Role information updated." : "Role created. Configure its permissions below." });
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Unable to create role." });
    } finally {
      setSaving(false);
    }
  };

  const savePermissions = async () => {
    if (!form.roleName) return;
    setSaving(true);
    try {
      await API.put(`/admin/roles/permissions/${encodeURIComponent(form.roleName)}`, { permissions });
      setNotice({ type: "success", text: "Permissions saved successfully." });
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Unable to save permissions." });
    } finally {
      setSaving(false);
    }
  };

  const handleFinalSubmit = async () => {
    setSaving(true);
    try {
      await API.put(`/admin/roles/permissions/${encodeURIComponent(form.roleName)}`, { permissions });
      setNotice({ type: "success", text: "Role and permissions successfully saved!" });
      setTimeout(() => {
        navigate("/admin-dashboard/roles-permissions");
      }, 1000);
    } catch (error) {
      setNotice({ type: "error", text: error.response?.data?.message || "Unable to complete submission." });
      setSaving(false);
    }
  };

  const totalActivePermissions = Object.values(permissions).reduce((acc, mod) => {
    return acc + Object.values(mod).filter(Boolean).length;
  }, 0);

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
         
          <h1 className="mt-1 text-2xl font-bold text-slate-900">{editingRole ? "Edit Role Permissions" : "Add New Role"}</h1>
         
        </div>
        
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <Step number="1" title="Role Information" active={step === 1} complete={step > 1} onClick={() => setStep(1)} />
        <Step number="2" title="Role Permissions" active={step === 2} complete={step > 2} disabled={!form.roleName} onClick={() => form.roleName && setStep(2)} />
        <Step number="3" title="Review & Submit" active={step === 3} disabled={!form.roleName} onClick={() => form.roleName && setStep(3)} />
      </div>

      {notice.text && (
        <div className={`rounded-lg border p-3 text-sm ${notice.type === "error" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>
          {notice.text}
        </div>
      )}

      {/* Step 1: Role Information */}
      {step === 1 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mx-auto max-w-2xl">
            <div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4">
              <span className="rounded-lg bg-blue-50 p-2 text-blue-600"><ShieldCheck size={20} /></span>
              <div>
                <h2 className="text-lg font-bold text-slate-800">Role Information</h2>
                <p className="text-sm text-slate-500">Define the role before granting access.</p>
              </div>
            </div>
            <form onSubmit={submitRole} className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Role Name" name="roleName" value={form.roleName} onChange={updateForm} placeholder="e.g. Admin, HR-ICT, Finance" required />
                <Field label="Role Code" name="roleCode" value={form.roleCode} onChange={updateForm} placeholder="e.g. ADM-01" required />
                <Field label="Description" name="description" value={form.description} onChange={updateForm} placeholder="Describe this role's responsibility" textarea className="sm:col-span-2" />
                <Select label="Role Status" name="status" value={form.status} onChange={updateForm} options={["Active", "Inactive"]} />
              </div>
              <div className="flex justify-end border-t border-slate-100 pt-5">
                <button disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">
                  {saving ? "Saving..." : "Save & Continue to Permissions"}<ArrowRight size={16} />
                </button>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* Step 2: Role Permissions */}
      {step === 2 && (
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              
              <p className="mt-1 text-sm text-slate-500">Set access for <strong>{form.roleName}</strong>.</p>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={savePermissions} disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">
                <Save size={16} />{saving ? "Saving..." : "Save Progress"}
              </button>
              <button onClick={() => setStep(3)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
                Proceed to Review <ArrowRight size={16} />
              </button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-[840px] w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Module</th>
                  {actions.map((action) => <th key={action} className="px-5 py-3 text-center capitalize">{action}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {modules.map((module) => (
                  <tr key={module} className="hover:bg-blue-50/30">
                    <td className="px-5 py-3 font-semibold text-slate-700">{module}</td>
                    {actions.map((action) => (
                      <td key={action} className="px-5 py-3 text-center">
                        <button type="button" onClick={() => togglePermission(module, action)} aria-label={`${module} ${action}`} className={`inline-flex h-8 w-8 items-center justify-center rounded-md border ${permissions[module]?.[action] ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 bg-white text-transparent hover:border-blue-300"}`}>
                          <Check size={15} />
                        </button>
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex justify-between border-t border-slate-100 p-5">
            <button type="button" onClick={() => setStep(1)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
              <ArrowLeft size={16} />Back to Role Information
            </button>
            <button type="button" onClick={() => setStep(3)} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">
              Review Role Details <ArrowRight size={16} />
            </button>
          </div>
        </section>
      )}

      {/* Step 3: Review & Submit Page */}
      {step === 3 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-blue-50 p-2 text-blue-600"><Eye size={20} /></span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-blue-600">Step 3 of 3</p>
                <h2 className="text-lg font-bold text-slate-800">Review Role & Permissions</h2>
                <p className="text-sm text-slate-500">Please review all entered details before final submission.</p>
              </div>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2 rounded-xl bg-slate-50 p-5 border border-slate-200 text-sm">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase">Role Name</p>
              <p className="font-bold text-slate-800 mt-0.5">{form.roleName || " "}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase">Role Code</p>
              <p className="font-bold text-slate-800 mt-0.5">{form.roleCode || " "}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase">Status</p>
              <span className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${form.status === "Active" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                {form.status}
              </span>
            </div>
            <div className="md:col-span-2">
              <p className="text-xs font-semibold text-slate-400 uppercase">Description</p>
              <p className="text-slate-700 mt-0.5">{form.description || "No description provided."}</p>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-800 mb-3">Configured Module Permissions ({totalActivePermissions} actions allowed)</h3>
            <div className="rounded-xl border border-slate-200 overflow-hidden">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-4 py-2.5">Module</th>
                    <th className="px-4 py-2.5">Allowed Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {modules.map((module) => {
                    const activeActions = actions.filter((action) => permissions[module]?.[action]);
                    return (
                      <tr key={module} className="text-slate-700">
                        <td className="px-4 py-2.5 font-semibold">{module}</td>
                        <td className="px-4 py-2.5">
                          {activeActions.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {activeActions.map((act) => (
                                <span key={act} className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 capitalize">
                                  {act}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400 italic">No access</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex justify-between border-t border-slate-100 pt-5">
            <button type="button" onClick={() => setStep(2)} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
              <ArrowLeft size={16} />Back to Permissions
            </button>
            <button type="button" onClick={handleFinalSubmit} disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
              <Save size={16} />{saving ? "Submitting..." : "Confirm & Save Role"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

const Step = ({ number, title, active, complete, disabled, onClick }) => (
  <button type="button" disabled={disabled} onClick={onClick} className={`flex items-center gap-3 border-b-2 sm:border-b-0 sm:border-r px-5 py-4 text-left ${active ? "border-blue-600 bg-blue-50/60" : "border-slate-100 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"}`}>
    <span className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${active || complete ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-500"}`}>
      {complete && !active ? <Check size={16} /> : number}
    </span>
    <span className={`text-sm font-bold ${active ? "text-blue-700" : "text-slate-600"}`}>{title}</span>
  </button>
);

const Field = ({ label, textarea, className = "", ...props }) => (
  <label className={`block text-xs font-semibold text-slate-600 ${className}`}>
    {label}
    {textarea ? (
      <textarea rows="3" className="mt-1.5 w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" {...props} />
    ) : (
      <input className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" {...props} />
    )}
  </label>
);

const Select = ({ label, options, ...props }) => (
  <label className="block text-xs font-semibold text-slate-600">
    {label}
    <select className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm font-normal text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" {...props}>
      {options.map((option) => <option key={option}>{option}</option>)}
    </select>
  </label>
);

export default AddRole;