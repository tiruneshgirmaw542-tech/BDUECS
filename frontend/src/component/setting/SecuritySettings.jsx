import React, { useEffect, useState } from "react";
import { CheckCircle2, LockKeyhole, Save, ShieldCheck } from "lucide-react";
import axios from "axios";

const defaults = {
  minPasswordLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecialCharacter: true,
  passwordExpirationDays: 90,
  forcePasswordChange: "On first login (New users)",
  maxLoginAttempts: 5,
  accountLockDuration: 15,
  sessionTimeout: 30,
  twoFactorAuthentication: false,
  loginActivityMonitoring: true,
  adminAccessRestriction: "Admin Only (Recommended)",
  notifyFailedLogin: true,
  notifyAccountLock: true,
  notifyPasswordChange: true,
  notifyNewAdmin: true,
  notifyCriticalChanges: true
};

const SecuritySettings = ({ initialData, onSave, saving, saveMessage }) => {
  const [values, setValues] = useState({ ...defaults, ...initialData });
  const [overview, setOverview] = useState({ activity: [], lockedAccounts: [] });
  useEffect(() => setValues({ ...defaults, ...initialData }), [initialData]);
  useEffect(() => {
    const token = localStorage.getItem("token");
    axios.get("/api/setting/security-overview", { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => { if (response.data.success) setOverview(response.data); })
      .catch(() => setOverview({ activity: [], lockedAccounts: [] }));
  }, [saveMessage]);
  const update = (name, value) => setValues((current) => ({ ...current, [name]: value }));
  const toggle = (name) => update(name, !values[name]);

  return (
    <div className="space-y-5">
      {saveMessage && <div className="flex items-center gap-2 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-700"><CheckCircle2 size={16} />{saveMessage}</div>}
      <div className="grid gap-4 xl:grid-cols-3">
        <SecurityCard icon={<LockKeyhole size={17} />} title="Password Policy" subtitle="Configure password requirements for all users">
          <NumberField label="Minimum Password Length" value={values.minPasswordLength} suffix="characters" onChange={(value) => update("minPasswordLength", value)} />
          <RuleToggle label="Require Uppercase Letter (A-Z)" checked={values.requireUppercase} onChange={() => toggle("requireUppercase")} />
          <RuleToggle label="Require Lowercase Letter (a-z)" checked={values.requireLowercase} onChange={() => toggle("requireLowercase")} />
          <RuleToggle label="Require Number (0-9)" checked={values.requireNumber} onChange={() => toggle("requireNumber")} />
          <RuleToggle label="Require Special Character (@#$%^&*)" checked={values.requireSpecialCharacter} onChange={() => toggle("requireSpecialCharacter")} />
          <NumberField label="Password Expiration" value={values.passwordExpirationDays} suffix="days" onChange={(value) => update("passwordExpirationDays", value)} />
          <SelectField label="Force Password Change" value={values.forcePasswordChange} options={["On first login (New users)", "Every login", "Never"]} onChange={(value) => update("forcePasswordChange", value)} />
        </SecurityCard>
        <SecurityCard icon={<ShieldCheck size={17} />} title="Login Security" subtitle="Configure login and session security">
          <NumberField label="Maximum Login Attempts" value={values.maxLoginAttempts} suffix="attempts" onChange={(value) => update("maxLoginAttempts", value)} />
          <NumberField label="Account Lock Duration" value={values.accountLockDuration} suffix="minutes" onChange={(value) => update("accountLockDuration", value)} />
          <NumberField label="Session Timeout" value={values.sessionTimeout} suffix="minutes" onChange={(value) => update("sessionTimeout", value)} />
          <RuleToggle label="Two-Factor Authentication (2FA)" checked={values.twoFactorAuthentication} onChange={() => toggle("twoFactorAuthentication")} />
          <RuleToggle label="Login Activity Monitoring" checked={values.loginActivityMonitoring} onChange={() => toggle("loginActivityMonitoring")} />
          <SelectField label="Admin Access Restriction" value={values.adminAccessRestriction} options={["Admin Only (Recommended)", "All Authenticated Users"]} onChange={(value) => update("adminAccessRestriction", value)} />
        </SecurityCard>
        <SecurityCard icon={<ShieldCheck size={17} />} title="Security Notifications" subtitle="Configure security alerts and notification settings">
          <RuleToggle label="Notify Admin on Failed Login Attempts" checked={values.notifyFailedLogin} onChange={() => toggle("notifyFailedLogin")} />
          <RuleToggle label="Notify Admin on Account Lock" checked={values.notifyAccountLock} onChange={() => toggle("notifyAccountLock")} />
          <RuleToggle label="Notify Admin on Password Change" checked={values.notifyPasswordChange} onChange={() => toggle("notifyPasswordChange")} />
          <RuleToggle label="Notify Admin on New Admin Created" checked={values.notifyNewAdmin} onChange={() => toggle("notifyNewAdmin")} />
          <RuleToggle label="Notify Admin on Critical Changes" checked={values.notifyCriticalChanges} onChange={() => toggle("notifyCriticalChanges")} />
          <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-700">Security notifications are sent to all system administrators when enabled.</div>
        </SecurityCard>
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        <DataTable title="Login Activity Monitoring" columns={["User", "Action", "IP Address", "Time"]} rows={overview.activity.map((entry) => [entry.userName, entry.action, entry.ipAddress || "-", new Date(entry.createdAt).toLocaleString()])} empty="No security activity recorded yet." />
        <DataTable title="Account Lock Events" columns={["User", "Reason", "Locked Until", "Status"]} rows={overview.lockedAccounts.map((account) => [account.name, `${account.failedLoginAttempts || 0} failed attempts`, new Date(account.lockedUntil).toLocaleString(), "Locked"])} empty="No accounts are currently locked." />
      </div>
      <div className="flex justify-end">
        <button type="button" onClick={() => onSave(values)} disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"><Save size={16} />{saving ? "Saving..." : "Save Changes"}</button>
      </div>
    </div>
  );
};

const SecurityCard = ({ icon, title, subtitle, children }) => <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="mb-4 flex items-start gap-2 border-b border-slate-100 pb-3"><span className="text-blue-600">{icon}</span><div><h2 className="text-sm font-bold text-slate-800">{title}</h2><p className="text-xs text-slate-500">{subtitle}</p></div></div><div className="space-y-2">{children}</div></section>;
const NumberField = ({ label, value, suffix, onChange }) => <label className="block text-xs font-semibold text-slate-600">{label}<span className="relative mt-1 block"><input type="number" min="1" value={value} onChange={(event) => onChange(Number(event.target.value))} className="w-full rounded-md border border-slate-200 px-3 py-2 pr-20 text-sm font-normal focus:border-blue-500 focus:outline-none" /><span className="absolute right-3 top-2.5 text-[10px] text-slate-400">{suffix}</span></span></label>;
const SelectField = ({ label, value, options, onChange }) => <label className="block text-xs font-semibold text-slate-600">{label}<select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none">{options.map((option) => <option key={option}>{option}</option>)}</select></label>;
const RuleToggle = ({ label, checked, onChange }) => <label className="flex items-center justify-between gap-3 border-b border-slate-100 py-2 text-xs text-slate-700 last:border-0"><span className="flex items-center gap-2"><span className={checked ? "text-emerald-500" : "text-slate-300"}>●</span>{label}</span><input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 accent-blue-600" /></label>;
const DataTable = ({ title, columns, rows, empty }) => <section className="overflow-hidden rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="mb-3 text-sm font-bold text-slate-800">{title}</h2><div className="overflow-x-auto"><table className="min-w-full text-xs"><thead><tr className="border-b border-slate-100 text-left text-slate-400">{columns.map((column) => <th key={column} className="px-2 pb-2 font-semibold">{column}</th>)}</tr></thead><tbody>{rows.length ? rows.map((row, index) => <tr key={`${row[0]}-${index}`} className="border-b border-slate-50 last:border-0">{row.map((cell, cellIndex) => <td key={`${cell}-${cellIndex}`} className="whitespace-nowrap px-2 py-2 text-slate-600">{cell}</td>)}</tr>) : <tr><td colSpan={columns.length} className="px-2 py-5 text-center text-slate-400">{empty}</td></tr>}</tbody></table></div></section>;

export default SecuritySettings;