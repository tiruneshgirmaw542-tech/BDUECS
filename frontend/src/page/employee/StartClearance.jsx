import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, CheckCircle2, Loader2, Paperclip, Send, UserRound } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api.jsx';
import { useAuth } from '../../context/authContext.jsx';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const departments = [
  ['Department Head', 'Approval from your department head', 'deptHead'],
  ['Library', 'Clearance from Library', 'library'],
  ['Finance', 'Clearance from Finance Department', 'finance'],
  ['Property', 'Clearance from Property Management', 'property'],
  ['ICT', 'Clearance from ICT Department', 'ict'],
  ['Sport', 'Clearance from Sport Department', 'sport'],
  ['Academic', 'Clearance from Academic Office', 'academic'],
  ['HR', 'Clearance from Human Resources', 'hr'],
];

const defaultForm = { requestType: 'Employee Clearance', specifyClearanceType: '', reason: 'Resignation', expectedDate: '', lastWorkingDate: '', additionalInfo: '', agreed: false };
const MAX_DOCUMENT_SIZE = 5 * 1024 * 1024;
const ACCEPTED_DOCUMENT_EXTENSIONS = ['.pdf', '.jpg', '.jpeg', '.png'];

const clearanceReasons = {
  'Employee Clearance': ['Resignation', 'Retirement', 'Transfer', 'Other'],
  'Regular Clearance': [
    'Periodic Employee Verification',
    'Annual Clearance Review',
    'Departmental Audit',
    'Asset and Property Verification',
    'Financial Obligation Review',
    'Other',
  ],
  'End of Contract': [
    'Fixed-Term Contract Expiration',
    'Temporary Contract Expiration',
    'Contract Non-Renewal',
  ],
  'Special Clearance': [
    'Local Study Leave',
    'Abroad Study Leave',
    'Short-Term Study Leave',
    'Long-Term Study Leave',
  ],
  'Study Leave': [
    'Local Study Leave',
    'Abroad Study Leave',
    'Short-Term Study Leave',
    'Long-Term Study Leave',
  ],
  Other: ['Other'],
};

const statusConfig = {
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Returned: 'bg-rose-50 text-rose-700 border-rose-200',
  Completed: 'bg-sky-50 text-sky-700 border-sky-200',
  'In Progress': 'bg-blue-50 text-blue-700 border-blue-200',
};

const getDepartmentStatus = (departmentKey, record) => {
  if (!record?.approvals || !departmentKey) return 'Pending';
  const status = record.approvals[departmentKey]?.status || 'Pending';
  return displayClearanceStatus(status);
};

