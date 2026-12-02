import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Loader2, ReceiptText } from 'lucide-react';
import API from '../../utils/api';

const emptyForm = {
  recordId: '',
  receiptNumber: '',
  paymentAmount: '',
  paymentDate: '',
  paymentReference: '',
};

const money = (value) => Number(value || 0).toLocaleString('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inputClass = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

export default function UploadReceipt() {
  const [employee, setEmployee] = useState(null);
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadRecords = async () => {
    try {
      setLoading(true);
      setError('');
      const profileResponse = await API.get('/employee/me/profile');
      const employeeProfile = profileResponse.data?.employee;
      if (!employeeProfile?._id) throw new Error('Your employee profile could not be found.');
      const recordsResponse = await API.get(`/finance/records/employee/${employeeProfile._id}`);
      setEmployee(recordsResponse.data?.employee || null);
      setRecords(recordsResponse.data?.records || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || requestError.message || 'Unable to load your active financial records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords();
  }, []);

  const selectedRecord = records.find((record) => record._id === form.recordId);

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError('');
  };

  const submitReceipt = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');

    if (!selectedRecord) return setError('Select an active financial record.');
    if (!file) return setError('Choose a receipt file to upload.');
    if (file.size > 5 * 1024 * 1024) return setError('Receipt file must be 5 MB or smaller.');
    if (!form.receiptNumber.trim()) return setError('Receipt number is required.');
    if (!form.paymentDate) return setError('Payment date is required.');
    const paymentAmount = Number(form.paymentAmount);
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) return setError('Payment amount must be greater than zero.');
    if (paymentAmount > Number(selectedRecord.outstandingAmount)) return setError('Payment amount cannot exceed the outstanding balance.');

    try {
      setSaving(true);
      const data = new FormData();
      data.append('receipt', file);
      data.append('recordId', form.recordId);
      data.append('receiptNumber', form.receiptNumber.trim());
      data.append('paymentAmount', String(paymentAmount));
      data.append('paymentDate', form.paymentDate);
      data.append('paymentReference', form.paymentReference.trim());
      await API.post('/receipts/upload', data);
      setForm(emptyForm);
      setFile(null);
      setMessage('Receipt submitted to Finance for verification.');
      await loadRecords();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to submit your receipt.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-slate-600"><Loader2 size={18} className="animate-spin text-blue-600" />Loading active obligations...</div>;
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Upload Payment Receipt</h1>
          <p className="mt-1 text-sm text-slate-600">Submit payment proof for Finance to verify.</p>
        </div>
        {employee && <span className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600">{employee.department} · {employee.employeeId}</span>}
      </header>

      {error && <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"><AlertCircle size={17} className="mt-0.5 shrink-0" />{error}</div>}
      {message && <div role="status" className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"><CheckCircle2 size={17} className="mt-0.5 shrink-0" />{message}</div>}

      <form onSubmit={submitReceipt} className="space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <label className="block text-xs font-semibold text-slate-600">
          Financial Record
          <select required className={`${inputClass} mt-1`} value={form.recordId} onChange={(event) => updateForm('recordId', event.target.value)}>
            <option value="">Select an active obligation</option>
            {records.map((record) => <option key={record._id} value={record._id}>{record.obligationType} · {record.description || record.recordType} · {money(record.outstandingAmount)} ETB outstanding</option>)}
          </select>
        </label>

        {selectedRecord && (
          <section className="grid gap-3 rounded-lg border border-blue-100 bg-blue-50 p-4 sm:grid-cols-2 xl:grid-cols-4" aria-live="polite">
            <Summary label="Employee ID" value={selectedRecord.employeeId} />
            <Summary label="Employee Name" value={selectedRecord.employeeName} />
            <Summary label="Department" value={selectedRecord.department} />
            <Summary label="Outstanding Amount" value={`${money(selectedRecord.outstandingAmount)} ETB`} />
          </section>
        )}

        {records.length === 0 ? (
          <p className="rounded-md border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">There are no active financial obligations available for receipt submission.</p>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Receipt File">
                <input required type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" className={inputClass} onChange={(event) => setFile(event.target.files?.[0] || null)} />
                <span className="mt-1 block text-[11px] font-normal text-slate-500">PDF, JPG, PNG, or WEBP, up to 5 MB</span>
              </Field>
              <Field label="Receipt Number"><input required maxLength="50" className={inputClass} value={form.receiptNumber} onChange={(event) => updateForm('receiptNumber', event.target.value)} /></Field>
              <Field label="Payment Amount (ETB)"><input required type="number" min="0.01" max={selectedRecord?.outstandingAmount} step="0.01" className={inputClass} value={form.paymentAmount} onChange={(event) => updateForm('paymentAmount', event.target.value)} /></Field>
              <Field label="Payment Date"><input required type="date" max={new Date().toISOString().slice(0, 10)} className={inputClass} value={form.paymentDate} onChange={(event) => updateForm('paymentDate', event.target.value)} /></Field>
              <Field label="Payment Reference (Optional)"><input maxLength="200" className={inputClass} value={form.paymentReference} onChange={(event) => updateForm('paymentReference', event.target.value)} /></Field>
            </div>
            <button type="submit" disabled={saving || records.length === 0} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60">
              {saving ? <Loader2 size={16} className="animate-spin" /> : <FileUp size={16} />}
              {saving ? 'Submitting...' : 'Submit Receipt'}
            </button>
          </>
        )}
      </form>

      <section className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <ReceiptText size={18} className="mt-0.5 shrink-0 text-blue-600" />
        Submitted receipts remain pending until Finance verifies the payment. The verified amount is then applied to your outstanding balance.
      </section>
    </div>
  );
}

function Field({ label, children }) {
  return <label className="block text-xs font-semibold text-slate-600">{label}<span className="mt-1 block">{children}</span></label>;
}

function Summary({ label, value }) {
  return <div className="min-w-0"><p className="text-[10px] font-semibold uppercase text-slate-500">{label}</p><p className="mt-1 truncate text-sm font-semibold text-slate-800" title={value}>{value || 'Not available'}</p></div>;
}