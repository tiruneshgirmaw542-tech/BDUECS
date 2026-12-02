import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Eye, RefreshCw, Search, X } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

const API_BASE = "/api";

const money = (value) =>
  Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const toDisplayStatus = (record) => {
  if (record.recordType === "Loan") {
    if (record.loanStatus === "Cleared" || Number(record.balance || 0) <= 0) return "Settled";
    return "Outstanding";
  }

  if (record.paymentStatus === "Paid") return "Settled";
  if (record.paymentStatus === "Pending") return "Pending";
  return "Outstanding";
};

const normalizeRecord = (record, index) => {
  const employee = record.employee || {};
  const user = employee.userId || {};
  const department =
    employee.department?.dep_name ||
    employee.department?.name ||
    employee.department ||
    record.department ||
    "N/A";

  const employeeId =
    employee.employeeId ||
    user.employeeId ||
    `EMP-${String(record._id || index).slice(-4).toUpperCase()}`;

  const employeeName = user.name || employee.name || "Unknown Employee";

  const obligationType =
    record.recordType === "Loan"
      ? record.loanType || "Loan"
      : record.type || record.description || "Financial Obligation";

  const referenceNumber =
    record.referenceNo || `REF-${String(record._id || index).slice(-6).toUpperCase()}`;

  const outstandingAmount =
    record.recordType === "Loan"
      ? Number(record.balance ?? Math.max(Number(record.loanAmount || 0) - Number(record.paidAmount || 0), 0))
      : Number(record.amount || 0);

  const status = toDisplayStatus(record);
  const amount = status === "Settled" ? 0 : outstandingAmount;

  return {
    ...record,
    _id: record._id || `${Date.now()}-${index}`,
    employeeId,
    employeeName,
    department,
    obligationType,
    referenceNumber,
    amount,
    status,
    paymentDate: record.paymentDate || record.dueDate || record.createdAt,
    dueDate: record.dueDate || record.paymentDate || record.createdAt,
    recordType: record.recordType || "Outstanding Payment",
  };
};

const normalizeClearanceRequest = (request, index) => ({
  ...request,
  _id: request._id || `clearance-${index}`,
  employeeId: request.empId || "N/A",
  employeeName: request.employeeName || "Unknown Employee",
  department: request.department || "N/A",
  obligationType: request.reason || "Finance Clearance Request",
  referenceNumber: `CLR-${String(request._id || index).slice(-6).toUpperCase()}`,
  amount: 0,
  status: request.status || "Pending",
  source: "clearance",
});