export default function StartClearance() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState(() => {
    try { return { ...defaultForm, ...JSON.parse(localStorage.getItem('clearanceDraft')) }; } catch { return defaultForm; }
  });
  const [resignationLetter, setResignationLetter] = useState(null);
  const [supportingDocument, setSupportingDocument] = useState(null);
  const [fileErrors, setFileErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [status, setStatus] = useState({ type: '', message: '' });
  const [activeClearance, setActiveClearance] = useState(null);
  const [dateError, setDateError] = useState('');

  useEffect(() => {
    API.get('/employee/me/profile').then((response) => setProfile(response.data?.employee || null)).catch(() => {}).finally(() => setProfileLoading(false));
    API.get('/employee/me/clearance-status').then((response) => { const records = response.data?.clearance || []; const current = (Array.isArray(records) ? records : [records]).find((item) => ['Pending', 'Pending Dept Head Approval', 'PENDING_DEPARTMENT_HEAD', 'DEPARTMENT_HEAD_APPROVED', 'IN_PROGRESS', 'In Progress'].includes(item.overallStatus || item.status)); setActiveClearance(current || null); }).catch(() => {});
  }, []);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setFormData((current) => ({
      ...current,
      [name]: type === 'checkbox' ? checked : value,
      ...(name === 'requestType' && value !== 'Other' ? { specifyClearanceType: '' } : {}),
      ...(name === 'requestType'
        ? { reason: (clearanceReasons[value] || ['Other'])[0] }
        : {}),
    }));
    if (name === 'expectedDate' || name === 'lastWorkingDate') setDateError('');
  };

  const handleFileChange = (event, fieldName, setFile) => {
    const file = event.target.files?.[0] || null;
    const extension = file?.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    const error = file && !ACCEPTED_DOCUMENT_EXTENSIONS.includes(extension)
      ? 'Choose a PDF, JPG, or PNG file.'
      : file && file.size > MAX_DOCUMENT_SIZE
        ? 'Each file must be 5MB or smaller.'
        : '';

    setFile(error ? null : file);
    setFileErrors((current) => ({ ...current, [fieldName]: error }));
    if (error) event.target.value = '';
  };

  const saveDraft = () => {
    localStorage.setItem('clearanceDraft', JSON.stringify(formData));
    setStatus({ type: 'success', message: 'Clearance draft saved on this device.' });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (activeClearance) { setStatus({ type: 'error', message: 'You already have an active clearance request. Complete it before creating a new request.' }); return; }
    if (!profile?.employeeId || profile.employeeId === 'N/A' || !profile?.department) {
      setStatus({ type: 'error', message: 'Your employee profile is missing an employee ID or department. Ask an administrator to update your employee profile before submitting clearance.' });
      return;
    }
    if (!formData.agreed) { setStatus({ type: 'error', message: 'Please confirm that the information provided is correct.' }); return; }
    if (formData.requestType === 'Other' && !formData.specifyClearanceType.trim()) {
      setStatus({ type: 'error', message: 'Specify the clearance type.' });
      return;
    }
    if (!formData.additionalInfo.trim()) {
      setStatus({ type: 'error', message: 'Additional Notes / Remarks are required.' });
      return;
    }
    if (Object.values(fileErrors).some(Boolean)) {
      setStatus({ type: 'error', message: 'Please correct the supporting document errors before submitting.' });
      return;
    }
    const isStudyLeave = formData.requestType === 'Special Clearance' || formData.requestType === 'Study Leave';
    if (!formData.expectedDate || (!isStudyLeave && !formData.lastWorkingDate)) {
      setDateError(isStudyLeave
        ? 'Expected Clearance Date is required.'
        : 'Expected Clearance Date and Last Working Date are required.');
      return;
    }
    if (!isStudyLeave && formData.lastWorkingDate > formData.expectedDate) {
      setDateError('Last Working Date must be on or before Expected Clearance Date.');
      return;
    }
    setLoading(true); setStatus({ type: '', message: '' });
    try {
      const isStudyLeave = formData.requestType === 'Special Clearance' || formData.requestType === 'Study Leave';
      const reason = `${formData.reason}${!isStudyLeave && formData.lastWorkingDate ? `; Last working date: ${formData.lastWorkingDate}` : ''}`;
      const payload = new FormData();
      payload.append('requestType', formData.requestType);
      if (formData.requestType === 'Other') payload.append('specifyClearanceType', formData.specifyClearanceType.trim());
      payload.append('reason', reason);
      payload.append('expectedDate', formData.expectedDate);
      if (!isStudyLeave) payload.append('lastWorkingDate', formData.lastWorkingDate);
      payload.append('additionalInfo', formData.additionalInfo.trim());
      if (resignationLetter) payload.append('resignationLetter', resignationLetter);
      if (supportingDocument) payload.append('supportingDocument', supportingDocument);
      const response = await API.post('/employee/me/start-clearance', payload);
      localStorage.removeItem('clearanceDraft');
      setStatus({ type: 'success', message: response.data?.message || 'Clearance request submitted successfully.' });
      setTimeout(() => navigate('/my-clearance'), 1200);
    } catch (error) {
        const backendMsg = error.response?.data?.message
          ?? error.response?.data?.error
          ?? 'Failed to submit clearance request. Please try again.';
        setStatus({ type: 'error', message: backendMsg });
      }
    finally { setLoading(false); }
  };

  const employee = profile || {};
  const account = employee.userId || user || {};
  const position = employee.position || employee.designation || account.position || account.designation || account.jobTitle || 'Employee';
  const fields = [
    ['Employee ID', employee.employeeId || 'Not provided'], ['Full Name', account.name || 'Not provided'], ['Department', employee.department?.dep_name || 'Not provided'],
    ['Position', position], ['Email', account.email || 'Not provided'], ['Phone Number', employee.phone || account.phone || 'Not provided'], ['Employment Type', employee.employmentType || account.employmentType || 'Permanent'],
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-4 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="mt-2 text-2xl font-bold text-slate-900">Start New Clearance</h1></div><button type="button" onClick={() => navigate('/my-clearance')} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-blue-400"><ArrowLeft size={14} />Back to My Clearance</button></div>
      {activeClearance && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><span>You already have an active clearance request. A new request cannot be created until it is completed.</span><button type="button" onClick={() => navigate('/my-clearance')} className="font-semibold underline">View Current Clearance</button></div>}
      {!profileLoading && (!profile?.employeeId || profile.employeeId === 'N/A' || !profile?.department) && <div role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Your employee profile is missing an employee ID or department. Ask an administrator to assign both before submitting a clearance request. The department must also have an active Department Head.</div>}
      {status.message && <div role={status.type === 'error' ? 'alert' : 'status'} className={`flex items-center gap-2 rounded-lg border p-3 text-sm ${status.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}><CheckCircle2 size={17} />{status.message}</div>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><SectionTitle number="1" title="Employee Information" note="(Auto-filled from Profile)" /><div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">{fields.map(([label, value]) => <div key={label}><label className="mb-1 block text-[11px] font-semibold text-slate-600">{label}</label><div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">{profileLoading ? 'Loading...' : value}</div></div>)}</div></section>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><SectionTitle number="2" title="Clearance Information" /><div className="grid grid-cols-1 gap-5 p-4 lg:grid-cols-3"><label className="text-xs font-semibold text-slate-700">Clearance Type<select name="requestType" value={formData.requestType} onChange={handleChange} className="mt-2 w-full rounded-md border border-slate-200 px-3 py-2 text-xs font-normal"><option>Employee Clearance</option><option>Regular Clearance</option><option>End of Contract</option><option>Special Clearance</option><option>Study Leave</option><option>Other</option></select></label>{formData.requestType === 'Other' && <label className="text-xs font-semibold text-slate-700">Specify Clearance Type <span className="text-rose-500">*</span><input name="specifyClearanceType" value={formData.specifyClearanceType} onChange={handleChange} required maxLength={120} placeholder="Example: Special Assignment Clearance" className="mt-2 w-full rounded-md border border-slate-200 px-3 py-2 text-xs font-normal" /></label>}<fieldset><legend className="text-xs font-semibold text-slate-700">Reason for Clearance <span className="text-rose-500">*</span></legend><div className="mt-2 space-y-2 text-xs text-slate-600">{(clearanceReasons[formData.requestType] || clearanceReasons.Other).map((reason) => <label key={reason} className="flex items-center gap-2"><input type="radio" name="reason" value={reason} checked={formData.reason === reason} onChange={handleChange} required />{reason}</label>)}</div></fieldset><div className="space-y-4"><DateInput label="Expected Clearance Date" name="expectedDate" value={formData.expectedDate} onChange={handleChange} required error={dateError} /><DateInput label={formData.requestType === 'Special Clearance' || formData.requestType === 'Study Leave' ? 'Expected Return Date' : 'Last Working Date'} name="lastWorkingDate" value={formData.lastWorkingDate} onChange={handleChange} required={formData.requestType !== 'Special Clearance' && formData.requestType !== 'Study Leave'} error={dateError} />{dateError && <p className="text-xs font-medium text-rose-600">{dateError}</p>}</div><label className="lg:col-span-3 text-xs font-semibold text-slate-700">Additional Notes / Remarks <span className="text-rose-500">*</span><textarea name="additionalInfo" value={formData.additionalInfo} onChange={handleChange} rows={3} required placeholder="Add any additional information that may help the clearance process..." className="mt-2 w-full rounded-md border border-slate-200 p-3 text-xs font-normal" /><small className="mt-1 block font-normal text-slate-500">Explain why this clearance is required.</small></label></div></section>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><SectionTitle number="3" title="Departments to be Cleared" /><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs"><thead className="border-b bg-slate-50 text-slate-600"><tr><th className="p-3">#</th><th className="p-3">Department</th><th className="p-3">Description</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{departments.map(([name, description, key], index) => {
          const departmentStatus = getDepartmentStatus(key, activeClearance);
          return (
            <tr key={name}>
              <td className="p-3">{index + 1}</td>
              <td className="p-3 font-semibold text-slate-700">{name}</td>
              <td className="p-3">{description}</td>
              <td className="p-3"><span className={`rounded-full border px-2 py-1 text-[10px] font-semibold ${statusConfig[departmentStatus] || statusConfig.Pending}`}>{departmentStatus}</span></td>
              <td className="p-3 text-slate-400">{departmentStatus === 'Approved' ? '✓' : '—'}</td>
            </tr>
          );
        })}</tbody></table></div><div className="flex flex-wrap justify-center gap-3 border-t border-slate-100 p-4">{departments.map(([name, , key], index) => {
          const departmentStatus = getDepartmentStatus(key, activeClearance);
          return (
            <div key={name} className="flex items-center gap-2 text-center text-[10px] text-slate-600"><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-600"><UserRound size={16} /></span><span>{name}<br /><small className={statusConfig[departmentStatus] || statusConfig.Pending}>{departmentStatus}</small></span>{index < departments.length - 1 && <ArrowRight size={14} className="text-slate-400" />}</div>
          );
        })}</div></section>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><SectionTitle number="4" title="Supporting Documents" note="(If any)" /><div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2"><FileInput label="Resignation / Transfer Letter" file={resignationLetter} error={fileErrors.resignationLetter} onChange={(event) => handleFileChange(event, 'resignationLetter', setResignationLetter)} /><FileInput label="Other Supporting Document" file={supportingDocument} error={fileErrors.supportingDocument} onChange={(event) => handleFileChange(event, 'supportingDocument', setSupportingDocument)} /></div></section>
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><SectionTitle number="5" title="Declaration & Submission" /><div className="flex flex-wrap items-center justify-between gap-4 p-4"><label className="flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" name="agreed" checked={formData.agreed} onChange={handleChange} required disabled={Boolean(activeClearance)} />I confirm that the information provided is correct.</label><div className="flex gap-2"><button type="button" onClick={() => navigate('/my-clearance')} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button><button type="button" onClick={saveDraft} disabled={Boolean(activeClearance)} className="rounded-md border border-blue-300 px-4 py-2 text-xs font-semibold text-blue-700 disabled:opacity-50">Save as Draft</button><button type="submit" disabled={loading || Boolean(activeClearance)} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">{loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}{loading ? 'Submitting...' : activeClearance ? 'Active Clearance Exists' : 'Submit Clearance Request'}</button></div></div></section>
      </form>
    </div>
  );
}

function SectionTitle({ number, title, note = '' }) { return <h2 className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs text-white">{number}</span>{title} <span className="font-normal">{note}</span></h2>; }
function DateInput({ label, name, value, onChange, required, error }) { return <label className="block text-xs font-semibold text-slate-700">{label} <span className="text-rose-500">*</span><span className="relative mt-2 block"><CalendarDays size={14} className="absolute left-3 top-2.5 text-slate-400" /><input type="date" name={name} value={value} onChange={onChange} required={required} aria-invalid={Boolean(error)} className={`w-full rounded-md border py-2 pl-9 pr-3 text-xs font-normal ${error ? 'border-rose-400 focus:border-rose-500' : 'border-slate-200'}`} /></span></label>; }
function FileInput({ label, file, error, onChange }) { return <label className="text-xs font-semibold text-slate-700">{label} <span className="font-normal text-slate-400">(Optional)</span><span className="mt-2 flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 font-normal text-slate-500"><Paperclip size={14} /><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={onChange} className="min-w-0 text-xs" />{file?.name}</span><small className={`mt-1 block font-normal ${error ? 'text-rose-600' : 'text-slate-400'}`}>{error || 'Accepted formats: PDF, JPG, PNG (Max size: 5MB each)'}</small></label>; }
