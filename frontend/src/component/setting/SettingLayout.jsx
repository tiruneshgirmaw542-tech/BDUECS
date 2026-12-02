import React, { useEffect, useState } from "react";
import { Bell, CheckCircle2, Database, Info, Mail, Save, ShieldCheck, SlidersHorizontal, Workflow, History, Smartphone, Users, XCircle, RotateCcw, ClipboardCheck, Award } from "lucide-react";
import axios from "axios";
import UniversityInfo from "./UniversityInfo";
import SystemSettings from "./SystemSettings";
import BackupDatabase from "./BackupDatabase";
import ChangePassword from "./ChangePassword";
import AuditLogs from "./AuditLogs";
import WorkflowSettings from "./WorkflowSettings";
import SecuritySettings from "./SecuritySettings";
import EmailSettings from "./EmailSettings";
import SystemInformation from "./SystemInformation";

const API_URL = "/api";
const tabs = [
  ["general", "General", SlidersHorizontal], 
  ["notifications", "Notifications", Bell], 
  ["security", "Security", ShieldCheck],
  ["email", "Email", Mail], 
  ["workflow", "Workflow", Workflow], 
  ["backup", "Backup & Recovery", Database], 
  ["audit", "Audit Logs", History], 
  ["system", "System Information", Info],
];

