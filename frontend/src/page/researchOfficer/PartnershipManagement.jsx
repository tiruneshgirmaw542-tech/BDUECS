import React, { useCallback, useEffect, useState } from "react";
import {
  Activity, AlertTriangle, BarChart3, Building2, CalendarClock, CheckCircle2, Clock3,
  ExternalLink, FileText, Globe2, Handshake, Pencil, Plus, RefreshCw, Search, Trash2,
  Users, X,
} from "lucide-react";
import API from "../../utils/api.jsx";
import campusImage from "../../assets/image3.png";
import ResearchManagementNav from "./ResearchManagementNav.jsx";

const views = [
  ["dashboard", "Partnership Dashboard"],
  ["partners", "All Partners"],
  ["agreements", "Partnership Agreements"],
  ["activities", "Collaboration Activities"],
  ["monitoring", "Partnership Monitoring"],
  ["renewals", "Agreement Renewal"],
  ["expired", "Expired Agreements"],
  ["reports", "Partnership Reports"],
];

const agreementStatuses = ["Draft", "Pending Review", "Approved", "Pending Signing", "Active", "Rejected", "Closed"];
const partnerTypes = ["University", "NGO", "Government", "Industry", "Research Organization", "International Organization", "Other"];
const activityTypes = ["Joint Research", "Student Exchange", "Staff Training", "Workshop", "Academic Collaboration", "Technology Transfer", "Other"];
const inputClass = "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
const emptyData = { partners: [], agreements: [], activities: [], monitoring: [] };

const partnerFields = [
  { name: "organizationName", label: "Organization Name", required: true },
  { name: "organizationType", label: "Organization Type", type: "select", options: partnerTypes, required: true },
  { name: "country", label: "Country", required: true },
  { name: "regionCity", label: "Region / City" },
  { name: "contactPerson", label: "Contact Person", required: true },
  { name: "position", label: "Contact Person Position" },
  { name: "email", label: "Email Address", type: "email" },
  { name: "phone", label: "Phone Number", type: "tel" },
  { name: "website", label: "Website", type: "url" },
  { name: "partnershipType", label: "Partnership Type", type: "select", options: ["Local", "International"], required: true },
  { name: "responsibleDepartment", label: "Responsible Department" },
  { name: "description", label: "Partnership Description", type: "textarea", wide: true },
];

const agreementFields = [
  { name: "partner", label: "Registered Partner", type: "partner", required: true },
  { name: "agreementTitle", label: "Agreement Title", required: true },
  { name: "agreementType", label: "Agreement Type", type: "select", options: ["MoU", "MoA", "Contract", "Other"], required: true },
  { name: "agreementNumber", label: "Agreement Number" },
  { name: "startDate", label: "Start Date", type: "date", required: true },
  { name: "expiryDate", label: "Expiry Date", type: "date", required: true },
  { name: "responsibleCoordinator", label: "Responsible Coordinator", required: true },
  { name: "status", label: "Agreement Status", type: "select", options: agreementStatuses, required: true },
];

const activityFields = [
  { name: "partner", label: "Partner", type: "partner", required: true },
  { name: "agreement", label: "Related Agreement", type: "agreement" },
  { name: "title", label: "Activity Title", required: true },
  { name: "activityType", label: "Activity Type", type: "select", options: activityTypes, required: true },
  { name: "department", label: "Responsible Department" },
  { name: "startDate", label: "Start Date", type: "date", required: true },
  { name: "endDate", label: "End Date", type: "date", required: true },
  { name: "status", label: "Status", type: "select", options: ["Planned", "Ongoing", "Completed", "Cancelled"], required: true },
  { name: "progress", label: "Progress (%)", type: "number", min: 0, max: 100 },
  { name: "description", label: "Description", type: "textarea", wide: true },
  { name: "achievements", label: "Achievements", type: "textarea", wide: true },
];

