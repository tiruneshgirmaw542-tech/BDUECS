import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock3, Download, Eye, FileCheck2, RefreshCw, Search, XCircle } from 'lucide-react';
import API from '../../utils/api.jsx';
import CertificateScanner from './CertificateScanner.jsx';
import CertificateQr from './CertificateQr.jsx';
import { useAuth } from '../../context/authContext.jsx';
import bduLogo from '../../assets/bdu-logo.png';

const departments = [['deptHead', 'Department Head'], ['library', 'Library'], ['finance', 'Finance'], ['property', 'Property'], ['ict', 'ICT'], ['academic', 'Academic'], ['hr', 'HR']];
const approved = (status) => ['approved', 'completed', 'cleared'].includes(String(status || '').toLowerCase());
const hrCompleted = (request) => approved(request.approvals?.hr?.status)
  && (String(request.status || '').toUpperCase() === 'COMPLETED' || String(request.overallStatus || '').toLowerCase() === 'completed');
const ready = (request) => hrCompleted(request) && departments.every(([key]) => approved(request.approvals?.[key]?.status));
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : '-';
const statusIcon = (status) => approved(status) ? <CheckCircle2 size={14} className="text-emerald-600" /> : status === 'Rejected' ? <XCircle size={14} className="text-rose-600" /> : <Clock3 size={14} className="text-amber-600" />;

