import React, { useEffect, useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Filter,
  RefreshCw,
  Search,
} from 'lucide-react';
import API from '../../utils/api.jsx';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const inputClass =
  'mt-1 block w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

const statusColors = {
  Pending: 'bg-amber-100 text-amber-700',
  Approved: 'bg-emerald-100 text-emerald-700',
  Returned: 'bg-rose-100 text-rose-700',
  Completed: 'bg-violet-100 text-violet-700',
};

const formatStatus = (value) => {
  if (!value) return 'Pending';
  return displayClearanceStatus(value);
};

export default function AcademicReport() {
  const [requests, setRequests] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    status: 'All',
    department: 'All Departments',
    startDate: '',
    endDate: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sendingToHr, setSendingToHr] = useState(false);
  const [sendMessage, setSendMessage] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      const requestResponse = await API.get('/academic/requests');

      const requestData = requestResponse.data?.data || [];
      setRequests(requestData);
      const uniqueDepartments = [...new Set(requestData.map((item) => item.department).filter(Boolean))].sort();
      setDepartments(uniqueDepartments);
    } catch (requestError) {
      console.error('Academic report error:', requestError);
      setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to load academic report data.');
      setRequests([]);
      setDepartments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const searchValue = filters.search.trim().toLowerCase();
      const requestDate = request.createdAt ? new Date(request.createdAt) : null;
      const hasStartDate = filters.startDate ? new Date(`${filters.startDate}T00:00:00`) : null;
      const hasEndDate = filters.endDate ? new Date(`${filters.endDate}T23:59:59`) : null;

      const nameMatches = !searchValue ||
        (request.employee?.name || '').toLowerCase().includes(searchValue) ||
        (request.employee?.employeeId || '').toLowerCase().includes(searchValue);

      const statusMatches = filters.status === 'All' || formatStatus(request.status) === filters.status;
      const departmentMatches = filters.department === 'All Departments' || request.department === filters.department;
      const startMatches = !hasStartDate || !requestDate || requestDate >= hasStartDate;
      const endMatches = !hasEndDate || !requestDate || requestDate <= hasEndDate;

      return nameMatches && statusMatches && departmentMatches && startMatches && endMatches;
    });
  }, [requests, filters]);

  const updateFilter = (field, value) => {
    setFilters((current) => ({ ...current, [field]: value }));
  };

  const exportCsv = () => {
    if (!filteredRequests.length) return;

    const rows = [
      ['Employee Name', 'Employee ID', 'Department', 'Status', 'Submitted Date'],
      ...filteredRequests.map((item) => [
        item.employee?.name || 'N/A',
        item.employee?.employeeId || 'N/A',
        item.department || 'N/A',
        formatStatus(item.status),
        item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'N/A',
      ]),
    ];

    const csv = rows
      .map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(','))
      .join('\n');

    const link = document.createElement('a');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    link.href = URL.createObjectURL(blob);
    link.download = `academic-clearance-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const exportPdf = () => {
    window.print();
  };

  const sendToHr = async () => {
    if (!filteredRequests.length) {
      setError('There are no report records to send to HR.');
      return;
    }

    try {
      setSendingToHr(true);
      setError('');
      setSendMessage('');
      const response = await API.post('/reports/send-to-hr', {
        fromDate: filters.startDate,
        toDate: filters.endDate,
        reportData: {
          filters,
          requests: filteredRequests,
        },
      });
      setSendMessage(response.data?.message || 'Academic report sent to HR successfully.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to send report to HR.');
    } finally {
      setSendingToHr(false);
    }
  };

  return (
    <div className="min-h-full bg-[#f5f7fb] p-4 text-slate-800 sm:p-6">
      <div className="mx-auto max-w-[1400px] space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-blue-600">Academic dashboard</p>
            <h1 className="mt-1 text-2xl font-bold text-[#0f1d3c]">Academic Clearance Reports</h1>
          </div>

          <div className="flex flex-wrap gap-2 print:hidden">
            <button
              type="button"
              onClick={exportPdf}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm hover:border-blue-200 hover:text-blue-700"
            >
              <FileText className="h-4 w-4 text-rose-500" />
              Export PDF
            </button>
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm hover:border-blue-200 hover:text-blue-700"
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={sendToHr}
              disabled={sendingToHr || loading}
              className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FileText className="h-4 w-4" />
              {sendingToHr ? 'Sending...' : 'Send to HR'}
            </button>
          </div>
        </header>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            <label className="text-[11px] font-semibold text-slate-500">
              Start Date
              <input
                type="date"
                value={filters.startDate}
                onChange={(event) => updateFilter('startDate', event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="text-[11px] font-semibold text-slate-500">
              End Date
              <input
                type="date"
                value={filters.endDate}
                onChange={(event) => updateFilter('endDate', event.target.value)}
                className={inputClass}
              />
            </label>
            <label className="text-[11px] font-semibold text-slate-500">
              Department
              <select
                value={filters.department}
                onChange={(event) => updateFilter('department', event.target.value)}
                className={inputClass}
              >
                <option value="All Departments">All Departments</option>
                {departments.map((department) => (
                  <option key={department} value={department}>{department}</option>
                ))}
              </select>
            </label>
            <label className="text-[11px] font-semibold text-slate-500">
              Status
              <select
                value={filters.status}
                onChange={(event) => updateFilter('status', event.target.value)}
                className={inputClass}
              >
                <option value="All">All</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Returned">Returned</option>
                <option value="Completed">Completed</option>
              </select>
            </label>
            <label className="text-[11px] font-semibold text-slate-500">
              Search
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  value={filters.search}
                  onChange={(event) => updateFilter('search', event.target.value)}
                  placeholder="Employee name"
                  className={`${inputClass} pl-9`}
                />
              </div>
            </label>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setFilters({ search: '', status: 'All', department: 'All Departments', startDate: '', endDate: '' })}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 shadow-sm hover:border-blue-200 hover:text-blue-700"
            >
              <Filter className="h-3.5 w-3.5" />
              {loading ? 'Updating...' : 'Apply Filters'}
            </button>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700"
            >
              <FileText className="h-3.5 w-3.5" />
              Generate Report
            </button>
          </div>
        </section>

        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
        )}

        {sendMessage && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{sendMessage}</div>
        )}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h2 className="text-sm font-bold text-slate-700">Academic Clearance Requests</h2>
            <button
              type="button"
              onClick={loadData}
              className="rounded-md p-1.5 text-slate-500 hover:bg-slate-200"
              title="Refresh report"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-500">
                <tr>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Employee ID</th>
                  <th className="px-4 py-3">Department</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan="5" className="px-4 py-12 text-center text-sm text-slate-500">
                      Loading academic report...
                    </td>
                  </tr>
                ) : filteredRequests.length ? (
                  filteredRequests.map((request) => (
                    <tr key={request._id} className="hover:bg-slate-50">
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{request.employee?.name || 'N/A'}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-600">{request.employee?.employeeId || 'N/A'}</td>
                      <td className="px-4 py-3 text-slate-600">{request.department || 'N/A'}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusColors[formatStatus(request.status)] || 'bg-slate-100 text-slate-700'}`}>
                          {formatStatus(request.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {request.createdAt ? new Date(request.createdAt).toLocaleDateString() : 'N/A'}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="5" className="px-4 py-12 text-center text-sm text-slate-500">
                      No academic clearance requests match the current filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}