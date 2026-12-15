import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen, CalendarDays, CheckCircle2, ChevronLeft, ChevronRight, Clock3,
  Eye, FileText, Plus, RefreshCw, RotateCcw, Search, Trash2, Users, X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import API from "../../utils/api.jsx";
import campusImage from "../../assets/image3.png";
import ResearchManagementNav from "./ResearchManagementNav.jsx";

const publicationTypes = ["Journal Article", "Conference Paper", "Book", "Book Chapter", "Thesis", "Other"];
const statuses = ["Pending Verification", "Verified", "Returned", "Rejected"];
const emptyForm = {
  publicationTitle: "",
  authors: "",
  department: "",
  journalName: "",
  publicationType: "Journal Article",
  doi: "",
  issn: "",
  publicationDate: new Date().toISOString().slice(0, 10),
  researchProject: "",
  verificationStatus: "Pending Verification",
  verificationNotes: "",
};
const inputClass = "mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";

const dateLabel = (value) => value ? new Date(value).toLocaleDateString() : "—";
const statusLabel = (status) => status === "Pending Verification" ? "Pending" : status;
const statusClass = (status) => ({
  Verified: "border-emerald-200 bg-emerald-50 text-emerald-800",
  "Pending Verification": "border-amber-200 bg-amber-50 text-amber-800",
  Returned: "border-rose-200 bg-rose-50 text-rose-800",
  Rejected: "border-rose-200 bg-rose-50 text-rose-800",
}[status] || "border-slate-200 bg-slate-50 text-slate-700");

const relativeTime = (value) => {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
};

