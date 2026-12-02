import React, { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Eye,
  History,
  RotateCcw,
  Search,
  X,
} from "lucide-react";
import API from "../../utils/api.jsx";
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const PAGE_SIZE = 8;
const getStatus = (request) =>
  displayClearanceStatus(request?.overallStatus || request?.status || "Pending");
const getDecision = (request) =>
  displayClearanceStatus(request?.approvals?.deptHead?.status ||
  (getStatus(request) === "Returned" ? "Returned" : "Pending"));
const getEmployeeName = (request) =>
  request?.employeeName ||
  request?.employeeId?.userId?.name ||
  "Unknown employee";
const getEmployeeCode = (request) =>
  request?.employeeCode || request?.employeeId?.employeeId || "N/A";
const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "-";
const dateValue = (request) => request?.requestDate || request?.createdAt;
const approvalDate = (request) =>
  request?.approvals?.deptHead?.approvedAt ||
  (getDecision(request) !== "Pending" ? request?.updatedAt : null);
const statusLabel = (status) =>
  displayClearanceStatus(status === "Pending Dept Head Approval" ? "In Progress" : status);
const badgeStyle = (status) =>
  ({
    Approved: "bg-emerald-50 text-emerald-700",
    Completed: "bg-emerald-50 text-emerald-700",
    Rejected: "bg-rose-50 text-rose-700",
    Returned: "bg-rose-50 text-rose-700",
    "In Progress": "bg-blue-50 text-blue-700",
    Pending: "bg-amber-50 text-amber-700",
  })[status] || "bg-slate-100 text-slate-600";
const StatusBadge = ({ status }) => (
  <span
    className={`inline-flex rounded px-2 py-1 text-[10px] font-semibold ${badgeStyle(status)}`}
  >
    {status}
  </span>
);
const Select = ({ value, onChange, children }) => (
  <select
    value={value}
    onChange={(event) => onChange(event.target.value)}
    className="h-9 min-w-[145px] appearance-none rounded border border-slate-200 bg-white px-3 text-xs text-slate-600 outline-none focus:border-blue-500"
  >
    {children}
  </select>
);

