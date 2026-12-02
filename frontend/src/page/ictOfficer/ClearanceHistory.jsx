import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, Download, Filter, Loader2, Search, X, Clock, CheckCircle, XCircle, BarChart3, Calendar } from 'lucide-react';
import API from '../../utils/api.jsx';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const statusStyles = {
  Approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200 border-emerald-200',
  Completed: 'bg-blue-50 text-blue-700 ring-blue-200 border-blue-200',
  Returned: 'bg-rose-50 text-rose-700 ring-rose-200 border-rose-200',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200 border-amber-200',
};

const ClearanceHistory = () => {
  const [clearances, setClearances] = useState([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [departmentFilter, setDepartmentFilter] = useState('All Departments');
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedClearance, setSelectedClearance] = useState(null);
  const [stats, setStats] = useState({
    total: 0,
    approved: 0,
    completed: 0,
    returned: 0,
    pending: 0,
  });
  const [departments, setDepartments] = useState([]);

  const loadClearances = async () => {
    try {
      setLoading(true);
      setError('');
      let data;
      try {
        const response = await API.get('/ict/clearance');
        data = response.data?.data || [];
      } catch (ictError) {
        const fallbackResponse = await API.get('/clearance');
        const fallbackData = fallbackResponse.data?.clearances || fallbackResponse.data?.data || [];
        data = fallbackData.map((clearance) => ({
          ...clearance,
          employee: {
            name: clearance.employeeId?.userId?.name || clearance.employee?.name || 'N/A',
            employeeId: clearance.employeeId?.employeeId || clearance.employee?.employeeId || 'N/A',
            email: clearance.employeeId?.userId?.email || clearance.employee?.email || 'N/A',
          },
          department: clearance.departmentId?.dep_name || clearance.department || 'N/A',
          status: clearance.approvals?.ict?.status || clearance.status || 'Pending',
        }));
        if (!data.length && ictError) throw ictError;
      }
      setClearances(data.map((clearance) => ({ ...clearance, status: displayClearanceStatus(clearance.status) })));
      
      // Extract unique departments
      const uniqueDepts = [...new Set(data.map(c => c.department).filter(Boolean))];
      setDepartments(['All Departments', ...uniqueDepts]);
      
      // Calculate stats
      setStats({
        total: data.length,
        approved: data.filter(c => c.status === 'Approved').length,
        completed: data.filter(c => c.status === 'Completed').length,
        returned: data.filter(c => c.status === 'Rejected' || c.status === 'Returned').length,
        pending: data.filter(c => c.status === 'Pending').length,
      });
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load clearance history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadClearances(); }, []);

  const filteredClearances = useMemo(() => {
    return clearances.filter((clearance) => {
      const employee = clearance.employee || {};
      const searchableText = `${employee.name} ${employee.employeeId} ${employee.email}`.toLowerCase();
      const matchesSearch = searchableText.includes(query.toLowerCase());
      const matchesStatus = statusFilter === 'All Status' || clearance.status === statusFilter;
      const matchesDept = departmentFilter === 'All Departments' || clearance.department === departmentFilter;
      const clearanceDate = new Date(clearance.verifiedDate || clearance.createdAt);
      const fromDate = dateRange.from ? new Date(dateRange.from) : null;
      const toDate = dateRange.to ? new Date(dateRange.to) : null;
      const matchesDate = (!fromDate || clearanceDate >= fromDate) && (!toDate || clearanceDate <= toDate);
      
      return matchesSearch && matchesStatus && matchesDept && matchesDate;
    });
  }, [query, clearances, statusFilter, departmentFilter, dateRange]);

  const StatCard = ({ label, count, icon: Icon, color }) => (
    <div className={`${color.bg} border ${color.border} rounded-lg p-4 flex gap-3`}>
      <Icon className={`${color.text} flex-shrink-0`} size={28} />
      <div>
        <div className="text-xs text-slate-600 font-medium">{label}</div>
        <div className={`text-2xl font-bold ${color.text}`}>{count}</div>
      </div>
    </div>
  );

  return (
    <div className="w-full min-w-0 max-w-full space-y-6 overflow-x-clip bg-white p-6">
      {/* Header */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-900">Clearance History</h1>
       
      </div>

   

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {/* Main Content */}
      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Panel - History List */}
        <div className={`min-w-0 overflow-hidden rounded-lg border border-slate-200 shadow-sm ${selectedClearance ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          {/* Filters */}
          <div className="bg-slate-50 border-b border-slate-200 p-5 space-y-4">
            {/* Search */}
            <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-2 rounded-lg">
              <Search size={18} className="text-slate-400" />
              <input 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search Employee ID, Name..."
                className="flex-1 bg-transparent text-sm outline-none text-slate-900 placeholder-slate-400"
              />
            </div>

            {/* Filter Row */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-700 outline-none focus:border-blue-500"
              >
                <option>All Status</option>
                <option>Approved</option>
                <option>Completed</option>
                <option>Pending</option>
                <option>Returned</option>
              </select>

              {/* Department Filter */}
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-700 outline-none focus:border-blue-500"
              >
                {departments.map(dept => (
                  <option key={dept} value={dept}>{dept}</option>
                ))}
              </select>

              {/* Date Range */}
              <div className="flex items-center gap-2">
                <input 
                  type="date"
                  value={dateRange.from}
                  onChange={(e) => setDateRange({...dateRange, from: e.target.value})}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-700 outline-none focus:border-blue-500 flex-1"
                  placeholder="From"
                />
                <span className="text-slate-400">-</span>
                <input 
                  type="date"
                  value={dateRange.to}
                  onChange={(e) => setDateRange({...dateRange, to: e.target.value})}
                  className="border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white text-slate-700 outline-none focus:border-blue-500 flex-1"
                  placeholder="To"
                />
              </div>
            </div>

            {dateRange.from || dateRange.to ? (
              <button
                onClick={() => setDateRange({from: '', to: ''})}
                className="text-xs text-blue-600 hover:text-blue-700 font-medium"
              >
                Clear Date Range
              </button>
            ) : null}
          </div>

          {/* History Table */}
          {loading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3, 4, 5].map((row) => (
                <div key={row} className="h-14 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : filteredClearances.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <CheckCircle2 size={40} className="text-slate-300 mb-3" />
              <h3 className="font-semibold text-slate-700">No records found</h3>
              <p className="mt-1 text-sm text-slate-500">Try changing the filters or date range.</p>
            </div>
          ) : (
            <div className="w-full overflow-hidden">
              <table className="w-full table-fixed text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-600 font-semibold">
                  <tr>
                    <th className="w-[5%] px-2 py-3 text-left">#</th>
                    <th className="w-[12%] break-words px-2 py-3 text-left">Employee ID</th>
                    <th className="w-[16%] break-words px-2 py-3 text-left">Employee Name</th>
                    <th className="w-[14%] break-words px-2 py-3 text-left">Department</th>
                    <th className="w-[12%] break-words px-2 py-3 text-left">ICT Status</th>
                    <th className="w-[13%] break-words px-2 py-3 text-left">Verified By</th>
                    <th className="w-[16%] break-words px-2 py-3 text-left">Verified Date</th>
                    <th className="w-[12%] break-words px-2 py-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredClearances.map((clearance, index) => {
                    const employee = clearance.employee || {};
                    const statusStyle = statusStyles[clearance.status] || statusStyles.Pending;
                    const verifiedDate = new Date(clearance.verifiedDate || clearance.createdAt);
                    return (
                      <tr key={clearance._id} className="hover:bg-blue-50 transition">
                        <td className="break-words px-2 py-4 text-slate-600">{index + 1}</td>
                        <td className="break-all px-2 py-4 font-mono text-xs text-slate-700">{employee.employeeId}</td>
                        <td className="break-words px-2 py-4 font-semibold text-slate-900">{employee.name}</td>
                        <td className="break-words px-2 py-4 text-slate-600">{clearance.department || 'N/A'}</td>
                        <td className="break-words px-2 py-4">
                          <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ring-1 ${statusStyle}`}>
                            {clearance.status}
                          </span>
                        </td>
                        <td className="break-words px-2 py-4 text-slate-600">Abebe Tesfaye</td>
                        <td className="break-words px-2 py-4 text-slate-600">
                          {verifiedDate.toLocaleDateString()} {verifiedDate.toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})}
                        </td>
                        <td className="break-words px-2 py-4 text-center">
                          <button
                            onClick={() => setSelectedClearance(clearance)}
                            className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          >
                            <Eye size={16} />
                            View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          <div className="bg-slate-50 border-t border-slate-200 px-5 py-4 flex items-center justify-between text-sm text-slate-600">
            <span>Showing 1 to {Math.min(10, filteredClearances.length)} of {filteredClearances.length} entries</span>
            <button className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-xs font-medium">
              <Download size={16} />
              Export
            </button>
          </div>
        </div>

        {/* Right Panel - Details */}
        {selectedClearance && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4">
            <div className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-lg border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedClearance.employee?.name || 'Employee'}</h3>
                <p className="text-sm text-slate-600">{selectedClearance.employee?.employeeId || 'N/A'}</p>
              </div>
              <button
                onClick={() => setSelectedClearance(null)}
                className="p-1 hover:bg-slate-100 rounded-lg text-slate-400"
              >
                <X size={20} />
              </button>
            </div>

            {/* Overview Tab - Default */}
            <div className="flex gap-2 border-b border-slate-200">
              {['Overview', 'Hardware Verification', 'History Log'].map(tab => (
                <button
                  key={tab}
                  className="px-3 py-2 text-sm font-medium text-slate-700 border-b-2 border-blue-600 hover:border-blue-600 transition"
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Clearance Status */}
            <div className="bg-slate-50 rounded-lg p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-medium">Status</span>
                <span className={`px-3 py-1 rounded-full text-xs font-semibold ring-1 ${statusStyles[selectedClearance.status]}`}>
                  {selectedClearance.status}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-medium">Request Date</span>
                <span className="text-slate-900 font-mono text-sm">
                  {new Date(selectedClearance.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>

            {/* Employee Information */}
            <div className="space-y-3">
              <div className="text-sm font-semibold text-slate-900">Employee Information</div>
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <div className="text-slate-600 font-medium">Employee ID</div>
                  <div className="text-slate-900 font-mono mt-1">{selectedClearance.employee?.employeeId}</div>
                </div>
                <div>
                  <div className="text-slate-600 font-medium">Department</div>
                  <div className="text-slate-900 mt-1">{selectedClearance.department || 'N/A'}</div>
                </div>
                <div className="col-span-2">
                  <div className="text-slate-600 font-medium">Email</div>
                  <div className="text-slate-900 mt-1 text-xs">{selectedClearance.employee?.email}</div>
                </div>
              </div>
            </div>

            {/* ICT Clearance Summary */}
            <div className="border-t border-slate-200 pt-4">
              <div className="text-sm font-semibold text-slate-900 mb-3">ICT Clearance Summary</div>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center p-2 bg-emerald-50 border border-emerald-200 rounded">
                  <span className="text-slate-700 font-medium">Hardware Verification</span>
                  <span className="text-emerald-700 font-semibold">Cleared</span>
                </div>
                <div className="flex justify-between items-center p-2 bg-emerald-50 border border-emerald-200 rounded">
                  <span className="text-slate-700 font-medium">Overall ICT Clearance</span>
                  <span className="text-emerald-700 font-semibold">{selectedClearance.status}</span>
                </div>
              </div>
            </div>

            {/* Verification Remark */}
            <div className="border-t border-slate-200 pt-4">
              <div className="text-sm font-semibold text-slate-900 mb-2">Verification Remark</div>
              <p className="text-sm text-slate-700 bg-slate-50 p-3 rounded border border-slate-200">
                All ICT clearance requirements have been completed successfully. No outstanding items.
              </p>
            </div>

            {/* Summary Information */}
            <div className="border-t border-slate-200 pt-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-600">Request Date</span>
                <span className="font-semibold text-slate-900">25/08/2026 09:10 AM</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Request Type</span>
                <span className="font-semibold text-slate-900">Resignation</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Employment Type</span>
                <span className="font-semibold text-slate-900">Permanent</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Campus</span>
                <span className="font-semibold text-slate-900">Main Campus</span>
              </div>
            </div>

            {/* Download Summary */}
            <button className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-4 rounded-lg transition">
              <Download size={18} />
              Download Summary (PDF)
            </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClearanceHistory;
