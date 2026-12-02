import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';
import { Check, CheckCircle2, Clock3, Eye, FileCheck2, FileText, History, RefreshCw, X, XCircle } from 'lucide-react';

const departments = [['deptHead', 'Department Head'], ['library', 'Library'], ['finance', 'Finance'], ['property', 'Property'], ['ict', 'ICT'], ['sport', 'Sport'], ['academic', 'Academic'], ['hr', 'HR']];
const approvedStatuses = ['Approved', 'Completed', 'Cleared'];
const formatDate = (value) => value ? new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-';
const isApproved = (status) => approvedStatuses.includes(status);
const isRejected = (status) => ['Rejected', 'Returned', 'RETURNED', 'REJECTED'].includes(status);
const displayStatus = (status) => ({
  PENDING_DEPARTMENT_HEAD: 'Waiting for Department Head Approval',
  DEPARTMENT_HEAD_APPROVED: 'Department Head Approved - Clearance Forwarded',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  RETURNED: 'Returned',
  REJECTED: 'Returned',
  'Pending Dept Head Approval': 'Waiting for Department Head Approval',
}[status] || displayClearanceStatus(status));
const statusStyle = (status) => isApproved(status) ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : isRejected(status) ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-700 border-amber-200';
const StatusIcon = ({ status, size = 16 }) => isApproved(status) ? <CheckCircle2 size={size} className="text-emerald-600" /> : isRejected(status) ? <XCircle size={size} className="text-rose-600" /> : <Clock3 size={size} className="text-amber-600" />;

