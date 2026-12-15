import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { ChevronLeft, ChevronRight, Download, Eye, FileSpreadsheet, FileText, Filter, RefreshCw, RotateCcw, Search, X } from "lucide-react";
import API from "../../utils/api.jsx";

const PAGE_SIZE = 10;
const STATUS_COLORS = { Approved: "#16a34a", Returned: "#ef4444", Rejected: "#ef4444", Pending: "#3b82f6", Completed: "#0ea5e9" };
const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-GB");
};
const formatDateTime = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
};
const statusClass = (status) => {
  const normalized = String(status || "").toLowerCase();
  if (normalized === "approved" || normalized === "completed") return "bg-emerald-50 text-emerald-700";
  if (normalized === "returned" || normalized === "rejected") return "bg-rose-50 text-rose-700";
  return "bg-blue-50 text-blue-700";
};

export default function ResearchClearanceHistory() {
  const [items, setItems] = useState([]);
  const [filters, setFilters] = useState({ search: "", status: "", fromDate: "", toDate: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await API.get("/research/history");
      const history = Array.isArray(response.data?.data) ? response.data.data : [];
      setItems(history.map((item) => {
        const status = item.status || item.action || "";
        return status.toLowerCase() === "rejected" ? { ...item, status: "Returned", action: "Returned" } : item;
      }));
      setPage(1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || "Unable to load research clearance history.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const filteredItems = useMemo(() => {
    const term = filters.search.trim().toLowerCase();
    const start = filters.fromDate ? new Date(`${filters.fromDate}T00:00:00`) : null;
    const end = filters.toDate ? new Date(`${filters.toDate}T23:59:59.999`) : null;
    return items.filter((item) => {
      const date = new Date(item.createdAt);
      const matchesTerm = !term || [
        item.employeeName,
        item.clearanceType,
        item.department,
        item.action,
        item.status,
        item.approvedBy,
        item.remarks,
        item.clearanceId,
      ].some((value) => String(value || "").toLowerCase().includes(term));
      const status = String(item.status || item.action || "").toLowerCase();
      const matchesStatus = !filters.status || status === filters.status.toLowerCase() || (filters.status === "Returned" && status === "rejected");
      const matchesStart = !start || (!Number.isNaN(date.getTime()) && date >= start);
      const matchesEnd = !end || (!Number.isNaN(date.getTime()) && date <= end);
      return matchesTerm && matchesStatus && matchesStart && matchesEnd;
    });
  }, [items, filters]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE));
  const visibleItems = filteredItems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const summary = useMemo(() => ({
    total: filteredItems.length,
    approved: filteredItems.filter((item) => (item.status || item.action) === "Approved").length,
    returned: filteredItems.filter((item) => ["Returned", "Rejected"].includes(item.status || item.action)).length,
    pending: filteredItems.filter((item) => (item.status || item.action) === "Pending").length,
  }), [filteredItems]);
  const chartData = [
    { name: "Approved", value: summary.approved },
    { name: "Returned", value: summary.returned },
    { name: "Pending", value: summary.pending },
  ].filter((item) => item.value > 0);
  const recentActivities = [...filteredItems].slice(0, 5);

  const updateFilter = (name, value) => {
    setFilters((current) => ({ ...current, [name]: value }));
    setPage(1);
  };

  const resetFilters = () => {
    setFilters({ search: "", status: "", fromDate: "", toDate: "" });
    setPage(1);
  };

  const exportCsv = () => {
    const headers = ["Clearance ID", "Employee", "Clearance", "Decision", "Remarks", "Approved By", "Date"];
    const rows = filteredItems.map((item) => [
      item.clearanceId || "",
      item.employeeName || "",
      item.clearanceType || "Research and Community Engagement",
      item.status || item.action || "",
      item.remarks || "",
      item.approvedBy || "",
      formatDateTime(item.createdAt),
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `research-clearance-history-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  return (
    <div className="min-h-full bg-[#f5f7fb] p-4 text-slate-800 sm:p-6">
      <div className="mx-auto max-w-[1500px] space-y-4">
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-blue-600">Directorate / Audit Trail</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Clearance History</h1>
          </div>
          <div className="flex flex-wrap gap-2 print:hidden">
            <button type="button" onClick={() => window.print()} disabled={!filteredItems.length} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50"><FileText size={14} className="text-rose-500" />Export PDF</button>
            <button type="button" onClick={exportCsv} disabled={!filteredItems.length} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50"><FileSpreadsheet size={14} className="text-emerald-600" />Export Excel</button>
            <button type="button" onClick={() => window.print()} disabled={!filteredItems.length} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50"><Download size={14} className="text-blue-600" />Print</button>
          </div>
        </header>

        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm print:hidden">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <label className="text-[11px] font-semibold text-slate-500">Search records
              <span className="relative mt-1 block">
                <Search size={14} className="absolute left-2.5 top-2.5 text-slate-400" />
                <input value={filters.search} onChange={(event) => updateFilter("search", event.target.value)} placeholder="Employee, decision, remarks..." className="w-full rounded-md border border-slate-200 py-2 pl-8 pr-2 text-xs outline-none focus:border-blue-500" />
              </span>
            </label>
            <label className="text-[11px] font-semibold text-slate-500">Decision
              <select value={filters.status} onChange={(event) => updateFilter("status", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500">
                <option value="">All Decisions</option>
                <option value="Approved">Approved</option>
                <option value="Returned">Returned</option>
                <option value="Pending">Pending</option>
              </select>
            </label>
            <label className="text-[11px] font-semibold text-slate-500">From Date
              <input type="date" value={filters.fromDate} onChange={(event) => updateFilter("fromDate", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500" />
            </label>
            <label className="text-[11px] font-semibold text-slate-500">To Date
              <input type="date" min={filters.fromDate || undefined} value={filters.toDate} onChange={(event) => updateFilter("toDate", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500" />
            </label>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={loadHistory} disabled={loading} className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"><Filter size={14} />Filter</button>
            <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold text-slate-500"><RotateCcw size={14} />Reset</button>
            <button type="button" onClick={loadHistory} disabled={loading} aria-label="Refresh history" className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""} />Refresh</button>
          </div>
        </section>

        {error && <div role="alert" className="flex items-center justify-between rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"><span>{error}</span><button type="button" onClick={loadHistory} className="font-semibold underline">Retry</button></div>}

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <h2 className="text-sm font-bold text-slate-800">Research Clearance History List</h2>
            <span className="text-[11px] text-slate-500">Showing {filteredItems.length ? (page - 1) * PAGE_SIZE + 1 : 0} to {Math.min(page * PAGE_SIZE, filteredItems.length)} of {filteredItems.length} entries</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left text-xs">
              <thead className="border-b bg-slate-50 text-[10px] font-bold text-slate-500">
                <tr>{["Clearance ID", "Employee", "Clearance", "Decision", "Remarks", "Approved By", "Date", "Action"].map((heading) => <th key={heading} className="whitespace-nowrap px-3 py-2.5">{heading}</th>)}</tr>
              </thead>
              <tbody>
                {loading ? <tr><td colSpan="8" className="py-12 text-center text-slate-400">Loading clearance history...</td></tr>
                  : visibleItems.length ? visibleItems.map((item) => (
                    <tr key={item._id} className="border-b border-slate-100 text-slate-600 hover:bg-slate-50">
                      <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-blue-700">{item.clearanceId ? String(item.clearanceId).slice(-10) : "—"}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-slate-800">{item.employeeName || "Unknown employee"}</td>
                      <td className="px-3 py-2.5">{item.clearanceType || "Research and Community Engagement"}</td>
                      <td className="px-3 py-2.5"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${statusClass(item.status || item.action)}`}>{item.status || item.action || "Unknown"}</span></td>
                      <td className="max-w-56 truncate px-3 py-2.5" title={item.remarks}>{item.remarks || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">{item.approvedBy || "—"}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">{formatDate(item.createdAt)}</td>
                      <td className="px-3 py-2.5"><button type="button" onClick={() => setSelected(item)} className="inline-flex items-center gap-1 rounded border border-blue-200 px-2 py-1 text-[10px] font-semibold text-blue-600"><Eye size={12} />View Details</button></td>
                    </tr>
                  )) : <tr><td colSpan="8" className="py-12 text-center text-slate-400">{error ? "History could not be loaded." : "No clearance history matches these filters."}</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-4 py-2 text-xs">
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} className="rounded border border-slate-200 p-1.5 disabled:opacity-40"><ChevronLeft size={14} /></button>
            <span className="rounded bg-blue-600 px-2.5 py-1.5 font-semibold text-white">{page} / {totalPages}</span>
            <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page === totalPages} className="rounded border border-slate-200 p-1.5 disabled:opacity-40"><ChevronRight size={14} /></button>
          </div>
        </section>

        <section className="grid gap-4 xl:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-bold text-slate-800">Research Decision Summary</h3>
            <div className="h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData.length ? chartData : [{ name: "No decisions", value: 1 }]} dataKey="value" innerRadius={48} outerRadius={68}>
                    {(chartData.length ? chartData : [{ name: "No decisions", value: 1 }]).map((item) => <Cell key={item.name} fill={STATUS_COLORS[item.name] || "#cbd5e1"} />)}
                  </Pie>
                  <Tooltip />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: "10px" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2 text-center text-[11px]">
              <p className="rounded bg-emerald-50 p-2 text-emerald-700">Approved <b>{summary.approved}</b></p>
              <p className="rounded bg-rose-50 p-2 text-rose-700">Returned <b>{summary.returned}</b></p>
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-bold text-slate-800">History Summary</h3>
            <div className="mt-4 space-y-4 text-xs">
              {[["Total Decisions", summary.total], ["Approved", summary.approved], ["Returned", summary.returned], ["Pending", summary.pending]].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between border-b border-slate-100 pb-3 last:border-0"><span className="text-slate-600">{label}</span><b className="text-slate-800">{value}</b></div>
              ))}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-xs font-bold text-slate-800">Recent Research Activities</h3>
            <div className="mt-3 space-y-3">
              {recentActivities.length ? recentActivities.map((item) => (
                <div key={item._id} className="flex gap-2 text-[10px]">
                  <span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${String(item.action).toLowerCase() === "approved" ? "bg-emerald-500" : "bg-rose-500"}`} />
                  <div className="flex min-w-0 flex-1 justify-between gap-2"><span className="truncate text-slate-600">{item.action} for {item.employeeName}</span><span className="whitespace-nowrap text-slate-400">{formatDate(item.createdAt)}</span></div>
                </div>
              )) : <p className="py-6 text-center text-xs text-slate-400">No recent decisions.</p>}
            </div>
          </div>
        </section>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={() => setSelected(null)}>
          <div role="dialog" aria-modal="true" aria-label="Clearance history details" className="w-full max-w-lg rounded-xl bg-white p-5 shadow-xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-center justify-between border-b pb-3">
              <div><p className="text-[10px] font-semibold uppercase text-blue-600">Clearance record</p><h2 className="mt-1 font-bold text-slate-800">{selected.clearanceId ? String(selected.clearanceId) : "Research clearance"}</h2></div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close details"><X size={18} className="text-slate-400" /></button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
              {[["Employee", selected.employeeName], ["Clearance", selected.clearanceType || "Research and Community Engagement"], ["Decision", selected.status || selected.action], ["Approved By", selected.approvedBy], ["Date", formatDateTime(selected.createdAt)]].map(([label, value]) => <div key={label}><p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p><p className="mt-1 font-semibold text-slate-700">{value || "—"}</p></div>)}
            </div>
            <p className="mt-4 rounded bg-slate-50 p-3 text-xs text-slate-600"><strong>Remarks:</strong> {selected.remarks || "No remarks recorded."}</p>
          </div>
        </div>
      )}
    </div>
  );
}
