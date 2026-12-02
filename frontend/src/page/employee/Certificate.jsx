import React, { useEffect, useState } from 'react';
import { Clock3, Printer, RefreshCw } from 'lucide-react';
import API from '../../utils/api';
import bduLogo from '../../assets/bdu-logo.png';
import CertificateQr from '../../component/certificate/CertificateQr.jsx';
import CertificateScanner from '../../component/certificate/CertificateScanner.jsx';

const departments = ['Department Head', 'Library', 'Finance', 'Property', 'ICT', 'Academic / Department', 'HR'];
const formatDate = (value) => value ? new Date(value).toLocaleDateString('en-US', { month: 'numeric', day: 'numeric', year: 'numeric' }) : 'N/A';

export default function Certificate() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCertificate = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get('/clearance/certificate');
      setData(response.data || {});
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to load certificate information.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadCertificate(); }, []);

  if (loading) return <div className="p-12 text-center text-sm text-slate-500"><RefreshCw className="mx-auto mb-3 animate-spin text-blue-600" />Loading certificate information...</div>;
  if (error) return <div className="rounded-lg border border-rose-200 bg-rose-50 p-8 text-center text-rose-700"><p className="font-semibold">{error}</p><button type="button" onClick={loadCertificate} className="mt-4 rounded-md bg-rose-600 px-3 py-2 text-xs font-semibold text-white">Try again</button></div>;

  const employee = data?.employee || {};
  const certificate = data?.certificate;
  const certificateNumber = certificate?.certificateNo || data?.certificateId;
  const eligible = Boolean(data?.isEligible && data?.certificateGenerated && certificate);

  if (!eligible) return <div className="rounded-lg border border-amber-200 bg-amber-50 p-10 text-center"><Clock3 className="mx-auto text-amber-600" size={42} /><h1 className="mt-3 text-xl font-bold text-amber-800">Certificate not available yet</h1><p className="mx-auto mt-2 max-w-lg text-sm text-amber-700">Your certificate becomes available after all required departments complete the clearance process.</p><p className="mt-3 text-xs text-amber-700">Approved departments: {data?.approvedDepartments || 0} / {data?.totalDepartments || departments.length}</p><button type="button" onClick={loadCertificate} className="mt-5 rounded-md border border-amber-300 bg-white px-3 py-2 text-xs font-semibold text-amber-800">Refresh status</button></div>;

  return <div className="mx-auto max-w-7xl space-y-4 pb-6 print:block">
    <header className="flex flex-wrap items-end justify-between gap-3 print:hidden"><div><h1 className="text-2xl font-bold text-slate-900">Clearance Certificate</h1></div><div className="flex gap-2"><CertificateScanner onResult={(value) => { if (value.startsWith(window.location.origin)) window.location.href = value; }} /><button type="button" onClick={loadCertificate} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"><RefreshCw size={14} /> Refresh</button><button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white"><Printer size={14} /> Print / Download</button></div></header>
    <CertificateDocument employee={employee} certificate={certificate} certificateNumber={certificateNumber} lastWorkingDate={data?.lastWorkingDate} />
  </div>;
}

const CertificateDocument = ({ employee, certificate, certificateNumber, lastWorkingDate }) => {
  const generatedBy = certificate.generatedBy?.name || 'HR Officer';

  return <div className="mx-auto max-w-4xl border-4 border-blue-900 bg-white p-2 font-serif print:border-0 print:p-4"><div className="border-2 border-blue-700 p-8 text-center"><img src={bduLogo} alt="Bahir Dar University logo" className="mx-auto mb-3 h-20 w-20 object-contain" /><h1 className="text-3xl font-bold text-blue-800">BAHIR DAR UNIVERSITY</h1><h2 className="mt-2 text-xl font-bold text-blue-800">EMPLOYEE CLEARANCE CERTIFICATE</h2><p className="mx-auto mt-8 max-w-2xl text-base leading-7 text-slate-700">This is to certify that <strong>{employee.fullName}</strong>, Employee ID <strong>{employee.employeeId}</strong>, has completed required clearance procedures.</p><div className="mx-auto mt-6 max-w-xl border-y border-slate-300 py-4 text-left text-sm leading-6 text-slate-700"><p><strong>Department:</strong> {employee.department}</p><p><strong>Reason:</strong> {certificate.reason || 'Clearance completed successfully'}</p><p><strong>Last working date:</strong> {formatDate(lastWorkingDate)}</p><p><strong>Certificate Number:</strong> {certificateNumber}</p><p><strong>Issue Date:</strong> {formatDate(certificate.issueDate)}</p><p><strong>Generated By:</strong> {generatedBy}</p></div><div className="mt-5 flex justify-center"><CertificateQr certificateId={certificate._id} certificateNo={certificateNumber} /></div><div className="mt-7 flex justify-center"><div className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-blue-700 p-2 text-blue-700"><div className="absolute inset-1 rounded-full border border-blue-300" /><img src={bduLogo} alt="Official Bahir Dar University seal" className="relative h-14 w-14 rounded-full object-contain" /></div></div><p className="mt-2 text-[10px] font-bold uppercase tracking-widest text-blue-700">Official University Stamp / Seal</p><div className="mt-8 flex justify-center text-center text-sm text-slate-700"><div><p className="mb-8 font-serif text-xl italic text-blue-800">{generatedBy}</p><div className="w-56 border-t border-slate-700 pt-1 font-semibold">Authorized HR Signature</div><p className="mt-1 text-xs text-slate-500">HR Department</p></div></div></div></div>;
};
