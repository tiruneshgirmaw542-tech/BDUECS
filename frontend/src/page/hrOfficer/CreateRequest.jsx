import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CalendarDays, Check, FileText, Loader2, Search, Send, UserRound, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api.jsx';

const hrClearanceReasons = {
  'Deceased Employee Clearance': 'The employee has passed away.',
  'Employee Missing / Unreachable Clearance': 'The employee is absent and cannot be contacted.',
  'Medical Incapacity Clearance': 'The employee is medically unable to continue working.',
  'Mandatory Retirement Clearance': 'The employee has reached the official retirement age.',
  'Contract Expiration Clearance': "The employee's employment contract has expired.",
  'Employment Termination Clearance': "The employee's employment has been terminated according to institutional rules.",
  'Disciplinary Dismissal Clearance': 'The employee has been dismissed following a formal disciplinary decision.',
  'Long-Term Absence Clearance': 'The employee has been absent from work for an extended period without authorization.',
  'Organizational Restructuring Clearance': "The employee's position has been eliminated due to organizational restructuring.",
  'End of Temporary Employment Clearance': "The employee's temporary employment period has ended.",
  'Compulsory Separation Clearance': 'The employee must leave employment due to an applicable institutional or legal decision.',
  'Other Administrative Clearance': 'The employee must leave employment for another officially approved administrative reason.',
};

const hrClearanceTypes = Object.keys(hrClearanceReasons);
const MAX_SUPPORTING_DOCUMENT_SIZE = 10 * 1024 * 1024;

