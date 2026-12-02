import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Eye, RefreshCw, Search, X, XCircle } from 'lucide-react';
import API from '../../utils/api.jsx';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const tabs = ['All Requests', 'Pending', 'Approved', 'Returned', 'Completed'];
const recordItems = [
  'Course / Teaching Assignment',
  'Grade Submission',
  'Exam / Assessment Records',
  'Student Academic Records',
  'Thesis / Project Supervision',
  'Research / Academic Responsibilities',
  'Department Academic Documents',
  'Other Academic Obligations',
];

const nameOf = (request) => request.employee?.name || request.employeeId?.userId?.name || 'N/A';
const idOf = (request) => request.employee?.employeeId || request.employeeId?.employeeId || 'N/A';
const statusOf = (request) => displayClearanceStatus(request.approvals?.academic?.status || request.status || request.overallStatus || 'Pending');
const dateOf = (value) => value ? new Date(value).toLocaleDateString() : '-';

export default function AcademicClearance() {
  const navigate = useNavigate();
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState('Pending');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [comment, setComment] = useState('');
  const [checks, setChecks] = useState({ record: true, grade: false, supervision: false, other: false, clear: true });
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get('/academic/requests');
      setRequests(response.data?.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Failed to load clearance requests.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => requests.filter((request) => (
    (tab === 'All Requests' || statusOf(request) === tab)
    && `${nameOf(request)} ${idOf(request)}`.toLowerCase().includes(query.toLowerCase())
  )), [query, requests, tab]);

  const openDetails = async (request) => {
    try {
      const response = await API.get(`/academic/requests/${request._id}`);
      const detail = response.data?.data || request;
      setSelected(detail);
      setComment(detail.approvals?.academic?.reason || '');
      setChecks({ record: true, grade: false, supervision: false, other: false, clear: true });
    } catch (requestError) {
      setError(requestError.response?.data?.error || 'Unable to load request details.');
    }
  };

  const decide = async (decision) => {
    if (!selected || (decision === 'Approved' && (!checks.record || checks.grade || checks.supervision || checks.other || !checks.clear))) return;
    try {
      setWorking(true);
      setError('');
      await API.put(`/academic/decision/${selected._id}`, { decision, comments: comment });
      setSelected(null);
      setSuccess(decision === 'Approved'
        ? 'Clearance request approved successfully.'
        : 'Clearance request returned successfully.');
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to update clearance.');
    } finally {
      setWorking(false);
    }
  };

  return (
    <div className="min-h-full bg-slate-100 p-4 text-slate-900 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3">
          <div><p className="text-xs text-blue-600">Academic Affairs / Clearance Requests</p><h1 className="mt-1 text-xl font-bold">Academic Affairs Clearance Requests</h1></div>
          <button type="button" onClick={load} className="inline-flex items-center gap-2 rounded border bg-white px-3 py-2 text-xs"><RefreshCw size={14} /> Refresh</button>
        </header>
        {error && <div className="rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
        {success && <div className="rounded border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
        <div className="flex flex-wrap gap-2">
          {tabs.map((item) => <button type="button" key={item} onClick={() => setTab(item)} className={`rounded px-3 py-2 text-xs font-semibold ${tab === item ? 'bg-blue-600 text-white' : 'bg-white text-slate-600'}`}>{item}</button>)}
          <label className="ml-auto flex items-center gap-2 rounded border bg-white px-3 py-2 text-xs"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employee..." className="w-40 outline-none" /></label>
        </div>
        <section className="overflow-hidden rounded-lg border bg-white shadow-sm">
          <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">Request ID</th><th className="p-3">Employee</th><th className="p-3">Department</th><th className="p-3">Request Date</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead><tbody className="divide-y">
            {loading ? <tr><td colSpan="6" className="p-10 text-center">Loading...</td></tr> : filtered.map((request) => <tr key={request._id}><td className="p-3 font-mono text-blue-700">{String(request._id).slice(-10).toUpperCase()}</td><td className="p-3 font-semibold">{nameOf(request)}<span className="block text-[10px] font-normal text-slate-500">{idOf(request)}</span></td><td className="p-3">{request.department || request.departmentId?.dep_name || 'N/A'}</td><td className="p-3">{dateOf(request.requestDate || request.createdAt)}</td><td className="p-3"><span className="rounded border border-amber-200 bg-amber-50 px-2 py-1 text-amber-700">{statusOf(request)}</span></td><td className="p-3"><button type="button" onClick={() => openDetails(request)} className="inline-flex items-center gap-1 rounded bg-blue-600 px-3 py-1.5 font-semibold text-white"><Eye size={14} /> View</button></td></tr>)}
            {!loading && !filtered.length && <tr><td colSpan="6" className="p-10 text-center text-slate-500">No requests found.</td></tr>}
          </tbody></table></div>
        </section>
        {selected && <DetailPanel request={selected} comment={comment} setComment={setComment} checks={checks} setChecks={setChecks} working={working} close={() => setSelected(null)} decide={decide} navigate={navigate} />}
      </div>
    </div>
  );
}

function DetailPanel({ request, comment, setComment, checks, setChecks, working, close, decide, navigate }) {
  const approval = request.approvals?.academic || {};
  const isApproved = String(approval.status || statusOf(request)).toLowerCase() === 'approved';
  const setCheck = (key, value) => setChecks((current) => ({ ...current, [key]: value }));
  const openAcademicRecords = () => navigate(`/academic-dashboard/departments?employeeId=${encodeURIComponent(idOf(request))}`);

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 p-4"><div className="mx-auto max-w-6xl rounded-xl bg-white shadow-2xl">
      <div className="flex items-center justify-between border-b p-4"><div><p className="text-xs font-semibold text-blue-600">Academic Affairs Clearance Request</p><h2 className="text-lg font-bold">{nameOf(request)}</h2><p className="text-xs text-slate-500">Request ID: {request._id}</p></div><button type="button" onClick={close} aria-label="Close" className="rounded p-2 text-slate-500"><X size={18} /></button></div>
      <div className="grid gap-4 p-4 lg:grid-cols-[220px_1fr_260px]">
        <section className="rounded border p-4"><h3 className="mb-3 text-sm font-bold">Employee Information</h3><Info label="Employee ID" value={idOf(request)} /><Info label="Employee Name" value={nameOf(request)} /><Info label="Department" value={request.department || request.departmentId?.dep_name} /><Info label="Campus" value={request.campus || request.employeeId?.campus} /><Info label="Request Date" value={dateOf(request.requestDate || request.createdAt)} /></section>
        <section className="rounded border p-4"><div className="mb-2 flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-bold">Department Record</h3><button type="button" onClick={openAcademicRecords} className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"><Eye size={13} /> Check Academic Records</button></div><p className="mb-3 text-xs text-slate-500">System automatically loads records from the department module.</p>{recordItems.map((item, index) => <div key={item} className="flex items-center justify-between border-b py-2 text-xs"><span>{item}</span><span className={`flex items-center gap-1 ${approval.status === 'Rejected' && index === 2 ? 'text-rose-700' : 'text-emerald-700'}`}>{approval.status === 'Rejected' && index === 2 ? <XCircle size={13} /> : <CheckCircle2 size={13} />}{approval.status === 'Rejected' && index === 2 ? 'Outstanding' : 'Cleared'}</span></div>)}</section>
        <section className="rounded border p-4"><h3 className="mb-2 text-sm font-bold">Verification</h3><Check label="Record checked" value={checks.record} onChange={(value) => setCheck('record', value)} /><Check label="Pending grade submission" value={checks.grade} onChange={(value) => setCheck('grade', value)} /><Check label="Pending supervision" value={checks.supervision} onChange={(value) => setCheck('supervision', value)} /><Check label="Other obligation" value={checks.other} onChange={(value) => setCheck('other', value)} /><Check label="No outstanding obligation" value={checks.clear} onChange={(value) => setCheck('clear', value)} /><label className="mt-3 block text-xs font-semibold">Remarks<textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={4} className="mt-2 w-full rounded border p-2 text-xs font-normal" placeholder="Add remarks..." /></label></section>
      </div>
      <div className="flex flex-wrap justify-end gap-2 border-t bg-slate-50 p-4"><button type="button" onClick={close} className="rounded border bg-white px-4 py-2 text-xs font-semibold">View</button>{!isApproved && <><button type="button" disabled={working} onClick={() => decide('Returned')} className="inline-flex items-center gap-2 rounded border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700"><XCircle size={15} /> Returned</button><button type="button" disabled={working || !checks.record || checks.grade || checks.supervision || checks.other || !checks.clear} onClick={() => decide('Approved')} className="inline-flex items-center gap-2 rounded bg-emerald-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"><CheckCircle2 size={15} /> Approve</button></>}</div>
    </div></div>
  );
}

const Check = ({ label, value, onChange }) => <label className="flex gap-2 border-b border-slate-100 py-2.5 text-xs"><input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} />{label}</label>;
const Info = ({ label, value }) => <p className="mb-2 text-xs"><span className="inline-block w-24 font-semibold text-slate-500">{label}</span>: {value || '-'}</p>;
