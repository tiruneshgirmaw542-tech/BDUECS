import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  FileText,
  Filter,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  X,
  XCircle,
} from 'lucide-react';
import API from '../../utils/api.jsx';

const statusClasses = {
  Pending: 'bg-amber-100 text-amber-700 border border-amber-200',
  'In Progress': 'bg-blue-100 text-blue-700 border border-blue-200',
  Returned: 'bg-rose-100 text-rose-700 border border-rose-200',
  Cleared: 'bg-emerald-100 text-emerald-700 border border-emerald-200',
};

const normalizeStatus = (value) => {
  const status = String(value || 'Pending');
  const lower = status.toLowerCase();

  if (['approved', 'cleared', 'verified', 'completed'].includes(lower)) return 'Cleared';
  if (['rejected', 'returned'].includes(lower)) return 'Returned';
  if (['pending', 'awaiting', 'in review'].includes(lower)) return 'Pending';
  if (['in progress', 'processing'].includes(lower)) return 'In Progress';
  return status;
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

const formatDateTime = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString([], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const getNoticeStyle = (status) => {
  const normalized = normalizeStatus(status);

  if (normalized === 'Cleared') return { icon: CheckCircle2, className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  if (normalized === 'Returned') return { icon: XCircle, className: 'bg-rose-50 text-rose-700 border-rose-200' };
  if (normalized === 'In Progress') return { icon: Clock3, className: 'bg-blue-50 text-blue-700 border-blue-200' };
  return { icon: Bell, className: 'bg-amber-50 text-amber-700 border-amber-200' };
};

export default function AcademicClearanceHistory() {
  const [records, setRecords] = useState([]);
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All Departments');
  const [statusFilter, setStatusFilter] = useState('All');
  const [dateRange, setDateRange] = useState('All Time');
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHistory = async () => {
    try {
      setLoading(true);
      setError('');

      const [requestResponse, historyResponse] = await Promise.all([
        API.get('/academic/requests'),
        API.get('/academic/history'),
      ]);

      const requestItems = Array.isArray(requestResponse.data?.data) ? requestResponse.data.data : [];
      const historyItems = Array.isArray(historyResponse.data?.data) ? historyResponse.data.data : [];

      const mapped = requestItems.map((request) => {
        const employee = request.employee || {};
        const matchedEntry = historyItems.find((entry) => {
          const sameEmployee = entry.employeeName && employee.name && entry.employeeName.toLowerCase() === employee.name.toLowerCase();
          const sameId = entry.clearanceId && request._id && String(entry.clearanceId) === String(request._id);
          return sameEmployee || sameId;
        });

        const status = normalizeStatus(request.status || request.approvals?.academic?.status || matchedEntry?.status || 'Pending');

        return {
          _id: request._id,
          clearanceId: request._id ? `CLR-${String(request._id).slice(-6).toUpperCase()}` : 'CLR-2026-0012',
          employeeId: employee.employeeId || 'EMP-001',
          employeeName: employee.name || 'Employee',
          department: request.department || 'ICT',
          requestDate: request.createdAt || request.date,
          verificationDate: request.approvals?.academic?.approvedAt || matchedEntry?.date || null,
          status,
          verifiedBy: matchedEntry?.approvedBy || 'Academic Officer',
          remark: request.approvals?.academic?.reason || matchedEntry?.comment || 'All academic responsibilities completed.',
          academicStatus: request.approvals?.academic?.status || 'Pending',
          materials: request.approvals?.academic?.status === 'Rejected' ? 'Returned' : 'Completed',
          hrFinalApproval: request.approvals?.hr?.status || 'Pending',
          currentStatus: request.status || request.approvals?.academic?.status || 'Pending',
        };
      });

      setRecords(mapped);
    } catch (requestError) {
      console.error('Academic clearance history load error:', requestError);
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to load clearance history.');
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const departments = useMemo(
    () => ['All Departments', ...new Set(records.map((record) => record.department).filter(Boolean))],
    [records]
  );

  const filteredRecords = useMemo(() => {
    return records.filter((record) => {
      const searchText = `${record.employeeName} ${record.employeeId} ${record.clearanceId} ${record.department} ${record.status}`.toLowerCase();
      const matchesSearch = !search.trim() || searchText.includes(search.trim().toLowerCase());
      const matchesDepartment = departmentFilter === 'All Departments' || record.department === departmentFilter;
      const matchesStatus = statusFilter === 'All' || record.status === statusFilter;

      let matchesDate = true;
      if (dateRange === 'Today') {
        matchesDate = record.requestDate && new Date(record.requestDate).toDateString() === new Date().toDateString();
      } else if (dateRange === 'This Week') {
        const diff = Date.now() - new Date(record.requestDate || Date.now()).getTime();
        matchesDate = diff <= 7 * 24 * 60 * 60 * 1000;
      } else if (dateRange === 'This Month') {
        const created = new Date(record.requestDate || Date.now());
        const now = new Date();
        matchesDate = created.getMonth() === now.getMonth() && created.getFullYear() === now.getFullYear();
      }

      return matchesSearch && matchesDepartment && matchesStatus && matchesDate;
    });
  }, [records, search, departmentFilter, statusFilter, dateRange]);

  const selectedRecord = filteredRecords.find((item) => item._id === selectedId) || null;

  const clearFilters = () => {
    setSearch('');
    setDepartmentFilter('All Departments');
    setStatusFilter('All');
    setDateRange('All Time');
  };

  const exportCsv = () => {
    if (!filteredRecords.length) return;

    const rows = [
      ['Clearance ID', 'Employee ID', 'Employee Name', 'Department', 'Request Date', 'Verification Date', 'Status', 'Verified By'],
      ...filteredRecords.map((record) => [
        record.clearanceId,
        record.employeeId,
        record.employeeName,
        record.department,
        formatDate(record.requestDate),
        formatDate(record.verificationDate),
        record.status,
        record.verifiedBy,
      ]),
    ];

    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\n');

    const link = document.createElement('a');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    link.href = URL.createObjectURL(blob);
    link.download = `academic-clearance-history-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="min-h-full bg-[#f4f7fb] text-slate-700">
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-b-xl border-b border-slate-200 bg-white px-5 py-4 shadow-sm">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Clearance History</h1>
        </div>
        <button
          type="button"
          onClick={loadHistory}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-slate-300 disabled:opacity-60"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </header>

      {error && (
        <div className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      <div className="grid min-w-0 gap-4 xl:grid-cols-3">
        <section className={`min-w-0 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm ${selectedId ? 'xl:col-span-2' : 'xl:col-span-3'}`}>
          <div className="grid gap-3 border-b border-slate-200 p-3 md:grid-cols-[1.1fr_0.8fr_0.8fr_0.8fr_0.4fr]">
            <label className="relative block text-[11px] font-semibold text-slate-500">
              Search
              <div className="relative mt-1">
                <Search size={14} className="pointer-events-none absolute left-3 top-2.5 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search employee, ID..."
                  className="h-9 w-full rounded-md border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none transition focus:border-blue-500"
                />
              </div>
            </label>

            <label className="text-[11px] font-semibold text-slate-500">
              Department
              <select
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-blue-500"
              >
                {departments.map((department) => (
                  <option key={department} value={department}>{department}</option>
                ))}
              </select>
            </label>

            <label className="text-[11px] font-semibold text-slate-500">
              Status
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-blue-500"
              >
                <option value="All">All</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Returned">Returned</option>
                <option value="Cleared">Cleared</option>
              </select>
            </label>

            <label className="text-[11px] font-semibold text-slate-500">
              Date Range
              <select
                value={dateRange}
                onChange={(event) => setDateRange(event.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-blue-500"
              >
                <option value="All Time">All Time</option>
                <option value="This Week">This Week</option>
                <option value="This Month">This Month</option>
                <option value="Today">Today</option>
              </select>
            </label>

            <div className="flex items-end">
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md bg-blue-600 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <Filter size={13} />
                Filter
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h2 className="text-sm font-bold text-slate-800">Clearance History List</h2>
          </div>

          {loading ? (
            <div className="flex h-64 items-center justify-center text-sm text-slate-500">
              <RefreshCw className="mr-2 animate-spin text-blue-600" size={16} />
              Loading clearance history...
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="flex h-56 items-center justify-center text-sm text-slate-500">No records match the current filters.</div>
          ) : (
            <div className="w-full overflow-hidden">
              <table className="w-full table-fixed text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-[0.07em] text-slate-500">
                  <tr>
                    <th className="w-[5%] break-words px-2 py-3">#</th>
                    <th className="w-[12%] break-words px-2 py-3">Clearance ID</th>
                    <th className="w-[11%] break-words px-2 py-3">Employee ID</th>
                    <th className="w-[14%] break-words px-2 py-3">Employee Name</th>
                    <th className="w-[12%] break-words px-2 py-3">Department</th>
                    <th className="w-[11%] break-words px-2 py-3">Request Date</th>
                    <th className="w-[12%] break-words px-2 py-3">Verification Date</th>
                    <th className="w-[9%] break-words px-2 py-3">Status</th>
                    <th className="w-[9%] break-words px-2 py-3">Verified By</th>
                    <th className="w-[10%] break-words px-2 py-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                  {filteredRecords.map((record, index) => (
                    <tr
                      key={record._id}
                      onClick={() => setSelectedId(record._id)}
                      className={`cursor-pointer transition ${selectedRecord?._id === record._id ? 'bg-sky-50/60' : 'hover:bg-slate-50'}`}
                    >
                      <td className="break-words px-2 py-3 text-sm font-semibold text-slate-600">{index + 1}</td>
                      <td className="break-all px-2 py-3 font-semibold text-slate-800">{record.clearanceId}</td>
                      <td className="break-all px-2 py-3 text-slate-600">{record.employeeId}</td>
                      <td className="break-words px-2 py-3 text-slate-700">{record.employeeName}</td>
                      <td className="break-words px-2 py-3 text-slate-600">{record.department}</td>
                      <td className="break-words px-2 py-3 text-slate-600">{formatDate(record.requestDate)}</td>
                      <td className="break-words px-2 py-3 text-slate-600">{formatDate(record.verificationDate)}</td>
                      <td className="break-words px-2 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusClasses[record.status] || statusClasses.Pending}`}>
                          {record.status}
                        </span>
                      </td>
                      <td className="break-words px-2 py-3 text-slate-600">{record.verifiedBy}</td>
                      <td className="break-words px-2 py-3">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            setSelectedId(record._id);
                          }}
                          className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:border-blue-300 hover:text-blue-700"
                        >
                          <FileText size={12} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {selectedRecord && (
          <aside className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" onClick={() => setSelectedId('')}>
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
                <h2 className="text-lg font-bold text-slate-800">Clearance Details</h2>
                <button type="button" onClick={() => setSelectedId('')} className="text-slate-400 hover:text-slate-600" aria-label="Close details">
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-4 p-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-3">
                    <span className={`flex h-11 w-11 items-center justify-center rounded-lg border ${getNoticeStyle(selectedRecord.status).className}`}>
                      {React.createElement(getNoticeStyle(selectedRecord.status).icon, { size: 20 })}
                    </span>
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-blue-600">Clearance ID</p>
                      <h3 className="text-base font-bold text-slate-800">{selectedRecord.clearanceId}</h3>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <UserRound size={15} className="text-blue-600" />
                    Employee Information
                  </div>

                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Employee ID</span><span className="font-medium text-slate-700">{selectedRecord.employeeId}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Employee Name</span><span className="font-medium text-slate-700">{selectedRecord.employeeName}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Department</span><span className="font-medium text-slate-700">{selectedRecord.department}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Position</span><span className="font-medium text-slate-700">System Analyst</span></div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <ShieldCheck size={15} className="text-blue-600" />
                    Academic Verification Summary
                  </div>

                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="grid grid-cols-[120px_1fr] gap-2"><span className="text-slate-500">Academic Responsibilities</span><span className="font-medium text-slate-700">{selectedRecord.materials || 'Completed'}</span></div>
                    <div className="grid grid-cols-[120px_1fr] gap-2"><span className="text-slate-500">Outstanding Academic Duties</span><span className="font-medium text-slate-700">{selectedRecord.materials === 'Returned' ? 'Yes' : 'None'}</span></div>
                    <div className="grid grid-cols-[120px_1fr] gap-2"><span className="text-slate-500">Verification Status</span><span className="font-medium text-slate-700">{selectedRecord.status}</span></div>
                    <div className="grid grid-cols-[120px_1fr] gap-2"><span className="text-slate-500">Verified By</span><span className="font-medium text-slate-700">{selectedRecord.verifiedBy}</span></div>
                    <div className="grid grid-cols-[120px_1fr] gap-2"><span className="text-slate-500">Verification Date</span><span className="font-medium text-slate-700">{formatDate(selectedRecord.verificationDate)}</span></div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-3">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-800">
                    <CheckCircle2 size={15} className="text-blue-600" />
                    Clearance Information
                  </div>

                  <div className="space-y-2 text-xs text-slate-600">
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Clearance ID</span><span className="font-medium text-slate-700">{selectedRecord.clearanceId}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Request Date</span><span className="font-medium text-slate-700">{formatDate(selectedRecord.requestDate)}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">Current Status</span><span className={`inline-flex max-w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClasses[selectedRecord.status] || statusClasses.Pending}`}>{selectedRecord.status}</span></div>
                    <div className="grid grid-cols-[110px_1fr] gap-2"><span className="text-slate-500">HR Final Approval</span><span className="font-medium text-slate-700">{selectedRecord.hrFinalApproval}</span></div>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-500">Remark</p>
                  <p className="mt-1 text-xs leading-5 text-slate-700">{selectedRecord.remark}</p>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={exportCsv}
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 hover:border-slate-300"
                  >
                    <FileText size={12} />
                    Export PDF
                  </button>
                  <button
                    type="button"
                    onClick={exportCsv}
                    className="inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 hover:border-slate-300"
                  >
                    <Check size={12} />
                    Export Excel
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="col-span-2 inline-flex items-center justify-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-[11px] font-semibold text-slate-700 hover:border-slate-300"
                  >
                    <ChevronRight size={12} />
                    Print
                  </button>
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
