import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Eye, Search, X, CheckCircle, XCircle } from 'lucide-react';
import API from '../../utils/api.jsx';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const statusStyles = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200 border-amber-200',
  'In Progress': 'bg-blue-50 text-blue-700 ring-blue-200 border-blue-200',
  Approved: 'bg-emerald-50 text-emerald-700 ring-emerald-200 border-emerald-200',
  Returned: 'bg-rose-50 text-rose-700 ring-rose-200 border-rose-200',
  Completed: 'bg-purple-50 text-purple-700 ring-purple-200 border-purple-200',
  Returned: 'bg-rose-50 text-rose-700 ring-rose-200 border-rose-200',
};

const AllRequests = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [departmentFilter, setDepartmentFilter] = useState('All Departments');
  const [campusFilter, setCampusFilter] = useState('All Campuses');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [recordChecked, setRecordChecked] = useState(false);
  const [noOutstandingObligation, setNoOutstandingObligation] = useState(false);
  const [remarks, setRemarks] = useState('');

  const loadRequests = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get('/ict/clearance');
      const data = response.data?.data || [];
      setRequests(data.map((request) => ({ ...request, status: displayClearanceStatus(request.status) })));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load ICT clearance requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRequests(); }, []);

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const employee = request.employee || {};
      const searchableText = `${employee.name} ${employee.employeeId} ${employee.email} ${request.department}`.toLowerCase();
      const matchesSearch = searchableText.includes(query.toLowerCase());
      const matchesStatus = statusFilter === 'All' || request.status === statusFilter;
      const department = request.department || employee.department || '';
      const campus = request.campus || employee.campus || '';
      const requestDate = new Date(request.requestDate || request.createdAt);
      const matchesDepartment = departmentFilter === 'All Departments' || department === departmentFilter;
      const matchesCampus = campusFilter === 'All Campuses' || campus === campusFilter;
      const matchesFromDate = !fromDate || requestDate >= new Date(`${fromDate}T00:00:00`);
      const matchesToDate = !toDate || requestDate <= new Date(`${toDate}T23:59:59`);
      return matchesSearch && matchesStatus && matchesDepartment && matchesCampus && matchesFromDate && matchesToDate;
    });
  }, [query, requests, statusFilter, departmentFilter, campusFilter, fromDate, toDate]);

  const departmentOptions = useMemo(() => [...new Set(requests.map((request) => request.department).filter(Boolean))].sort(), [requests]);
  const campusOptions = useMemo(() => [...new Set(requests.map((request) => request.campus || request.employee?.campus).filter(Boolean))].sort(), [requests]);

  const resetFilters = () => {
    setQuery('');
    setStatusFilter('All');
    setDepartmentFilter('All Departments');
    setCampusFilter('All Campuses');
    setFromDate('');
    setToDate('');
  };

  // 🟢 አፕሮው ወይም ሪጀክት ለማድረግ የሚያስችል ተግባር
  const handleUpdateStatus = async (newStatus) => {
    if (!selectedRequest) return;
    if (newStatus === 'Returned' && !remarks.trim()) {
      setError('Enter a remark explaining why this request is being returned.');
      return;
    }
    try {
      setActionLoading(true);
      setError('');
      await API.patch(`/ict/clearance/${selectedRequest._id}/status`, {
        status: newStatus,
        comments: remarks,
        recordChecked,
        noOutstandingObligation,
      });
      setNotice(`Clearance request ${newStatus.toLowerCase()} successfully.`);
      setSelectedRequest(null);
      loadRequests(); // ሊስቱን ማደስ
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    } finally {
      setActionLoading(false);
    }
  };

  const openRequest = (request) => {
    setSelectedRequest(request);
    setRecordChecked(Boolean(request.approvals?.ict?.recordChecked));
    setNoOutstandingObligation(Boolean(request.approvals?.ict?.noOutstandingObligation));
    setRemarks(request.approvals?.ict?.reason || request.remarks || '');
  };

  const saveDraft = async () => {
    if (!selectedRequest) return;
    try {
      setActionLoading(true);
      setError('');
      await API.patch(`/ict/clearance/${selectedRequest._id}/hardware-verify`, {
        isVerified: recordChecked,
        recordChecked,
        noOutstandingObligation,
        notes: remarks,
      });
      setNotice('ICT verification draft saved.');
      loadRequests();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Failed to save draft.');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="w-full min-w-0 max-w-full space-y-6 overflow-x-clip bg-white p-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-slate-900">ICT Clearance Requests</h1>
      </div>

      {error && !selectedRequest && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          <AlertCircle size={18} />
          {error}
        </div>
      )}
      {notice && (
        <div role="status" aria-live="polite" className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">
          <CheckCircle2 size={18} />
          {notice}
        </div>
      )}

      <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Panel - Requests List */}
        <div className={`min-w-0 overflow-hidden rounded-lg border border-slate-200 shadow-sm ${selectedRequest ? 'lg:col-span-2' : 'lg:col-span-3'}`}>
          <div className="bg-slate-50 border-b border-slate-200 p-5 space-y-4">
            <div className="flex items-center gap-2 bg-white border border-slate-200 px-3 py-2 rounded-lg">
              <Search size={18} className="text-slate-400" />
              <input 
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by Employee ID, Name, Department..."
                className="flex-1 bg-transparent text-sm outline-none text-slate-900 placeholder-slate-400"
              />
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"><option value="All">All Statuses</option>{['Pending', 'In Progress', 'Approved', 'Returned', 'Completed'].map((status) => <option key={status}>{status}</option>)}</select>
              <select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"><option>All Departments</option>{departmentOptions.map((department) => <option key={department}>{department}</option>)}</select>
              <select value={campusFilter} onChange={(event) => setCampusFilter(event.target.value)} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"><option>All Campuses</option>{campusOptions.map((campus) => <option key={campus}>{campus}</option>)}</select>
              <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} aria-label="From date" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700" />
              <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} aria-label="To date" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700" />
            </div>

            <div className="flex flex-wrap gap-2 pb-2">
              {['All', 'Pending', 'Approved', 'Returned', 'Completed'].map(status => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition ${
                    statusFilter === status ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {status}
                </button>
              ))}
              <button type="button" onClick={resetFilters} className="ml-auto whitespace-nowrap rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Reset</button>
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3, 4, 5].map((row) => (
                <div key={row} className="h-14 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center">
              <CheckCircle2 size={40} className="text-slate-300 mb-3" />
              <h3 className="font-semibold text-slate-700">No requests found</h3>
            </div>
          ) : (
            <div className="w-full overflow-hidden">
              <table className="w-full table-fixed text-xs sm:text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-600 font-semibold">
                  <tr>
                    <th className="w-[7%] px-2 py-3 text-left">#</th>
                    <th className="w-[14%] break-words px-2 py-3 text-left">Employee ID</th>
                    <th className="w-[20%] break-words px-2 py-3 text-left">Employee Name</th>
                    <th className="w-[17%] break-words px-2 py-3 text-left">Department</th>
                    <th className="w-[16%] break-words px-2 py-3 text-left">Request Date</th>
                    <th className="w-[12%] break-words px-2 py-3 text-left">Status</th>
                    <th className="w-[14%] break-words px-2 py-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredRequests.map((request, index) => {
                    const employee = request.employee || {};
                    const statusStyle = statusStyles[request.status] || statusStyles.Pending;
                    return (
                      <tr key={request._id} className="hover:bg-blue-50 transition">
                        <td className="break-words px-2 py-4 text-slate-600">{index + 1}</td>
                        <td className="break-all px-2 py-4 font-mono text-xs text-slate-700">{employee.employeeId || 'N/A'}</td>
                        <td className="break-words px-2 py-4 font-semibold text-slate-900">{employee.name || 'N/A'}</td>
                        <td className="break-words px-2 py-4 text-slate-600">{employee.department || request.department || 'N/A'}</td>
                        <td className="break-words px-2 py-4 text-slate-600">
                          {new Date(request.requestDate || request.createdAt).toLocaleDateString()}
                        </td>
                        <td className="break-words px-2 py-4">
                          <span className={`inline-flex max-w-full px-2 py-1 text-[11px] font-semibold ring-1 ${statusStyle}`}>
                            {request.status}
                          </span>
                        </td>
                        <td className="break-words px-2 py-4 text-center">
                          <button
                            onClick={() => openRequest(request)}
                            className="inline-flex max-w-full flex-wrap items-center justify-center gap-1 px-1 py-1.5 text-[11px] font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition"
                          >
                            <Eye size={16} /> View Details
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Request Details Modal */}
        {selectedRequest && (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" onClick={() => setSelectedRequest(null)}>
            <div className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-lg border border-slate-200 bg-white p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
            <div className="flex items-start justify-between pb-4 border-b border-slate-200">
              <div>
                <h3 className="text-lg font-bold text-slate-900">{selectedRequest.employee?.name || 'Employee'}</h3>
                <p className="text-sm text-slate-600">{selectedRequest.employee?.employeeId || 'N/A'}</p>
              </div>
              <button onClick={() => setSelectedRequest(null)} className="p-1 hover:bg-slate-100 rounded-lg text-slate-400">
                <X size={20} />
              </button>
            </div>

            {error && (
              <div role="alert" className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                <AlertCircle size={18} />
                {error}
              </div>
            )}

            {/* Employee Information Section */}
            <div className="space-y-3">
              <div className="text-sm font-semibold text-slate-900">Employee Information</div>
              <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-3 rounded-lg border border-slate-100">
                <div>
                  <div className="text-slate-500 font-medium">Full Name</div>
                  <div className="text-slate-900 font-semibold">{selectedRequest.employee?.name || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-medium">Employee ID</div>
                  <div className="text-slate-900 font-mono">{selectedRequest.employee?.employeeId || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-medium">Email</div>
                  <div className="text-slate-900">{selectedRequest.employee?.email || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-medium">Department</div>
                  <div className="text-slate-900">{selectedRequest.employee?.department || selectedRequest.department || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-medium">Phone</div>
                  <div className="text-slate-900">{selectedRequest.employee?.phone || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-medium">Position</div>
                  <div className="text-slate-900">{selectedRequest.employee?.position || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-medium">Campus</div>
                  <div className="text-slate-900">{selectedRequest.employee?.campus || selectedRequest.campus || 'N/A'}</div>
                </div>
                <div>
                  <div className="text-slate-500 font-medium">Request Date</div>
                  <div className="text-slate-900">{new Date(selectedRequest.requestDate || selectedRequest.createdAt).toLocaleDateString()}</div>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <div className="mb-2 flex items-center justify-between gap-2 text-sm font-semibold text-slate-900">
                <span>ICT Records</span>
                <button
                  type="button"
                  onClick={() => navigate(`/ict-officer/records?employeeId=${encodeURIComponent(selectedRequest.employee?.employeeId || '')}`)}
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
                >
                  Check ICT Record
                </button>
              </div>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-xs"><thead className="bg-slate-50"><tr><th className="p-2 text-left">Item</th><th className="p-2 text-left">Type</th><th className="p-2 text-left">Serial</th><th className="p-2 text-left">Status</th></tr></thead>
                  <tbody>{(selectedRequest.assets || []).length ? selectedRequest.assets.map((asset) => <tr key={asset._id} className="border-t border-slate-100"><td className="p-2">{asset.assetName || 'ICT asset'}</td><td className="p-2">{asset.deviceType || 'Other'}</td><td className="p-2">{asset.serialNumber || 'N/A'}</td><td className="p-2">{asset.status}</td></tr>) : <tr><td colSpan="4" className="p-3 text-center text-slate-500">No ICT assets assigned.</td></tr>}</tbody>
                </table>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-200 pt-3 text-sm">
              <label className="flex items-center gap-2"><input type="checkbox" checked={recordChecked} onChange={(event) => setRecordChecked(event.target.checked)} /> Record checked</label>
              <label className="flex items-center gap-2"><input type="checkbox" checked={noOutstandingObligation} onChange={(event) => setNoOutstandingObligation(event.target.checked)} /> No outstanding obligation</label>
              <label className="block"><span className="mb-1 block font-semibold text-slate-900">Remarks</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows="3" className="w-full rounded-lg border border-slate-200 p-2 text-xs" placeholder="Add remarks or additional information" /></label>
            </div>

            {['Approved', 'Returned', 'Completed'].includes(selectedRequest.status) ? (
              <div className="border-t border-slate-200 pt-4 text-sm font-medium text-slate-600">
                ICT review {selectedRequest.status.toLowerCase()}.
              </div>
            ) : (
              <div className="flex gap-2 border-t border-slate-200 pt-4">
                <button disabled={actionLoading} onClick={saveDraft} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700">Save Draft</button>
                <button
                  disabled={actionLoading}
                  onClick={() => handleUpdateStatus('Approved')}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-medium py-2 px-3 rounded-lg transition flex items-center justify-center gap-1.5 text-xs disabled:opacity-50"
                >
                  <CheckCircle size={16} /> Approve
                </button>
                <button
                  disabled={actionLoading}
                  onClick={() => handleUpdateStatus('Returned')}
                  className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-medium py-2 px-3 rounded-lg transition flex items-center justify-center gap-1.5 text-xs disabled:opacity-50"
                >
                  <XCircle size={16} /> Return
                </button>
              </div>
            )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AllRequests;