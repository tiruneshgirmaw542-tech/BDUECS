import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, Loader2, RefreshCw, XCircle } from 'lucide-react';
import API from '../../utils/api';

const money = (value) => Number(value || 0).toLocaleString('en-US', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export default function PaymentVerification() {
  const [receipts, setReceipts] = useState([]);
  const [materialReturnReceipts, setMaterialReturnReceipts] = useState([]);
  const [remarks, setRemarks] = useState({});
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadReceipts = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get('/finance/payment-verifications');
      setReceipts(response.data?.receipts || []);
      setMaterialReturnReceipts(response.data?.materialReturnReceipts || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to load pending receipts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReceipts();
  }, []);

  const reviewReceipt = async (receipt, decision) => {
    const note = remarks[receipt._id] || '';
    if (decision === 'Rejected' && !note.trim()) {
      setError('Add a reason before returning a receipt.');
      return;
    }

    try {
      setWorkingId(receipt._id);
      setError('');
      setMessage('');
      await API.put(`/finance/records/${receipt._id}/verify`, { decision, remarks: note });
      setMessage(`Receipt ${decision.toLowerCase()} successfully.`);
      setRemarks((current) => ({ ...current, [receipt._id]: '' }));
      await loadReceipts();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to review this receipt.');
    } finally {
      setWorkingId('');
    }
  };

  const reviewMaterialReturnReceipt = async (receipt, decision) => {
    const note = remarks[receipt._id] || '';
    if (decision === 'Rejected' && !note.trim()) {
      setError('Add a reason before returning a receipt.');
      return;
    }

    try {
      setWorkingId(receipt._id);
      setError('');
      setMessage('');
      const response = await API.put(`/finance/material-return-receipts/${receipt._id}/verify`, {
        decision,
        remarks: note,
      });
      setMessage(response.data?.message || `Receipt ${decision.toLowerCase()} successfully.`);
      setRemarks((current) => ({ ...current, [receipt._id]: '' }));
      await loadReceipts();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to review this material receipt.');
    } finally {
      setWorkingId('');
    }
  };

  const openReceipt = async (receipt) => {
    if (receipt.receiptPath) {
      window.open(receipt.receiptPath, '_blank', 'noopener,noreferrer');
      return;
    }

    const previewWindow = window.open('', '_blank');
    try {
      const response = await API.get(`/finance/payment-receipts/${receipt._id}/file`, { responseType: 'blob' });
      const fileUrl = URL.createObjectURL(response.data);
      if (previewWindow) previewWindow.location.href = fileUrl;
      else {
        const link = document.createElement('a');
        link.href = fileUrl;
        link.download = receipt.receiptOriginalName || 'payment-receipt';
        link.click();
      }
      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 60_000);
    } catch (requestError) {
      previewWindow?.close();
      setError(requestError.response?.data?.message || 'Unable to open this receipt file.');
    }
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Payment Verification</h1>
          <p className="mt-1 text-xs text-slate-500">Review payment receipts submitted by employees across departments.</p>
        </div>
        <button type="button" onClick={loadReceipts} disabled={loading} className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Refresh
        </button>
      </header>

      {error && <div role="alert" className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"><AlertCircle size={15} className="mt-0.5 shrink-0" />{error}</div>}
      {message && <div role="status" className="flex items-start gap-2 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700"><CheckCircle2 size={15} className="mt-0.5 shrink-0" />{message}</div>}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? <div className="flex justify-center p-10 text-sm text-slate-500"><Loader2 size={17} className="mr-2 animate-spin" />Loading receipts...</div> : receipts.length === 0 ? <p className="p-10 text-center text-sm text-slate-500">No receipts are awaiting verification.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-500"><tr>{['Employee', 'Employee ID', 'Department', 'Financial Record', 'Receipt', 'Payment', 'Outstanding', 'Status', 'Review'].map((item) => <th key={item} className="px-4 py-3 font-semibold">{item}</th>)}</tr></thead>
              <tbody>
                {receipts.map((receipt) => {
                  const employee = receipt.employee;
                  const employeeName = employee?.userId?.name || employee?.name || 'Unknown employee';
                  const employeeId = employee?.employeeId || 'N/A';
                  const balanceAfterPayment = Math.max(Number(receipt.outstandingAmount || 0) - Number(receipt.paymentAmount || 0), 0);
                  return (
                    <tr key={receipt._id} className="border-t border-slate-100 align-top">
                      <td className="px-4 py-3 font-semibold text-slate-800">{employeeName}</td>
                      <td className="px-4 py-3">{employeeId}</td>
                      <td className="px-4 py-3">{receipt.department || employee?.department?.dep_name || 'N/A'}</td>
                      <td className="px-4 py-3">{receipt.obligationType || 'Financial obligation'}</td>
                      <td className="px-4 py-3"><p className="font-semibold">{receipt.receiptNumber}</p><p className="mt-1 max-w-40 truncate text-slate-500" title={receipt.receiptOriginalName}>{receipt.receiptOriginalName}</p><button type="button" onClick={() => openReceipt(receipt)} className="mt-2 inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-900"><Eye size={13} />View receipt</button></td>
                      <td className="px-4 py-3 font-semibold">{money(receipt.paymentAmount)} ETB</td>
                      <td className="px-4 py-3"><p>{money(receipt.outstandingAmount)} ETB</p><p className="mt-1 text-slate-500">After: {money(balanceAfterPayment)} ETB</p></td>
                      <td className="px-4 py-3"><span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">{receipt.status}</span></td>
                      <td className="px-4 py-3"><textarea aria-label={`Review remarks for ${receipt.receiptNumber}`} maxLength="500" rows="2" placeholder="Required to return" className="w-48 rounded border border-slate-200 px-2 py-1.5 outline-none focus:border-blue-500" value={remarks[receipt._id] || ''} onChange={(event) => setRemarks((current) => ({ ...current, [receipt._id]: event.target.value }))} /><div className="mt-2 flex gap-2"><button type="button" disabled={Boolean(workingId)} onClick={() => reviewReceipt(receipt, 'Verified')} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"><CheckCircle2 size={13} />Verify</button><button type="button" disabled={Boolean(workingId)} onClick={() => reviewReceipt(receipt, 'Rejected')} className="inline-flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1.5 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"><XCircle size={13} />Return</button></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Material Return Payment Receipts</h2>
          <p className="mt-1 text-xs text-slate-500">Verify or reject receipts submitted for damaged or lost materials across all departments.</p>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? <div className="flex justify-center p-8 text-sm text-slate-500"><Loader2 size={17} className="mr-2 animate-spin" />Loading material receipts...</div> : materialReturnReceipts.length === 0 ? <p className="p-8 text-center text-sm text-slate-500">No material return receipts are awaiting verification.</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-500"><tr>{['Employee', 'Employee ID', 'Department', 'Material', 'Return Status', 'Amount', 'Receipt', 'Status', 'Review'].map((item) => <th key={item} className="px-4 py-3 font-semibold">{item}</th>)}</tr></thead>
                <tbody>
                  {materialReturnReceipts.map((receipt) => {
                    const employee = receipt.employee;
                    const employeeName = employee?.userId?.name || employee?.name || 'Unknown employee';
                    return (
                      <tr key={receipt._id} className="border-t border-slate-100 align-top">
                        <td className="px-4 py-3 font-semibold text-slate-800">{employeeName}</td>
                        <td className="px-4 py-3">{employee?.employeeId || 'N/A'}</td>
                        <td className="px-4 py-3">{receipt.department || employee?.department?.dep_name || 'N/A'}</td>
                        <td className="px-4 py-3">{receipt.material || 'Material'}<span className="block text-slate-500">{receipt.assetNo || 'No asset number'}</span></td>
                        <td className="px-4 py-3">{receipt.returnStatus || 'N/A'}</td>
                        <td className="px-4 py-3 font-semibold">{money(receipt.paymentAmount)} ETB</td>
                        <td className="px-4 py-3">
                          <p className="max-w-40 truncate font-semibold" title={receipt.paymentReceiptName}>{receipt.paymentReceiptName || 'Receipt file'}</p>
                          <a href={receipt.paymentReceiptUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-900"><Eye size={13} />View receipt</a>
                        </td>
                        <td className="px-4 py-3"><span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">Pending Verification</span></td>
                        <td className="px-4 py-3">
                          <textarea aria-label={`Review remarks for ${receipt.paymentReceiptName || receipt.material}`} maxLength="500" rows="2" placeholder="Required to return" className="w-48 rounded border border-slate-200 px-2 py-1.5 outline-none focus:border-blue-500" value={remarks[receipt._id] || ''} onChange={(event) => setRemarks((current) => ({ ...current, [receipt._id]: event.target.value }))} />
                          <div className="mt-2 flex gap-2">
                            <button type="button" disabled={Boolean(workingId)} onClick={() => reviewMaterialReturnReceipt(receipt, 'Verified')} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2.5 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"><CheckCircle2 size={13} />Verify</button>
                            <button type="button" disabled={Boolean(workingId)} onClick={() => reviewMaterialReturnReceipt(receipt, 'Rejected')} className="inline-flex items-center gap-1 rounded bg-rose-600 px-2.5 py-1.5 font-semibold text-white hover:bg-rose-700 disabled:opacity-50"><XCircle size={13} />Return</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}