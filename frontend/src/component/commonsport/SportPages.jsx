import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Download, Edit3, Eye, Plus, RefreshCw, Search, ShieldCheck, Trophy, X, XCircle } from "lucide-react";
import API from "../../utils/api.jsx";
import { useAuth } from "../../context/authContext.jsx";
import { displayClearanceStatus } from "../../utils/clearanceStatus.js";

const Card = ({ children, className = "" }) => <section className={`rounded-lg border border-slate-200 bg-white shadow-sm ${className}`}>{children}</section>;
const Title = ({ title, subtitle, action }) => <div className="mb-5 flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-xl font-bold text-slate-900">{title}</h1>{subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}</div>{action}</div>;
const Status = ({ value }) => { const shown = displayClearanceStatus(value); return <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${shown === "Approved" || shown === "Available" ? "bg-emerald-100 text-emerald-700" : shown === "Returned" ? "bg-rose-100 text-rose-700" : shown === "In Use" ? "bg-amber-100 text-amber-700" : "bg-orange-100 text-orange-700"}`}>{shown}</span>; };
const ErrorMessage = ({ error }) => error ? <p className="rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</p> : null;
const getError = (error) => error.response?.data?.error || error.response?.data?.message || "Something went wrong. Please try again.";
const dateText = (date) => date ? new Date(date).toLocaleDateString() : "-";
const Info = ({ label, value }) => <p className="mb-2 text-xs"><span className="inline-block w-24 font-semibold text-slate-500">{label}</span>: {value || "-"}</p>;

function useSportData(path, params = {}) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value && value !== "All" && value !== "All Categories" && value !== "All Status")).toString();
  useEffect(() => {
    let active = true;
    setState((current) => ({ ...current, loading: true, error: "" }));
    API.get(`${path}${query ? `?${query}` : ""}`).then((response) => {
      if (active) setState({ data: response.data, loading: false, error: "" });
    }).catch((error) => {
      if (active) setState({ data: null, loading: false, error: getError(error) });
    });
    return () => { active = false; };
  }, [path, query]);
  return state;
}

export function SportDashboardHomeLegacy() {
  const { data, loading, error } = useSportData("/sport/dashboard");
  const stats = data?.stats || {};
  const pendingFromRecent = (data?.recentRequests || []).filter((request) => (request.status || "Pending") === "Pending").length;
  const pendingCount = stats.pending || pendingFromRecent;
  const cards = [["Total Requests", stats.totalRequests || 0, "bg-blue-50 text-blue-700", ShieldCheck], ["Approved", stats.approved || 0, "bg-emerald-50 text-emerald-700", CheckCircle2], ["Pending", pendingCount, "bg-orange-50 text-orange-700", Trophy], ["Returned", stats.rejected || 0, "bg-rose-50 text-rose-700", XCircle]];
  return <><Title title="Sport Dashboard" subtitle="Live overview of clearance activity and equipment." /><ErrorMessage error={error} />{loading ? <Card className="p-8 text-center text-sm text-slate-500">Loading dashboard...</Card> : <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value, color, Icon]) => <Card key={label} className="p-5"><div className="flex items-start justify-between"><div><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-slate-900">{value}</p></div><span className={`rounded-full p-3 ${color}`}><Icon size={21} /></span></div></Card>)}</div><Card className="mt-5 p-5"><div className="flex items-center justify-between border-b border-slate-100 pb-3"><div><h2 className="font-bold">Recent Requests</h2><p className="mt-1 text-xs text-slate-500">Latest live activity</p></div><span className="text-xs text-slate-400">{stats.equipment || 0} equipment items</span></div><div className="divide-y divide-slate-100">{(data?.recentRequests || []).map((request) => <div key={request._id} className="flex items-center justify-between gap-3 py-3 text-xs"><div><b className="block">{request.employee?.name}</b><span className="text-slate-500">{request.reason || request.clearanceType}</span></div><Status value={request.status} /></div>)}{!data?.recentRequests?.length && <p className="py-6 text-center text-sm text-slate-500">No requests are ready for sport review.</p>}</div></Card></>}</>;
}

export function SportDashboardHome() {
  const { data, loading, error } = useSportData("/sport/dashboard");
  const stats = data?.stats || {};
  const recentRequests = data?.recentRequests || [];
  const pending = stats.pending || recentRequests.filter((request) => (request.status || "Pending") === "Pending").length;
  const total = Math.max(Number(stats.totalRequests || 0), 1);
  const approvedRate = Math.min(100, Math.round((Number(stats.approved || 0) / total) * 100));
  const statusRows = [
    ["Approved", Number(stats.approved || 0), "bg-emerald-500", "text-emerald-700"],
    ["Pending", Number(pending), "bg-amber-400", "text-amber-700"],
    ["Returned", Number(stats.rejected || 0), "bg-rose-500", "text-rose-700"],
  ];
  const cards = [
    ["Total Requests", stats.totalRequests || 0, "bg-blue-50 text-blue-700", ShieldCheck],
    ["Approved", stats.approved || 0, "bg-emerald-50 text-emerald-700", CheckCircle2],
    ["Pending Review", pending, "bg-amber-50 text-amber-700", Trophy],
    ["Returned", stats.rejected || 0, "bg-rose-50 text-rose-700", XCircle],
  ];

  return <div className="space-y-5">
    <div className="relative overflow-hidden rounded-2xl bg-[#062b55] p-6 text-white shadow-lg sm:p-7"><div className="relative z-10 max-w-2xl"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-200">Sport Directorate / Operations</p><h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Sport Dashboard</h1><p className="mt-2 max-w-xl text-sm leading-6 text-blue-100">A live command view for clearance decisions, equipment readiness, and daily sport operations.</p></div><div className="pointer-events-none absolute -right-8 -top-16 h-56 w-56 rounded-full border-[30px] border-cyan-300/10" /><div className="pointer-events-none absolute -bottom-28 right-24 h-64 w-64 rounded-full border-[38px] border-blue-300/10" /></div>
    <ErrorMessage error={error} />
    {loading ? <Card className="p-10 text-center text-sm text-slate-500">Loading dashboard...</Card> : <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, value, color, Icon]) => <Card key={label} className="relative overflow-hidden p-5"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-3 text-3xl font-black text-slate-900">{value}</p><p className="mt-2 text-[11px] text-slate-400">Live system count</p></div><span className={`rounded-xl p-3 ${color}`}><Icon size={21} /></span></div><div className="absolute bottom-0 left-0 h-1 w-full bg-gradient-to-r from-blue-600/70 to-transparent" /></Card>)}</div>
      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.65fr]">
        <Card className="p-5"><div className="flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Request flow</p><h2 className="mt-1 text-lg font-bold text-slate-900">Clearance status distribution</h2><p className="mt-1 text-xs text-slate-500">A quick read of the current review workload.</p></div><span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">{stats.totalRequests || 0} total</span></div><div className="mt-7 flex items-end gap-5 border-b border-slate-100 px-2 pb-4 sm:gap-10">{statusRows.map(([label, value, color, textColor]) => <div key={label} className="flex flex-1 flex-col items-center gap-2"><span className="text-sm font-bold text-slate-700">{value}</span><div className={`w-full max-w-16 rounded-t-lg ${color}`} style={{ height: `${Math.max(12, (value / total) * 150)}px` }} /><span className={`text-xs font-semibold ${textColor}`}>{label}</span></div>)}</div><div className="mt-5 flex flex-wrap gap-4 text-xs text-slate-500"><span><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-emerald-500" />Approved</span><span><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-amber-400" />Pending</span><span><i className="mr-2 inline-block h-2.5 w-2.5 rounded-full bg-rose-500" />Returned</span></div></Card>
        <Card className="flex flex-col p-5"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-600">Readiness</p><h2 className="mt-1 text-lg font-bold">Approval health</h2></div><div className="mx-auto mt-5 flex h-40 w-40 items-center justify-center rounded-full" style={{ background: `conic-gradient(#10b981 ${approvedRate}%, #e2e8f0 ${approvedRate}% 100%)` }}><div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-white"><span className="text-3xl font-black text-slate-900">{approvedRate}%</span><span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">approved</span></div></div><div className="mt-5 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-center"><div><p className="text-2xl font-black text-slate-900">{stats.equipment || 0}</p><p className="text-[11px] text-slate-500">Equipment items</p></div><div><p className="text-2xl font-black text-slate-900">{pending}</p><p className="text-[11px] text-slate-500">Need review</p></div></div></Card>
      </div>
      <Card className="p-5"><div className="flex items-center justify-between border-b border-slate-100 pb-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-600">Live activity</p><h2 className="mt-1 text-lg font-bold">Recent clearance requests</h2></div><span className="text-xs text-slate-400">Latest updates</span></div><div className="grid gap-3 pt-4 md:grid-cols-3">{recentRequests.map((request) => <div key={request._id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"><div className="flex items-start justify-between gap-3"><div><p className="font-bold text-slate-900">{request.employee?.name || "Unknown employee"}</p><p className="mt-1 text-xs text-slate-500">{request.reason || request.clearanceType || "Sport clearance"}</p></div><Status value={request.status} /></div><div className="mt-4 flex items-center justify-between text-[11px] text-slate-400"><span>{request.employee?.employeeId || "No employee ID"}</span><span>{request.department || "Sport"}</span></div></div>)}{!recentRequests.length && <p className="col-span-full py-8 text-center text-sm text-slate-500">No requests are ready for sport review.</p>}</div></Card>
    </>}
  </div>;
}

export function SportRequests() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [department, setDepartment] = useState("All Departments");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const { data, loading, error } = useSportData("/sport/requests", { search: query, status: filter });
  const departments = [...new Set((data?.data || []).map((request) => request.department).filter(Boolean))].sort();
  const visibleRequests = (data?.data || []).filter((request) => department === "All Departments" || request.department === department);
  return <><Title title="Clearance Requests" subtitle="Review clearance requests that passed department-head approval." /><ErrorMessage error={error} /><Card><div className="flex flex-wrap items-center gap-2 border-b p-4"><label className="relative min-w-[240px] flex-1"><Search size={15} className="absolute left-3 top-2.5 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employee, ID, or reason..." className="w-full rounded border py-2 pl-9 pr-3 text-xs" /></label><select value={department} onChange={(event) => setDepartment(event.target.value)} className="rounded border px-3 py-2 text-xs"><option>All Departments</option>{departments.map((item) => <option key={item}>{item}</option>)}</select></div><div className="flex flex-wrap gap-2 border-b px-4 py-3">{["All", "Pending", "Approved", "Rejected", "Returned"].map((status) => <button key={status} type="button" onClick={() => setFilter(status)} className={`rounded px-3 py-1.5 text-xs font-semibold ${filter === status ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>{status}</button>)}</div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading requests...</p> : <div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{["No.", "Employee ID", "Employee Name", "Reason", "Department", "Request Date", "Sport Status", "Action"].map((head) => <th key={head} className="p-3">{head}</th>)}</tr></thead><tbody className="divide-y">{visibleRequests.map((request, index) => <tr key={request._id} className="hover:bg-slate-50"><td className="p-3 text-slate-400">{index + 1}</td><td className="p-3 font-bold">{request.employee?.employeeId || "N/A"}</td><td className="p-3 font-semibold">{request.employee?.name || "N/A"}</td><td className="max-w-xs p-3">{request.reason || request.clearanceType}</td><td className="p-3">{request.department || "N/A"}</td><td className="p-3 text-slate-500">{dateText(request.requestedDate)}</td><td className="p-3"><Status value={request.status} /></td><td className="p-3"><button type="button" onClick={() => setSelectedRequest(request)} className="rounded border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100">View Detail</button></td></tr>)}</tbody></table></div>}{!loading && !visibleRequests.length && <p className="p-8 text-center text-sm text-slate-500">No clearance requests found.</p>}</Card>{selectedRequest && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-label="Clearance request details"><div className="w-full max-w-2xl rounded-xl bg-white shadow-2xl"><div className="flex items-start justify-between border-b p-5"><div><h2 className="text-lg font-bold text-slate-900">Clearance Request Details</h2><p className="mt-1 text-xs text-slate-500">Request ID: {selectedRequest._id}</p></div><button type="button" onClick={() => setSelectedRequest(null)} aria-label="Close request details" className="rounded p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></div><div className="grid gap-4 p-5 text-sm sm:grid-cols-2"><div><p className="text-xs text-slate-500">Employee Name</p><p className="mt-1 font-semibold">{selectedRequest.employee?.name || "N/A"}</p></div><div><p className="text-xs text-slate-500">Employee ID</p><p className="mt-1 font-semibold">{selectedRequest.employee?.employeeId || "N/A"}</p></div><div><p className="text-xs text-slate-500">Department</p><p className="mt-1 font-semibold">{selectedRequest.department || "N/A"}</p></div><div><p className="text-xs text-slate-500">Request Date</p><p className="mt-1 font-semibold">{dateText(selectedRequest.requestedDate)}</p></div><div><p className="text-xs text-slate-500">Clearance Type</p><p className="mt-1 font-semibold">{selectedRequest.clearanceType || "Sport Clearance"}</p></div><div><p className="text-xs text-slate-500">Sport Status</p><div className="mt-1"><Status value={selectedRequest.status} /></div></div><div className="sm:col-span-2"><p className="text-xs text-slate-500">Reason</p><p className="mt-1 rounded border bg-slate-50 p-3">{selectedRequest.reason || "No reason provided."}</p></div></div><div className="flex justify-end border-t p-5"><button type="button" onClick={() => setSelectedRequest(null)} className="rounded border px-4 py-2 text-sm">Close</button></div></div></div>}</>;
}

const sportRequestTabs = ["All Requests", "Pending", "Approved", "Returned"];
const sportChecks = [
  ["equipment", "Equipment returned or accounted for"],
  ["condition", "Equipment condition checked"],
  ["facility", "Facility access and keys cleared"],
  ["uniform", "Uniform or kit obligations cleared"],
  ["outstanding", "No outstanding sport obligation"],
];

export function SportClearanceRequests() {
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState("Pending");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [checks, setChecks] = useState({ equipment: true, condition: true, facility: false, uniform: true, outstanding: true });
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await API.get("/sport/requests");
      setRequests(response.data?.data || []);
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => requests.filter((request) => {
    const status = request.status || "Pending";
    const matchesTab = tab === "All Requests" || status === tab;
    const searchable = `${request.employee?.name || ""} ${request.employee?.employeeId || ""} ${request.reason || ""} ${request.department || ""}`.toLowerCase();
    return matchesTab && searchable.includes(query.toLowerCase());
  }), [query, requests, tab]);

  const openDetails = async (request) => {
    try {
      setError("");
      const response = await API.get(`/sport/requests/${request._id}`);
      const detail = response.data?.data || request;
      setSelected(detail);
      setComment(detail.approvals?.sport?.reason || "");
      setChecks({ equipment: true, condition: true, facility: false, uniform: true, outstanding: true });
    } catch (requestError) {
      setError(getError(requestError));
    }
  };

  const decide = async (decision) => {
    const allClear = checks.equipment && checks.condition && checks.facility && checks.uniform && checks.outstanding;
    if (!selected || (decision === "Approved" && !allClear)) return;
    try {
      setWorking(true);
      setError("");
      await API.put(`/sport/requests/${selected._id}/decision`, { decision, comments: comment });
      setSelected(null);
      setSuccess(`Sport clearance ${decision.toLowerCase()} successfully.`);
      await load();
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setWorking(false);
    }
  };

  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3">
      <div><p className="text-xs text-blue-600">Sport Directorate / Clearance Review</p><h1 className="mt-1 text-xl font-bold">Sport Clearance Requests</h1><p className="mt-1 text-xs text-slate-500">Verify sport assets, facilities, and obligations before completing clearance.</p></div>
      <button type="button" onClick={load} className="inline-flex items-center gap-2 rounded border bg-white px-3 py-2 text-xs"><RefreshCw size={14} /> Refresh</button>
    </header>
    {error && <div className="rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
    {success && <div className="rounded border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
    <div className="flex flex-wrap gap-2">
      {sportRequestTabs.map((item) => <button type="button" key={item} onClick={() => setTab(item)} className={`rounded px-3 py-2 text-xs font-semibold ${tab === item ? "bg-blue-600 text-white" : "bg-white text-slate-600"}`}>{item}</button>)}
      <label className="ml-auto flex items-center gap-2 rounded border bg-white px-3 py-2 text-xs"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employee or request..." className="w-48 outline-none" /></label>
    </div>
    <section className="overflow-hidden rounded-lg border bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">Request ID</th><th className="p-3">Employee</th><th className="p-3">Sport Request</th><th className="p-3">Department</th><th className="p-3">Date</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead><tbody className="divide-y">{loading ? <tr><td colSpan="7" className="p-10 text-center">Loading sport requests...</td></tr> : filtered.map((request) => <tr key={request._id} className="hover:bg-slate-50"><td className="p-3 font-mono text-blue-700">{String(request._id).slice(-10).toUpperCase()}</td><td className="p-3 font-semibold">{request.employee?.name || "N/A"}<span className="block text-[10px] font-normal text-slate-500">{request.employee?.employeeId || "N/A"}</span></td><td className="p-3">{request.reason || request.clearanceType}</td><td className="p-3">{request.department || "N/A"}</td><td className="p-3">{dateText(request.requestedDate)}</td><td className="p-3"><Status value={request.status} /></td><td className="p-3"><button type="button" onClick={() => openDetails(request)} className="inline-flex items-center gap-1 rounded bg-blue-600 px-3 py-1.5 font-semibold text-white"><Eye size={14} /> View</button></td></tr>)}{!loading && !filtered.length && <tr><td colSpan="7" className="p-10 text-center text-slate-500">No sport requests found.</td></tr>}</tbody></table></div></section>
    {selected && <SportRequestDetails request={selected} comment={comment} setComment={setComment} checks={checks} setChecks={setChecks} working={working} close={() => setSelected(null)} decide={decide} />}
  </div>;
}

function SportRequestDetails({ request, comment, setComment, checks, setChecks, working, close, decide }) {
  const isApproved = String(request.approvals?.sport?.status || request.status).toLowerCase() === "approved";
  const allClear = Object.values(checks).every(Boolean);
  return <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 p-4"><div className="mx-auto max-w-6xl rounded-xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b p-4"><div><p className="text-xs font-semibold text-blue-600">Sport Directorate Clearance</p><h2 className="text-lg font-bold">{request.employee?.name || "Employee"}</h2><p className="text-xs text-slate-500">Request ID: {request._id}</p></div><button type="button" onClick={close} aria-label="Close request details" className="rounded p-2 text-slate-500"><X size={18} /></button></div><div className="grid gap-4 p-4 lg:grid-cols-[220px_1fr_260px]"><section className="rounded border p-4"><h3 className="mb-3 text-sm font-bold">Employee Information</h3><Info label="Employee ID" value={request.employee?.employeeId} /><Info label="Name" value={request.employee?.name} /><Info label="Department" value={request.department} /><Info label="Designation" value={request.employee?.designation} /><Info label="Request Date" value={dateText(request.requestedDate)} /><Info label="Status" value={request.status} /></section><section className="rounded border p-4"><h3 className="mb-2 text-sm font-bold">Sport Request Information</h3><Info label="Type" value={request.clearanceType} /><Info label="Reason" value={request.reason} /><Info label="Equipment" value={request.equipment?.name || "No equipment specified"} /><Info label="Quantity" value={request.equipment?.quantity} /><Info label="Facility" value={request.facilityName || "No facility specified"} /><p className="mt-4 text-xs text-slate-500">Review the employee's sport assets, issued items, facility access, and kit obligations before approving.</p></section><section className="rounded border p-4"><h3 className="mb-2 text-sm font-bold">Sport Verification</h3>{sportChecks.map(([key, label]) => <label key={key} className="flex gap-2 border-b border-slate-100 py-2.5 text-xs"><input type="checkbox" checked={checks[key]} onChange={(event) => setChecks((current) => ({ ...current, [key]: event.target.checked }))} />{label}</label>)}<label className="mt-3 block text-xs font-semibold">Remarks<textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={4} className="mt-2 w-full rounded border p-2 text-xs font-normal" placeholder="Add sport clearance remarks..." /></label></section></div><div className="flex flex-wrap justify-end gap-2 border-t bg-slate-50 p-4"><button type="button" onClick={close} className="rounded border bg-white px-4 py-2 text-xs font-semibold">Close</button>{!isApproved && <><button type="button" disabled={working} onClick={() => decide("Returned")} className="inline-flex items-center gap-2 rounded border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700"><XCircle size={15} /> Return</button><button type="button" disabled={working || !allClear} onClick={() => decide("Approved")} className="inline-flex items-center gap-2 rounded bg-emerald-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"><CheckCircle2 size={15} /> Approve</button></>}</div></div></div>;
}

export function SportEquipment() {
  const [filters, setFilters] = useState({ search: "", category: "All Categories", status: "All Status" });
  const { data, loading, error } = useSportData("/sport/equipment", filters);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", category: "Ball", quantity: 1, status: "Available", notes: "" });
  const save = async (event) => { event.preventDefault(); try { if (editing) await API.put(`/sport/equipment/${editing._id}`, form); else await API.post("/sport/equipment", form); setEditing(null); setForm({ name: "", category: "Ball", quantity: 1, status: "Available", notes: "" }); window.location.reload(); } catch (saveError) { window.alert(getError(saveError)); } };
  const remove = async (id) => { if (!window.confirm("Delete this equipment?")) return; try { await API.delete(`/sport/equipment/${id}`); window.location.reload(); } catch (removeError) { window.alert(getError(removeError)); } };
  return <><Title title="Sport Equipment" subtitle="Manage the live Sport Directorate inventory." action={<button type="button" onClick={() => setEditing({})} className="inline-flex items-center gap-2 rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white"><Plus size={14} /> Add Equipment</button>} /><ErrorMessage error={error} /><Card><div className="flex flex-wrap gap-2 border-b p-4"><input value={filters.search} onChange={(event) => setFilters({ ...filters, search: event.target.value })} placeholder="Search equipment..." className="min-w-[220px] flex-1 rounded border px-3 py-2 text-xs" /><select value={filters.category} onChange={(event) => setFilters({ ...filters, category: event.target.value })} className="rounded border px-3 py-2 text-xs"><option>All Categories</option><option>Ball</option><option>Clothing</option><option>Mat</option><option>General</option></select><select value={filters.status} onChange={(event) => setFilters({ ...filters, status: event.target.value })} className="rounded border px-3 py-2 text-xs"><option>All Status</option><option>Available</option><option>In Use</option><option>Maintenance</option></select></div>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading inventory...</p> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{["Equipment", "Category", "Quantity", "Status", "Notes", "Action"].map((head) => <th key={head} className="p-3">{head}</th>)}</tr></thead><tbody className="divide-y">{(data?.data || []).map((item) => <tr key={item._id}><td className="p-3 font-semibold">{item.name}</td><td className="p-3">{item.category}</td><td className="p-3">{item.quantity}</td><td className="p-3"><Status value={item.status} /></td><td className="p-3">{item.notes || "-"}</td><td className="p-3"><button type="button" onClick={() => { setEditing(item); setForm({ name: item.name, category: item.category, quantity: item.quantity, status: item.status, notes: item.notes || "" }); }} className="mr-2 rounded border border-blue-200 px-2 py-1 text-blue-700">Edit</button><button type="button" onClick={() => remove(item._id)} className="rounded border border-rose-200 px-2 py-1 text-rose-600">Delete</button></td></tr>)}</tbody></table></div>}</Card>{editing && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><form onSubmit={save} className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl"><h2 className="text-lg font-bold">{editing._id ? "Edit Equipment" : "Add Equipment"}</h2><div className="mt-4 space-y-3"><input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Equipment name" className="w-full rounded border px-3 py-2 text-sm" /><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="w-full rounded border px-3 py-2 text-sm"><option>Ball</option><option>Clothing</option><option>Mat</option><option>General</option></select><input required min="0" type="number" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} className="w-full rounded border px-3 py-2 text-sm" /><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="w-full rounded border px-3 py-2 text-sm"><option>Available</option><option>In Use</option><option>Maintenance</option></select><textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Notes" className="w-full rounded border px-3 py-2 text-sm" /></div><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={() => setEditing(null)} className="rounded border px-4 py-2 text-sm">Cancel</button><button type="submit" className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Save</button></div></form></div>}</>;
}

export function SportNotifications() {
  const { data, loading, error } = useSportData("/notifications");
  const markRead = (id) => API.put(`/notifications/${id}/read`).then(() => window.location.reload());
  const markAll = () => API.put("/notifications/read-all").then(() => window.location.reload());
  return <><Title title="Notifications" subtitle="Live updates about sport clearance activity." action={<button type="button" onClick={markAll} className="text-xs font-semibold text-blue-600">Mark all as read</button>} /><ErrorMessage error={error} /><Card>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading notifications...</p> : (data?.notifications || []).map((notice) => <button type="button" key={notice._id} onClick={() => !notice.isRead && markRead(notice._id)} className={`flex w-full items-start gap-3 border-b p-4 text-left last:border-0 ${notice.isRead ? "opacity-60" : "bg-blue-50/40"}`}><span className={`mt-1 h-3 w-3 rounded-full ${notice.isRead ? "bg-slate-300" : "bg-emerald-500"}`} /><span><b className="block text-sm">{notice.title}</b><small className="text-slate-500">{notice.message} · {dateText(notice.createdAt)}</small></span></button>)}{!loading && !data?.notifications?.length && <p className="p-8 text-center text-sm text-slate-500">No notifications yet.</p>}</Card></>;
}

export function SportReports() {
  const { data, loading, error } = useSportData("/sport/reports");
  const report = data?.report || {};
  const exportCsv = () => { const rows = [["Metric", "Count"], ["Total Requests", report.total || 0], ["Approved", report.approved || 0], ["Pending", report.pending || 0], ["Rejected", report.rejected || 0], ["Returned", report.returned || 0]]; const blob = new Blob([rows.map((row) => row.join(",")).join("\n")], { type: "text/csv" }); const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = "sport-report.csv"; link.click(); URL.revokeObjectURL(link.href); };
  return <><Title title="Reports" subtitle="Live sport clearance performance and request distribution." action={<div className="flex gap-2"><button type="button" onClick={exportCsv} className="inline-flex items-center gap-2 rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white"><Download size={14} /> Export CSV</button><button type="button" onClick={() => window.print()} className="rounded border px-3 py-2 text-xs font-semibold">Print</button></div>} /><ErrorMessage error={error} />{loading ? <Card className="p-8 text-center text-sm text-slate-500">Loading report...</Card> : <><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Total Requests", report.total, "text-blue-600"], ["Approved", report.approved, "text-emerald-600"], ["Pending", report.pending, "text-orange-500"], ["Rejected", report.rejected, "text-rose-600"]].map(([label, value, color]) => <Card key={label} className="p-5"><p className="text-xs text-slate-500">{label}</p><p className={`mt-2 text-3xl font-bold ${color}`}>{value || 0}</p></Card>)}</div><Card className="mt-5 p-5"><h2 className="font-bold">Requests by Type</h2><div className="mt-4 space-y-3">{(report.byType || []).map((item) => <div key={item._id} className="flex justify-between border-b pb-2 text-sm"><span>{item._id || "Unspecified"}</span><strong>{item.count}</strong></div>)}</div></Card></>}</>;
}

export function SportHistory() {
  const { data, loading, error } = useSportData("/sport/history");
  return <><Title title="Clearance History" subtitle="Auditable sport approval decisions." /><ErrorMessage error={error} /><Card>{loading ? <p className="p-8 text-center text-sm text-slate-500">Loading history...</p> : <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="bg-slate-50"><tr>{["Employee", "Department", "Action", "Remarks", "Date"].map((head) => <th key={head} className="p-3">{head}</th>)}</tr></thead><tbody className="divide-y">{(data?.data || []).map((item) => <tr key={item._id}><td className="p-3 font-semibold">{item.employeeName}</td><td className="p-3">{item.department}</td><td className="p-3"><Status value={item.action} /></td><td className="p-3">{item.remarks || "-"}</td><td className="p-3">{dateText(item.createdAt)}</td></tr>)}</tbody></table></div>}{!loading && !data?.data?.length && <p className="p-8 text-center text-sm text-slate-500">No sport decisions recorded yet.</p>}</Card></>;
}

export function SportProfile() {
  const { user, login } = useAuth();
  const [profile, setProfile] = useState({ name: user?.name || "", email: user?.email || "", phone: user?.phone || "", dateOfBirth: user?.dateOfBirth ? String(user.dateOfBirth).slice(0, 10) : "", gender: user?.gender || "Prefer not to say", address: user?.address || "" });
  const [editing, setEditing] = useState(false);
  const [message, setMessage] = useState("");
  const save = async (event) => { event.preventDefault(); try { const response = await API.put("/profile/update", profile); login({ ...user, ...response.data.user }); setMessage("Profile updated successfully."); setEditing(false); } catch (saveError) { setMessage(getError(saveError)); } };
  return <><Title title="My Profile" subtitle="Manage your Sport Directorate account." action={<button type="button" onClick={() => setEditing((value) => !value)} className="inline-flex items-center gap-2 rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white"><Edit3 size={14} /> {editing ? "Cancel" : "Edit Profile"}</button>} /><ErrorMessage error={message} /><Card className="p-6"><div className="flex items-center gap-4 border-b pb-5"><div className="flex h-16 w-16 items-center justify-center rounded-full bg-blue-100 text-2xl font-bold text-blue-700">{(profile.name || "S").slice(0, 1).toUpperCase()}</div><div><h2 className="text-lg font-bold">{profile.name || "Sport Officer"}</h2><p className="text-xs text-slate-500">Sport Directorate · {user?.role || "sport_officer"}</p></div></div><form onSubmit={save} className="mt-6 grid gap-4 sm:grid-cols-2">{[["Full Name", "name"], ["Email", "email"], ["Phone", "phone"], ["Date of Birth", "dateOfBirth"], ["Address", "address"]].map(([label, key]) => <label key={key} className="text-xs font-semibold text-slate-500">{label}<input required={key !== "address"} disabled={!editing} type={key === "dateOfBirth" ? "date" : "text"} value={profile[key]} onChange={(event) => setProfile({ ...profile, [key]: event.target.value })} className="mt-1 w-full rounded border px-3 py-2 text-sm font-normal text-slate-800 disabled:bg-slate-50" /></label>)}<label className="text-xs font-semibold text-slate-500">Gender<select disabled={!editing} value={profile.gender} onChange={(event) => setProfile({ ...profile, gender: event.target.value })} className="mt-1 w-full rounded border px-3 py-2 text-sm font-normal text-slate-800 disabled:bg-slate-50"><option>Male</option><option>Female</option><option>Other</option><option>Prefer not to say</option></select></label>{editing && <div className="sm:col-span-2"><button type="submit" className="rounded bg-emerald-600 px-4 py-2 text-sm font-semibold text-white">Save Changes</button></div>}</form></Card></>;
}
