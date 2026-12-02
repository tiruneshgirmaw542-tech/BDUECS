import React, { useCallback, useEffect, useRef, useState } from "react";
import { BarChart3, ChevronLeft, ChevronRight, Eye, FileSpreadsheet, FileText, Filter, LineChart as LineChartIcon, Printer, RefreshCw, Search, Send, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import API from "../../utils/api.jsx";
import { displayClearanceStatus } from "../../utils/clearanceStatus.js";

const PAGE_SIZE = 5;
const statusColors = { Approved: "#16a34a", Pending: "#f59e0b", Rejected: "#ef4444", Returned: "#8b5cf6", Completed: "#0ea5e9" };
const formatDate = (value) => value ? new Date(value).toLocaleDateString("en-GB") : "-";
const formatMoney = (value) => Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const getStatusClass = (status) => status === "Approved" || status === "Completed" ? "bg-emerald-50 text-emerald-700" : status === "Returned" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700";

export default function Reports() {
  const [filters, setFilters] = useState({ fromDate: "", toDate: "", department: "", campus: "", status: "", clearanceType: "", employee: "" });
  const [reportData, setReportData] = useState([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, approved: 0, rejected: 0, returned: 0, totalOutstanding: 0 });
  const [trend, setTrend] = useState([]);
  const [obligationsByType, setObligationsByType] = useState({});
  const [departments, setDepartments] = useState([]);
  const [campuses, setCampuses] = useState([]);
  const [clearanceTypes, setClearanceTypes] = useState([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [sendingRequestId, setSendingRequestId] = useState(null);
  const filtersRef = useRef(filters);

  const fetchReport = useCallback(async (nextFilters = filtersRef.current) => {
    try {
      setLoading(true); setError("");
      const params = Object.fromEntries(Object.entries(nextFilters).filter(([, value]) => value));
      if (params.status === "Returned") params.status = "Rejected";
      const response = await API.get("/finance/reports/salary", { params });
      const data = response.data || {};
      const nextReportData = Array.isArray(data.reportData) ? data.reportData : [];
      const displayReportData = nextReportData.map((item) => ({ ...item, status: displayClearanceStatus(item.status) }));
      setReportData(displayReportData);
      setSelectedRequest(displayReportData[0] || null);
      const reportSummary = data.summary || {};
      setSummary({ ...reportSummary, rejected: 0, returned: Number(reportSummary.rejected || 0) + Number(reportSummary.returned || 0) });
      setTrend(Array.isArray(data.trend) ? data.trend : []);
      setObligationsByType(data.obligationsByType || {});
      setDepartments(Array.isArray(data.departments) ? data.departments : []);
      setCampuses(Array.isArray(data.campuses) ? data.campuses : []);
      setClearanceTypes(Array.isArray(data.clearanceTypes) ? data.clearanceTypes : []);
      setPage(1);
    } catch (requestError) {
      console.error("Finance report fetch error:", requestError);
      setError(requestError.response?.data?.message || "Unable to load the finance report.");
      setReportData([]); setSummary({ total: 0, pending: 0, approved: 0, rejected: 0, returned: 0, totalOutstanding: 0 });
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { filtersRef.current = filters; }, [filters]);
  useEffect(() => { fetchReport({}); }, [fetchReport]);
  useEffect(() => {
    if (!selectedRequest) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setSelectedRequest(null);
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [selectedRequest]);
  const totalPages = Math.max(1, Math.ceil(reportData.length / PAGE_SIZE));
  const visibleRows = reportData.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const statusData = ["Approved", "Pending", "Returned"].map((name) => ({ name, value: summary[name.toLowerCase()] || 0 })).filter((item) => item.value > 0);
  const obligationData = Object.entries(obligationsByType).map(([name, amount]) => ({ name, amount }));

  const updateFilter = (name, value) => setFilters((current) => ({ ...current, [name]: value }));
  const resetFilters = () => { const cleared = { fromDate: "", toDate: "", department: "", campus: "", status: "", clearanceType: "", employee: "" }; setFilters(cleared); fetchReport(cleared); };
  const refreshReport = () => { setSelectedRequest(null); fetchReport(filters); };
  const exportCsv = () => {
    if (!reportData.length) return;
    const headers = ["Request ID", "Employee ID", "Employee Name", "Department", "Reason", "Submitted Date", "Verification Date", "Status", "Outstanding Amount", "Remarks"];
    const rows = reportData.map((item) => [item.requestId, item.employeeId, item.employeeName, item.department, item.reason, formatDate(item.submittedDate), formatDate(item.verificationDate), item.status, item.outstandingAmount, item.remarks]);
    const csv = [headers, ...rows].map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(",")).join("\n");
    const link = document.createElement("a"); link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); link.download = `finance-clearance-report-${new Date().toISOString().slice(0, 10)}.csv`; link.click(); URL.revokeObjectURL(link.href);
  };
  const sendToHR = async (request) => {
    if (!request?._id) {
      setError("Select a generated report before sending it to HR.");
      return;
    }
    try {
      setSendingRequestId(request._id);
      setError("");
      await API.post("/finance/reports/send-to-hr", { clearanceId: request._id });
      setSelectedRequest(null);
      window.alert("Finance report sent to HR successfully.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to send the finance report to HR.");
    } finally {
      setSendingRequestId(null);
    }
  };

  return <div className="min-h-full bg-[#f5f7fb] p-4 text-slate-800 sm:p-6"><div className="mx-auto max-w-[1500px] space-y-4">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-xl font-bold tracking-tight text-slate-800">Finance Reports</h1></div><div className="flex flex-wrap gap-2 print:hidden"><button onClick={() => window.print()} disabled={!reportData.length} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm disabled:opacity-50"><FileText className="h-4 w-4 text-rose-500" /> Export PDF</button><button onClick={exportCsv} disabled={!reportData.length} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm disabled:opacity-50"><FileSpreadsheet className="h-4 w-4 text-emerald-600" /> Export Excel</button><button onClick={() => window.print()} disabled={!reportData.length} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm disabled:opacity-50"><Printer className="h-4 w-4 text-blue-600" /> Print Report</button></div></header>
    <div className="mb-2 flex justify-end print:hidden"><button onClick={refreshReport} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh Report</button></div>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:hidden"><div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-6">
      <label className="text-[11px] font-semibold text-slate-500">From Date<input type="date" value={filters.fromDate} onChange={(event) => updateFilter("fromDate", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500" /></label>
      <label className="text-[11px] font-semibold text-slate-500">To Date<input type="date" value={filters.toDate} onChange={(event) => updateFilter("toDate", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500" /></label>
      <label className="text-[11px] font-semibold text-slate-500">Department<select value={filters.department} onChange={(event) => updateFilter("department", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500"><option value="">All Departments</option>{departments.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
      <label className="text-[11px] font-semibold text-slate-500">Campus<select value={filters.campus} onChange={(event) => updateFilter("campus", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500"><option value="">All Campuses</option>{campuses.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
      <label className="text-[11px] font-semibold text-slate-500">Status<select value={filters.status} onChange={(event) => updateFilter("status", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500"><option value="">All Status</option>{["Pending", "Approved", "Completed", "Returned"].map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
      <label className="text-[11px] font-semibold text-slate-500">Clearance Type<select value={filters.clearanceType} onChange={(event) => updateFilter("clearanceType", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500"><option value="">All Types</option>{clearanceTypes.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
      <label className="text-[11px] font-semibold text-slate-500">Employee<div className="relative mt-1"><Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-slate-400" /><input value={filters.employee} onChange={(event) => updateFilter("employee", event.target.value)} placeholder="Search employee..." className="block w-full rounded-md border border-slate-200 py-2 pl-8 pr-2 text-xs outline-none focus:border-blue-500" /></div></label>
    </div><div className="mt-3 flex flex-wrap justify-end gap-2"><button onClick={() => fetchReport()} aria-busy={loading} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"><Filter className="h-3.5 w-3.5" />{loading ? "Generating..." : "Generate Report"}</button><button onClick={resetFilters} className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold text-slate-500"><RefreshCw className="h-3.5 w-3.5" />Reset</button><button onClick={() => sendToHR(selectedRequest || reportData[0])} disabled={!reportData.length || sendingRequestId === (selectedRequest || reportData[0])?._id} title={!reportData.length ? "Generate a report first" : "Send selected report to HR"} className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"><Send className="h-3.5 w-3.5" />{sendingRequestId === (selectedRequest || reportData[0])?._id ? "Sending..." : "Send to HR"}</button></div></section>
    {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div className="flex items-center justify-between border-b border-slate-200 px-4 py-3"><h2 className="text-sm font-bold text-slate-700">Finance Clearance Report</h2><button onClick={() => fetchReport()} className="rounded-md p-1.5 text-slate-400" title="Refresh report"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></button></div><div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-[11px]"><thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-500"><tr>{["#", "Request ID", "Employee ID", "Employee Name", "Department", "Reason", "Submitted Date", "Verification Date", "Finance Officer", "Status", "Outstanding Amount", "Remarks", "Action"].map((heading) => <th key={heading} className="whitespace-nowrap px-3 py-2.5">{heading}</th>)}</tr></thead><tbody>{loading ? <tr><td colSpan="13" className="py-12 text-center text-slate-400">Loading report...</td></tr> : visibleRows.length ? visibleRows.map((item, index) => <tr key={item._id || item.requestId} className="border-b border-slate-100 text-slate-600 last:border-0 hover:bg-slate-50"><td className="px-3 py-2.5">{(page - 1) * PAGE_SIZE + index + 1}</td><td className="whitespace-nowrap px-3 py-2.5 font-semibold text-slate-700">{item.requestId}</td><td className="whitespace-nowrap px-3 py-2.5">{item.employeeId}</td><td className="whitespace-nowrap px-3 py-2.5 font-semibold text-slate-700">{item.employeeName}</td><td className="px-3 py-2.5">{item.department}</td><td className="max-w-[120px] truncate px-3 py-2.5" title={item.reason}>{item.reason}</td><td className="whitespace-nowrap px-3 py-2.5">{formatDate(item.submittedDate)}</td><td className="whitespace-nowrap px-3 py-2.5">{formatDate(item.verificationDate)}</td><td className="whitespace-nowrap px-3 py-2.5">{item.financeOfficer || "-"}</td><td className="px-3 py-2.5"><span className={`rounded px-2 py-1 text-[10px] font-semibold ${getStatusClass(item.status)}`}>{item.status}</span></td><td className="whitespace-nowrap px-3 py-2.5 font-semibold">{formatMoney(item.outstandingAmount)}</td><td className="max-w-[110px] truncate px-3 py-2.5" title={item.remarks}>{item.remarks || "-"}</td><td className="px-3 py-2.5"><button onClick={() => setSelectedRequest(item)} className="inline-flex items-center gap-1 rounded border border-blue-200 px-2 py-1 text-[10px] font-semibold text-blue-600"><Eye className="h-3 w-3" />View</button></td></tr>) : <tr><td colSpan="13" className="py-12 text-center text-slate-400">No finance clearance records match these filters.</td></tr>}</tbody></table></div><div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[11px] text-slate-500"><span>Showing {reportData.length ? (page - 1) * PAGE_SIZE + 1 : 0} to {Math.min(page * PAGE_SIZE, reportData.length)} of {reportData.length} entries</span><div className="flex items-center gap-1"><button onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} className="rounded border border-slate-200 p-1.5 disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" /></button><span className="rounded bg-blue-600 px-2.5 py-1.5 font-semibold text-white">{page}</span><button onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page === totalPages} className="rounded border border-slate-200 p-1.5 disabled:opacity-40"><ChevronRight className="h-3.5 w-3.5" /></button></div></div></section>
    <section className="grid grid-cols-1 gap-4 xl:grid-cols-3"><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h3 className="text-xs font-bold text-slate-700">Finance Clearance Status</h3><div className="h-52"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusData.length ? statusData : [{ name: "No data", value: 1 }]} dataKey="value" innerRadius={55} outerRadius={78} paddingAngle={2}>{(statusData.length ? statusData : [{ name: "No data", value: 1 }]).map((item) => <Cell key={item.name} fill={statusColors[item.name] || "#cbd5e1"} />)}</Pie><Tooltip /><Legend iconType="circle" wrapperStyle={{ fontSize: "11px" }} /></PieChart></ResponsiveContainer></div></div><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h3 className="text-xs font-bold text-slate-700">Requests Over Time</h3><LineChartIcon className="h-4 w-4 text-blue-500" /></div><div className="h-52"><ResponsiveContainer width="100%" height="100%"><LineChart data={trend} margin={{ top: 12, right: 12, bottom: 0, left: -20 }}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="label" tick={{ fontSize: 9 }} /><YAxis allowDecimals={false} tick={{ fontSize: 9 }} /><Tooltip /><Line type="monotone" dataKey="count" name="Requests" stroke="#2878dc" strokeWidth={2} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></div></div><div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between"><h3 className="text-xs font-bold text-slate-700">Outstanding Financial Obligations</h3><BarChart3 className="h-4 w-4 text-blue-500" /></div><div className="h-52"><ResponsiveContainer width="100%" height="100%"><BarChart data={obligationData} margin={{ top: 12, right: 8, bottom: 0, left: -12 }}><CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" /><XAxis dataKey="name" tick={{ fontSize: 9 }} /><YAxis tick={{ fontSize: 9 }} tickFormatter={(value) => value >= 1000 ? `${Math.round(value / 1000)}k` : value} /><Tooltip formatter={(value) => [`${formatMoney(value)} ETB`, "Outstanding"]} /><Bar dataKey="amount" fill="#2878dc" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div></div></section>
  </div>{selectedRequest && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={() => setSelectedRequest(null)}><div className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}><div className="flex items-center justify-between border-b border-slate-100 pb-3"><div><p className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">Finance clearance</p><h2 className="mt-1 text-lg font-bold text-slate-800">{selectedRequest.requestId}</h2></div><button onClick={() => setSelectedRequest(null)} className="rounded-md p-1 text-slate-400"><X className="h-5 w-5" /></button></div><div className="mt-4 grid grid-cols-2 gap-4 text-xs">{[["Employee", selectedRequest.employeeName], ["Employee ID", selectedRequest.employeeId], ["Department", selectedRequest.department], ["Status", selectedRequest.status], ["Submitted", formatDate(selectedRequest.submittedDate)], ["Verified", formatDate(selectedRequest.verificationDate)], ["Outstanding", `${formatMoney(selectedRequest.outstandingAmount)} ETB`], ["Reason", selectedRequest.reason]].map(([label, value]) => <div key={label}><p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p><p className="mt-1 font-semibold text-slate-700">{value || "-"}</p></div>)}</div><div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600"><span className="font-semibold text-slate-700">Remarks: </span>{selectedRequest.remarks || "No remarks recorded."}</div></div></div>}</div>;
}