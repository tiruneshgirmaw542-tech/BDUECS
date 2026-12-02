import React, { useEffect, useMemo, useState } from "react";
import { Download, Eye, RefreshCw, Search, X } from "lucide-react";
import API from "../../utils/api.jsx";
import { displayClearanceStatus } from "../../utils/clearanceStatus.js";

const getError = (error) => error.response?.data?.error || error.response?.data?.message || "Unable to load sport clearance history.";
const dateOf = (value) => value ? new Date(value).toLocaleString() : "-";
const badge = (status) => status === "Approved" ? "bg-emerald-100 text-emerald-700" : displayClearanceStatus(status) === "Returned" ? "bg-rose-100 text-rose-700" : "bg-orange-100 text-orange-700";

export default function SportClearanceHistory() {
  const [history, setHistory] = useState([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All Status");
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await API.get("/sport/history");
      setHistory((response.data?.data || []).map((item) => ({ ...item, status: displayClearanceStatus(item.status), action: displayClearanceStatus(item.action) })));
    } catch (requestError) {
      setError(getError(requestError));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadHistory(); }, []);

  const filtered = useMemo(() => history.filter((item) => {
    const searchable = `${item.employeeName || ""} ${item.department || ""} ${item.remarks || ""} ${item.clearanceId || ""}`.toLowerCase();
    return (status === "All Status" || item.status === status) && searchable.includes(query.toLowerCase());
  }), [history, query, status]);

  const exportCsv = () => {
    const rows = [["Employee", "Department", "Action", "Remarks", "Date"], ...filtered.map((item) => [item.employeeName, item.department, item.action, item.remarks || "", dateOf(item.createdAt)])];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `sport-clearance-history-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const approved = history.filter((item) => item.status === "Approved").length;
  const returned = history.filter((item) => item.status === "Returned").length;

  return <div className="space-y-5">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3"><div><p className="text-xs text-blue-600">Sport Directorate / Audit Trail</p><h1 className="mt-1 text-xl font-bold text-slate-900">Sport Clearance History</h1><p className="mt-1 text-xs text-slate-500">Review real sport approval decisions, remarks, and audit dates.</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={loadHistory} className="inline-flex items-center gap-2 rounded border bg-white px-3 py-2 text-xs"><RefreshCw size={14} /> Refresh</button><button type="button" onClick={exportCsv} disabled={!filtered.length} className="inline-flex items-center gap-2 rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><Download size={14} /> Export CSV</button></div></header>
    {error && <div className="rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
    <div className="grid gap-4 sm:grid-cols-3"><Summary label="Total decisions" value={history.length} /><Summary label="Approved" value={approved} color="text-emerald-600" /><Summary label="Returned" value={returned} color="text-rose-600" /></div>
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm"><div className="flex flex-wrap gap-2 border-b p-4"><label className="relative min-w-[240px] flex-1"><Search size={15} className="absolute left-3 top-2.5 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employee, department, or remarks..." className="w-full rounded border py-2 pl-9 pr-3 text-xs" /></label><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded border px-3 py-2 text-xs"><option>All Status</option><option>Approved</option><option>Returned</option><option>Pending</option></select></div><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">Employee</th><th className="p-3">Department</th><th className="p-3">Action</th><th className="p-3">Remarks</th><th className="p-3">Decision Date</th><th className="p-3">Details</th></tr></thead><tbody className="divide-y">{loading ? <tr><td colSpan="6" className="p-10 text-center text-slate-500">Loading history...</td></tr> : filtered.map((item) => <tr key={item._id} className="hover:bg-slate-50"><td className="p-3 font-semibold">{item.employeeName || "N/A"}<span className="block text-[10px] font-normal text-slate-500">{item.clearanceId ? String(item.clearanceId).slice(-10).toUpperCase() : "No request ID"}</span></td><td className="p-3">{item.department || "Sport"}</td><td className="p-3"><span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${badge(item.status || item.action)}`}>{item.status || item.action}</span></td><td className="max-w-xs p-3 truncate">{item.remarks || "No remarks"}</td><td className="p-3 text-slate-500">{dateOf(item.createdAt)}</td><td className="p-3"><button type="button" onClick={() => setSelected(item)} className="inline-flex items-center gap-1 rounded bg-blue-600 px-3 py-1.5 text-[11px] font-semibold text-white"><Eye size={13} /> View</button></td></tr>)}{!loading && !filtered.length && <tr><td colSpan="6" className="p-10 text-center text-slate-500">No sport history records found.</td></tr>}</tbody></table></div></section>
    {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"><div className="w-full max-w-lg rounded-xl bg-white shadow-2xl"><div className="flex items-start justify-between border-b p-5"><div><p className="text-xs text-blue-600">Sport Approval Audit</p><h2 className="mt-1 text-lg font-bold">{selected.employeeName || "Employee"}</h2></div><button type="button" onClick={() => setSelected(null)} aria-label="Close history details" className="rounded p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button></div><dl className="space-y-3 p-5 text-sm"><Detail label="Request ID" value={selected.clearanceId} /><Detail label="Department" value={selected.department} /><Detail label="Approved by" value={selected.approvedBy} /><Detail label="Action" value={selected.action} /><Detail label="Status" value={selected.status} /><Detail label="Decision date" value={dateOf(selected.createdAt)} /><div><dt className="text-xs font-semibold text-slate-500">Remarks</dt><dd className="mt-1 rounded border bg-slate-50 p-3 text-sm">{selected.remarks || "No remarks recorded."}</dd></div></dl><div className="flex justify-end border-t p-5"><button type="button" onClick={() => setSelected(null)} className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Close</button></div></div></div>}
  </div>;
}

const Summary = ({ label, value, color = "text-slate-900" }) => <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><p className="text-xs text-slate-500">{label}</p><p className={`mt-1 text-2xl font-bold ${color}`}>{value}</p></section>;
const Detail = ({ label, value }) => <div className="flex justify-between gap-4 border-b pb-2"><dt className="text-slate-500">{label}</dt><dd className="max-w-[65%] break-all text-right font-semibold">{value || "-"}</dd></div>;
