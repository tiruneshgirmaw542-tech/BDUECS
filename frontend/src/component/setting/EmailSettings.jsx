import React, { useEffect, useState } from "react";
import { CheckCircle2, Eye, Save, Send, Server, XCircle, Cable, Smartphone } from "lucide-react";
import axios from "axios";

const API = "/api/setting";
const ROOT_API = "/api";

const emailRoutingDepartments = [
  ["hr", "HR"],
  ["ict", "ICT"],
  ["finance", "Finance"],
  ["library", "Library"],
  ["property", "Property"],
  ["academicAffairs", "Academic Affairs"],
  ["sport", "Sport"],
  ["deptHead", "Department Head"],
  ["employee", "Employee"]
];

const defaults = {
  smtpHost: "",
  smtpPort: 587,
  smtpUsername: "",
  smtpPassword: "",
  senderName: "BDU Clearance System",
  senderEmail: "",
  encryption: "TLS",
  authentication: "Login",
  departmentRouting: {},
  replyToEmail: "",
  ccEmail: "",
  templates: {
    clearanceSubmitted: "Clearance request submitted for review.",
    clearanceApproved: "Your clearance request has been approved.",
    clearanceReturned: "Your clearance request needs correction.",
    certificateGenerated: "Your clearance certificate is ready."
  }
};

const mergeValues = (data) => ({
  ...defaults,
  ...data,
  departmentRouting: { ...defaults.departmentRouting, ...(data?.departmentRouting || {}) },
  templates: { ...defaults.templates, ...(data?.templates || {}) }
});

