import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Eye, RefreshCcw, Search, ShieldCheck, UserRound, X } from "lucide-react";
import api from "../../utils/api";

const statusStyles = {
  Cleared: "bg-emerald-100 text-emerald-700 border border-emerald-200",
  Returned: "bg-rose-100 text-rose-700 border border-rose-200",
  Pending: "bg-amber-100 text-amber-700 border border-amber-200",
  "In Progress": "bg-sky-100 text-sky-700 border border-sky-200",
  Rejected: "bg-rose-100 text-rose-700 border border-rose-200",
};

const normalizeStatus = (status) => {
  const raw = String(status || "").trim();
  const value = raw.toLowerCase();

  if (["approved", "cleared", "completed"].includes(value)) {
    return { label: "Cleared", className: statusStyles.Cleared };
  }

  if (["returned"].includes(value)) {
    return { label: "Returned", className: statusStyles.Returned };
  }

  if (["pending", "in progress", "processing"].includes(value)) {
    return { label: "In Progress", className: statusStyles["In Progress"] };
  }

  if (["rejected", "denied"].includes(value)) {
    return { label: "Returned", className: statusStyles.Returned };
  }

  return { label: "Pending", className: statusStyles.Pending };
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const textValue = (value, fallback = "N/A") => {
  if (typeof value === "string" || typeof value === "number") return String(value);
  if (value && typeof value === "object") {
    return value.name || value.dep_name || value.employeeId || value.userId?.name || fallback;
  }
  return fallback;
};

const getEmployeeName = (record) => textValue(record?.employee?.name || record?.employeeName, "Unknown employee");
const getEmployeeId = (record) => textValue(record?.employeeCustomId || record?.employee?.employeeId, "N/A");

const ApprovalHistory = () => {
  const [history, setHistory] = useState([]);
  const [filters, setFilters] = useState({
    employeeId: "",
    employeeName: "",
    clearanceId: "",
    department: "All",
    campus: "All",
    status: "All",
  });
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");

      const [requestsRes, historyRes] = await Promise.all([
        api.get("/property/requests", { params: { status: "All", limit: 200 } }),
        api.get("/property/history"),
      ]);

      const requestList = Array.isArray(requestsRes.data?.data) ? requestsRes.data.data : [];
      const auditList = Array.isArray(historyRes.data?.history) ? historyRes.data.history : [];

      const combined = [...requestList];
      const seen = new Set();

      combined.forEach((item) => {
        if (item?._id) seen.add(String(item._id));
      });

      auditList.forEach((item) => {
        const key = item?._id || item?.clearanceId || `${item?.employeeName}-${item?.date}`;
        if (!seen.has(String(key))) {
          combined.push({
            _id: item._id || item.clearanceId || String(key),
            employeeCustomId: item.employeeId || item.employeeName || "N/A",
            employee: { name: item.employeeName || "Unknown employee", employeeId: item.employeeId || item.employeeName || "N/A" },
            department: item.department || "N/A",
            campus: item.campus || "",
            requestDate: item.date || item.createdAt,
            verifiedDate: item.date || item.createdAt,
            status: item.status || "Pending",
            approvedBy: item.approvedBy || "Property Officer",
            comment: item.comment || item.remarks || "No remarks recorded.",
            outstandingItems: 0,
            unreturnedAssets: 0,
            damagedItems: 0,
          });
          seen.add(String(key));
        }
      });

      setHistory(combined);
      if (combined.length) setSelected(combined[0]);
    } catch (requestError) {
      console.error("Property history fetch error:", requestError);
      setError(requestError?.response?.data?.message || "Unable to load clearance history.");
      setHistory([]);
      setSelected(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const departmentOptions = useMemo(() => [
    "All",
    ...new Set(history.map((record) => textValue(record.department, "")).filter(Boolean)),
  ], [history]);

  const campusOptions = useMemo(() => [
    "All",
    ...new Set(history
      .map((record) => textValue(record.campus, "").trim())
      .filter((campus) => campus && campus.toLowerCase() !== "n/a")),
  ], [history]);

  const filteredHistory = useMemo(() => {
    return history.filter((record) => {
      const employeeName = getEmployeeName(record);
      const employeeId = getEmployeeId(record);
      const clearanceId = String(record?._id || "").slice(-12);
      const department = textValue(record?.department, "");
      const campus = textValue(record?.campus, "");
      const status = normalizeStatus(record?.status).label;

      const matchesEmployeeId = !filters.employeeId || employeeId.toLowerCase().includes(filters.employeeId.toLowerCase());
      const matchesEmployeeName = !filters.employeeName || employeeName.toLowerCase().includes(filters.employeeName.toLowerCase());
      const matchesClearanceId = !filters.clearanceId || clearanceId.toLowerCase().includes(filters.clearanceId.toLowerCase());
      const matchesDepartment = filters.department === "All" || department === filters.department;
      const matchesCampus = filters.campus === "All" || campus === filters.campus;
      const matchesStatus = filters.status === "All" || status === filters.status;

      return matchesEmployeeId && matchesEmployeeName && matchesClearanceId && matchesDepartment && matchesCampus && matchesStatus;
    });
  }, [history, filters]);

  const resetFilters = () => {
    setFilters({ employeeId: "", employeeName: "", clearanceId: "", department: "All", campus: "All", status: "All" });
  };

  return (
    <div className="min-h-screen bg-slate-100 p-5 text-slate-900">
      <div className="mx-auto max-w-[1500px] space-y-5">
        <header className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900">Property Clearance History</h1>
          
          </div>
        </header>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
            <label className="space-y-1 text-xs font-medium text-slate-600">
              Employee ID
              <input
                type="text"
                value={filters.employeeId}
                onChange={(e) => setFilters((prev) => ({ ...prev, employeeId: e.target.value }))}
                placeholder="Enter Employee ID"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white"
              />
            </label>

            <label className="space-y-1 text-xs font-medium text-slate-600">
              Employee Name
              <input
                type="text"
                value={filters.employeeName}
                onChange={(e) => setFilters((prev) => ({ ...prev, employeeName: e.target.value }))}
                placeholder="Enter Employee Name"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white"
              />
            </label>

            <label className="space-y-1 text-xs font-medium text-slate-600">
              Clearance ID
              <input
                type="text"
                value={filters.clearanceId}
                onChange={(e) => setFilters((prev) => ({ ...prev, clearanceId: e.target.value }))}
                placeholder="Enter Clearance ID"
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white"
              />
            </label>

            <label className="space-y-1 text-xs font-medium text-slate-600">
              Department
              <select
                value={filters.department}
                onChange={(e) => setFilters((prev) => ({ ...prev, department: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white"
              >
                <option value="All">All Departments</option>
                {departmentOptions.filter((option) => option !== "All").map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-slate-600">
              Campus
              <select
                value={filters.campus}
                onChange={(e) => setFilters((prev) => ({ ...prev, campus: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white"
              >
                <option value="All">All Campuses</option>
                {campusOptions.filter((option) => option !== "All").map((option) => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>

            <label className="space-y-1 text-xs font-medium text-slate-600">
              Status
              <select
                value={filters.status}
                onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 outline-none transition focus:border-sky-500 focus:bg-white"
              >
                <option value="All">All Statuses</option>
                <option value="Cleared">Cleared</option>
                <option value="Returned">Returned</option>
                <option value="In Progress">In Progress</option>
              </select>
            </label>

            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => fetchHistory()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-sky-700"
              >
                <Search size={16} />
                Search
              </button>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={fetchHistory}
                title="Refresh history"
                className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-slate-600 transition hover:bg-slate-100"
              >
                <RefreshCcw size={16} />
              </button>
            </div>
          </div>
        </section>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-[1200px] w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">Clearance ID</th>
                  <th className="px-4 py-3 font-semibold">Employee ID</th>
                  <th className="px-4 py-3 font-semibold">Employee Name</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Request Date</th>
                  <th className="px-4 py-3 font-semibold">Verification Date</th>
                  <th className="px-4 py-3 font-semibold">Property Status</th>
                  <th className="px-4 py-3 font-semibold">Verified By</th>
                  <th className="px-4 py-3 font-semibold">Remark</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="10" className="px-4 py-10 text-center text-slate-500">
                      Loading property clearance history...
                    </td>
                  </tr>
                ) : filteredHistory.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="px-4 py-10 text-center text-slate-500">
                      No property records found.
                    </td>
                  </tr>
                ) : (
                  filteredHistory.map((record, index) => {
                    const statusInfo = normalizeStatus(record.status);
                                  const employeeName = getEmployeeName(record);
                                  const employeeId = getEmployeeId(record);
                    const clearanceId = String(record?._id || "").slice(-12) || `CLR-${index + 1}`;

                    return (
                      <tr key={record._id || `${employeeId}-${index}`} className="border-t border-slate-200 hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs text-slate-700">{clearanceId}</td>
                        <td className="px-4 py-3 text-slate-700">{employeeId}</td>
                        <td className="px-4 py-3 font-medium text-slate-800">{employeeName}</td>
                        <td className="px-4 py-3 text-slate-700">{textValue(record.department)}</td>
                        <td className="px-4 py-3 text-slate-600">{formatDate(record.requestDate)}</td>
                        <td className="px-4 py-3 text-slate-600">{formatDate(record.verifiedDate || record.requestDate)}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusInfo.className}`}>
                            {statusInfo.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{textValue(record.approvedBy, "Property Officer")}</td>
                        <td className="px-4 py-3 max-w-[220px] truncate text-slate-600" title={textValue(record.comment || record.remarks, "No remarks recorded.")}>
                          {textValue(record.comment || record.remarks, "—")}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setSelected(record)}
                            className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${selected?._id === record._id ? "border-sky-500 bg-sky-50 text-sky-700 ring-2 ring-sky-200" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100"}`}
                          >
                            <Eye size={14} />
                            View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {selected && (
          <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm sm:p-8" onClick={() => setSelected(null)}>
          <section onClick={(event) => event.stopPropagation()} className="mx-auto max-h-[calc(100vh-2rem)] w-full max-w-6xl overflow-y-auto rounded-2xl border border-white/70 bg-white p-5 shadow-2xl shadow-slate-950/30 sm:max-h-[calc(100vh-4rem)] sm:p-7">
            <div className="mb-6 flex items-start justify-between gap-4 border-b border-slate-200 pb-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-sky-600">Property verification result</p>
                <h2 className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">Clearance details</h2>
                <p className="mt-1 font-mono text-xs text-slate-500">ID: {String(selected._id || "").slice(-12)}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-bold ${normalizeStatus(selected.status).className}`}>
                  {normalizeStatus(selected.status).label}
                </span>
                <button type="button" onClick={() => setSelected(null)} aria-label="Close details" className="rounded-lg border border-slate-200 p-2 text-slate-500 transition hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900">
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/80 p-5">
                <div className="flex items-center gap-2 text-base font-bold text-slate-800">
                  <span className="rounded-lg bg-sky-100 p-2"><UserRound size={17} className="text-sky-600" /></span>
                  Employee Information
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Employee ID</p>
                    <p className="mt-1 font-medium text-slate-800">{getEmployeeId(selected)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Employee Name</p>
                    <p className="mt-1 font-medium text-slate-800">{getEmployeeName(selected)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Department</p>
                    <p className="mt-1 font-medium text-slate-800">{textValue(selected.department)}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Request Date</p>
                    <p className="mt-1 font-medium text-slate-800">{formatDate(selected.requestDate)}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/80 p-5">
                <div className="flex items-center gap-2 text-base font-bold text-slate-800">
                  <span className="rounded-lg bg-emerald-100 p-2"><ShieldCheck size={17} className="text-emerald-600" /></span>
                  Verification Summary
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Verified By</p>
                    <p className="mt-1 font-medium text-slate-800">{textValue(selected.approvedBy, "Property Officer")}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Verification Date</p>
                    <p className="mt-1 font-medium text-slate-800">{formatDate(selected.verifiedDate || selected.requestDate)}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Remark</p>
                  <p className="mt-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700">
                    {textValue(selected.comment || selected.remarks, "No remarks recorded.")}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-200 pt-5">
              <button type="button" onClick={() => setSelected(null)} className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700">
                <ArrowLeft size={16} />
                Back to History
              </button>
            </div>

          </section>
          </div>
        )}
      </div>
    </div>
  );
};

export default ApprovalHistory;