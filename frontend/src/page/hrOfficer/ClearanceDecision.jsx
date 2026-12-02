import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, RotateCcw } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import API from '../../utils/api.jsx';
import { formatDate, getStatusBadgeClass } from '../../utils/HRHelper';

const approvalDepartments = [
  ['Department Head', 'deptHead'],
  ['Library', 'library'],
  ['Finance', 'finance'],
  ['Property', 'property'],
  ['ICT', 'ict'],
  ['Sport', 'sport'],
  ['Academic', 'academic'],
  ['HR', 'hr'],
];
const displayHRStatus = (status) => status === 'Rejected' ? 'Returned' : status;

export default function ClearanceDecision() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [remarks, setRemarks] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadRequest = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get(`/clearance/${id}`);
      const loaded = response.data?.clearance || response.data?.data;
      if (!loaded) throw new Error('Clearance request not found.');
      setRequest(loaded);
      setRemarks(loaded.approvals?.hr?.reason || '');
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.message || 'Unable to load clearance request.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadRequest(); }, [id]);

  const submitDecision = async (decision) => {
    try {
      setActionLoading(true);
      setError('');
      setSuccess('');
      await API.post('/hr/decision', { clearanceId: id, decision, comments: remarks.trim() });
      setSuccess(`HR clearance ${decision === 'Approve' ? 'approved' : 'returned'} successfully.`);
      await loadRequest();
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to update the HR decision.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) return <div className="rounded-xl bg-white p-8 text-center text-slate-500">Loading clearance request...</div>;
  if (!request) return <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-700">{error || 'Clearance request not found.'}</div>;

  const employee = request.employeeId || {};
  const user = employee.userId || {};
  const status = displayHRStatus(request.approvals?.hr?.status || request.status || 'Pending');
  const approvalRows = approvalDepartments.map(([department, key]) => ({
    department,
    ...request.approvals?.[key],
  }));

  return (
    <div className="min-h-full space-y-6">
      <div>
        <button type="button" onClick={() => navigate('/hr-dashboard/requests')} className="text-sm font-semibold text-teal-700 hover:text-teal-900">
          Back to HR requests
        </button>
        <h1 className="mt-3 text-2xl font-bold text-slate-900">HR Clearance Decision</h1>
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          <AlertCircle size={17} />
          {error}
        </div>
      )}
      {success && <div role="status" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={17} />{success}</div>}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-teal-700">HR decision</p>
            <h2 className="mt-2 text-xl font-bold text-slate-900">{user.name || request.employeeName || 'Unknown employee'}</h2>
            <p className="text-sm text-slate-500">
              {employee.employeeId || request.employeeCode || 'N/A'} - {request.departmentId?.dep_name || request.department || 'N/A'}
            </p>
          </div>
          <span className={`rounded-full border px-3 py-1 text-sm ${getStatusBadgeClass(status)}`}>{status}</span>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 sm:grid-cols-3">
          <p><span className="text-slate-400">Reason:</span><br />{request.reason || request.approvals?.deptHead?.reason || 'No reason recorded.'}</p>
          <p><span className="text-slate-400">Request date:</span><br />{formatDate(request.requestDate || request.createdAt)}</p>
          <p><span className="text-slate-400">HR remarks:</span><br />{request.approvals?.hr?.reason || 'No remarks yet.'}</p>
        </div>

        <section className="mt-6 rounded-xl border border-slate-200">
          <div className="border-b border-slate-200 px-4 py-3">
            <h3 className="text-sm font-bold text-slate-900">Department Clearance Information</h3>
            <p className="mt-1 text-xs text-slate-500">Review each department approval before making the final HR decision.</p>
          </div>
          <div className="divide-y divide-slate-100">
            {approvalRows.map((approval) => {
              const approvalStatus = displayHRStatus(approval.status || 'Pending');
              const hasRemark = Boolean(approval.reason?.trim());
              return (
                <div key={approval.department} className="grid gap-3 px-4 py-4 sm:grid-cols-[1.2fr_1fr_1.5fr] sm:items-center">
                  <p className="text-sm font-semibold text-slate-800">{approval.department}</p>
                  <div>
                    <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${getStatusBadgeClass(approvalStatus)}`}>
                      {approvalStatus}
                    </span>
                    <p className="mt-1 text-[11px] text-slate-400">
                      {approval.approvedAt ? `Updated ${formatDate(approval.approvedAt)}` : 'Not updated yet'}
                    </p>
                  </div>
                  <p className={`text-xs ${hasRemark ? 'text-slate-600' : 'text-slate-400'}`}>
                    {hasRemark ? approval.reason : 'No return or approval remarks.'}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {status === 'Pending' && <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <label className="block text-sm font-semibold text-slate-700">HR remarks<textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm font-normal outline-none focus:border-teal-500" placeholder="Add approval or return remarks..." /></label>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" disabled={actionLoading} onClick={() => submitDecision('Reject')} className="inline-flex items-center gap-2 rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-50"><RotateCcw size={16} />Return</button>
            <button type="button" disabled={actionLoading} onClick={() => submitDecision('Approve')} className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">{actionLoading ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}Approve</button>
          </div>
        </div>}

        <div className="mt-5 flex justify-end">
          <button type="button" onClick={() => navigate('/hr-dashboard/requests')} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">
            Back
          </button>
        </div>
      </section>
    </div>
  );
}