const DeptApprovalHistory = () => {
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [search, setSearch] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [decisionFilter, setDecisionFilter] = useState("All Decisions");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError("");
      const response = await API.get("/dept-head/requests");
      const records = response.data?.requests || response.data?.data || [];
      setRequests(
        Array.from(
          new Map(
            records.filter(Boolean).map((request) => [request._id, request]),
          ).values(),
        ),
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message ||
          "Unable to load clearance history.",
      );
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    fetchHistory();
  }, []);
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const from = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
    const to = toDate ? new Date(`${toDate}T23:59:59`) : null;
    return requests.filter((request) => {
      const status = statusLabel(getStatus(request));
      const decision = getDecision(request);
      const requestDate = dateValue(request)
        ? new Date(dateValue(request))
        : null;
      const haystack =
        `${getEmployeeName(request)} ${getEmployeeCode(request)} ${request.clearanceId || request._id || ""}`.toLowerCase();
      return (
        (!term || haystack.includes(term)) &&
        (statusFilter === "All Status" || status === statusFilter) &&
        (decisionFilter === "All Decisions" || decision === decisionFilter) &&
        (!from || (requestDate && requestDate >= from)) &&
        (!to || (requestDate && requestDate <= to))
      );
    });
  }, [requests, search, fromDate, toDate, statusFilter, decisionFilter]);
  useEffect(
    () => setPage(1),
    [search, fromDate, toDate, statusFilter, decisionFilter],
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const previousRecords = (request) =>
    requests.filter(
      (item) =>
        String(
          item.employeeRecordId || item.employeeId?._id || item.employeeId,
        ) ===
          String(
            request.employeeRecordId ||
              request.employeeId?._id ||
              request.employeeId,
          ) && item._id !== request._id,
    ).length;
  const resetFilters = () => {
    setSearch("");
    setFromDate("");
    setToDate("");
    setStatusFilter("All Status");
    setDecisionFilter("All Decisions");
  };
  const exportHistory = () => {
    const rows = filtered.map((request) => [
      getEmployeeName(request),
      getEmployeeCode(request),
      request.clearanceId || request._id,
      dateValue(request)
        ? new Date(dateValue(request)).toISOString().slice(0, 10)
        : "",
      approvalDate(request)
        ? new Date(approvalDate(request)).toISOString().slice(0, 10)
        : "",
      statusLabel(getStatus(request)),
      getDecision(request),
      request.approvals?.deptHead?.reason || request.remarks || "",
    ]);
    const csv = [
      [
        "Employee Name",
        "Employee ID",
        "Clearance No.",
        "Request Date",
        "Approval Date",
        "Status",
        "Decision",
        "Remarks",
      ],
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) => `"${String(value || "").replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "clearance-history.csv";
    link.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="min-h-full bg-slate-50 text-slate-700">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-slate-900">Clearance History</h1>
      </div>
      <section className="overflow-hidden rounded-md border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <History size={18} />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-800">
                Clearance History
              </h2>
              <p className="text-[11px] text-slate-500">
                View all clearance records and previous clearance history.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={exportHistory}
            className="inline-flex h-9 items-center gap-2 rounded border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:border-blue-300 hover:text-blue-600"
          >
            <Download size={14} />
            Export
          </button>
        </div>
        <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4">
          <div className="relative min-w-[230px] flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by employee name or clearance no..."
              className="h-9 w-full rounded border border-slate-200 pl-9 pr-3 text-xs outline-none focus:border-blue-500"
            />
          </div>
          <label className="relative">
            <input
              type="date"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
              aria-label="From date"
              className="h-9 rounded border border-slate-200 px-3 text-xs text-slate-600 outline-none focus:border-blue-500"
            />
            <CalendarDays className="pointer-events-none absolute right-2 top-2.5 h-4 w-4 text-slate-400" />
          </label>
          <label className="relative">
            <input
              type="date"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
              aria-label="To date"
              className="h-9 rounded border border-slate-200 px-3 text-xs text-slate-600 outline-none focus:border-blue-500"
            />
            <CalendarDays className="pointer-events-none absolute right-2 top-2.5 h-4 w-4 text-slate-400" />
          </label>
          <Select value={statusFilter} onChange={setStatusFilter}>
            {[
              "All Status",
              "Approved",
              "Returned",
              "In Progress",
            ].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </Select>
          <Select value={decisionFilter} onChange={setDecisionFilter}>
            {[
              "All Decisions",
              "Approved",
              "Returned",
              "Pending",
            ].map((option) => (
              <option key={option}>{option}</option>
            ))}
          </Select>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex h-9 items-center gap-2 rounded border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:border-blue-300 hover:text-blue-600"
          >
            <RotateCcw size={14} />
            Reset
          </button>
        </div>
        {error && (
          <div className="border-b border-red-100 bg-red-50 px-5 py-3 text-xs text-red-700">
            {error}{" "}
            <button
              type="button"
              onClick={fetchHistory}
              className="ml-2 font-semibold underline"
            >
              Try again
            </button>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1120px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-semibold text-slate-600">
              <tr>
                <th className="px-5 py-3">Employee Name</th>
                <th className="px-4 py-3">Clearance No.</th>
                <th className="px-4 py-3">Request Date</th>
                <th className="px-4 py-3">Approval Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Decision</th>
                <th className="px-4 py-3">Remarks</th>
                <th className="px-4 py-3">Previous Records</th>
                <th className="sticky right-0 z-10 bg-slate-50 px-4 py-3 shadow-[-4px_0_8px_-6px_rgba(15,23,42,0.35)]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan="9" className="p-12 text-center text-slate-500">
                    <span className="inline-flex items-center gap-2">
                      <Clock3 size={15} className="animate-pulse" />
                      Loading clearance history...
                    </span>
                  </td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan="9" className="p-12 text-center text-slate-500">
                    No clearance history found.
                  </td>
                </tr>
              ) : (
                visible.map((request) => {
                  const status = statusLabel(getStatus(request));
                  const decision = getDecision(request);
                  return (
                    <tr key={request._id} className="hover:bg-slate-50">
                      <td className="px-5 py-3">
                        <p className="font-semibold text-slate-800">
                          {getEmployeeName(request)}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {request.designation ||
                            request.employeeId?.designation ||
                            "N/A"}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-600">
                        {request.clearanceId ||
                          `CL-${String(request._id || "")
                            .slice(-10)
                            .toUpperCase()}`}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                        {formatDate(dateValue(request))}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                        {formatDate(approvalDate(request))}
                      </td>
                      <td className="sticky right-0 z-[1] bg-white px-4 py-3 shadow-[-4px_0_8px_-6px_rgba(15,23,42,0.35)]">
                        <StatusBadge status={status} />
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={decision} />
                      </td>
                      <td className="max-w-[180px] px-4 py-3 text-slate-600">
                        {request.approvals?.deptHead?.reason ||
                          request.remarks ||
                          "No remarks."}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {previousRecords(request)}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          title="View details"
                          aria-label={`View details for ${getEmployeeName(request)}`}
                          onClick={() => setSelectedRequest(request)}
                          className="inline-flex items-center gap-1.5 rounded border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 transition hover:border-blue-400 hover:bg-blue-100 hover:text-blue-800"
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
        {!loading && filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-[11px] text-slate-500">
            <span>
              Showing {(page - 1) * PAGE_SIZE + 1} to{" "}
              {Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}{" "}
              records
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Previous page"
                disabled={page === 1}
                onClick={() => setPage((current) => current - 1)}
                className="rounded border border-slate-200 p-1.5 disabled:opacity-40"
              >
                <ChevronLeft size={14} />
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (number) => (
                  <button
                    type="button"
                    key={number}
                    onClick={() => setPage(number)}
                    className={`rounded border px-2.5 py-1.5 ${page === number ? "border-blue-600 bg-blue-600 text-white" : "border-slate-200 hover:bg-slate-50"}`}
                  >
                    {number}
                  </button>
                ),
              )}
              <button
                type="button"
                aria-label="Next page"
                disabled={page === totalPages}
                onClick={() => setPage((current) => current + 1)}
                className="rounded border border-slate-200 p-1.5 disabled:opacity-40"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </section>
      {selectedRequest && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm sm:p-8" onClick={() => setSelectedRequest(null)}>
          <section className="mx-auto max-h-[calc(100vh-2rem)] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div><p className="text-xs font-bold uppercase tracking-widest text-blue-600">Clearance details</p><h2 className="mt-1 text-xl font-bold text-slate-900">{getEmployeeName(selectedRequest)}</h2><p className="mt-1 font-mono text-xs text-slate-500">{selectedRequest.clearanceId || selectedRequest._id}</p></div>
              <button type="button" onClick={() => setSelectedRequest(null)} aria-label="Close details" className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-100"><X size={18} /></button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {[
                ["Employee ID", getEmployeeCode(selectedRequest)],
                ["Designation", selectedRequest.designation || selectedRequest.employeeId?.designation || "N/A"],
                ["Request Date", formatDate(dateValue(selectedRequest))],
                ["Approval Date", formatDate(approvalDate(selectedRequest))],
                ["Status", statusLabel(getStatus(selectedRequest))],
                ["Decision", getDecision(selectedRequest)],
                ["Department", selectedRequest.department || selectedRequest.departmentId?.dep_name || "N/A"],
                ["Clearance Type", selectedRequest.clearanceType || "Employee Clearance"],
              ].map(([label, value]) => <div key={label} className="rounded-lg border border-slate-200 bg-slate-50 p-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 text-sm font-semibold text-slate-800">{value}</p></div>)}
            </div>
            <div className="mt-4 rounded-lg border border-slate-200 p-4"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Remarks / Employee statement</p><p className="mt-2 text-sm leading-6 text-slate-700">{selectedRequest.approvals?.deptHead?.reason || selectedRequest.remarks || selectedRequest.statement || selectedRequest.reason || "No remarks recorded."}</p></div>
          </section>
        </div>
      )}
    </div>
  );
};

export default DeptApprovalHistory;
