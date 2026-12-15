import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api';
import { CheckCircle2, Clock3, FileCheck2, Paperclip, Plus, RefreshCw, Search, XCircle } from 'lucide-react';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const departments = [['deptHead', 'Department Head'], ['library', 'Library'], ['finance', 'Finance'], ['property', 'Property'], ['ict', 'ICT'], ['sport', 'Sport'], ['academic', 'Academic'], ['hr', 'HR']];
const formatDate = (value) => value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-';
const statusOf = (item) => displayClearanceStatus(item.overallStatus || item.status || 'Pending');
const normalizeRequest = (item) => ({
  ...item,
  status: displayClearanceStatus(item.status),
  overallStatus: displayClearanceStatus(item.overallStatus),
  approvals: Object.fromEntries(Object.entries(item.approvals || {}).map(([key, approval]) => [key, { ...approval, status: displayClearanceStatus(approval?.status) }])),
});
const isCompleted = (item) => ['Completed', 'Approved'].includes(statusOf(item));
const isPending = (item) => ['Pending', 'Pending Dept Head Approval'].includes(statusOf(item));
const isProgress = (item) => statusOf(item) === 'In Progress';
const isReturned = (item) => statusOf(item) === 'Returned';
const isActive = (item) => ['Pending', 'Pending Dept Head Approval', 'In Progress'].includes(statusOf(item));
const displayStatus = (status) => status === 'Pending Dept Head Approval' ? 'Pending Department Head Approval' : status;
const statusClass = (status) => ['Completed', 'Approved'].includes(status) ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : status === 'Returned' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200';
const StatusIcon = ({ status }) => ['Completed', 'Approved'].includes(status) ? <CheckCircle2 size={13} className="text-emerald-600" /> : status === 'Returned' ? <XCircle size={13} className="text-rose-600" /> : <Clock3 size={13} className="text-amber-600" />;

export default function MyRequests() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [filter, setFilter] = useState('All Status');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const detailsRef = useRef(null);

  const loadRequests = async () => {
    try {
      setLoading(true); setError('');
      const response = await API.get('/employee/me/clearance-status');
      const data = response.data?.clearance || response.data?.clearances || [];
      const next = Array.isArray(data) ? data : [data];
      const normalizedRequests = next.map(normalizeRequest);
      setRequests(normalizedRequests); setSelectedId((current) => normalizedRequests.some((item) => item._id === current) ? current : normalizedRequests[0]?._id || '');
    } catch (requestError) { setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to load your requests.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadRequests(); }, []);

  const filtered = useMemo(() => requests.filter((request) => {
    const text = `${request._id || ''} ${request.clearanceType || request.requestType || ''} ${request.reason || ''}`.toLowerCase();
    const matchesFilter = filter === 'All Status' || (filter === 'Pending' && isPending(request)) || (filter === 'In Progress' && isProgress(request)) || (filter === 'Returned' && isReturned(request)) || (filter === 'Completed' && isCompleted(request));
    return matchesFilter && text.includes(search.toLowerCase());
  }), [filter, requests, search]);
  const selected = requests.find((request) => request._id === selectedId) || filtered[0];
  const activeRequest = requests.find(isActive);

  if (loading) return <Loading />;
  return <div className="mx-auto max-w-7xl space-y-4 pb-6">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="mt-1 text-2xl font-bold text-slate-900">My Requests</h1></div><div className="flex flex-wrap gap-2">{activeRequest && <button type="button" onClick={() => setSelectedId(activeRequest._id)} className="inline-flex items-center gap-2 rounded-md border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700">View Current Clearance</button>}<button type="button" disabled={Boolean(activeRequest)} onClick={() => navigate('/start-clearance')} title={activeRequest ? 'An active clearance already exists' : 'Create a new clearance request'} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"><Plus size={15} /> Create New Clearance Request</button></div></header>
    {error && <div role="alert" className="flex justify-between rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><span>{error}</span><button type="button" onClick={loadRequests} className="font-semibold underline">Retry</button></div>}
     <div className="grid gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(320px,1fr)]"><section className="min-w-0 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3"><h2 className="text-sm font-bold text-slate-800">My Clearance Requests</h2><div className="flex gap-2"><select value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded-md border border-slate-200 bg-white px-2 py-2 text-xs"><option>All Status</option><option>Pending</option><option>In Progress</option><option>Returned</option><option>Completed</option></select><label className="relative"><Search size={14} className="absolute left-2 top-2.5 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search request..." className="w-40 rounded-md border border-slate-200 py-2 pl-7 pr-2 text-xs" /></label></div></div><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[700px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-2.5">Request ID</th><th className="p-2.5">Clearance Type</th><th className="p-2.5">Request Date</th><th className="p-2.5">Last Working Date</th><th className="p-2.5">Current Step</th><th className="p-2.5">Overall Status</th><th className="p-2.5">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((request) => <RequestRow key={request._id} request={request} selected={selected?._id === request._id} onSelect={() => { setSelectedId(request._id); detailsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }} />)}{!filtered.length && <tr><td colSpan="7" className="p-10 text-center text-slate-500">No requests match your filters.</td></tr>}</tbody></table></div><p className="mt-3 text-xs text-slate-500">Showing {filtered.length} of {requests.length} requests</p></section><div ref={detailsRef}><RequestDetails request={selected} navigate={navigate} /></div></div>
     <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><h2 className="flex items-center gap-2 text-sm font-bold text-slate-800"><Plus size={17} className="text-blue-600" /> Create New Clearance Request</h2><div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-md bg-slate-50 p-4"><p className="text-xs text-slate-600">{activeRequest ? 'You already have an active clearance request. Complete it before creating another request.' : 'Start a new clearance request using your employee information and supporting documents.'}</p><button type="button" disabled={Boolean(activeRequest)} onClick={() => navigate('/start-clearance')} className="rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">Submit New Request</button></div></section> </div>;
}