export default function CreateRequest({ embedded = false, onCancel, onCreated }) {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [employeePickerOpen, setEmployeePickerOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [form, setForm] = useState({
    clearanceType: hrClearanceTypes[0],
    effectiveSeparationDate: '',
    reason: hrClearanceReasons[hrClearanceTypes[0]],
    additionalNotes: '',
  });
  const [document, setDocument] = useState(null);
  const [documentError, setDocumentError] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState({ type: '', text: '' });

  useEffect(() => {
    API.get('/employee')
      .then((employeeResponse) => {
        setEmployees(employeeResponse.data?.employees || employeeResponse.data?.data || []);
      })
      .catch((error) => setNotice({ type: 'error', text: error.response?.data?.error || 'Unable to load employees.' }))
      .finally(() => setLoading(false));
  }, []);

  const filteredEmployees = useMemo(() => {
    const query = employeeSearch.trim().toLowerCase();
    if (selectedEmployee) return [];
    return employees.filter((employee) => !query || `${employee.employeeId || employee.employeeCode || ''} ${employee.userId?.name || ''} ${employee.department?.dep_name || ''}`.toLowerCase().includes(query)).slice(0, 8);
  }, [employeeSearch, employees, selectedEmployee]);

  const resolveEmployeePosition = (employee) => {
    const role = employee?.userId?.role || employee?.role || '';
    const roleLabel = String(role)
      .replace(/[_-]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    const mappedRole = roleLabel
      ? roleLabel
          .split(' ')
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(' ')
      : '';

    return employee?.position || employee?.designation || mappedRole || 'Employee';
  };

  const updateForm = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: value,
      ...(name === 'clearanceType'
        ? { reason: hrClearanceReasons[value] || '' }
        : {}),
    }));
  };

  const updateDocument = (event) => {
    const file = event.target.files?.[0] || null;
    const extension = file?.name.slice(file.name.lastIndexOf('.')).toLowerCase();
    if (file && !['.pdf', '.jpg', '.jpeg', '.png'].includes(extension)) {
      setDocument(null);
      setDocumentError('Choose a PDF, JPG, or PNG file.');
      event.target.value = '';
      return;
    }
    if (file && file.size > MAX_SUPPORTING_DOCUMENT_SIZE) {
      setDocument(null);
      setDocumentError('The supporting document must be 10 MB or smaller.');
      event.target.value = '';
      return;
    }
    setDocument(file);
    setDocumentError('');
  };

  const submit = async (event) => {
    event.preventDefault();
    if (!selectedEmployee) { setNotice({ type: 'error', text: 'Select an employee before submitting the request.' }); return; }
    if (!form.reason.trim()) { setNotice({ type: 'error', text: 'Provide a clearance reason.' }); return; }
    if (!form.effectiveSeparationDate) { setNotice({ type: 'error', text: 'Select the effective date.' }); return; }
    if (documentError) { setNotice({ type: 'error', text: documentError }); return; }
    setSubmitting(true); setNotice({ type: '', text: '' });
    try {
      const body = new FormData();
      body.append('employeeId', selectedEmployee._id);
      body.append('clearanceType', form.clearanceType);
      body.append('effectiveSeparationDate', form.effectiveSeparationDate);
      body.append('hrRemarks', form.reason);
      body.append('additionalNotes', form.additionalNotes.trim());
      if (document) body.append('document', document);
      const response = await API.post('/hr/clearances', body, { headers: { 'Content-Type': 'multipart/form-data' } });
      setNotice({ type: 'success', text: response.data?.message || 'Clearance request created successfully.' });
      if (embedded) {
        onCreated?.();
      } else {
        setTimeout(() => navigate('/hr-dashboard/requests'), 900);
      }
    } catch (error) {
      setNotice({ type: 'error', text: error.response?.data?.message || error.response?.data?.error || 'Unable to create clearance request.' });
    } finally { setSubmitting(false); }
  };

  const employeeName = selectedEmployee?.userId?.name || 'Not selected';
  const employeeCode = selectedEmployee?.employeeId || selectedEmployee?.employeeCode || 'Not selected';
  const department = selectedEmployee?.department?.dep_name || 'Not provided';
  const position = selectedEmployee ? resolveEmployeePosition(selectedEmployee) : 'Not selected';

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-8">
      {!embedded && <div className="flex flex-wrap items-center justify-between gap-3">
        <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">HR module</p><h1 className="mt-1 text-2xl font-bold text-slate-900">HR-Initiated Employee Clearance</h1></div>
        <button type="button" onClick={() => navigate('/hr-dashboard/requests')} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-teal-500"><ArrowLeft size={15} />Back to Requests</button>
      </div>}
      {notice.text && <div role={notice.type === 'error' ? 'alert' : 'status'} className={`rounded-lg border p-3 text-sm ${notice.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>{notice.text}</div>}
      <form onSubmit={submit} className="space-y-4">
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <SectionTitle icon={<UserRound size={16} />} title="Employee Selection" />
          <div className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="relative text-xs font-semibold text-slate-700 lg:col-span-3">Employee ID <span className="text-rose-500">*</span>
              <span className="relative mt-2 block"><Search size={15} className="absolute left-3 top-2.5 text-slate-400" /><input value={selectedEmployee ? `${employeeCode} - ${employeeName}` : employeeSearch} onFocus={() => setEmployeePickerOpen(true)} onChange={(event) => { setEmployeeSearch(event.target.value); setSelectedEmployee(null); setEmployeePickerOpen(true); }} placeholder={loading ? 'Loading employees...' : 'Search employee ID or name'} disabled={loading} required={!selectedEmployee} className="w-full rounded-md border border-slate-200 py-2 pl-9 pr-3 text-xs font-normal outline-none focus:border-teal-500" />{selectedEmployee && <button type="button" aria-label="Clear selected employee" onClick={() => { setSelectedEmployee(null); setEmployeeSearch(''); setEmployeePickerOpen(true); }} className="absolute right-2 top-1.5 rounded p-1 text-slate-400 hover:bg-slate-100"><X size={15} /></button>}</span>
              {employeePickerOpen && filteredEmployees.length > 0 && <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-md border border-slate-200 bg-white shadow-lg">{filteredEmployees.map((employee) => <button type="button" key={employee._id} onClick={() => { setSelectedEmployee(employee); setEmployeeSearch(''); setEmployeePickerOpen(false); }} className="block w-full border-b border-slate-100 px-3 py-2 text-left text-xs hover:bg-teal-50"><strong>{employee.employeeId || employee.employeeCode}</strong><span className="ml-3 text-slate-500">{employee.userId?.name || 'Unnamed'} - {employee.department?.dep_name || 'No department'}</span></button>)}</div>}
            </label>
            <ReadOnly label="Employee Name" value={employeeName} />
            <ReadOnly label="Department" value={department} />
            <ReadOnly label="Position" value={position} />
            <ReadOnly label="Employment Status" value={selectedEmployee?.status || 'Active'} status />
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <SectionTitle icon={<FileText size={16} />} title="2. Clearance Details" />
          <div className="grid gap-5 p-4 lg:grid-cols-2">
            <Field label="Clearance Type" name="clearanceType" value={form.clearanceType} onChange={updateForm} options={hrClearanceTypes} />
            <DateField label="Effective Date" name="effectiveSeparationDate" value={form.effectiveSeparationDate} onChange={updateForm} required />
            <label className="text-xs font-semibold text-slate-700 lg:row-span-2">Clearance Reason <span className="text-rose-500">*</span><textarea name="reason" value={form.reason} onChange={updateForm} required rows={5} placeholder="Provide the reason for initiating the employee clearance." className="mt-2 w-full rounded-md border border-slate-200 p-3 text-xs font-normal outline-none focus:border-teal-500" /></label>
            <FileField document={document} documentError={documentError} onChange={updateDocument} />
            <label className="text-xs font-semibold text-slate-700 lg:col-span-2">Additional Notes <span className="font-normal text-slate-400">(optional)</span><textarea name="additionalNotes" value={form.additionalNotes} onChange={updateForm} rows={3} placeholder="Enter any additional relevant information." className="mt-2 w-full rounded-md border border-slate-200 p-3 text-xs font-normal outline-none focus:border-teal-500" /></label>
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <SectionTitle icon={<Check size={16} />} title="Clearance Office Workflow" />
          <p className="px-4 pt-4 text-xs text-slate-600">The request goes to the employee's Department Head first, then the clearance offices, and finally HR for completion.</p>
          <div className="grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-3">{['Department Head', 'Library', 'Finance', 'Property', 'ICT', 'Sport', 'Academic', 'HR Final Approval'].map((office) => <div key={office} className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"><span className="text-xs font-medium text-slate-700">{office}</span><span className="rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Pending</span></div>)}</div>
          <div className="flex items-center justify-between gap-3 border-t border-slate-100 p-4"><p className="text-xs text-slate-500">The Department Head acts first; HR provides final approval after the required office clearances.</p><div className="flex gap-2"><button type="button" onClick={() => (onCancel ? onCancel() : navigate('/hr-dashboard/requests'))} className="rounded-md border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600">Cancel</button><button type="submit" disabled={submitting || loading} className="inline-flex items-center gap-2 rounded-md bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60">{submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}{submitting ? 'Initiating...' : 'Initiate Clearance'}</button></div></div>
        </section>
      </form>
    </div>
  );
}

function SectionTitle({ icon, title }) { return <h2 className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 text-sm font-bold text-teal-700">{icon}{title}</h2>; }
function ReadOnly({ label, value, status }) { return <div><label className="block text-xs font-semibold text-slate-700">{label}</label><div className={`mt-2 rounded-md border border-slate-200 px-3 py-2 text-xs ${status ? 'bg-emerald-50 font-semibold text-emerald-700' : 'bg-slate-50 text-slate-700'}`}>{value}</div></div>; }
function Field({ label, name, value, onChange, options }) { return <label className="text-xs font-semibold text-slate-700">{label} <span className="text-rose-500">*</span><select name={name} value={value} onChange={onChange} required className="mt-2 w-full rounded-md border border-slate-200 px-3 py-2 text-xs font-normal outline-none focus:border-teal-500">{options.map((option) => <option key={option}>{option}</option>)}</select></label>; }
function DateField({ label, name, value, onChange, required }) { return <label className="text-xs font-semibold text-slate-700">{label} <span className="text-rose-500">*</span><span className="relative mt-2 block"><CalendarDays size={14} className="absolute left-3 top-2.5 text-slate-400" /><input type="date" name={name} value={value} onChange={onChange} required={required} className="w-full rounded-md border border-slate-200 py-2 pl-9 pr-3 text-xs font-normal outline-none focus:border-teal-500" /></span></label>; }
function FileField({ document, documentError, onChange }) { return <label className="text-xs font-semibold text-slate-700">Supporting Document <span className="font-normal text-slate-400">(optional)</span><span className="mt-2 flex items-center gap-2 rounded-md border border-slate-200 px-3 py-2 font-normal text-slate-500"><FileText size={15} /><input type="file" name="document" accept=".pdf,.jpg,.jpeg,.png" onChange={onChange} className="min-w-0 text-xs" /></span>{document && <span className="mt-1 block truncate text-[11px] text-slate-400">{document.name}</span>}<small className={`mt-1 block font-normal ${documentError ? 'text-rose-600' : 'text-slate-400'}`}>{documentError || 'PDF, JPG, or PNG up to 10 MB'}</small></label>; }