const monitoringFields = [
  { name: "agreement", label: "Agreement", type: "agreement", required: true },
  { name: "reviewDate", label: "Review Date", type: "date", required: true },
  { name: "progress", label: "Progress (%)", type: "number", min: 0, max: 100, required: true },
  { name: "evaluation", label: "Evaluation", type: "textarea", required: true, wide: true },
  { name: "achievements", label: "Achievements", type: "textarea", wide: true },
  { name: "actionItems", label: "Follow-up Actions", type: "textarea", wide: true },
];

const initialForm = (type) => {
  if (type === "partner") return { organizationName: "", organizationType: "University", country: "", regionCity: "", contactPerson: "", position: "", email: "", phone: "", website: "", partnershipType: "Local", responsibleDepartment: "", description: "" };
  if (type === "agreement") return { partner: "", agreementTitle: "", agreementType: "MoU", agreementNumber: "", startDate: "", expiryDate: "", responsibleCoordinator: "", status: "Pending Review" };
  if (type === "activity") return { partner: "", agreement: "", title: "", activityType: "Joint Research", department: "", startDate: "", endDate: "", status: "Planned", progress: 0, description: "", achievements: "" };
  return { agreement: "", reviewDate: new Date().toISOString().slice(0, 10), progress: 0, evaluation: "", achievements: "", actionItems: "" };
};

const dateValue = (value) => value ? new Date(value).toLocaleDateString() : "—";
const dateInputValue = (value) => value ? new Date(value).toISOString().slice(0, 10) : "";
const expired = (agreement) => agreement.expiryDate && new Date(agreement.expiryDate) < new Date() && agreement.status !== "Rejected";