function PublicationStatus({ value }) {
  return <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusClass(value)}`}>
    {value === "Verified" ? <CheckCircle2 size={12} /> : value === "Pending Verification" ? <Clock3 size={12} /> : <RotateCcw size={12} />}
    {statusLabel(value)}
  </span>;
}

export default function ResearchPublications() {
  const navigate = useNavigate();
  const [records, setRecords] = useState([]);
  const [stats, setStats] = useState({});
  const [filters, setFilters] = useState({ departments: [], publicationTypes: [] });
  const [recentActivity, setRecentActivity] = useState([]);
  const [searchDraft, setSearchDraft] = useState("");
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [page, setPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dialog, setDialog] = useState("");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ page: String(page), limit: "5" });
      if (search) params.set("search", search);
      if (typeFilter) params.set("publicationType", typeFilter);
      if (statusFilter) params.set("status", statusFilter);
      if (departmentFilter) params.set("department", departmentFilter);
      const response = await API.get(`/research/publications?${params.toString()}`);
      setRecords(response.data?.data || []);
      setStats(response.data?.stats || {});
      setFilters(response.data?.filters || { departments: [], publicationTypes: [] });
      setRecentActivity(response.data?.recentActivity || []);
      const nextPageCount = response.data?.pagination?.pageCount || 1;
      setPageCount(nextPageCount);
      if (page > nextPageCount) setPage(nextPageCount);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load research publications.");
    } finally {
      setLoading(false);
    }
  }, [departmentFilter, page, search, statusFilter, typeFilter]);

  useEffect(() => { load(); }, [load]);

  const pageNumbers = useMemo(() => {
    const first = Math.min(Math.max(1, page - 2), Math.max(1, pageCount - 4));
    return Array.from({ length: Math.min(pageCount, 5) }, (_, index) => first + index);
  }, [page, pageCount]);

  const statCards = [
    ["Total Publications", stats.total ?? 0, FileText, "bg-blue-100 text-blue-700"],
    ["Verified", stats.verified ?? 0, CheckCircle2, "bg-emerald-100 text-emerald-700"],
    ["Pending Review", stats.pending ?? 0, Clock3, "bg-purple-100 text-purple-700"],
    ["Returned", stats.returned ?? 0, RotateCcw, "bg-orange-100 text-orange-700"],
    ["Total Authors", stats.totalAuthors ?? 0, Users, "bg-teal-100 text-teal-700"],
    ["This Year", stats.thisYear ?? 0, CalendarDays, "bg-sky-100 text-sky-700"],
  ];
  const departmentOptions = [...new Set([...(filters.departments || []), editing?.department].filter(Boolean))]
    .sort((left, right) => left.localeCompare(right));

  const openCreate = () => {
    setEditing(null);
    setSelected(null);
    setForm({ ...emptyForm, publicationDate: new Date().toISOString().slice(0, 10) });
    setFile(null);
    setError("");
    setDialog("edit");
  };

  const openEdit = (record) => {
    setEditing(record);
    setSelected(record);
    setForm({
      ...emptyForm,
      ...record,
      authors: Array.isArray(record.authors) ? record.authors.join("\n") : "",
      publicationDate: record.publicationDate ? new Date(record.publicationDate).toISOString().slice(0, 10) : "",
    });
    setFile(null);
    setError("");
    setDialog("edit");
  };

  const save = async (event) => {
    event.preventDefault();
    if (file && file.size > 10 * 1024 * 1024) {
      setError("The attachment must be 10 MB or smaller.");
      return;
    }
    if (file && !/\.(pdf|jpe?g|png)$/i.test(file.name)) {
      setError("Choose a PDF, JPG, or PNG attachment.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => payload.append(key, String(value ?? "")));
      if (file) payload.append("document", file);
      if (editing) await API.put(`/research/publications/${editing._id}`, payload);
      else await API.post("/research/publications", payload);
      setDialog("");
      setNotice(editing ? "Publication updated successfully." : "Publication added successfully.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || "Unable to save publication.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (record) => {
    if (!window.confirm(`Delete "${record.publicationTitle}"? This action cannot be undone.`)) return;
    try {
      setError("");
      const response = await API.delete(`/research/publications/${record._id}`);
      setNotice(response.data?.message || "Publication deleted.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to delete publication.");
    }
  };

  const verify = async (record, verificationStatus) => {
    let verificationNotes = record.verificationNotes || "";
    if (verificationStatus === "Returned") {
      verificationNotes = window.prompt("Add a note explaining what needs revision:", verificationNotes);
      if (verificationNotes === null) return;
      if (!verificationNotes.trim()) {
        setError("A return note is required.");
        return;
      }
    }
    try {
      setError("");
      const response = await API.patch(`/research/publications/${record._id}/verification`, { verificationStatus, verificationNotes });
      setNotice(response.data?.message || "Publication verification updated.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update publication verification.");
    }
  };

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchDraft.trim());
  };

  const resetFilters = () => {
    setSearchDraft("");
    setSearch("");
    setTypeFilter("");
    setStatusFilter("");
    setDepartmentFilter("");
    setPage(1);
  };

  const activityDescription = (item) => {
    if (item.verificationStatus === "Verified") return "Publication verified:";
    if (item.verificationStatus === "Returned" || item.verificationStatus === "Rejected") return "Publication returned:";
    return new Date(item.createdAt).getTime() === new Date(item.updatedAt).getTime()
      ? "New publication added:"
      : "Publication updated:";
  };

  return (
    <div className="space-y-4">
      <section className="relative flex min-h-[130px] overflow-hidden rounded-xl bg-gradient-to-r from-[#073b78] via-[#0b4d91] to-[#0b4d91] text-white shadow-sm">
        <div className="relative z-10 flex items-center gap-4 px-5 py-5 sm:px-8">
          <BookOpen size={42} className="shrink-0" />
          <div><p className="text-xl font-black sm:text-2xl">Research Publications Management</p><p className="mt-1 text-xs text-blue-100 sm:text-sm">Manage and verify research publications of Bahir Dar University</p></div>
        </div>
        <img src={campusImage} alt="" className="absolute inset-y-0 right-0 h-full w-[42%] object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#073b78] via-[#073b78]/95 to-transparent" />
      </section>
      <ResearchManagementNav />

      {error && <div role="alert" className="rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
      {notice && <div role="status" className="rounded border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">{notice}</div>}

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-6">
        {statCards.map(([label, value, Icon, color]) => <article key={label} className="flex min-h-[76px] items-center gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${color}`}><Icon size={20} /></span>
          <div><p className="text-xl font-black leading-none text-slate-900">{loading ? "—" : value}</p><p className="mt-1 text-[11px] font-semibold text-slate-600">{label}</p></div>
        </article>)}
      </section>

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <form onSubmit={applySearch} className="flex flex-wrap items-center gap-2 border-b border-slate-200 p-3">
          <label className="relative min-w-56 flex-1">
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder="Search title, author, journal..." className="w-full rounded border border-slate-300 py-2 pl-9 pr-3 text-xs outline-none focus:border-blue-600" />
          </label>
          <select aria-label="Filter by publication type" value={typeFilter} onChange={(event) => { setTypeFilter(event.target.value); setPage(1); }} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Types</option>{(filters.publicationTypes?.length ? filters.publicationTypes : publicationTypes).map((type) => <option key={type}>{type}</option>)}</select>
          <select aria-label="Filter by verification status" value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Statuses</option>{statuses.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}</select>
          <select aria-label="Filter by department" value={departmentFilter} onChange={(event) => { setDepartmentFilter(event.target.value); setPage(1); }} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Departments</option>{(filters.departments || []).map((department) => <option key={department}>{department}</option>)}</select>
          <button type="submit" className="inline-flex items-center gap-1.5 rounded bg-blue-700 px-3 py-2 text-xs font-bold text-white"><Search size={14} />Search</button>
          <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1.5 rounded border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"><RefreshCw size={13} />Reset</button>
          <button type="button" onClick={openCreate} className="ml-auto inline-flex items-center gap-1.5 rounded bg-emerald-700 px-3 py-2 text-xs font-bold text-white"><Plus size={15} />Add Publication</button>
        </form>

        {loading ? <div className="p-10 text-center text-sm text-slate-500"><RefreshCw size={18} className="mx-auto mb-2 animate-spin" />Loading publications...</div> : records.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500"><FileText size={24} className="mx-auto mb-2 text-slate-300" />No publications found. Add the first publication to get started.</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1120px] text-left text-xs">
                <thead className="bg-slate-100 text-slate-700"><tr>{["#", "Title", "Authors", "Publication Type", "Journal / Publisher", "DOI / ISSN", "Publication Date", "Status", "Actions"].map((heading) => <th key={heading} className="whitespace-nowrap px-3 py-3 font-semibold">{heading}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-100">{records.map((record, index) => <tr key={record._id} className="hover:bg-slate-50">
                  <td className="px-3 py-3 text-slate-500">{(page - 1) * 5 + index + 1}</td>
                  <td className="max-w-[200px] px-3 py-3 font-semibold text-blue-800">{record.publicationTitle}</td>
                  <td className="max-w-[190px] px-3 py-3 text-slate-700">{(record.authors || []).join(", ")}</td>
                  <td className="px-3 py-3"><span className="rounded-full border border-blue-200 bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-800">{record.publicationType}</span></td>
                  <td className="max-w-[180px] px-3 py-3 text-slate-700">{record.journalName}</td>
                  <td className="px-3 py-3 text-slate-600">{record.doi || record.issn || "—"}</td>
                  <td className="whitespace-nowrap px-3 py-3 text-slate-700">{dateLabel(record.publicationDate)}</td>
                  <td className="px-3 py-3"><PublicationStatus value={record.verificationStatus} /></td>
                  <td className="px-3 py-3"><div className="flex items-center gap-1">
                    <button type="button" onClick={() => { setSelected(record); setDialog("details"); }} aria-label="View publication" title="View details" className="rounded bg-blue-600 p-1.5 text-white hover:bg-blue-700"><Eye size={14} /></button>
                    <button type="button" onClick={() => openEdit(record)} aria-label="Edit publication" title="Edit publication" className="rounded bg-blue-600 p-1.5 text-white hover:bg-blue-700"><FileText size={14} /></button>
                    {record.verificationStatus === "Pending Verification" && <button type="button" onClick={() => verify(record, "Verified")} aria-label="Verify publication" title="Verify" className="rounded bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"><CheckCircle2 size={14} /></button>}
                    {record.verificationStatus === "Pending Verification" && <button type="button" onClick={() => verify(record, "Returned")} aria-label="Return publication" title="Return for revision" className="rounded bg-amber-600 p-1.5 text-white hover:bg-amber-700"><RotateCcw size={14} /></button>}
                    <button type="button" onClick={() => remove(record)} aria-label="Delete publication" title="Delete publication" className="rounded bg-rose-600 p-1.5 text-white hover:bg-rose-700"><Trash2 size={14} /></button>
                  </div></td>
                </tr>)}</tbody>
              </table>
            </div>
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
              <p className="text-xs text-slate-600">Showing {(page - 1) * 5 + 1} to {Math.min(page * 5, stats.matching ?? records.length)} of {stats.matching ?? records.length} publications</p>
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Previous page" disabled={page === 1 || loading} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded border border-slate-300 p-2 text-slate-600 disabled:opacity-40"><ChevronLeft size={14} /></button>
                {pageNumbers.map((number) => <button type="button" key={number} aria-current={number === page ? "page" : undefined} onClick={() => setPage(number)} className={`h-8 min-w-8 rounded border px-2 text-xs ${number === page ? "border-blue-700 bg-blue-700 font-bold text-white" : "border-slate-300 text-slate-700 hover:bg-slate-100"}`}>{number}</button>)}
                <button type="button" aria-label="Next page" disabled={page >= pageCount || loading} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} className="rounded border border-slate-300 p-2 text-slate-600 disabled:opacity-40"><ChevronRight size={14} /></button>
              </div>
            </footer>
          </>
        )}
      </section>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-sm font-bold text-slate-900"><span className="text-blue-700">◈</span>Recent Publications Activity</h2><button type="button" onClick={() => { setStatusFilter(""); setSearch(""); setSearchDraft(""); setTypeFilter(""); setDepartmentFilter(""); setPage(1); }} className="text-xs font-bold text-blue-700">View All →</button></div>
          {recentActivity.length ? <div className="mt-3 divide-y divide-slate-100">{recentActivity.map((item, index) => <div key={item._id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
            <div className="flex min-w-0 items-center gap-2"><i className={`h-2.5 w-2.5 shrink-0 rounded-full ${["bg-emerald-500", "bg-blue-500", "bg-orange-400"][index % 3]}`} /><span className="truncate"><b>{activityDescription(item)}</b> {item.title}</span></div><span className="shrink-0 text-slate-400">{relativeTime(item.updatedAt)}</span>
          </div>)}</div> : <p className="py-6 text-center text-xs text-slate-500">No publication activity yet.</p>}
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900"><CheckCircle2 size={17} className="text-emerald-600" />Quick Actions</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <button type="button" onClick={openCreate} className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg bg-blue-600 p-2 text-center text-[11px] font-bold text-white hover:bg-blue-700"><Plus size={19} />Add New Publication</button>
            <button type="button" onClick={() => { setStatusFilter("Pending Verification"); setPage(1); }} className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg bg-emerald-600 p-2 text-center text-[11px] font-bold text-white hover:bg-emerald-700"><CheckCircle2 size={19} />Verify Publications</button>
            <button type="button" onClick={() => navigate("/research-community/reports")} className="flex min-h-20 flex-col items-center justify-center gap-1 rounded-lg bg-purple-600 p-2 text-center text-[11px] font-bold text-white hover:bg-purple-700"><BookOpen size={19} />View Reports</button>
          </div>
        </section>
      </div>

      {dialog === "edit" && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-5">
        <form onSubmit={save} className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-2xl">
          <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-5"><div><p className="text-xs font-semibold text-teal-700">Research Publications Management</p><h2 className="mt-1 text-lg font-bold">{editing ? "Edit Publication" : "Add Publication"}</h2></div><button type="button" onClick={() => setDialog("")} aria-label="Close form" className="rounded p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button></header>
          {error && <div role="alert" className="mx-5 mt-4 rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Publication Title *<input required maxLength={300} value={form.publicationTitle} onChange={(event) => setForm((current) => ({ ...current, publicationTitle: event.target.value }))} className={inputClass} /></label>
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Authors (one per line) *<textarea required rows={3} value={form.authors} onChange={(event) => setForm((current) => ({ ...current, authors: event.target.value }))} className={inputClass} /></label>
            <label className="text-xs font-semibold text-slate-700">Department *<select required value={form.department} onChange={(event) => setForm((current) => ({ ...current, department: event.target.value }))} className={inputClass}><option value="">Select department</option>{departmentOptions.map((department) => <option key={department}>{department}</option>)}</select></label>
            <label className="text-xs font-semibold text-slate-700">Journal / Publisher *<input required maxLength={200} value={form.journalName} onChange={(event) => setForm((current) => ({ ...current, journalName: event.target.value }))} className={inputClass} /></label>
            <label className="text-xs font-semibold text-slate-700">Publication Type *<select required value={form.publicationType} onChange={(event) => setForm((current) => ({ ...current, publicationType: event.target.value }))} className={inputClass}>{publicationTypes.map((type) => <option key={type}>{type}</option>)}</select></label>
            <label className="text-xs font-semibold text-slate-700">Publication Date *<input required type="date" value={form.publicationDate} onChange={(event) => setForm((current) => ({ ...current, publicationDate: event.target.value }))} className={inputClass} /></label>
            <label className="text-xs font-semibold text-slate-700">DOI<input maxLength={200} value={form.doi} onChange={(event) => setForm((current) => ({ ...current, doi: event.target.value }))} className={inputClass} /></label>
            <label className="text-xs font-semibold text-slate-700">ISSN<input maxLength={30} value={form.issn} onChange={(event) => setForm((current) => ({ ...current, issn: event.target.value }))} className={inputClass} /></label>
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Related Research Project<input maxLength={200} value={form.researchProject} onChange={(event) => setForm((current) => ({ ...current, researchProject: event.target.value }))} className={inputClass} /></label>
            <label className="text-xs font-semibold text-slate-700">Verification Status<select value={form.verificationStatus} onChange={(event) => setForm((current) => ({ ...current, verificationStatus: event.target.value }))} className={inputClass}>{statuses.map((status) => <option key={status} value={status}>{statusLabel(status)}</option>)}</select></label>
            <label className="text-xs font-semibold text-slate-700">Verification Notes<textarea rows={2} value={form.verificationNotes} onChange={(event) => setForm((current) => ({ ...current, verificationNotes: event.target.value }))} className={inputClass} /></label>
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Publication Document<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setFile(event.target.files?.[0] || null)} className="mt-1 block w-full rounded border border-slate-300 p-2 text-xs" /><span className="mt-1 block font-normal text-slate-500">PDF, JPG, or PNG, up to 10 MB.</span>{editing?.documentAttachment?.originalName && <span className="mt-1 block font-normal text-slate-500">Current: {editing.documentAttachment.originalName}</span>}</label>
          </div>
          <footer className="sticky bottom-0 flex justify-end gap-2 border-t bg-white p-5"><button type="button" onClick={() => setDialog("")} className="rounded border border-slate-300 px-4 py-2 text-xs font-semibold">Cancel</button><button type="submit" disabled={saving} className="rounded bg-blue-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{saving ? "Saving..." : editing ? "Save Changes" : "Add Publication"}</button></footer>
        </form>
      </div>}

      {dialog === "details" && selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-5"><section role="dialog" aria-modal="true" aria-labelledby="publication-detail-title" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b p-5"><div><p className="text-xs font-semibold text-teal-700">{selected.publicationId || "Publication details"}</p><h2 id="publication-detail-title" className="mt-1 text-lg font-bold">{selected.publicationTitle}</h2></div><button type="button" onClick={() => setDialog("")} aria-label="Close details" className="rounded p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button></header>
        <dl className="grid gap-4 p-5 sm:grid-cols-2">{[["Authors", (selected.authors || []).join(", ")], ["Department", selected.department], ["Publication Type", selected.publicationType], ["Journal / Publisher", selected.journalName], ["DOI", selected.doi], ["ISSN", selected.issn], ["Publication Date", dateLabel(selected.publicationDate)], ["Research Project", selected.researchProject], ["Verification Status", statusLabel(selected.verificationStatus)], ["Verification Notes", selected.verificationNotes]].map(([label, value]) => <div key={label}><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm text-slate-800">{value || "—"}</dd></div>)}
          {selected.documentAttachment?.path && <div className="sm:col-span-2"><dt className="text-xs font-semibold text-slate-500">Publication Document</dt><dd className="mt-1"><a href={selected.documentAttachment.path} target="_blank" rel="noreferrer" className="text-sm font-semibold text-blue-700 underline">{selected.documentAttachment.originalName || "Open document"}</a></dd></div>}
        </dl><footer className="flex justify-end border-t p-4"><button type="button" onClick={() => setDialog("")} className="rounded border px-4 py-2 text-xs">Close</button></footer>
      </section></div>}
    </div>
  );
}
