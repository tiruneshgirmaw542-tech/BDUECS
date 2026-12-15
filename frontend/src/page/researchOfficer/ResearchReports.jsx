import React, { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Eye, Filter, Printer, RefreshCw, Search, Send, X } from "lucide-react";
import API from "../../utils/api.jsx";

const PAGE_SIZE = 10;
const initialFilters = { fromDate: "", toDate: "", department: "", category: "", status: "", search: "" };
const formatDate = (value) => value && !Number.isNaN(new Date(value).getTime())
  ? new Date(value).toLocaleDateString("en-GB")
  : "—";

export default function ResearchReports() {
  const [filters, setFilters] = useState(initialFilters);
  const [options, setOptions] = useState({ departments: [], categories: [], statuses: [] });
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({ total: 0, byCategory: [], byStatus: [] });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sendingToHr, setSendingToHr] = useState(false);
  const [sendMessage, setSendMessage] = useState("");
  const [selectedRow, setSelectedRow] = useState(null);

  const fetchReport = useCallback(async (nextFilters = initialFilters) => {
    try {
      setLoading(true);
      setError("");
      const params = Object.fromEntries(Object.entries(nextFilters).filter(([, value]) => value));
      const response = await API.get("/research/reports", { params });
      setRows(Array.isArray(response.data?.data) ? response.data.data : []);
      setSummary(response.data?.summary || { total: 0, byCategory: [], byStatus: [] });
      setOptions({
        departments: Array.isArray(response.data?.filters?.departments) ? response.data.filters.departments : [],
        categories: Array.isArray(response.data?.filters?.categories) ? response.data.filters.categories : [],
        statuses: Array.isArray(response.data?.filters?.statuses) ? response.data.filters.statuses : [],
      });
      setPage(1);
      setSelectedRow(null);
    } catch (requestError) {
      console.error("Research report fetch error:", requestError);
      setError(requestError.response?.data?.message || "Unable to load research report data.");
      setRows([]);
      setSummary({ total: 0, byCategory: [], byStatus: [] });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchReport(); }, [fetchReport]);

  const updateFilter = (name, value) => setFilters((current) => ({ ...current, [name]: value }));
  const generateReport = (event) => {
    event.preventDefault();
    fetchReport(filters);
  };
  const resetFilters = () => {
    setFilters(initialFilters);
    setSendMessage("");
    setError("");
    fetchReport(initialFilters);
  };

  const sendToHr = async () => {
    if (!rows.length) {
      setError("There are no report records to send to HR.");
      return;
    }

    try {
      setSendingToHr(true);
      setError("");
      setSendMessage("");
      const response = await API.post("/report/send-to-hr", {
        reportType: "Research Report",
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        reportData: {
          filters,
          records: rows,
          summary,
        },
      });
      setSendMessage(response.data?.message || "Research report sent to HR successfully.");
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || "Unable to send report to HR.");
    } finally {
      setSendingToHr(false);
    }
  };

  const exportCsv = () => {
    if (!rows.length) return;
    const headers = ["Reference", "Category", "Title", "Department", "Status", "Date", "Details"];
    const data = rows.map((item) => [
      item.reference,
      item.category,
      item.title,
      (item.departments || []).join(", "),
      item.status,
      formatDate(item.date),
      item.details,
    ]);
    const csv = [headers, ...data]
      .map((row) => row.map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`).join(","))
      .join("\r\n");
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.href = url;
    link.download = `research-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageStart = (page - 1) * PAGE_SIZE;
  const pageEnd = page * PAGE_SIZE;
  const departmentCount = new Set(rows.flatMap((item) => item.departments || [])).size;
  const categoryItems = (summary.byCategory || []).map((item) => ({ name: item.name || item._id || "Uncategorized", value: item.count || item.value || 0 }));
  const statusItems = (summary.byStatus || []).map((item) => ({ name: item.name || item._id || "Unknown", value: item.count || item.value || 0 }));
  const statusColors = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#06b6d4"];
  let statusStop = 0;
  const statusTotal = statusItems.reduce((sum, item) => sum + item.value, 0);
  const statusGradient = statusTotal
    ? `conic-gradient(${statusItems.map((item, index) => {
        const start = statusStop;
        statusStop += statusTotal ? (item.value / statusTotal) * 100 : 0;
        return `${statusColors[index % statusColors.length]} ${start}% ${statusStop}%`;
      }).join(", ")})`
    : "#e2e8f0";
  const categoryMax = Math.max(1, ...categoryItems.map((item) => item.value));
  const departmentMap = new Map();
  rows.forEach((item) => (item.departments || []).forEach((department) => {
    const name = department || "Not Assigned";
    departmentMap.set(name, (departmentMap.get(name) || 0) + 1);
  }));
  const departmentItems = [...departmentMap.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8);
  const departmentMax = Math.max(1, ...departmentItems.map((item) => item.value));
  let categoryStop = 0;
  const categoryTotal = categoryItems.reduce((sum, item) => sum + item.value, 0);
  const categoryGradient = categoryTotal
    ? `conic-gradient(${categoryItems.map((item, index) => {
        const start = categoryStop;
        categoryStop += (item.value / categoryTotal) * 100;
        return `${statusColors[index % statusColors.length]} ${start}% ${categoryStop}%`;
      }).join(", ")})`
    : "#e2e8f0";

  return (
    <div className="min-h-full bg-slate-100 p-4 text-slate-800 sm:p-5">
      <div className="mx-auto max-w-[1500px] space-y-5">
        <header className="print:hidden">
          <h1 className="text-2xl font-bold text-slate-900">Reports</h1>
        </header>

        <form onSubmit={generateReport} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
          <h2 className="mb-4 text-lg font-bold text-slate-900">Report Filters</h2>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
            <label className="text-[11px] font-semibold text-slate-500">From Date
              <input type="date" value={filters.fromDate} onChange={(event) => updateFilter("fromDate", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500" />
            </label>
            <label className="text-[11px] font-semibold text-slate-500">To Date
              <input type="date" value={filters.toDate} onChange={(event) => updateFilter("toDate", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500" />
            </label>
            <label className="text-[11px] font-semibold text-slate-500">Department
              <select value={filters.department} onChange={(event) => updateFilter("department", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500">
                <option value="">All Departments</option>
                {options.departments.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label className="text-[11px] font-semibold text-slate-500">Report Category
              <select value={filters.category} onChange={(event) => updateFilter("category", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500">
                <option value="">All Categories</option>
                {options.categories.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label className="text-[11px] font-semibold text-slate-500">Status
              <select value={filters.status} onChange={(event) => updateFilter("status", event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-blue-500">
                <option value="">All Statuses</option>
                {options.statuses.map((name) => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
            <label className="text-[11px] font-semibold text-slate-500">Search records
              <span className="relative mt-1 block">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-4 w-4 text-slate-400" />
                <input value={filters.search} onChange={(event) => updateFilter("search", event.target.value)} placeholder="Title, ID, details..." className="block w-full rounded-md border border-slate-200 py-2 pl-8 pr-2 text-xs outline-none focus:border-blue-500" />
              </span>
            </label>
          </div>
          <div className="mt-3 flex flex-wrap justify-end gap-2">
            <button type="submit" disabled={loading} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60">
              <Filter className="h-3.5 w-3.5" /> {loading ? "Generating..." : "Generate Report"}
            </button>
            <button type="button" onClick={sendToHr} disabled={sendingToHr || loading || !rows.length} className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
              <Send className="h-3.5 w-3.5" /> {sendingToHr ? "Sending..." : "Send to HR"}
            </button>
            <button type="button" onClick={resetFilters} disabled={loading} className="inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold text-slate-500 disabled:opacity-60">
              <RefreshCw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
          {sendMessage && <p role="status" className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">{sendMessage}</p>}
        </form>

        {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            ["Matching Records", summary.total || 0],
            ["Categories Included", (summary.byCategory || []).length],
            ["Departments Represented", departmentCount],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-[11px] font-semibold text-slate-500">{label}</p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{value}</p>
            </div>
          ))}
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
            <div>
              <h2 className="text-sm font-bold text-slate-700">Research Directorate Report</h2>
              <p className="mt-0.5 text-[11px] text-slate-500">{summary.total || 0} matching records</p>
            </div>
            <div className="flex items-center gap-2 print:hidden">
              <button type="button" onClick={() => window.print()} disabled={!rows.length} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 disabled:opacity-50"><Printer className="h-3.5 w-3.5" /> Print</button>
              <button type="button" onClick={exportCsv} disabled={!rows.length} className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><Download className="h-3.5 w-3.5" /> Export CSV</button>
              <button type="button" onClick={() => fetchReport(filters)} title="Refresh report" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></button>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-[11px]">
              <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-bold text-slate-500">
                <tr>{["#", "Reference", "Category", "Title", "Department", "Status", "Report Date", "Action"].map((heading) => <th key={heading} className="whitespace-nowrap px-3 py-2.5">{heading}</th>)}</tr>
              </thead>
              <tbody>
                {loading ? <tr><td colSpan="8" className="py-12 text-center text-slate-400">Loading research report...</td></tr>
                  : rows.length ? rows.map((item, index) => (
                    <tr key={`${item.category}-${item._id}`} className={`border-b border-slate-100 text-slate-600 last:border-0 hover:bg-slate-50 ${index < pageStart || index >= pageEnd ? "hidden print:table-row" : ""}`}>
                      <td className="px-3 py-2.5">{index + 1}</td>
                      <td className="whitespace-nowrap px-3 py-2.5 font-semibold text-slate-700">{item.reference || item._id}</td>
                      <td className="whitespace-nowrap px-3 py-2.5">{item.category}</td>
                      <td className="max-w-[260px] truncate px-3 py-2.5 font-semibold text-slate-700" title={item.title}>{item.title || "—"}</td>
                      <td className="max-w-[180px] truncate px-3 py-2.5" title={(item.departments || []).join(", ")}>{(item.departments || []).join(", ") || "—"}</td>
                      <td className="px-3 py-2.5"><span className="rounded bg-slate-100 px-2 py-1 text-[10px] font-semibold text-slate-700">{item.status || "Unknown"}</span></td>
                      <td className="whitespace-nowrap px-3 py-2.5">{formatDate(item.date)}</td>
                      <td className="px-3 py-2.5">
                        <button type="button" onClick={() => setSelectedRow(item)} className="inline-flex items-center gap-1 rounded border border-blue-200 px-2 py-1 text-[10px] font-semibold text-blue-600">
                          <Eye className="h-3 w-3" /> View
                        </button>
                      </td>
                    </tr>
                  )) : <tr><td colSpan="8" className="py-12 text-center text-slate-400">No research records match these filters.</td></tr>}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 px-4 py-3 text-[11px] text-slate-500">
            <span>Showing {rows.length ? (page - 1) * PAGE_SIZE + 1 : 0} to {Math.min(page * PAGE_SIZE, rows.length)} of {rows.length} entries</span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} className="rounded border border-slate-200 p-1.5 disabled:opacity-40"><ChevronLeft className="h-3.5 w-3.5" /></button>
              <span className="rounded bg-blue-600 px-2.5 py-1.5 font-semibold text-white">{page} / {totalPages}</span>
              <button type="button" onClick={() => setPage((current) => Math.min(totalPages, current + 1))} disabled={page === totalPages} className="rounded border border-slate-200 p-1.5 disabled:opacity-40"><ChevronRight className="h-3.5 w-3.5" /></button>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
          <h2 className="mb-5 text-xl font-bold text-slate-900">Research Report Charts</h2>
          <div className="grid grid-cols-1 gap-8 xl:grid-cols-2">
            <div>
              <h3 className="text-xs font-bold text-slate-700">Records by status</h3>
              <div className="mt-4 flex items-center justify-center gap-8">
                <div className="relative h-36 w-36 shrink-0 rounded-full" style={{ background: statusGradient }}>
                  <div className="absolute inset-[30px] flex flex-col items-center justify-center rounded-full bg-white">
                    <b className="text-xl text-slate-900">{statusTotal}</b>
                    <span className="text-[10px] text-slate-500">Total</span>
                  </div>
                </div>
                <div className="min-w-36 space-y-2 text-xs">
                  {statusItems.length ? statusItems.map((item, index) => (
                    <div key={item.name} className="flex items-center justify-between gap-5">
                      <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: statusColors[index % statusColors.length] }} />{item.name}</span>
                      <b>{item.value}</b>
                    </div>
                  )) : <p className="text-slate-500">No status data</p>}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-700">Records by category</h3>
              <div className="mt-4 flex items-center justify-center gap-8">
                <div className="relative h-36 w-36 shrink-0 rounded-full" style={{ background: categoryGradient }}>
                  <div className="absolute inset-[30px] flex flex-col items-center justify-center rounded-full bg-white">
                    <b className="text-xl text-slate-900">{categoryTotal}</b>
                    <span className="text-[10px] text-slate-500">Total</span>
                  </div>
                </div>
                <div className="max-h-40 min-w-36 space-y-2 overflow-y-auto pr-2 text-xs">
                  {categoryItems.length ? categoryItems.map((item, index) => (
                    <div key={item.name} className="flex items-center justify-between gap-5">
                      <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: statusColors[index % statusColors.length] }} /><span className="max-w-32 truncate" title={item.name}>{item.name}</span></span>
                      <b>{item.value}</b>
                    </div>
                  )) : <p className="text-slate-500">No category data</p>}
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-700">Records by category</h3>
              <div className="mt-5 flex h-40 items-end gap-2 border-b border-l border-slate-200 px-3">
                {categoryItems.map((item, index) => (
                  <div key={item.name} className="flex h-full flex-1 items-end justify-center">
                    <div className="group relative w-full max-w-10 rounded-t" style={{ height: `${(item.value / categoryMax) * 100}%`, background: statusColors[index % statusColors.length] }}>
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-600">{item.value}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-2 grid gap-1 text-center text-[9px] text-slate-500" style={{ gridTemplateColumns: `repeat(${Math.max(categoryItems.length, 1)}, minmax(0, 1fr))` }}>
                {categoryItems.map((item) => <span key={item.name} className="truncate" title={item.name}>{item.name}</span>)}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold text-slate-700">Records by department</h3>
              <div className="mt-5 flex h-40 items-end gap-2 border-b border-l border-slate-200 px-3">
                {departmentItems.map((item, index) => (
                  <div key={item.name} className="flex h-full flex-1 items-end justify-center">
                    <div className="group relative w-full max-w-10 rounded-t" style={{ height: `${(item.value / departmentMax) * 100}%`, background: statusColors[(index + 1) % statusColors.length] }}>
                      <span className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-bold text-slate-600">{item.value}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-2 grid gap-1 text-center text-[9px] text-slate-500" style={{ gridTemplateColumns: `repeat(${Math.max(departmentItems.length, 1)}, minmax(0, 1fr))` }}>
                {departmentItems.map((item) => <span key={item.name} className="truncate" title={item.name}>{item.name}</span>)}
              </div>
            </div>
          </div>
        </section>
      </div>

      {selectedRow && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={() => setSelectedRow(null)}>
        <div role="dialog" aria-modal="true" aria-label="Research report record" className="w-full max-w-lg rounded-xl bg-white p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div><p className="text-[10px] font-semibold uppercase tracking-wider text-blue-600">{selectedRow.category}</p><h2 className="mt-1 text-lg font-bold text-slate-800">{selectedRow.title || "Report record"}</h2></div>
            <button type="button" onClick={() => setSelectedRow(null)} aria-label="Close record details" className="rounded-md p-1 text-slate-400"><X className="h-5 w-5" /></button>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 text-xs">
            {[["Reference", selectedRow.reference], ["Status", selectedRow.status], ["Department", (selectedRow.departments || []).join(", ")], ["Report date", formatDate(selectedRow.date)]].map(([label, value]) => (
              <div key={label}><p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p><p className="mt-1 font-semibold text-slate-700">{value || "—"}</p></div>
            ))}
          </div>
          <div className="mt-4 rounded-lg bg-slate-50 p-3 text-xs text-slate-600"><span className="font-semibold text-slate-700">Details: </span>{selectedRow.details || "No additional details recorded."}</div>
        </div>
      </div>}
    </div>
  );
}