export default function FinancialRecords() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [searchEmployeeId, setSearchEmployeeId] = useState(() => searchParams.get("employeeId") || "");
  const [searchEmployeeName, setSearchEmployeeName] = useState("");
  const [searchDepartment, setSearchDepartment] = useState("");
  const [searchReference, setSearchReference] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const fetchRecords = async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("token");
      const config = {
        headers: {
          Authorization: token ? `Bearer ${token}` : undefined,
        },
      };

      const [outstandingResult, loanResult, clearanceResult] = await Promise.allSettled([
        axios.get(`${API_BASE}/finance/outstanding-payments`, config),
        axios.get(`${API_BASE}/finance/loans`, config),
        axios.get(`${API_BASE}/finance/requests?status=All&limit=100`, config),
      ]);

      const outstandingRecords = outstandingResult.status === "fulfilled"
        ? (outstandingResult.value.data?.payments || outstandingResult.value.data?.records || []).map(normalizeRecord)
        : [];
      const loanRecords = loanResult.status === "fulfilled"
        ? (loanResult.value.data?.loans || loanResult.value.data?.records || []).map(normalizeRecord)
        : [];
      const clearanceRecords = clearanceResult.status === "fulfilled"
        ? (clearanceResult.value.data?.requests || clearanceResult.value.data?.records || []).map(normalizeClearanceRequest)
        : [];
      const allRecords = [...clearanceRecords, ...outstandingRecords, ...loanRecords];

      const failedResult = [outstandingResult, loanResult, clearanceResult].find((result) => result.status === "rejected");
      if (failedResult && allRecords.length === 0) {
        throw failedResult.reason;
      }

      setRecords(allRecords);
      if (allRecords.length > 0) setSelectedRecord(allRecords[0]);
      else setSelectedRecord(null);
    } catch (requestError) {
      console.error("Error fetching finance records:", requestError);
      setError(
        requestError.response?.data?.message ||
        requestError.response?.data?.error ||
        "Failed to load financial records."
      );
      setRecords([]);
      setSelectedRecord(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const employeeIdMatch = !searchEmployeeId ||
        String(record.employeeId || "").toLowerCase().includes(searchEmployeeId.toLowerCase());
      const employeeNameMatch = !searchEmployeeName ||
        String(record.employeeName || "").toLowerCase().includes(searchEmployeeName.toLowerCase());
      const departmentMatch = !searchDepartment ||
        String(record.department || "").toLowerCase().includes(searchDepartment.toLowerCase());
      const referenceMatch = !searchReference ||
        String(record.referenceNumber || "").toLowerCase().includes(searchReference.toLowerCase());
      const statusMatch = statusFilter === "All" || record.status === statusFilter;

      return employeeIdMatch && employeeNameMatch && departmentMatch && referenceMatch && statusMatch;
    });
  }, [records, searchEmployeeId, searchEmployeeName, searchDepartment, searchReference, statusFilter]);

  useEffect(() => {
    if (!selectedRecord && filteredRecords.length > 0) {
      setSelectedRecord(filteredRecords[0]);
    }

    if (selectedRecord && !filteredRecords.some((item) => item._id === selectedRecord._id)) {
      setSelectedRecord(filteredRecords[0] || null);
    }
  }, [filteredRecords, selectedRecord]);

  return (
    <div className="min-h-screen bg-slate-100 p-5 text-slate-800">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Financial Records</h1>
          <p className="mt-1 text-sm text-slate-500">View and track employee financial obligations and settlement status.</p>
        </div>

        <button
          type="button"
          onClick={fetchRecords}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.7fr_0.8fr]">
        <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
              <label className="text-xs font-semibold text-slate-600">
                Employee ID
                <div className="relative mt-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    value={searchEmployeeId}
                    onChange={(e) => setSearchEmployeeId(e.target.value)}
                    placeholder="Search by ID..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500"
                  />
                </div>
              </label>

              <label className="text-xs font-semibold text-slate-600">
                Employee Name
                <div className="relative mt-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    value={searchEmployeeName}
                    onChange={(e) => setSearchEmployeeName(e.target.value)}
                    placeholder="Search by name..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500"
                  />
                </div>
              </label>

              <label className="text-xs font-semibold text-slate-600">
                Department
                <div className="relative mt-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    value={searchDepartment}
                    onChange={(e) => setSearchDepartment(e.target.value)}
                    placeholder="Department..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500"
                  />
                </div>
              </label>

              <label className="text-xs font-semibold text-slate-600">
                Reference Number
                <div className="relative mt-1">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <input
                    value={searchReference}
                    onChange={(e) => setSearchReference(e.target.value)}
                    placeholder="Reference..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500"
                  />
                </div>
              </label>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              {['All', 'Outstanding', 'Settled', 'Pending'].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                    statusFilter === tab
                      ? "bg-blue-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {tab}
                </button>
              ))}

              <button
                type="button"
                onClick={() => {
                  setSearchEmployeeId("");
                  setSearchEmployeeName("");
                  setSearchDepartment("");
                  setSearchReference("");
                  setStatusFilter("All");
                }}
                className="ml-auto rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-4 py-3 font-semibold">Employee ID</th>
                  <th className="px-4 py-3 font-semibold">Employee Name</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Obligation Type</th>
                  <th className="px-4 py-3 font-semibold">Reference No</th>
                  <th className="px-4 py-3 font-semibold">Amount</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 text-center font-semibold">Action</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="9" className="py-12 text-center text-slate-500">
                      Loading financial records...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan="9" className="py-12 text-center text-rose-600">
                      {error}
                    </td>
                  </tr>
                ) : filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan="9" className="py-12 text-center text-slate-400">
                      No financial records found for this filter.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.map((record, index) => (
                    <tr key={record._id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-500">{index + 1}</td>
                      <td className="px-4 py-3 font-semibold text-slate-800">{record.employeeId}</td>
                      <td className="px-4 py-3 text-slate-700">{record.employeeName}</td>
                      <td className="px-4 py-3 text-slate-700">{record.department}</td>
                      <td className="px-4 py-3 text-slate-700">{record.obligationType}</td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{record.referenceNumber}</td>
                      <td className="px-4 py-3 font-semibold text-slate-900">{money(record.amount)} ETB</td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                            record.status === "Outstanding"
                              ? "bg-rose-100 text-rose-700"
                              : record.status === "Pending"
                                ? "bg-amber-100 text-amber-700"
                                : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {record.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            if (record.source === "clearance") {
                              navigate(`/finance/requests/${record._id}`);
                              return;
                            }
                            setSelectedRecord(record);
                          }}
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <aside className="rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-4">
            <h2 className="text-xl font-bold text-slate-800">View Financial Record</h2>
            <button
              type="button"
              onClick={() => setSelectedRecord(null)}
              className="rounded-lg p-1 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
              aria-label="Close details"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {!selectedRecord ? (
            <div className="p-5 text-sm text-slate-500">Select a record to view details.</div>
          ) : (
            <div className="space-y-5 p-5">
              <div className="rounded-xl bg-sky-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-700">Employee Information</p>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-slate-500">Employee ID</p>
                    <p className="mt-1 font-semibold text-slate-800">{selectedRecord.employeeId}</p>
                  </div>
                  <div>
                    <p className="text-slate-500">Employee Name</p>
                    <p className="mt-1 font-semibold text-slate-800">{selectedRecord.employeeName}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-slate-500">Department</p>
                    <p className="mt-1 font-semibold text-slate-800">{selectedRecord.department}</p>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Financial Information</p>

                <div className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Obligation Type</span>
                    <span className="font-semibold text-slate-800">{selectedRecord.obligationType}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Reference Number</span>
                    <span className="font-semibold text-slate-800">{selectedRecord.referenceNumber}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Total Amount</span>
                    <span className="font-semibold text-slate-800">{money(selectedRecord.amount)} ETB</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Status</span>
                    <span className="font-semibold text-amber-700">{selectedRecord.status}</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-2">
                    <span className="text-slate-500">Due Date</span>
                    <span className="font-semibold text-slate-800">
                      {selectedRecord.dueDate ? new Date(selectedRecord.dueDate).toLocaleDateString() : "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-slate-500">Remarks</span>
                    <span className="max-w-36 text-right font-semibold text-slate-800">
                      {selectedRecord.description || selectedRecord.type || "No remark provided."}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-600">Payment History</p>
                <div className="mt-3 overflow-hidden rounded border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-100 text-slate-600">
                      <tr>
                        <th className="px-3 py-2">Payment Date</th>
                        <th className="px-3 py-2">Amount</th>
                        <th className="px-3 py-2">Reference</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td colSpan="3" className="px-3 py-4 text-center text-slate-400">
                          No payment record yet.
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