const SettingLayout = () => {
  const [activeTab, setActiveTab] = useState("general");
  const [settings, setSettings] = useState(null);
  const [advancedSettings, setAdvancedSettings] = useState({
    notificationSettings: { enabled: true, channels: { inApp: true, email: true, sms: false }, departments: { hr: true, ict: true, finance: true, library: true, property: true, academicAffairs: true, sport: true, deptHead: true, employee: true }, events: {}, retentionDays: 90 },
    emailSettings: { smtpHost: "", smtpPort: 587, smtpUsername: "", smtpPassword: "", senderName: "BDU Clearance System", senderEmail: "", encryption: "TLS" },
    workflowSettings: { enabled: true, approvalMode: "Sequential", reminderDays: 3, autoEscalation: true, escalationDays: 2, rejectionReasonRequired: true, finalApprovalRequired: true, allowEmployeeCancel: true },
    securitySettings: {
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
      notifyCriticalChanges: true,
    }
  });
  const [message, setMessage] = useState("");
  const [savingSecurity, setSavingSecurity] = useState(false);

  const fetchSettings = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get(`${API_URL}/setting`, { headers: { Authorization: `Bearer ${token}` } });
      if (response.data.success) {
        setSettings(response.data.settings);
        setAdvancedSettings((current) => ({
          notificationSettings: { ...current.notificationSettings, ...(response.data.settings.notificationSettings || {}), channels: { ...current.notificationSettings.channels, ...(response.data.settings.notificationSettings?.channels || {}) }, departments: { ...current.notificationSettings.departments, ...(response.data.settings.notificationSettings?.departments || {}) }, events: response.data.settings.notificationSettings?.events || {} },
          emailSettings: { ...current.emailSettings, ...(response.data.settings.emailSettings || {}) },
          workflowSettings: { ...current.workflowSettings, ...(response.data.settings.workflowSettings || {}) },
          securitySettings: { ...current.securitySettings, ...(response.data.settings.securitySettings || {}) }
        }));
      }
    } catch (error) {
      setMessage(error.response?.data?.error || "Unable to load settings.");
    }
  };

  const saveAdvanced = async (section, values = advancedSettings[section]) => {
    try {
      const token = localStorage.getItem("token");
      await axios.put(`${API_URL}/setting/advanced-settings`, { section, values }, { headers: { Authorization: `Bearer ${token}` } });
      setMessage(`${tabs.find(([id]) => id === activeTab)?.[1] || "Settings"} saved successfully.`);
      fetchSettings();
    } catch (error) {
      setMessage(error.response?.data?.error || "Unable to save settings.");
    }
  };

  const updateAdvanced = (section, name, value) => setAdvancedSettings((current) => ({ ...current, [section]: { ...current[section], [name]: value } }));
  const updateNotificationGroup = (group, name, value) => setAdvancedSettings((current) => ({ ...current, notificationSettings: { ...current.notificationSettings, [group]: { ...current.notificationSettings[group], [name]: value } } }));
  const notificationEvents = [["newClearanceRequest", "New Clearance Request", "When a new clearance request is submitted", Mail], ["clearanceApproved", "Clearance Approved", "When a clearance is approved by a department", CheckCircle2], ["clearanceReturned", "Clearance Returned", "When a clearance is returned for correction", RotateCcw], ["clearanceRejected", "Clearance Rejected", "When a clearance request is rejected", XCircle], ["clearanceCompleted", "Clearance Completed", "When all department clearances are completed", ClipboardCheck], ["finalApproval", "Final Clearance Approved", "When final clearance is approved by HR", Award]];
  const notificationDepartments = [["hr", "HR"], ["ict", "ICT"], ["finance", "Finance"], ["library", "Library"], ["property", "Property"], ["academicAffairs", "Academic Affairs"], ["sport", "Sport"], ["deptHead", "Department Head"], ["employee", "Employee"]];

  useEffect(() => { fetchSettings(); }, []);

  const content = {
    general: <div className="grid gap-5 xl:grid-cols-2"><Panel icon={<SlidersHorizontal size={18} />} title="General Settings"><UniversityInfo initialData={settings?.universityInfo} onRefresh={fetchSettings} /></Panel><Panel icon={<SlidersHorizontal size={18} />} title="System Settings"><SystemSettings initialData={settings?.systemSettings} onRefresh={fetchSettings} /></Panel></div>,
    notifications: <NotificationSettings settings={advancedSettings.notificationSettings} updateAdvanced={updateAdvanced} updateGroup={updateNotificationGroup} events={notificationEvents} departments={notificationDepartments} onSave={() => saveAdvanced("notificationSettings")} />,
    security: <Panel icon={<ShieldCheck size={18} />} title="Security Settings"><SecuritySettings initialData={advancedSettings.securitySettings} onSave={async (values) => {
      try {
        setSavingSecurity(true);
        const token = localStorage.getItem("token");
        await axios.put(`${API_URL}/setting/advanced-settings`, { section: "securitySettings", values }, { headers: { Authorization: `Bearer ${token}` } });
        setMessage("Security settings saved successfully.");
        await fetchSettings();
      } catch (error) {
        setMessage(error.response?.data?.error || "Unable to save security settings.");
      } finally {
        setSavingSecurity(false);
      }
    }} saving={savingSecurity} saveMessage={message && activeTab === "security" ? message : ""} /></Panel>,
    email: <EmailSettings initialData={advancedSettings.emailSettings} onSave={(values) => saveAdvanced("emailSettings", values)} />,
    workflow: <WorkflowSettings initialData={advancedSettings.workflowSettings} onRefresh={fetchSettings} />,
    backup: <Panel icon={<Database size={18} />} title="Backup & Recovery"><BackupDatabase /></Panel>,
    audit: <Panel icon={<History size={18} />} title="Audit Trail"><AuditLogs /></Panel>,
    system: <SystemInformation settings={settings} />,
  }[activeTab];

  return (
    <div className="space-y-5">
      <div>
        
        <h1 className="mt-1 text-2xl font-bold text-slate-900">Settings</h1>
       
      </div>
      {message && <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"><CheckCircle2 size={16} />{message}</div>}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <nav className="flex min-w-max border-b border-slate-100">
          {tabs.map(([id, label, Icon]) => (
            <button key={id} onClick={() => { setActiveTab(id); setMessage(""); }} className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${activeTab === id ? "border-teal-600 text-teal-600" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
              <Icon size={16} />{label}
            </button>
          ))}
        </nav>
      </div>
      {content}
    </div>
  );
};

const NotificationSettings = ({ settings, updateAdvanced, updateGroup, events, departments, onSave }) => (
  <div className="space-y-5">
    <Panel icon={<Bell size={18} />} title="Notification Settings">
      <Toggle label="Enable notifications" description="Allow the system to deliver notifications to configured recipients" checked={settings.enabled} onChange={() => updateAdvanced("notificationSettings", "enabled", !settings.enabled)} />
      <div className="grid gap-3 pt-4 md:grid-cols-3">
        {[["inApp", "In-app notifications", "Delivered inside the system", Bell], ["email", "Email notifications", "Delivered to email addresses", Mail], ["sms", "SMS notifications", "Delivered by text message", Smartphone]].map(([key, label, description, Icon]) => (
          <button type="button" key={key} onClick={() => updateGroup("channels", key, !settings.channels[key])} className={`flex items-center gap-3 rounded-lg border p-4 text-left transition ${settings.channels[key] ? "border-teal-200 bg-teal-50" : "border-slate-200 bg-white"}`}>
            <span className={`rounded-full p-2 ${settings.channels[key] ? "bg-teal-600 text-white" : "bg-slate-100 text-slate-500"}`}><Icon size={17} /></span>
            <span className="min-w-0"><span className="block text-sm font-semibold text-slate-800">{label}</span><span className="block text-xs text-slate-500">{description}</span><span className={`mt-2 inline-block text-[11px] font-semibold ${settings.channels[key] ? "text-teal-700" : "text-slate-400"}`}>{settings.channels[key] ? "Enabled" : "Disabled"}</span></span>
          </button>
        ))}
      </div>
    </Panel>

    <Panel icon={<Users size={18} />} title="Department Notification Settings">
      <p className="mb-4 text-xs text-slate-500">Choose which audiences receive clearance notifications. Event switches below control the notification types.</p>
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="min-w-[760px] w-full text-sm">
          <thead><tr className="border-b border-slate-200 bg-slate-50 text-left text-[11px] font-bold uppercase tracking-wide text-slate-500"><th className="min-w-[310px] px-4 py-3">Notification type</th>{departments.map(([, label]) => <th key={label} className="px-3 py-3 text-center">{label}</th>)}</tr></thead>
          <tbody>{events.map(([key, label, description, Icon]) => <tr key={key} className="border-b border-slate-100 last:border-0"><td className="px-4 py-3"><span className="flex items-start gap-3"><span className="mt-0.5 text-teal-600"><Icon size={16} /></span><span><span className="block font-semibold text-slate-700">{label}</span><span className="block text-xs text-slate-400">{description}</span></span></span></td>{departments.map(([department]) => <td key={department} className="px-3 py-3 text-center"><input aria-label={`${label} for ${department}`} type="checkbox" checked={settings.events[`${key}.${department}`] ?? settings.events[key] ?? true} onChange={(event) => updateAdvanced("notificationSettings", "events", { ...settings.events, [`${key}.${department}`]: event.target.checked })} className="h-4 w-4 accent-teal-600" /></td>)}</tr>)}</tbody>
        </table>
      </div>
    </Panel>

    <div className="grid gap-5 lg:grid-cols-[1fr_280px]">
      <Panel icon={<Users size={18} />} title="Active Recipients"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{departments.map(([key, label]) => <Toggle key={key} label={label} description="Receive relevant clearance updates" checked={settings.departments[key]} onChange={() => updateGroup("departments", key, !settings.departments[key])} />)}</div></Panel>
      <Panel icon={<History size={18} />} title="Notification History"><Field label="Keep notifications for (days)" type="number" value={settings.retentionDays} onChange={(event) => updateAdvanced("notificationSettings", "retentionDays", Math.max(1, Number(event.target.value)))} /></Panel>
    </div>
    <div className="flex justify-end"><SaveButton onClick={onSave}>Save notification settings</SaveButton></div>
  </div>
);

const Panel = ({ icon, title, children }) => <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 text-sm font-bold text-slate-800"><span className="text-teal-600">{icon}</span>{title}</div><div className="p-5">{children}</div></section>;
const Toggle = ({ label, description, checked, onChange }) => <label className="flex items-center justify-between border-b border-slate-100 py-4"><span><span className="block text-sm font-semibold text-slate-800">{label}</span><span className="mt-1 block text-xs text-slate-500">{description}</span></span><input type="checkbox" checked={checked} onChange={onChange} className="h-5 w-5 rounded border-slate-300 text-teal-600 focus:ring-teal-500" /></label>;
const SaveButton = ({ onClick, children }) => <button type="button" onClick={onClick} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-700"><Save size={16} />{children}</button>;
const InfoRow = ({ label, value }) => <div className="border-b border-slate-100 py-3 last:border-0"><p className="text-xs font-semibold text-slate-400">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{value}</p></div>;
const Field = ({ label, type = "text", value, onChange, options = [] }) => <label className="block text-sm font-medium text-slate-700">{label}{type === "select" ? <select value={value} onChange={onChange} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-normal focus:border-teal-500 focus:outline-none">{options.map((option) => <option key={option}>{option}</option>)}</select> : <input type={type} value={value} onChange={onChange} className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-normal focus:border-teal-500 focus:outline-none" />}</label>;

export default SettingLayout;