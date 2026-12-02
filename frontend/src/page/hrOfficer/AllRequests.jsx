import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, ChevronDown, ChevronUp, Eye, Plus, RefreshCw, Search } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import API from '../../utils/api.jsx';
import { formatDate, getStatusBadgeClass } from '../../utils/HRHelper';
import CreateRequest from './CreateRequest.jsx';

const tabs = ['All Requests', 'Pending', 'Approved', 'Returned', 'Completed'];
const displayHRStatus = (status) => status === 'Rejected' ? 'Returned' : status;
const officeApprovals = [
  ['Department Head', 'deptHead'],
  ['Library', 'library'],
  ['Finance', 'finance'],
  ['Property', 'property'],
  ['ICT', 'ict'],
  ['Sport', 'sport'],
  ['Academic', 'academic'],
  ['HR Final Approval', 'hr'],
];

const getOfficeStatus = (request, key) => {
  const status = request.approvals?.[key]?.status || 'Pending';
  return displayHRStatus(status);
};

export default function AllRequests() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [requests, setRequests] = useState([]);
  const [activeTab, setActiveTab] = useState(searchParams.get('status') || 'All Requests');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [expandedRequest, setExpandedRequest] = useState(null);

  const loadRequests = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get('/hr/clearances?source=all');
      const clearances = response.data?.clearances || response.data?.data || [];
      setRequests(clearances.map((request) => ({ ...request, status: displayHRStatus(request.status) })));
    }
    catch (requestError) { setError(requestError.response?.data?.error || 'Unable to load HR clearance requests.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadRequests(); }, []);

  const filteredRequests = useMemo(() => requests.filter((request) => {
    const searchable = `${request.employeeName} ${request.employeeCode} ${request.department}`.toLowerCase();
    return searchable.includes(search.toLowerCase()) && (activeTab === 'All Requests' || request.status === activeTab);
  }), [activeTab, requests, search]);

  const openDetails = (request) => navigate(`/hr-dashboard/decision/${request._id}`);

  return <div className="space-y-6">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end"><div><h1 className="mt-1 text-2xl font-bold text-slate-900">HR Clearance - All Requests</h1></div><div className="flex gap-2"><button type="button" onClick={() => setShowCreateForm((current) => !current)} className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"><Plus size={16} />{showCreateForm ? 'Close Form' : 'Create Request'}</button><button type="button" onClick={loadRequests} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:border-teal-500 disabled:opacity-60"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} />Refresh</button></div></div>
    {error && <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} />{error}</div>}
    {success && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={17} />{success}</div>}
    {showCreateForm && <CreateRequest embedded onCancel={() => setShowCreateForm(false)} onCreated={() => { setShowCreateForm(false); setSuccess('Clearance request created successfully.'); loadRequests(); }} />}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"><div className="flex flex-col gap-3 border-b border-slate-100 p-5 lg:flex-row lg:items-center"><div className="flex flex-wrap gap-2">{tabs.map((tab) => <button type="button" key={tab} onClick={() => setActiveTab(tab)} className={`rounded-lg px-3 py-2 text-xs font-semibold ${activeTab === tab ? 'bg-teal-700 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{tab}</button>)}</div><label className="ml-auto flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-400"><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search employee..." className="w-full bg-transparent text-slate-700 outline-none sm:w-52" /></label></div>
      {loading ? <div className="space-y-3 p-5">{[1, 2, 3, 4].map((item) => <div key={item} className="h-14 animate-pulse rounded-lg bg-slate-100" />)}</div> : filteredRequests.length === 0 ? <div className="p-16 text-center text-sm text-slate-500">{requests.length === 0 ? 'No clearance requests found.' : 'No clearance requests match your search or selected status.'}</div> : <div className="overflow-x-auto"><table className="min-w-[980px] w-full text-left text-sm text-slate-600"><thead className="bg-slate-100 text-xs uppercase tracking-wider text-slate-500"><tr><th className="p-4">No</th><th className="p-4">Employee</th><th className="p-4">Department</th><th className="p-4">Request Date</th><th className="p-4">HR Status</th><th className="p-4">Workflow Progress</th><th className="p-4 text-right">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredRequests.map((request, index) => {
        const completedOffices = officeApprovals.filter(([, key]) => ['Approved', 'Cleared', 'Completed'].includes(getOfficeStatus(request, key))).length;
        const isExpanded = expandedRequest === request._id;
        return <React.Fragment key={request._id}>
          <tr className="hover:bg-teal-50/40"><td className="p-4 text-slate-400">{index + 1}</td><td className="p-4 font-semibold text-slate-800">{request.employeeName || 'N/A'}<span className="mt-1 block text-xs font-normal text-slate-400">{request.employeeCode}</span></td><td className="p-4">{request.department || 'N/A'}</td><td className="p-4 whitespace-nowrap">{formatDate(request.requestDate || request.createdAt)}</td><td className="p-4"><span className={`rounded-full border px-2.5 py-1 text-xs ${getStatusBadgeClass(request.status || 'Pending')}`}>{request.status || 'Pending'}</span></td><td className="p-4"><button type="button" onClick={() => setExpandedRequest(isExpanded ? null : request._id)} aria-expanded={isExpanded} className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-teal-500"><span>{completedOffices}/{officeApprovals.length} approvals complete</span>{isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</button></td><td className="p-4 text-right"><button type="button" onClick={() => openDetails(request)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700"><Eye size={14} />View detail</button></td></tr>
          {isExpanded && <tr><td colSpan="7" className="bg-slate-50 px-4 py-3"><div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{officeApprovals.map(([office, key]) => { const officeStatus = getOfficeStatus(request, key); return <div key={key} className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2"><span className="text-xs font-medium text-slate-600">{office}</span><span className={`rounded-full border px-2 py-0.5 text-[11px] ${getStatusBadgeClass(officeStatus)}`}>{officeStatus}</span></div>; })}</div></td></tr>}
        </React.Fragment>;
      })}</tbody></table></div>}
    </section>
  </div>;
}