function RequestRow({ request, selected, onSelect }) { const status = statusOf(request); const current = departments.find(([key]) => !['Approved', 'Completed'].includes(request.approvals?.[key]?.status)); const step = current?.[1] || 'Completed'; return <tr className={selected ? 'bg-blue-50/50' : ''}><td className="p-2.5 font-semibold text-blue-700">{String(request._id).slice(-10).toUpperCase()}</td><td className="p-2.5">{request.clearanceType || request.requestType || 'Employee Clearance'}</td><td className="p-2.5">{formatDate(request.requestDate || request.createdAt)}</td><td className="p-2.5">{formatDate(request.effectiveSeparationDate)}</td><td className="p-2.5"><span className="flex items-center gap-1"><StatusIcon status={request.approvals?.[current?.[0]]?.status || status} />{step}</span></td><td className="p-2.5"><span className={`rounded border px-2 py-1 text-[10px] font-semibold ${statusClass(status)}`}>{displayStatus(status)}</span></td><td className="p-2.5"><button type="button" onClick={onSelect} className="rounded border border-blue-200 px-2 py-1 font-semibold text-blue-700 hover:bg-white">View Details</button></td></tr>; }
function RequestDetails({ request, navigate }) { if (!request) return <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm"><h2 className="text-sm font-bold text-slate-800">Request Details</h2><p className="mt-4 text-sm text-slate-500">Select a request to view its details.</p></section>; const status = statusOf(request); return <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 pb-3"><h2 className="text-sm font-bold text-slate-800">Request Details</h2><span className={`rounded border px-2 py-1 text-[10px] font-semibold ${statusClass(status)}`}>{displayStatus(status)}</span></div><div className="mt-3 space-y-2 text-xs"><Detail label="Request ID" value={request._id} /><Detail label="Clearance Type" value={request.clearanceType || request.requestType || 'Employee Clearance'} /><Detail label="Request Date" value={formatDate(request.requestDate || request.createdAt)} /><Detail label="Last Working Date" value={formatDate(request.effectiveSeparationDate)} /><Detail label="Reason" value={request.reason || '-'} /><Detail label="Additional Note" value={request.additionalInfo || request.remarks || '-'} /></div>{request.supportingDocuments?.length > 0 && <div className="mt-4 border-t border-slate-100 pt-3"><p className="mb-2 text-xs font-bold text-slate-700">Supporting Documents</p><div className="space-y-2">{request.supportingDocuments.map((document) => <a key={document.path} href={document.path} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-xs font-medium text-blue-700 hover:underline"><Paperclip size={13} />{document.originalName}</a>)}</div></div>}<div className="mt-4 border-t border-slate-100 pt-3"><p className="mb-2 text-xs font-bold text-slate-700">Department Verification Progress</p>{departments.map(([key, name]) => { const approval = request.approvals?.[key] || {}; return <div key={key} className="flex items-center justify-between border-b border-slate-50 py-1.5 text-xs"><span>{name}</span><span className="flex items-center gap-1 font-semibold"><StatusIcon status={approval.status} />{approval.status || 'Pending'}</span></div>; })}</div>{status === 'Completed' && <button type="button" onClick={() => navigate('/certificate')} className="mt-4 w-full rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white"><FileCheck2 className="mr-1 inline" size={14} /> View Clearance / Certificate</button>}</section>; }
const Detail = ({ label, value }) => <div className="flex gap-2"><span className="w-32 shrink-0 font-semibold text-slate-500">{label}</span><span className="font-medium text-slate-700">: {value}</span></div>;
const Loading = () => <div className="rounded-lg border border-slate-200 bg-white p-12 text-center text-sm text-slate-500"><RefreshCw className="mx-auto mb-3 animate-spin text-blue-600" />Loading requests...</div>;
