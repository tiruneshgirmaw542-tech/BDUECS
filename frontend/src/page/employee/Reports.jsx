import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, CheckCircle2, Download, Eye, FileText, Loader2, Printer, RefreshCw, XCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api.jsx';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const formatDate = (value) => value ? new Date(value).toLocaleDateString() : 'N/A';
const statusOf = (request) => displayClearanceStatus(request.overallStatus || request.status || 'Pending');
const statusClass = (status) => ['Completed', 'Approved'].includes(status) ? 'bg-emerald-50 text-emerald-700' : status === 'Returned' ? 'bg-rose-50 text-rose-700' : status === 'In Progress' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700';

export default function Reports() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reportType, setReportType] = useState('All Reports');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get('/employee/me/clearance-status');
      setRequests(response.data?.clearance || response.data?.clearances || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to load your reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadReports(); }, []);

  const filteredRequests = useMemo(() => requests.filter((request) => {
    const date = new Date(request.requestDate || request.createdAt);
    const afterFrom = !fromDate || date >= new Date(`${fromDate}T00:00:00`);
    const beforeTo = !toDate || date <= new Date(`${toDate}T23:59:59`);
    const status = statusOf(request);
    const type = request.clearanceType || request.requestType || 'Employee Clearance';
    return afterFrom && beforeTo && (statusFilter === 'All Status' || status === statusFilter) && (reportType === 'All Reports' || type === reportType);
  }), [fromDate, reportType, requests, statusFilter, toDate]);

  const stats = {
    total: filteredRequests.length,
    pending: filteredRequests.filter((item) => ['Pending', 'Pending Dept Head Approval'].includes(statusOf(item))).length,
    progress: filteredRequests.filter((item) => statusOf(item) === 'In Progress').length,
    approved: filteredRequests.filter((item) => ['Approved', 'Completed'].includes(statusOf(item))).length,
    rejected: filteredRequests.filter((item) => statusOf(item) === 'Returned').length,
    completed: filteredRequests.filter((item) => statusOf(item) === 'Completed').length,
  };

  const exportCsv = () => {
    const rows = [['No', 'Clearance Request ID', 'Request Date', 'Clearance Type', 'Current Status'], ...filteredRequests.map((request, index) => [index + 1, request._id || 'N/A', formatDate(request.requestDate || request.createdAt), request.clearanceType || request.requestType || 'Employee Clearance', statusOf(request)])];
    const link = document.createElement('a');
    link.href = `data:text/csv;charset=utf-8,${encodeURIComponent(rows.map((row) => row.join(',')).join('\n'))}`;
    link.download = 'my-clearance-report.csv';
    link.click();
  };

  return <div className="mx-auto max-w-7xl space-y-4 pb-6">
    <header className="flex flex-wrap items-end justify-between gap-3"><h1 className="text-2xl font-bold text-slate-900">My Reports</h1><div className="flex gap-2"><button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"><Printer size={14} />Print</button><button type="button" onClick={exportCsv} className="inline-flex items-center gap-2 rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white"><Download size={14} />Export Excel</button></div></header>
    {error && <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="grid grid-cols-1 gap-3 md:grid-cols-4"><DateField label="Date From" value={fromDate} onChange={setFromDate} /><DateField label="Date To" value={toDate} onChange={setToDate} /><SelectField label="Report Type" value={reportType} onChange={setReportType} options={['All Reports', 'Employee Clearance', 'Regular Clearance', 'Resignation', 'Transfer Clearance']} /><SelectField label="Status" value={statusFilter} onChange={setStatusFilter} options={['All Status', 'Pending', 'Pending Dept Head Approval', 'In Progress', 'Approved', 'Rejected', 'Completed']} /></div></section>
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-sm font-bold text-blue-700"><FileText size={16} />My Clearance Report</h2><button type="button" onClick={loadReports} disabled={loading} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700"><RefreshCw size={13} className={loading ? 'animate-spin' : ''} />Refresh</button></div><div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">{[['Total Requests', stats.total, FileText], ['Pending', stats.pending, CalendarDays], ['In Progress', stats.progress, RefreshCw], ['Approved', stats.approved, CheckCircle2], ['Rejected', stats.rejected, XCircle], ['Completed', stats.completed, CheckCircle2]].map(([label, value, Icon]) => <div key={label} className="rounded-md border border-slate-200 p-3"><Icon size={18} className="text-blue-600" /><p className="mt-2 text-[11px] text-slate-500">{label}</p><strong className="text-xl text-slate-800">{value}</strong></div>)}</div><div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">#</th><th className="p-3">Clearance Request ID</th><th className="p-3">Request Date</th><th className="p-3">Clearance Type</th><th className="p-3">Current Status</th><th className="p-3">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{loading ? <tr><td colSpan="6" className="p-8 text-center"><Loader2 className="mx-auto animate-spin" /></td></tr> : filteredRequests.length ? filteredRequests.map((request, index) => <tr key={request._id || index}><td className="p-3">{index + 1}</td><td className="p-3 font-semibold">{request._id?.slice(-8) || 'N/A'}</td><td className="p-3">{formatDate(request.requestDate || request.createdAt)}</td><td className="p-3">{request.clearanceType || request.requestType || 'Employee Clearance'}</td><td className="p-3"><span className={`rounded px-2 py-1 text-[10px] font-semibold ${statusClass(statusOf(request))}`}>{statusOf(request)}</span></td><td className="p-3"><button type="button" onClick={() => navigate('/my-clearance')} aria-label="View clearance" className="text-blue-600"><Eye size={15} /></button></td></tr>) : <tr><td colSpan="6" className="p-8 text-center text-slate-500">No clearance requests found.</td></tr>}</tbody></table></div></section>
  </div>;
}

const DateField = ({ label, value, onChange }) => <label className="text-[11px] font-semibold text-slate-600">{label}<input type="date" value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2 py-2 text-xs" /></label>;
const SelectField = ({ label, value, onChange, options }) => <label className="text-[11px] font-semibold text-slate-600">{label}<select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 block w-full rounded-md border border-slate-200 px-2 py-2 text-xs">{options.map((option) => <option key={option} value={displayClearanceStatus(option)}>{displayClearanceStatus(option)}</option>)}</select></label>;