function StatusBadge({ value }) {
  const styles = {
    Active: "bg-emerald-100 text-emerald-800",
    Approved: "bg-emerald-100 text-emerald-800",
    Completed: "bg-emerald-100 text-emerald-800",
    "Pending Review": "bg-amber-100 text-amber-800",
    "Pending Signing": "bg-amber-100 text-amber-800",
    Requested: "bg-amber-100 text-amber-800",
    Rejected: "bg-rose-100 text-rose-800",
    Expired: "bg-rose-100 text-rose-800",
    Closed: "bg-slate-100 text-slate-700",
    Ongoing: "bg-blue-100 text-blue-800",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${styles[value] || "bg-slate-100 text-slate-700"}`}>{value || "—"}</span>;
}

function EmptyState({ children }) {
  return <div className="p-10 text-center text-sm text-slate-500"><FileText size={24} className="mx-auto mb-2 text-slate-300" />{children}</div>;
}

export default function PartnershipManagement() {
  const [view, setView] = useState("dashboard");
  const [data, setData] = useState(emptyData);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState("");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [file, setFile] = useState(null);
  const [reportFilters, setReportFilters] = useState({ partner: "", country: "", agreementType: "", department: "", year: "" });

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await API.get("/research/partnerships/dashboard");
      setData({ ...emptyData, ...response.data?.data });
      setStats(response.data?.stats || {});
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load partnership information.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const partners = data.partners || [];
  const agreements = data.agreements || [];
  const activities = data.activities || [];
  const monitoring = data.monitoring || [];
  const expiredAgreements = agreements.filter(expired);
  const renewalAgreements = agreements.filter((item) => item.renewalStatus === "Requested");
  const searchable = (value) => String(value || "").toLowerCase().includes(search.trim().toLowerCase());
  const partnerRows = partners.filter((item) => [item.partnerId, item.organizationName, item.organizationType, item.country, item.contactPerson, item.email].some(searchable));
  const agreementRows = agreements.filter((item) => [item.agreementId, item.agreementTitle, item.agreementNumber, item.partner?.organizationName, item.status].some(searchable));
  const activityRows = activities.filter((item) => [item.activityId, item.title, item.activityType, item.partner?.organizationName, item.status].some(searchable));
  const statsCards = [
    ["Total Partners", stats.totalPartners ?? 0, Building2, "bg-blue-50 text-blue-700"],
    ["Active Partnerships", stats.activeAgreements ?? 0, CheckCircle2, "bg-emerald-50 text-emerald-700"],
    ["Pending Agreements", stats.pendingAgreements ?? 0, Clock3, "bg-amber-50 text-amber-700"],
    ["Expiring Soon", stats.expiringSoon ?? 0, CalendarClock, "bg-orange-50 text-orange-700"],
    ["Expired Agreements", stats.expiredAgreements ?? 0, AlertTriangle, "bg-rose-50 text-rose-700"],
    ["International Partners", stats.internationalPartners ?? 0, Globe2, "bg-purple-50 text-purple-700"],
  ];

  const openForm = (type, record = null) => {
    const nextForm = { ...initialForm(type) };
    if (record) {
      Object.keys(nextForm).forEach((key) => {
        const value = record[key];
        nextForm[key] = key === "partner" || key === "agreement"
          ? value?._id || value || ""
          : ["startDate", "endDate", "expiryDate", "reviewDate"].includes(key)
            ? dateInputValue(value)
            : value ?? "";
      });
    }
    setForm(nextForm);
    setFile(null);
    setEditing(record);
    setModal(type);
    setError("");
  };

  const updateForm = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));

  const save = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setError("");
      let endpoint = "";
      if (modal === "partner") endpoint = "/research/partnerships/partners";
      if (modal === "agreement") endpoint = "/research/partnerships/agreements";
      if (modal === "activity") endpoint = "/research/partnerships/activities";
      if (modal === "monitoring") endpoint = "/research/partnerships/monitoring";
      const isMultipart = modal === "partner" || modal === "agreement";
      const payload = isMultipart ? new FormData() : { ...form };
      if (isMultipart) {
        Object.entries(form).forEach(([key, value]) => payload.append(key, String(value ?? "")));
        if (file) payload.append("document", file);
      }
      if (modal === "activity") payload.agreement = payload.agreement || null;
      if (editing) await API.put(`${endpoint}/${editing._id}`, payload);
      else await API.post(endpoint, payload);
      setModal("");
      setMessage(editing ? "Partnership record updated." : "Partnership record saved.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to save this partnership record.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (type, record) => {
    if (!window.confirm(`Delete "${record.organizationName || record.agreementTitle || record.title || "this record"}"?`)) return;
    const routes = {
      partner: `/research/partnerships/partners/${record._id}`,
      agreement: `/research/partnerships/agreements/${record._id}`,
      activity: `/research/partnerships/activities/${record._id}`,
      monitoring: `/research/partnerships/monitoring/${record._id}`,
    };
    try {
      setError("");
      const response = await API.delete(routes[type]);
      setMessage(response.data?.message || "Record deleted.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to delete this record.");
    }
  };

  const changeAgreementStatus = async (agreement, status) => {
    try {
      setError("");
      const response = await API.patch(`/research/partnerships/agreements/${agreement._id}/status`, { status });
      setMessage(response.data?.message || "Agreement status updated.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update agreement status.");
    }
  };

  const requestRenewal = async (agreement) => {
    const reason = window.prompt("Add a short reason for the renewal request:");
    if (reason === null) return;
    try {
      setError("");
      const response = await API.post(`/research/partnerships/agreements/${agreement._id}/renewal`, { reason });
      setMessage(response.data?.message || "Renewal request submitted.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to submit the renewal request.");
    }
  };

  const updateRenewalStatus = async (agreement, renewalStatus) => {
    try {
      await API.patch(`/research/partnerships/agreements/${agreement._id}/renewal-status`, { renewalStatus });
      setMessage(`Renewal request ${renewalStatus.toLowerCase()}.`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update renewal request.");
    }
  };

  const setReportFilter = (event) => setReportFilters((current) => ({ ...current, [event.target.name]: event.target.value }));
  const reportYears = [...new Set(agreements.map((item) => item.startDate ? new Date(item.startDate).getFullYear().toString() : "").filter(Boolean))].sort().reverse();
  const reportAgreements = agreements.filter((item) => (
    (!reportFilters.partner || item.partner?._id === reportFilters.partner)
    && (!reportFilters.country || item.partner?.country === reportFilters.country)
    && (!reportFilters.agreementType || item.agreementType === reportFilters.agreementType)
    && (!reportFilters.department || item.partner?.responsibleDepartment === reportFilters.department)
    && (!reportFilters.year || String(new Date(item.startDate).getFullYear()) === reportFilters.year)
  ));
  const countryOptions = [...new Set(partners.map((item) => item.country).filter(Boolean))].sort();
  const departmentOptions = [...new Set(partners.map((item) => item.responsibleDepartment).filter(Boolean))].sort();

  const renderField = (field) => {
    const commonProps = { id: field.name, name: field.name, required: field.required, value: form[field.name] ?? "", onChange: updateForm, className: inputClass };
    return (
      <label key={field.name} htmlFor={field.name} className={`text-xs font-semibold text-slate-700 ${field.wide ? "sm:col-span-2" : ""}`}>
        {field.label}{field.required && <span className="text-rose-600"> *</span>}
        {field.type === "textarea" ? <textarea {...commonProps} rows={3} /> : field.type === "select" ? (
          <select {...commonProps}>{field.options.map((option) => <option key={option} value={option}>{option}</option>)}</select>
        ) : field.type === "partner" ? (
          <select {...commonProps}><option value="">Select a partner</option>{partners.map((partner) => <option key={partner._id} value={partner._id}>{partner.organizationName} ({partner.country})</option>)}</select>
        ) : field.type === "agreement" ? (
          <select {...commonProps}><option value="">No agreement linked</option>{agreements.map((agreement) => <option key={agreement._id} value={agreement._id}>{agreement.agreementId} — {agreement.agreementTitle}</option>)}</select>
        ) : (
          <input {...commonProps} type={field.type || "text"} min={field.min} max={field.max} />
        )}
      </label>
    );
  };

  const renderPartnerTable = (rows) => (
    rows.length ? <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs">
      <thead className="bg-slate-50 text-slate-600"><tr>{["Partner ID", "Organization", "Type", "Country", "Contact", "Department", "Actions"].map((item) => <th key={item} className="px-3 py-3 font-semibold">{item}</th>)}</tr></thead>
      <tbody className="divide-y divide-slate-100">{rows.map((partner) => <tr key={partner._id} className="hover:bg-slate-50">
        <td className="px-3 py-3 font-semibold text-blue-800">{partner.partnerId}</td>
        <td className="px-3 py-3 font-semibold text-slate-800">{partner.organizationName}</td>
        <td className="px-3 py-3">{partner.partnershipType} · {partner.organizationType}</td>
        <td className="px-3 py-3">{[partner.regionCity, partner.country].filter(Boolean).join(", ")}</td>
        <td className="px-3 py-3">{partner.contactPerson}<div className="text-slate-500">{partner.email}</div></td>
        <td className="px-3 py-3">{partner.responsibleDepartment || "—"}</td>
        <td className="px-3 py-3"><div className="flex gap-2"><button type="button" onClick={() => openForm("partner", partner)} aria-label="Edit partner" className="rounded border p-1.5 text-slate-600 hover:bg-slate-100"><Pencil size={14} /></button><button type="button" onClick={() => remove("partner", partner)} aria-label="Delete partner" className="rounded border p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button></div></td>
      </tr>)}</tbody>
    </table></div> : <EmptyState>No partners match this view. Register the first partner to begin.</EmptyState>
  );

  const renderAgreementTable = (rows, showRenewal = true) => (
    rows.length ? <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-xs">
      <thead className="bg-slate-50 text-slate-600"><tr>{["Agreement ID", "Partner", "Agreement", "Type / Number", "Validity", "Status", "Document", "Actions"].map((item) => <th key={item} className="px-3 py-3 font-semibold">{item}</th>)}</tr></thead>
      <tbody className="divide-y divide-slate-100">{rows.map((agreement) => <tr key={agreement._id} className="hover:bg-slate-50">
        <td className="px-3 py-3 font-semibold text-blue-800">{agreement.agreementId}</td>
        <td className="px-3 py-3">{agreement.partner?.organizationName || "Partner unavailable"}<div className="text-slate-500">{agreement.partner?.country}</div></td>
        <td className="px-3 py-3 font-semibold">{agreement.agreementTitle}</td>
        <td className="px-3 py-3">{agreement.agreementType}<div className="text-slate-500">{agreement.agreementNumber || "No agreement number"}</div></td>
        <td className="px-3 py-3">{dateValue(agreement.startDate)} – {dateValue(agreement.expiryDate)}</td>
        <td className="px-3 py-3"><select aria-label={`Status for ${agreement.agreementTitle}`} value={agreement.status} onChange={(event) => changeAgreementStatus(agreement, event.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1">{agreementStatuses.map((status) => <option key={status}>{status}</option>)}</select><div className="mt-1"><StatusBadge value={expired(agreement) ? "Expired" : agreement.status} /></div></td>
        <td className="px-3 py-3">{agreement.agreementDocument?.path ? <a href={agreement.agreementDocument.path} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 underline"><ExternalLink size={12} />Open PDF</a> : <span className="text-slate-400">Not uploaded</span>}</td>
        <td className="px-3 py-3"><div className="flex flex-wrap gap-1.5">
          <button type="button" onClick={() => openForm("agreement", agreement)} className="rounded border px-2 py-1 text-slate-700 hover:bg-slate-100">Edit</button>
          {showRenewal && agreement.renewalStatus !== "Requested" && <button type="button" onClick={() => requestRenewal(agreement)} className="rounded border border-blue-200 px-2 py-1 text-blue-700 hover:bg-blue-50">Request renewal</button>}
          <button type="button" onClick={() => remove("agreement", agreement)} aria-label="Delete agreement" className="rounded border border-rose-200 p-1 text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
        </div></td>
      </tr>)}</tbody>
    </table></div> : <EmptyState>No agreements found. Add an agreement to a registered partner.</EmptyState>
  );

  const renderActivities = (rows) => (
    rows.length ? <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs">
      <thead className="bg-slate-50 text-slate-600"><tr>{["Activity", "Partner", "Type", "Dates", "Progress", "Status", "Actions"].map((item) => <th key={item} className="px-3 py-3 font-semibold">{item}</th>)}</tr></thead>
      <tbody className="divide-y divide-slate-100">{rows.map((activity) => <tr key={activity._id}>
        <td className="px-3 py-3 font-semibold">{activity.title}<div className="text-slate-500">{activity.activityId}</div></td>
        <td className="px-3 py-3">{activity.partner?.organizationName || "—"}</td>
        <td className="px-3 py-3">{activity.activityType}</td>
        <td className="px-3 py-3">{dateValue(activity.startDate)} – {dateValue(activity.endDate)}</td>
        <td className="px-3 py-3"><div className="flex items-center gap-2"><div className="h-2 w-20 rounded bg-slate-100"><div className="h-2 rounded bg-blue-600" style={{ width: `${activity.progress || 0}%` }} /></div>{activity.progress || 0}%</div></td>
        <td className="px-3 py-3"><StatusBadge value={activity.status} /></td>
        <td className="px-3 py-3"><div className="flex gap-2"><button type="button" onClick={() => openForm("activity", activity)} className="rounded border p-1.5"><Pencil size={14} /></button><button type="button" onClick={() => remove("activity", activity)} className="rounded border p-1.5 text-rose-600"><Trash2 size={14} /></button></div></td>
      </tr>)}</tbody>
    </table></div> : <EmptyState>No collaboration activities have been recorded.</EmptyState>
  );

  const renderMonitoring = () => (
    monitoring.length ? <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs">
      <thead className="bg-slate-50 text-slate-600"><tr>{["Agreement", "Partner", "Review Date", "Progress", "Evaluation", "Actions"].map((item) => <th key={item} className="px-3 py-3 font-semibold">{item}</th>)}</tr></thead>
      <tbody className="divide-y divide-slate-100">{monitoring.map((record) => <tr key={record._id}>
        <td className="px-3 py-3 font-semibold">{record.agreement?.agreementTitle || "—"}<div className="text-slate-500">{record.agreement?.agreementId}</div></td>
        <td className="px-3 py-3">{record.agreement?.partner?.organizationName || "—"}</td>
        <td className="px-3 py-3">{dateValue(record.reviewDate)}</td>
        <td className="px-3 py-3"><StatusBadge value={`${record.progress}%`} /></td>
        <td className="max-w-sm px-3 py-3">{record.evaluation}</td>
        <td className="px-3 py-3"><button type="button" onClick={() => remove("monitoring", record)} aria-label="Delete monitoring record" className="rounded border p-1.5 text-rose-600"><Trash2 size={14} /></button></td>
      </tr>)}</tbody>
    </table></div> : <EmptyState>No partnership monitoring reviews recorded.</EmptyState>
  );

  const viewTitle = views.find(([key]) => key === view)?.[1] || "Partnership Dashboard";
  const newAction = view === "partners" ? ["partner", "Register New Partner"] : view === "agreements" ? ["agreement", "New Agreement"] : view === "activities" ? ["activity", "Log Collaboration Activity"] : view === "monitoring" ? ["monitoring", "Record Monitoring Review"] : null;

  return (
    <div className="space-y-4">
      <section className="relative flex min-h-[150px] overflow-hidden rounded-xl bg-gradient-to-r from-[#073b78] via-[#0b4d91] to-[#0b4d91] text-white shadow-sm">
        <div className="relative z-10 flex items-center gap-4 px-5 py-6 sm:px-8">
          <Handshake size={42} className="shrink-0" />
          <div><p className="text-xl font-black sm:text-2xl">Partnerships Management</p><p className="mt-1 max-w-2xl text-xs text-blue-100 sm:text-sm">Register university partners, manage agreements, and monitor collaborations and renewals.</p></div>
        </div>
        <img src={campusImage} alt="" className="absolute inset-y-0 right-0 h-full w-[42%] object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#073b78] via-[#073b78]/95 to-transparent" />
      </section>

      <ResearchManagementNav />
      <nav aria-label="Partnership management sections" className="overflow-x-auto rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm">
        <div className="flex min-w-max gap-1">
          {views.map(([key, label]) => <button key={key} type="button" onClick={() => { setView(key); setSearch(""); }} aria-current={view === key ? "page" : undefined} className={`whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold transition-colors ${view === key ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{label}</button>)}
          <button type="button" onClick={() => openForm("partner")} className="whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"><Plus size={14} className="mr-1 inline" />Register New Partner</button>
        </div>
      </nav>

      {error && <div role="alert" className="rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
      {message && <div role="status" className="rounded border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">{message}</div>}

      {view === "dashboard" && <>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
          {statsCards.map(([label, value, Icon, color]) => <section key={label} className="flex min-h-[88px] items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${color}`}><Icon size={22} /></span><div><p className="text-2xl font-black leading-none text-slate-900">{loading ? "—" : value}</p><p className="mt-1 text-xs font-semibold text-slate-600">{label}</p></div></section>)}
        </div>
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-bold text-slate-900">Partnership Management – Main Functions</h2><p className="mt-1 text-xs text-slate-500">A complete workspace for Bahir Dar University’s institutional collaborations.</p></div><button type="button" onClick={() => openForm("partner")} className="inline-flex items-center gap-2 rounded bg-emerald-700 px-3 py-2 text-xs font-bold text-white"><Plus size={14} />Register New Partner</button></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {[
              [Building2, "Register New Partner", "Register local and international universities, NGOs, government bodies, and organizations.", "partners"],
              [FileText, "Manage Partnership Agreements", "Create, review, approve, sign, and store MoUs, MoAs, and contracts.", "agreements"],
              [Users, "Manage Collaboration Activities", "Track joint research, student exchange, staff training, workshops, and academic programs.", "activities"],
              [Activity, "Monitor Partnerships", "Record progress reviews, achievements, evaluations, and follow-up actions.", "monitoring"],
              [CalendarClock, "Renewal and Expiration", "Identify agreements expiring soon, submit renewal requests, and review expired agreements.", "renewals"],
              [BarChart3, "Partnership Reports", "Review agreements by partner, country, agreement type, department, and year.", "reports"],
            ].map(([Icon, title, description, target]) => <button type="button" key={title} onClick={() => setView(target)} className="rounded-lg border border-slate-200 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/50"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-700"><Icon size={18} /></span><h3 className="mt-3 text-sm font-bold text-slate-800">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-600">{description}</p></button>)}
          </div>
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-bold">Partnership Workflow</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{["Partner Registration", "Agreement Preparation", "Review, Approval & Signing", "Collaboration Implementation", "Monitoring & Evaluation", "Renewal or Closure"].map((step, index) => <div key={step} className="flex items-center gap-3 rounded border border-slate-100 bg-slate-50 p-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">{index + 1}</span><span className="text-xs font-semibold text-slate-700">{step}</span></div>)}</div></section>
      </>}

      {view !== "dashboard" && <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div><h2 className="text-base font-bold text-slate-900">{viewTitle}</h2><p className="mt-1 text-xs text-slate-500">Live records stored in the partnership database.</p></div>
          <div className="flex flex-wrap items-center gap-2">
            {["partners", "agreements", "activities"].includes(view) && <label className="relative"><Search size={14} className="absolute left-3 top-2.5 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search records..." className="rounded border border-slate-300 py-2 pl-8 pr-3 text-xs" /></label>}
            {newAction && <button type="button" onClick={() => openForm(newAction[0])} className="inline-flex items-center gap-1.5 rounded bg-emerald-700 px-3 py-2 text-xs font-bold text-white"><Plus size={14} />{newAction[1]}</button>}
            <button type="button" onClick={load} disabled={loading} aria-label="Refresh partnership records" className="rounded border border-slate-300 p-2 text-slate-600 disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""} /></button>
          </div>
        </div>
        {loading ? <div className="p-10 text-center text-sm text-slate-500"><RefreshCw size={18} className="mx-auto mb-2 animate-spin" />Loading partnership records…</div> : (
          <>
            {view === "partners" && renderPartnerTable(partnerRows)}
            {view === "agreements" && renderAgreementTable(agreementRows)}
            {view === "activities" && renderActivities(activityRows)}
            {view === "monitoring" && renderMonitoring()}
            {view === "renewals" && (
              renewalAgreements.length ? <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs"><thead className="bg-slate-50"><tr>{["Agreement", "Partner", "Requested", "Reason", "Renewal Decision"].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y">{renewalAgreements.map((agreement) => <tr key={agreement._id}><td className="px-3 py-3 font-semibold">{agreement.agreementTitle}<div className="text-slate-500">{agreement.agreementId}</div></td><td className="px-3 py-3">{agreement.partner?.organizationName || "—"}</td><td className="px-3 py-3">{dateValue(agreement.renewalRequestedAt)}</td><td className="px-3 py-3">{agreement.renewalReason || "—"}</td><td className="px-3 py-3"><div className="flex gap-2"><button type="button" onClick={() => updateRenewalStatus(agreement, "Approved")} className="rounded bg-emerald-700 px-2 py-1 text-white">Approve</button><button type="button" onClick={() => updateRenewalStatus(agreement, "Rejected")} className="rounded bg-rose-700 px-2 py-1 text-white">Reject</button></div></td></tr>)}</tbody></table></div> : <EmptyState>No renewal requests are waiting for review.</EmptyState>
            )}
            {view === "expired" && renderAgreementTable(expiredAgreements)}
            {view === "reports" && <div className="space-y-4 p-4">
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                <label className="text-xs font-semibold">Partner<select name="partner" value={reportFilters.partner} onChange={setReportFilter} className={inputClass}><option value="">All Partners</option>{partners.map((partner) => <option key={partner._id} value={partner._id}>{partner.organizationName}</option>)}</select></label>
                <label className="text-xs font-semibold">Country<select name="country" value={reportFilters.country} onChange={setReportFilter} className={inputClass}><option value="">All Countries</option>{countryOptions.map((country) => <option key={country}>{country}</option>)}</select></label>
                <label className="text-xs font-semibold">Agreement Type<select name="agreementType" value={reportFilters.agreementType} onChange={setReportFilter} className={inputClass}><option value="">All Types</option>{["MoU", "MoA", "Contract", "Other"].map((type) => <option key={type}>{type}</option>)}</select></label>
                <label className="text-xs font-semibold">Department<select name="department" value={reportFilters.department} onChange={setReportFilter} className={inputClass}><option value="">All Departments</option>{departmentOptions.map((department) => <option key={department}>{department}</option>)}</select></label>
                <label className="text-xs font-semibold">Year<select name="year" value={reportFilters.year} onChange={setReportFilter} className={inputClass}><option value="">All Years</option>{reportYears.map((year) => <option key={year}>{year}</option>)}</select></label>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-600"><BarChart3 size={15} />{reportAgreements.length} matching agreements</div>
              {renderAgreementTable(reportAgreements, false)}
            </div>}
          </>
        )}
      </section>}

      {modal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-5">
        <form onSubmit={save} className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-2xl">
          <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-5"><div><p className="text-xs font-semibold text-teal-700">Partnership Management</p><h2 className="mt-1 text-lg font-bold text-slate-900">{editing ? "Edit" : "Add"} {modal === "partner" ? "Partner" : modal === "agreement" ? "Agreement" : modal === "activity" ? "Collaboration Activity" : "Monitoring Review"}</h2></div><button type="button" onClick={() => setModal("")} aria-label="Close form" className="rounded p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button></header>
          {error && <div role="alert" className="mx-5 mt-4 rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            {(modal === "partner" ? partnerFields : modal === "agreement" ? agreementFields : modal === "activity" ? activityFields : monitoringFields).map(renderField)}
            {(modal === "partner" || modal === "agreement") && <label className="text-xs font-semibold text-slate-700 sm:col-span-2">{modal === "partner" ? "Supporting Documents" : "Signed Agreement Document"}<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setFile(event.target.files?.[0] || null)} className="mt-1 block w-full rounded border border-slate-300 p-2 text-xs" /><span className="mt-1 block font-normal text-slate-500">PDF, JPG, or PNG, up to 10 MB.</span></label>}
            {modal === "partner" && editing?.supportingDocument?.path && <p className="text-xs sm:col-span-2"><a href={editing.supportingDocument.path} target="_blank" rel="noreferrer" className="text-blue-700 underline">Open current supporting document</a></p>}
            {modal === "agreement" && editing?.agreementDocument?.path && <p className="text-xs sm:col-span-2"><a href={editing.agreementDocument.path} target="_blank" rel="noreferrer" className="text-blue-700 underline">Open current agreement document</a></p>}
          </div>
          <footer className="flex justify-end gap-2 border-t p-5"><button type="button" onClick={() => setModal("")} className="rounded border border-slate-300 px-4 py-2 text-xs font-semibold">Cancel</button><button type="submit" disabled={saving} className="rounded bg-blue-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{saving ? "Saving…" : editing ? "Save Changes" : "Save Record"}</button></footer>
        </form>
      </div>}
    </div>
  );
}