export default function MyClearance() {
  const navigate = useNavigate();
  const [clearances, setClearances] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [resubmittingDepartment, setResubmittingDepartment] = useState(null);
  const [showRemark, setShowRemark] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedDepartmentKey, setSelectedDepartmentKey] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true); setError('');
      const [clearanceResponse, profileResponse] = await Promise.all([API.get('/employee/me/clearance-status'), API.get('/employee/me/profile')]);
      const records = clearanceResponse.data?.clearance || clearanceResponse.data?.clearances || [];
      setClearances(Array.isArray(records) ? records : [records]); setProfile(profileResponse.data?.employee || {});
    } catch (requestError) { setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Failed to load clearance information.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { loadData(); }, []);

  const clearance = clearances[0];
  const approvals = clearance?.approvals || {};
  const verificationRows = useMemo(() => departments.map(([key, name]) => {
    const approval = approvals[key] || { status: 'Pending', reason: '', approvedAt: null };
    return { key, name, ...approval, status: displayClearanceStatus(approval.status) };
  }), [approvals]);
  const completedCount = verificationRows.filter((item) => isApproved(item.status)).length;
  const progress = clearance ? Math.round((completedCount / verificationRows.length) * 100) : 0;
  const overallStatus = clearance?.overallStatus || clearance?.status || 'Pending';
  const employee = profile || {};
  const account = employee.userId || {};
  const latestRemark = clearance?.remarks || verificationRows.find((item) => isRejected(item.status) && item.reason)?.reason || '';
  const completedDate = clearance?.completedAt || approvals.hr?.approvedAt || (overallStatus === 'Completed' ? clearance?.updatedAt : null);
  const returnedDepartments = verificationRows.filter((item) => isRejected(item.status));
  const selectedDepartment = verificationRows.find((item) => item.key === selectedDepartmentKey) || verificationRows[0] || null;
  const handleResubmit = async (departmentKey) => {
    const department = returnedDepartments.find((item) => item.key === departmentKey);
    if (!department) {
      setError('Choose a department that returned this clearance.');
      return;
    }
    try {
      setResubmittingDepartment(departmentKey);
      setError('');
      setSuccess('');
      await API.post(`/employee/me/clearance/${clearance._id}/resubmit`, { departmentKey });
      setSuccess(`${department.name} clearance resubmitted successfully.`);
      setSelectedDepartmentKey(null);
      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to resubmit clearance.');
    } finally {
      setResubmittingDepartment(null);
    }
  };

  if (loading) return <div className="rounded-lg border border-slate-200 bg-white p-12 text-center text-sm text-slate-500"><RefreshCw className="mx-auto mb-3 animate-spin text-blue-600" />Loading clearance information...</div>;
  if (error) return <div className="rounded-lg border border-rose-200 bg-rose-50 p-8 text-center"><p className="font-semibold text-rose-700">{error}</p><button type="button" onClick={loadData} className="mt-4 inline-flex items-center gap-2 rounded-md bg-rose-600 px-3 py-2 text-xs font-semibold text-white"><RefreshCw size={14} /> Try again</button></div>;
  if (!clearance) return <div className="rounded-lg border border-slate-200 bg-white p-10 text-center"><FileText className="mx-auto text-slate-300" size={40} /><h2 className="mt-3 text-lg font-bold text-slate-800">No active clearance request</h2><p className="mt-1 text-sm text-slate-500">Start a clearance request to track department verification here.</p><button type="button" onClick={() => navigate('/start-clearance')} className="mt-5 inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white"><FileCheck2 size={14} /> Start New Clearance</button></div>;

  return <div className="mx-auto max-w-7xl space-y-4 pb-6">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><h1 className="mt-1 text-2xl font-bold text-slate-900">My Clearance</h1></div><button type="button" onClick={loadData} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-blue-300"><RefreshCw size={14} /> Refresh</button></div>
    {success && <div role="status" aria-live="polite" className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="grid gap-4 text-xs sm:grid-cols-2 lg:grid-cols-5"><Info label="Clearance ID" value={clearance._id} accent /><Info label="Employee ID" value={employee.employeeId || 'N/A'} /><Info label="Full Name" value={account.name || 'N/A'} /><Info label="Department" value={employee.department?.dep_name || 'N/A'} /><Info label="Position" value={employee.designation || employee.position || 'Employee'} /><Info label="Clearance Reason" value={clearance.reason || 'N/A'} /><Info label="Request Date" value={formatDate(clearance.requestDate || clearance.createdAt)} /><Info label="Last Working Date" value={formatDate(clearance.effectiveSeparationDate)} /><div><p className="text-[10px] font-semibold uppercase text-slate-500">Overall Status</p><span className={`mt-1 inline-flex rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase ${statusStyle(overallStatus)}`}>{displayStatus(overallStatus)}</span>{overallStatus === 'RETURNED' || overallStatus === 'Rejected' || overallStatus === 'REJECTED' ? <p className="mt-1 text-[10px] text-rose-600">Reason: {latestRemark || 'Please review the remarks.'}</p> : null}</div></div></section>
    <div className="grid gap-4 xl:grid-cols-[1.15fr_1fr]"><section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><SectionTitle icon={FileCheck2} title="Clearance Progress" /><div className="mt-6 flex items-start overflow-x-auto pb-2">{[['Request Submitted', clearance.requestDate || clearance.createdAt, true], ...verificationRows.map((item) => [item.name, item.approvedAt, isApproved(item.status)]), ['HR Final Review', approvals.hr?.approvedAt, overallStatus === 'Completed']].map(([label, date, done], index, items) => <React.Fragment key={`${label}-${index}`}><div className="min-w-[78px] flex-1 text-center"><span className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full ${done ? 'bg-emerald-500 text-white' : 'bg-slate-100 text-slate-400'}`}>{done ? <Check size={15} /> : <Clock3 size={14} />}</span><p className="mt-2 text-[10px] font-semibold text-slate-700">{label}</p><p className="mt-1 text-[9px] text-slate-400">{formatDate(date)}</p></div>{index < items.length - 1 && <span className={`mt-3 h-0.5 min-w-4 flex-1 ${done ? 'bg-emerald-400' : 'bg-slate-200'}`} />}</React.Fragment>)}</div><div className="mt-3 flex items-center gap-3"><div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-blue-600 transition-all" style={{ width: `${progress}%` }} /></div><strong className="text-xs text-slate-700">{progress}%</strong></div>{latestRemark && <div className="mt-4 flex items-start justify-between gap-3 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"><p>{latestRemark}</p><button type="button" onClick={() => setShowRemark(true)} className="shrink-0 font-semibold underline">View Remark</button></div>}</section>
      <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><SectionTitle icon={FileCheck2} title="Department Verification Status" /><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[480px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-2.5">Department</th><th className="p-2.5">Status</th><th className="p-2.5">Remark</th><th className="p-2.5">Date</th></tr></thead><tbody className="divide-y divide-slate-100">{verificationRows.map((item) => <tr key={item.key}><td className="p-2.5 font-semibold text-slate-700">{item.name}</td><td className="p-2.5"><span className="inline-flex items-center gap-1 font-semibold"><StatusIcon status={item.status} size={13} />{item.status}</span></td><td className="max-w-[150px] truncate p-2.5 text-slate-500" title={item.reason}>{item.reason || '-'}</td><td className="p-2.5 text-slate-500">{formatDate(item.approvedAt)}</td></tr>)}</tbody></table></div></section></div>
    <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><SectionTitle icon={Eye} title="Actions" /><div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => { setSelectedDepartmentKey(returnedDepartments[0]?.key || verificationRows[0]?.key || null); setShowDetails(true); }} className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700"><Eye size={14} /> View Clearance Details</button><button type="button" onClick={() => setShowRemark(true)} disabled={!latestRemark} className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50"><FileText size={14} /> View Remarks</button><button type="button" onClick={() => setShowHistory(true)} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"><History size={14} /> Verification History</button></div></section>
    <div className="grid gap-4 lg:grid-cols-2"><section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><SectionTitle icon={History} title="Clearance History" /><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[620px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-2.5">Clearance ID</th><th className="p-2.5">Request Date</th><th className="p-2.5">Reason</th><th className="p-2.5">Completed Date</th><th className="p-2.5">Status</th><th className="p-2.5">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{clearances.map((item) => <tr key={item._id}><td className="p-2.5 font-semibold text-blue-700">{String(item._id).slice(-10)}</td><td className="p-2.5">{formatDate(item.requestDate || item.createdAt)}</td><td className="p-2.5">{item.reason || '-'}</td><td className="p-2.5">{formatDate(item.completedAt || item.approvals?.hr?.approvedAt || ((item.overallStatus || item.status) === 'Completed' ? item.updatedAt : null))}</td><td className="p-2.5"><span className={`rounded border px-2 py-1 text-[10px] font-semibold ${statusStyle(item.overallStatus || item.status)}`}>{displayStatus(item.overallStatus || item.status)}</span></td><td className="p-2.5"><button type="button" onClick={() => setShowDetails(true)} className="font-semibold text-blue-700">View Details</button></td></tr>)}</tbody></table></div></section><section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><SectionTitle icon={FileCheck2} title="Clearance Certificate" />{overallStatus === 'Completed' ? <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 p-6 text-center"><CheckCircle2 className="mx-auto text-emerald-600" /><p className="mt-2 text-sm font-semibold text-emerald-800">Your clearance is completed and the certificate is ready.</p><button type="button" onClick={() => navigate('/certificate')} className="mt-4 inline-flex items-center gap-2 rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"><FileCheck2 size={14} /> View Certificate</button></div> : <div className="mt-3 rounded-md bg-slate-50 p-6 text-center text-sm text-slate-500"><Clock3 className="mx-auto text-slate-400" /><p className="mt-2">The certificate will be available after all required verifications are completed.</p></div>}</section></div>
    {showRemark && <Dialog title="Clearance Remarks" onClose={() => setShowRemark(false)}><p className="text-sm text-slate-600">{latestRemark || 'There are no remarks for this clearance.'}</p></Dialog>}
    {showDetails && <Dialog title="Clearance Details" onClose={() => setShowDetails(false)} size="wide"><div className="space-y-4"><div className="grid gap-3 text-sm sm:grid-cols-2"><Info label="Clearance ID" value={clearance._id} accent /><Info label="Type" value={clearance.clearanceType || clearance.requestType || 'Employee Clearance'} /><Info label="Reason" value={clearance.reason} /><Info label="Request Date" value={formatDate(clearance.requestDate || clearance.createdAt)} /><Info label="Last Working Date" value={formatDate(clearance.effectiveSeparationDate)} /><Info label="Overall Status" value={displayStatus(overallStatus)} /></div><div className="rounded-lg border border-slate-200 bg-slate-50 p-3"><h3 className="mb-2 text-sm font-bold text-slate-800">Department Decisions</h3><div className="grid gap-2 md:grid-cols-2">{verificationRows.map((item) => <div key={item.key} className="rounded-md border border-slate-200 bg-white p-3"><button type="button" onClick={() => setSelectedDepartmentKey(item.key)} className="w-full text-left"><div className="flex items-center justify-between gap-3"><span className="text-sm font-semibold text-slate-800">{item.name}</span><span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${statusStyle(item.status)}`}>{item.status}</span></div><p className="mt-2 text-[11px] text-slate-500">{item.reason || 'No remark provided.'}</p></button>{isRejected(item.status) && <button type="button" disabled={resubmittingDepartment === item.key} onClick={() => handleResubmit(item.key)} className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-700 disabled:cursor-wait disabled:opacity-50"><RefreshCw size={12} className={resubmittingDepartment === item.key ? 'animate-spin' : ''} />{resubmittingDepartment === item.key ? 'Resubmitting...' : `Resubmit ${item.name}`}</button>}</div>)}</div></div>{selectedDepartment && <div className="rounded-lg border border-slate-200 bg-white p-3"><div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-semibold uppercase text-slate-500">Selected Department</p><h4 className="text-base font-bold text-slate-900">{selectedDepartment.name}</h4></div><span className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold ${statusStyle(selectedDepartment.status)}`}>{selectedDepartment.status}</span></div><div className="mt-3 grid gap-2 text-sm sm:grid-cols-2"><div><p className="text-[10px] font-semibold uppercase text-slate-500">Decision Date</p><p className="mt-1 text-slate-700">{formatDate(selectedDepartment.approvedAt)}</p></div><div><p className="text-[10px] font-semibold uppercase text-slate-500">Remark</p><p className="mt-1 text-slate-700">{selectedDepartment.reason || 'No remark provided.'}</p></div></div>{isRejected(selectedDepartment.status) && <div className="mt-3 rounded-md border border-rose-200 bg-rose-50 p-2 text-xs text-rose-700">This department returned the request. Resubmit using that department's button above after the issue is corrected.</div>}</div>}</div></Dialog>}
    {showHistory && <Dialog title="Verification History" onClose={() => setShowHistory(false)}><div className="space-y-2">{verificationRows.map((item) => <div key={item.key} className="flex items-center justify-between border-b border-slate-100 py-2 text-sm"><span className="font-semibold text-slate-700">{item.name}</span><span className="flex items-center gap-1"><StatusIcon status={item.status} size={14} />{item.status} <span className="text-xs text-slate-400">{formatDate(item.approvedAt)}</span></span></div>)}</div></Dialog>}
  </div>;
}

const Info = ({ label, value, accent }) => <div><p className="text-[10px] font-semibold uppercase text-slate-500">{label}</p><p className={`mt-1 truncate font-semibold ${accent ? 'text-blue-700' : 'text-slate-800'}`} title={value}>{value || '-'}</p></div>;
const SectionTitle = ({ icon: Icon, title }) => <div className="flex items-center gap-2 border-b border-slate-100 pb-3"><Icon size={17} className="text-blue-600" /><h2 className="text-sm font-bold text-slate-800">{title}</h2></div>;
const Dialog = ({ title, onClose, children, size = 'md' }) => <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-200/55 p-4" role="dialog" aria-modal="true"><div className={`w-full rounded-xl border border-slate-200 bg-white/95 p-5 shadow-2xl backdrop-blur-sm ${size === 'wide' ? 'max-w-4xl' : 'max-w-xl'} max-h-[88vh] overflow-hidden`}><div className="flex items-center justify-between border-b border-slate-100 pb-3"><h2 className="font-bold text-slate-900">{title}</h2><button type="button" onClick={onClose} aria-label="Close" className="rounded-full p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button></div><div className="mt-4 max-h-[70vh] overflow-y-auto pr-1">{children}</div><button type="button" onClick={onClose} className="mt-5 w-full rounded-md bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700">Close</button></div></div>;