export default function EmailSettings({ initialData, onSave, saving: externalSaving }) {
  const [values, setValues] = useState(mergeValues(initialData));
  const [activeView, setActiveView] = useState("smtp");
  const [testEmail, setTestEmail] = useState("");
  const [testPhone, setTestPhone] = useState("");
  const [language, setLanguage] = useState("English");
  const [status, setStatus] = useState({ type: "", text: "" });
  const [internalSaving, setInternalSaving] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);
  const [sendingTestSms, setSendingTestSms] = useState(false);
  const [departments, setDepartments] = useState([]);
  const [routingDepartment, setRoutingDepartment] = useState(null);
  const [routingRecipients, setRoutingRecipients] = useState("");

  const saving = externalSaving !== undefined ? externalSaving : internalSaving;

  useEffect(() => {
    setValues(mergeValues(initialData));
  }, [initialData]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    axios.get(`${ROOT_API}/department`, { headers: { Authorization: `Bearer ${token}` } })
      .then((response) => setDepartments(response.data.departments || []))
      .catch(() => setStatus({ type: "error", text: "Unable to load departments for email routing." }));
  }, []);

  const update = (name, value) => setValues((current) => ({ ...current, [name]: value }));
  
  const updateNested = (section, name, value) =>
    setValues((current) => ({
      ...current,
      [section]: { ...current[section], [name]: value }
    }));

  const openRouting = (department) => {
    const headEmail = department.dep_head?.userId?.email || department.dep_head?.email;
    const savedRecipients = values.departmentRouting?.[department._id];
    setRoutingDepartment(department);
    setRoutingRecipients((savedRecipients?.length ? savedRecipients : [department.email, headEmail].filter(Boolean)).join(", "));
  };

  const saveRouting = () => {
    if (!routingDepartment) return;
    const recipients = routingRecipients.split(",").map((email) => email.trim()).filter(Boolean);
    if (recipients.some((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      setStatus({ type: "error", text: "Enter valid email addresses separated by commas." });
      return;
    }
    update("departmentRouting", { ...values.departmentRouting, [routingDepartment._id]: recipients });
    setRoutingDepartment(null);
    setStatus({ type: "success", text: "Routing updated locally. Save email settings to persist it." });
  };

  // ሴቲንጉን ወደ ሰርቨር በቦስት/ፑት ማስተላለፊያ ፈንክሽን
  const handleSave = async (dataToSave) => {
    setStatus({ type: "", text: "" });
    if (onSave) {
      // ውጭ የተሰጠ onSave ካለ እሱን መጠቀም
      onSave(dataToSave);
      return;
    }
    
    setInternalSaving(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.put(
        `${API}/advanced-settings`,
        dataToSave,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setStatus({ type: "success", text: response.data.message || "Email settings saved successfully." });
    } catch (error) {
      setStatus({
        type: "error",
        text: error.response?.data?.error || "Unable to save email settings."
      });
    } finally {
      setInternalSaving(false);
    }
  };

  const testConnection = async () => {
    setStatus({ type: "", text: "" });
    setTestingConnection(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${API}/email/connection-test`, {}, { headers: { Authorization: `Bearer ${token}` } });
      setStatus({ type: "success", text: response.data.message || "SMTP connection verified successfully." });
    } catch (error) {
      setStatus({ type: "error", text: error.response?.data?.error || "Unable to verify SMTP connection." });
    } finally {
      setTestingConnection(false);
    }
  };

  // ቴስት ኢሜይል መላኪያ ተግባር
  const sendTest = async () => {
    setStatus({ type: "", text: "" });
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(
        `${API}/email/test`,
        { email: testEmail, language },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setStatus({ type: "success", text: response.data.message || "Test email sent successfully." });
    } catch (error) {
      setStatus({
        type: "error",
        text: error.response?.data?.error || "Unable to send test email."
      });
    }
  };

  const sendTestSms = async () => {
    setStatus({ type: "", text: "" });
    setSendingTestSms(true);
    try {
      const token = localStorage.getItem("token");
      const response = await axios.post(`${API}/sms/test`, { phone: testPhone }, { headers: { Authorization: `Bearer ${token}` } });
      setStatus({ type: "success", text: response.data.message || "Test SMS sent successfully." });
    } catch (error) {
      setStatus({ type: "error", text: error.response?.data?.error || "Unable to send test SMS." });
    } finally {
      setSendingTestSms(false);
    }
  };

  const tabs = [
    ["smtp", "SMTP Configuration"],
    ["templates", "Email Templates"]
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-800">Email Settings</h2>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          <Server size={15} />
          {values.smtpHost ? "SMTP configured" : "SMTP not configured"}
        </div>
      </div>

      {status.text && (
        <div className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm ${status.type === "success" ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
          {status.type === "success" ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
          {status.text}
        </div>
      )}

      <div className="flex gap-5 overflow-x-auto border-b border-slate-200 text-xs font-semibold text-slate-500">
        {tabs.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveView(id)}
            className={`whitespace-nowrap border-b-2 px-2 pb-3 ${
              activeView === id ? "border-blue-600 text-blue-600" : "border-transparent hover:text-slate-800"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeView === "smtp" && (
        <SmtpView
          values={values}
          update={update}
          save={() => handleSave(values)}
          saving={saving}
          testEmail={testEmail}
          setTestEmail={setTestEmail}
          testPhone={testPhone}
          setTestPhone={setTestPhone}
          language={language}
          setLanguage={setLanguage}
          sendTest={sendTest}
          sendTestSms={sendTestSms}
          testConnection={testConnection}
          testingConnection={testingConnection}
          sendingTestSms={sendingTestSms}
        />
      )}

      {activeView === "templates" && (
        <EditorView
          title="Email Templates"
          description="Customize the messages sent for common clearance events."
          values={values.templates}
          fields={[
            ["Clearance Request Submitted", "clearanceSubmitted"],
            ["Clearance Approved", "clearanceApproved"],
            ["Request Returned", "clearanceReturned"],
            ["Certificate Generated", "certificateGenerated"]
          ]}
          onChange={(name, value) => updateNested("templates", name, value)}
          onSave={() => handleSave(values)}
          saving={saving}
          button="Save Templates"
        />
      )}

      {activeView === "smtp" && <DepartmentRouting departments={emailRoutingDepartments.map(([key, dep_name]) => ({ _id: key, dep_name }))} values={values} onManage={openRouting} />}
      {routingDepartment && <RoutingDialog department={routingDepartment} recipients={routingRecipients} setRecipients={setRoutingRecipients} onCancel={() => setRoutingDepartment(null)} onSave={saveRouting} />}
    </div>
  );
}

const SmtpView = ({ values, update, save, saving, testEmail, setTestEmail, testPhone, setTestPhone, language, setLanguage, sendTest, sendTestSms, testConnection, testingConnection, sendingTestSms }) => {
  const fields = [
    ["SMTP Host", "smtpHost"],
    ["SMTP Port", "smtpPort"],
    ["SMTP Username", "smtpUsername"],
    ["SMTP Password", "smtpPassword"],
    ["Sender Name", "senderName"],
    ["Sender Email", "senderEmail"],
    ["Reply To Email", "replyToEmail"],
    ["CC Email (Optional)", "ccEmail"]
  ];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-bold text-slate-800">SMTP Configuration</h3>
          <p className="mb-4 text-xs text-slate-500">Configure your SMTP server settings to enable email functionality.</p>
          <label className="mb-3 flex items-center justify-between rounded-md border border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">Enable email notifications<input type="checkbox" checked={values.enabled !== false} onChange={(event) => update("enabled", event.target.checked)} className="h-4 w-4 accent-blue-600" /></label>
          <div className="grid gap-3 md:grid-cols-2">
            {fields.map(([label, name]) => (
              <label key={name} className="text-xs font-semibold text-slate-600">
                {label}
                <span className="relative mt-1 block">
                  <input
                    type={name === "smtpPassword" ? "password" : name === "smtpPort" ? "number" : name.includes("Email") ? "email" : "text"}
                    value={name === "smtpPassword" ? "" : values[name] || ""}
                    placeholder={name === "smtpPassword" && values.smtpPasswordConfigured ? "Saved — leave blank to keep current password" : ""}
                    onChange={(event) => update(name, name === "smtpPort" ? Number(event.target.value) : event.target.value)}
                    className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none"
                  />
                  {name === "smtpPassword" && <Eye size={15} className="absolute right-3 top-2.5 text-slate-400" />}
                </span>
              </label>
            ))}
            <Select label="Encryption" value={values.encryption} options={["TLS", "SSL", "None"]} onChange={(value) => update("encryption", value)} />
            <Select label="Authentication" value={values.authentication} options={["Login", "None"]} onChange={(value) => update("authentication", value)} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"><Save size={14} />{saving ? "Saving..." : "Save SMTP Settings"}</button><button type="button" onClick={testConnection} disabled={testingConnection || !values.smtpHost} className="inline-flex items-center gap-2 rounded-md border border-blue-200 px-4 py-2 text-xs font-semibold text-blue-700 disabled:opacity-50"><Cable size={14} />{testingConnection ? "Testing..." : "Test Connection"}</button></div>
        </section>

        <section className="rounded-xl border border-slate-200 p-4">
          <h3 className="text-sm font-bold text-slate-800">Email Service Status</h3>
          <p className="mb-4 text-xs text-slate-500">Monitor the status and health of your email service.</p>
          <Stat label="Service Status" value={values.smtpHost ? "Configured" : "Not configured"} />
          <Stat label="Encryption Protocol" value={values.encryption || "TLS"} />
          <Stat label="Authentication Type" value={values.authentication || "Login"} />
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 p-4">
        <h3 className="text-sm font-bold text-slate-800">Test Email Configuration</h3>
        <p className="mb-3 text-xs text-slate-500">Send a test email to verify your SMTP configuration.</p>
        <div className="grid gap-3 md:grid-cols-[1fr_150px_auto]">
          <input
            type="email"
            placeholder="test.user@bdu.edu.et"
            value={testEmail}
            onChange={(event) => setTestEmail(event.target.value)}
            className="rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
          <select
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option>English</option>
            <option>Amharic</option>
          </select>
          <button
            type="button"
            disabled={!testEmail}
            onClick={sendTest}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Send size={14} />
            Send Test Email
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 p-4">
        <h3 className="text-sm font-bold text-slate-800">Test SMS Configuration</h3>
        <p className="mb-3 text-xs text-slate-500">Send a test SMS. Twilio credentials and sender number must be configured in the server environment.</p>
        <div className="grid gap-3 md:grid-cols-[1fr_auto]">
          <input
            type="tel"
            value={testPhone}
            onChange={(event) => setTestPhone(event.target.value)}
            placeholder="+2519XXXXXXXX or 09XXXXXXXX"
            className="rounded-md border border-slate-200 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
          />
          <button
            type="button"
            disabled={!testPhone.trim() || sendingTestSms}
            onClick={sendTestSms}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
          >
            <Smartphone size={14} />
            {sendingTestSms ? "Sending..." : "Send Test SMS"}
          </button>
        </div>
      </section>
    </div>
  );
};

const DepartmentRouting = ({ departments, values, onManage }) => (
  <section className="rounded-xl border border-slate-200 p-4">
    <div className="mb-3"><h3 className="text-sm font-bold text-slate-800">Department Email Routing</h3><p className="text-xs text-slate-500">Manage the email recipients for each department's clearance notifications.</p></div>
    {departments.length === 0 ? <p className="py-5 text-center text-xs text-slate-500">No departments available.</p> : <div className="overflow-x-auto"><table className="min-w-full text-xs"><thead className="border-b border-slate-200 text-left text-[11px] uppercase tracking-wide text-slate-500"><tr><th className="px-2 py-2">Department</th><th className="px-2 py-2">Email recipients</th><th className="px-2 py-2">Status</th><th className="px-2 py-2 text-right">Actions</th></tr></thead><tbody>{departments.map((department) => { const headEmail = department.dep_head?.userId?.email || department.dep_head?.email; const recipients = values.departmentRouting?.[department._id] || [department.email, headEmail].filter(Boolean); return <tr key={department._id} className="border-b border-slate-100 last:border-0"><td className="px-2 py-3 font-semibold text-slate-700">{department.dep_name}</td><td className="max-w-[420px] px-2 py-3 text-slate-500">{recipients.length ? recipients.join(", ") : "No recipients configured"}</td><td className="px-2 py-3"><span className={`rounded px-2 py-1 text-[10px] font-semibold ${department.status === "Inactive" ? "bg-slate-100 text-slate-500" : recipients.length ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{department.status === "Inactive" ? "Inactive" : recipients.length ? "Active" : "Needs setup"}</span></td><td className="px-2 py-3 text-right"><button type="button" onClick={() => onManage(department)} className="rounded border border-blue-200 px-3 py-1.5 font-semibold text-blue-700 hover:bg-blue-50">Manage</button></td></tr>; })}</tbody></table></div>}
  </section>
);

const RoutingDialog = ({ department, recipients, setRecipients, onCancel, onSave }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4">
    <div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl"><h3 className="text-base font-bold text-slate-800">Manage {department.dep_name} routing</h3><p className="mt-1 text-xs text-slate-500">Enter one or more recipient email addresses separated by commas.</p><label className="mt-4 block text-xs font-semibold text-slate-600">Email recipients<textarea rows="3" value={recipients} onChange={(event) => setRecipients(event.target.value)} className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none" placeholder="officer@bdu.edu.et, head@bdu.edu.et" /></label><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={onCancel} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button><button type="button" onClick={onSave} className="rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white">Save Routing</button></div></div>
  </div>
);

const EditorView = ({ title, description, values, fields, onChange, onSave, saving, button }) => (
  <section className="rounded-xl border border-slate-200 p-4">
    <h3 className="text-sm font-bold text-slate-800">{title}</h3>
    <p className="mb-4 text-xs text-slate-500">{description}</p>
    <div className="space-y-3">
      {fields.map(([label, name]) => (
        <label key={name} className="block text-xs font-semibold text-slate-600">
          {label}
          <textarea
            value={values[name] || ""}
            onChange={(event) => onChange(name, event.target.value)}
            rows="2"
            className="mt-1 w-full rounded-md border border-slate-200 px-3 py-2 text-sm font-normal focus:border-blue-500 focus:outline-none"
          />
        </label>
      ))}
    </div>
    <button
      type="button"
      onClick={onSave}
      disabled={saving}
      className="mt-4 inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
    >
      <Save size={14} />
      {saving ? "Saving..." : button}
    </button>
  </section>
);

const Select = ({ label, value, options, onChange }) => (
  <label className="text-xs font-semibold text-slate-600">
    {label}
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="mt-1 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm font-normal"
    >
      {options.map((option) => (
        <option key={option}>{option}</option>
      ))}
    </select>
  </label>
);

const Stat = ({ label, value }) => (
  <div className="flex items-center justify-between border-b border-slate-100 py-2 text-xs last:border-0">
    <span className="text-slate-600">{label}</span>
    <span className="font-semibold text-slate-700">{value}</span>
  </div>
);