export default function CertificateList() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const normalizedRole = String(user?.role || '').toLowerCase().replace(/[\s_-]+/g, '');
  const canGenerate = ['hr', 'hrofficer'].includes(normalizedRole);
  const [rows, setRows] = useState([]);
  const [selected, setSelected] = useState(null);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      setError('');
      const [requestsResult, certificatesResult] = await Promise.allSettled([API.get('/hr/clearances?status=All'), API.get('/certificate')]);
      if (requestsResult.status === 'rejected' && certificatesResult.status === 'rejected') throw requestsResult.reason;
      const issued = certificatesResult.status === 'fulfilled' ? certificatesResult.value.data?.certificates || [] : [];
      const requests = requestsResult.status === 'fulfilled' ? requestsResult.value.data?.clearances || [] : [];
      const mapped = requests.map((request) => ({
        ...request,
        employeeName: request.employeeName || request.employeeId?.userId?.name || 'N/A',
        employeeCode: request.employeeCode || request.employeeId?.employeeId || 'N/A',
        department: request.department || request.departmentId?.dep_name || 'N/A',
        certificate: issued.find((item) => String(item.employeeId) === String(request.employeeId?.employeeId)) || null,
      }));
      setRows(mapped);
      setSelected((current) => mapped.find((item) => item._id === current?._id)
        || mapped.find((item) => !item.certificate && ready(item))
        || mapped.find((item) => ready(item))
        || mapped[0]
        || null);
      if (requestsResult.status === 'rejected' || certificatesResult.status === 'rejected') setError('Some certificate data could not be loaded. Refresh to try again.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || requestError.message || 'Unable to load certificate queue.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = rows.filter((item) => `${item.employeeName} ${item.employeeCode} ${item.department} ${item.reason || ''}`.toLowerCase().includes(query.toLowerCase()));
  const selectRequest = (request) => {
    setSelected(request);
    document.getElementById('certificate-preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const generate = async () => {
    if (!selected || selected.certificate) return;
    if (!hrCompleted(selected)) {
      setError('HR must approve and complete this clearance before a certificate can be generated.');
      return;
    }
    if (!ready(selected)) {
      setError('This clearance is not ready. All Department Head, Library, Finance, Property, ICT, Academic, and HR approvals are required.');
      return;
    }
    try {
      setSaving(true);
      setError('');
      await API.post('/certificate/generate', { clearanceId: selected._id, employeeId: selected.employeeId?._id, reason: selected.reason || 'Clearance Completed Successfully' });
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || requestError.message || 'Unable to generate certificate.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <div className="mx-auto max-w-7xl space-y-4 pb-6">
      <header className="flex items-end justify-between gap-3"><div><h1 className="text-2xl font-bold text-slate-900">Clearance Certificate</h1></div><button type="button" onClick={load} className="inline-flex items-center gap-2 rounded border px-3 py-2 text-xs"><RefreshCw size={14} /> Refresh</button></header>
      {error && <div role="alert" className="rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      <div className="flex justify-end"><CertificateScanner onResult={(value) => { if (value.startsWith(window.location.origin)) window.open(value, '_blank', 'noopener,noreferrer'); }} /></div>
      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <section className="min-w-0 rounded-lg border bg-white p-4 shadow-sm"><h2 className="text-sm font-bold">Certificate Queue</h2><label className="relative my-3 block"><Search size={14} className="absolute left-2 top-2.5 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employee..." className="w-full rounded border py-2 pl-7 text-xs" /></label><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs"><thead className="bg-slate-50"><tr><th className="p-2">Employee</th><th className="p-2">Department</th><th className="p-2">Completion Date</th><th className="p-2">Final Approval</th><th className="p-2">Status</th><th className="p-2">Action</th></tr></thead><tbody className="divide-y">{filtered.map((item) => <tr key={item._id} className={selected?._id === item._id ? 'bg-blue-50' : ''}><td className="p-2 font-semibold">{item.employeeName}<small className="block text-slate-500">{item.employeeCode}</small></td><td className="p-2">{item.department}</td><td className="p-2">{formatDate(item.updatedAt)}</td><td className="p-2"><span className="inline-flex items-center gap-1">{statusIcon(item.approvals?.hr?.status)}{item.approvals?.hr?.status || 'Pending'}</span></td><td className="p-2">{item.certificate ? 'Generated' : ready(item) ? 'Ready' : 'Pending'}</td><td className="p-2"><button type="button" onClick={() => selectRequest(item)} className="inline-flex items-center gap-1 rounded border border-blue-200 px-2 py-1 text-blue-700"><Eye size={13} /> View</button></td></tr>)}</tbody></table></div>{!filtered.length && <p className="p-8 text-center text-sm text-slate-500">No clearance is available for certificate generation.</p>}</section>
        <Preview item={selected} saving={saving} onGenerate={generate} canGenerate={canGenerate} navigate={navigate} currentUserName={user?.name} />
      </div>
      <section className="rounded-lg border bg-white p-4 shadow-sm"><h2 className="text-sm font-bold">Final Clearance Verification</h2>{selected ? <div className="mt-3 grid gap-2 sm:grid-cols-2">{departments.map(([key, label]) => <div key={key} className="flex justify-between border-b py-2 text-xs"><span>{label}</span><span className="inline-flex items-center gap-1 font-semibold">{statusIcon(selected.approvals?.[key]?.status)}{selected.approvals?.[key]?.status || 'Pending'}</span></div>)}</div> : <p className="mt-3 text-sm text-slate-500">Select an employee to review final approvals.</p>}</section>
    </div>
  );
}

const Preview = ({ item, saving, onGenerate, canGenerate: userCanGenerate, navigate, currentUserName }) => {
  if (!item) return <section id="certificate-preview" className="rounded-lg border bg-white p-8 text-center text-sm text-slate-500">Select an employee to preview the certificate.</section>;
  const canGenerate = userCanGenerate && !item.certificate && ready(item);
  const action = item.certificate
    ? () => navigate(`/hr-dashboard/certificates/generate?employeeId=${encodeURIComponent(item.employeeId?._id || '')}&employeeCode=${encodeURIComponent(item.employeeCode || '')}&employeeName=${encodeURIComponent(item.employeeName || '')}`)
    : onGenerate;
  const signer = currentUserName || item.certificate?.generatedBy?.name || item.approvals?.hr?.approvedBy?.name || 'HR Officer';
  return <section id="certificate-preview" className="rounded-lg border bg-white p-4 shadow-sm">
    <div className="flex justify-between border-b pb-3"><h2 className="text-sm font-bold">Certificate Preview</h2><span className="rounded border px-2 py-1 text-[10px]">{item.certificate ? 'Generated' : canGenerate ? 'Ready' : 'Pending approvals'}</span></div>
    <div className="mt-4 border-4 border-blue-900 p-2 font-serif"><div className="border-2 border-blue-700 p-5 text-center"><img src={bduLogo} alt="Bahir Dar University logo" className="mx-auto mb-2 h-12 w-12 object-contain" /><h3 className="text-xl font-bold text-blue-800">BAHIR DAR UNIVERSITY</h3><p className="text-[10px]">EMPLOYEE CLEARANCE CERTIFICATE</p><p className="mt-5 text-sm">This is to certify that <strong>{item.employeeName}</strong>, Employee ID <strong>{item.employeeCode}</strong>, has completed required clearance procedures.</p><div className="mt-5 flex items-center justify-between border-y py-3 text-left text-xs"><div>Department: {item.department}<br />Reason: {item.reason || '-'}<br />Certificate Number: {item.certificate?.certificateNo || 'Generated after all approvals'}<br />Issue Date: {formatDate(item.certificate?.issueDate)}<br />Generated By: {signer}</div>{item.certificate && <CertificateQr certificateId={item.certificate._id} certificateNo={item.certificate.certificateNo} />}</div><div className="mt-5 flex justify-center"><div className="relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-blue-700 p-1"><div className="absolute inset-1 rounded-full border border-blue-300" /><img src={bduLogo} alt="Official Bahir Dar University seal" className="relative h-10 w-10 rounded-full object-contain" /></div></div><p className="mt-1 text-center text-[8px] font-bold uppercase tracking-widest text-blue-700">Official University Stamp / Seal</p><div className="mt-8 ml-auto w-44 text-center text-xs"><p className="mb-2 font-script text-xl italic text-blue-800">{signer}</p><div className="border-t border-slate-700 pt-1 font-semibold">Authorized HR Signature</div><p className="mt-1 text-[10px] text-slate-500">HR Department</p></div></div></div>
    <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={(!canGenerate && !item.certificate) || saving} onClick={action} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"><FileCheck2 size={14} />{saving ? 'Generating...' : item.certificate ? 'View Generated Certificate' : 'Generate Certificate'}</button><button type="button" disabled={!item.certificate} onClick={() => window.print()} className="inline-flex items-center gap-1 rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"><Download size={14} /> View / Download</button></div>
  </section>;
};

const Loading = () => <div className="p-12 text-center text-sm text-slate-500"><RefreshCw className="mx-auto mb-2 animate-spin" />Loading certificate queue...</div>;
