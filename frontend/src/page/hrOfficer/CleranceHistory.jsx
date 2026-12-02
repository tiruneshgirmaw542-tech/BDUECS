import React, { useEffect, useMemo, useState } from 'react';
import { Download, Eye, Filter, Search, X } from 'lucide-react';
import API from '../../utils/api.jsx';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const steps = [['Department Head', 'deptHead'], ['ICT', 'ict'], ['Finance', 'finance'], ['Property', 'property'], ['Library', 'library'], ['Sport', 'sport'], ['Academic', 'academic'], ['HR', 'hr']];
const formatDate = (value) => value ? new Date(value).toLocaleDateString('en-GB') : '-';
const getStatus = (item) => displayClearanceStatus(item.status === 'Pending Dept Head Approval' ? 'Pending' : item.status || item.overallStatus || 'Pending');
const valueText = (value) => String(value || '').trim();

export default function CleranceHistory() {
  const [items, setItems] = useState([]), [logs, setLogs] = useState([]), [selected, setSelected] = useState(null), [loading, setLoading] = useState(true), [error, setError] = useState('');
  const [filters, setFilters] = useState({ search: '', department: 'All Departments', status: 'All Status', reason: 'All Reasons', verifiedBy: 'All Verifiers', finalApprovedBy: 'All Final Approvers', from: '', to: '' });

  const load = async () => {
    try {
      setLoading(true); setError('');
      const [clearanceResponse, historyResponse] = await Promise.all([API.get('/clearance'), API.get('/hr/history')]);
      setItems((clearanceResponse.data?.clearances || []).map((item) => ({ ...item, status: displayClearanceStatus(item.status || item.overallStatus) }))); setLogs(historyResponse.data?.history || []);
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to load clearance history.');
    } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const records = useMemo(() => {
    const clearanceRecords = items.map((clearance) => {
    const employee = clearance.employeeId || {};
    const employeeId = employee.employeeId || '-';
    const employeeName = employee.userId?.name || 'Unknown employee';
    const employeeIdentifiers = [employeeId, employeeName, employee._id, employee.userId?._id].map(valueText).filter(Boolean);
    const matchingLogs = logs.filter((entry) => valueText(entry.clearanceId?._id || entry.clearanceId) === valueText(clearance._id) || employeeIdentifiers.includes(valueText(entry.employeeName)));
    const departmentLogs = matchingLogs.filter((entry) => entry.department !== 'HR Department' && entry.approvedBy);
    const hr = clearance.approvals?.hr || {};
    const hrLog = matchingLogs.filter((entry) => entry.department === 'HR Department').sort((a, b) => new Date(b.createdAt || b.date) - new Date(a.createdAt || a.date))[0];
    return {
      clearance, id: clearance._id, clearanceId: `CL-${String(clearance._id).slice(-6).toUpperCase()}`, employeeId, employeeName,
      department: clearance.departmentId?.dep_name || employee.department?.dep_name || '-', requestDate: clearance.createdAt || clearance.requestDate,
      lastWorkingDate: clearance.effectiveSeparationDate, status: getStatus(clearance), reason: clearance.reason || '-',
      verifiedBy: [...new Set(departmentLogs.map((entry) => entry.approvedBy).filter(Boolean))].join(', ') || '-',
      finalApprovedBy: hrLog?.approvedBy || '-', approvalDate: hrLog?.createdAt || hrLog?.date || hr.approvedAt,
      remarks: hrLog?.remarks || hrLog?.comment || hr.reason || clearance.remarks || '',
    };
    });
    if (clearanceRecords.length) return clearanceRecords;
    return logs.map((entry, index) => ({
      clearance: { approvals: {} }, id: entry._id || `history-${index}`, clearanceId: `H-${String(entry._id || index).slice(-6).toUpperCase()}`,
      employeeId: entry.employeeId || entry.employeeName || '-', employeeName: entry.employeeName || 'Unknown employee',
      department: entry.department || '-', requestDate: entry.createdAt || entry.date, lastWorkingDate: null,
      status: displayClearanceStatus(entry.status || 'Pending'), reason: entry.reason || entry.remarks || entry.comment || '-',
      verifiedBy: entry.department === 'HR Department' ? '-' : entry.approvedBy || '-', finalApprovedBy: entry.department === 'HR Department' ? entry.approvedBy || '-' : '-',
      approvalDate: entry.createdAt || entry.date, remarks: entry.remarks || entry.comment || '',
    }));
  }, [items, logs]);

  const options = (key, label) => [label, ...new Set(records.map((item) => item[key]).filter((value) => value && value !== '-'))];
  const filtered = records.filter((item) => {
    const query = `${item.employeeName} ${item.employeeId} ${item.clearanceId} ${item.department}`.toLowerCase();
    const requestDate = new Date(item.requestDate);
    return (!filters.search || query.includes(filters.search.toLowerCase())) && (filters.department === 'All Departments' || item.department === filters.department) && (filters.status === 'All Status' || item.status === filters.status) && (filters.reason === 'All Reasons' || item.reason === filters.reason) && (filters.verifiedBy === 'All Verifiers' || item.verifiedBy.split(', ').includes(filters.verifiedBy)) && (filters.finalApprovedBy === 'All Final Approvers' || item.finalApprovedBy === filters.finalApprovedBy) && (!filters.from || requestDate >= new Date(`${filters.from}T00:00:00`)) && (!filters.to || requestDate <= new Date(`${filters.to}T23:59:59`));
  });
  const update = (name, value) => setFilters((current) => ({ ...current, [name]: value }));
  const reset = () => setFilters({ search: '', department: 'All Departments', status: 'All Status', reason: 'All Reasons', verifiedBy: 'All Verifiers', finalApprovedBy: 'All Final Approvers', from: '', to: '' });
  const exportCsv = () => {
    const quote = (value) => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const rows = [['Clearance ID', 'Employee ID', 'Employee Name', 'Department', 'Reason', 'Request Date', 'Last Working Date', 'Status', 'Verified By', 'Final Approved By', 'Approval Date'], ...filtered.map((item) => [item.clearanceId, item.employeeId, item.employeeName, item.department, item.reason, formatDate(item.requestDate), formatDate(item.lastWorkingDate), item.status, item.verifiedBy, item.finalApprovedBy, formatDate(item.approvalDate)])];
    const link = document.createElement('a'); link.href = URL.createObjectURL(new Blob([rows.map((row) => row.map(quote).join(',')).join('\n')], { type: 'text/csv' })); link.download = 'hr-clearance-history.csv'; link.click(); URL.revokeObjectURL(link.href);
  };
  const stats = [['Total Records', filtered.length], ['Completed', filtered.filter((item) => ['Completed', 'Approved'].includes(item.status)).length], ['In Progress', filtered.filter((item) => item.status === 'In Progress').length], ['Returned', filtered.filter((item) => item.status === 'Returned').length]];
  const headings = ['#', 'Clearance ID', 'Employee ID', 'Employee Name', 'Department', 'Reason', 'Request Date', 'Last Working Date', 'Status', 'Verified By', 'Final Approved By', 'Approval Date', 'Actions'];

  return <div className='space-y-4'>
    <header><h1 className='text-2xl font-bold text-slate-900'>Clearance History</h1></header>
    {error && <div className='rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700'>{error}</div>}
    <section className='rounded-lg border border-slate-200 bg-white p-3 shadow-sm'><div className='grid gap-3 md:grid-cols-2 xl:grid-cols-4'>
      <Input label='Search by Employee ID / Name' value={filters.search} onChange={(value) => update('search', value)} />
      <Select label='Department' value={filters.department} onChange={(value) => update('department', value)} options={options('department', 'All Departments')} />
      <Select label='Clearance Status' value={filters.status} onChange={(value) => update('status', value)} options={['All Status', 'Pending', 'In Progress', 'Completed', 'Approved', 'Returned']} />
      <Select label='Clearance Reason' value={filters.reason} onChange={(value) => update('reason', value)} options={options('reason', 'All Reasons')} />
      <Input label='Date From' type='date' value={filters.from} onChange={(value) => update('from', value)} /><Input label='Date To' type='date' value={filters.to} onChange={(value) => update('to', value)} />
      <Select label='Verified By' value={filters.verifiedBy} onChange={(value) => update('verifiedBy', value)} options={options('verifiedBy', 'All Verifiers')} /><Select label='Final Approved By' value={filters.finalApprovedBy} onChange={(value) => update('finalApprovedBy', value)} options={options('finalApprovedBy', 'All Final Approvers')} />
    </div><div className='mt-3 flex gap-2'><button type='button' onClick={load} className='rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white'><Search size={13} className='mr-1 inline' />Search</button><button type='button' onClick={reset} className='rounded bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-600'><Filter size={13} className='mr-1 inline' />Reset</button><button type='button' onClick={exportCsv} disabled={!filtered.length} className='ml-auto rounded border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 disabled:opacity-50'><Download size={13} className='mr-1 inline' />Export Excel</button></div></section>
    <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>{stats.map(([label, value]) => <div key={label} className='rounded-lg border border-slate-200 bg-white p-3 shadow-sm'><p className='text-[10px] text-slate-500'>{label}</p><p className='mt-1 text-xl font-bold'>{value}</p></div>)}</div>
    <section className='overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm'><h2 className='border-b border-slate-100 px-3 py-3 text-xs font-bold'>Clearance History List</h2><div className='overflow-x-auto'><table className='w-full min-w-[1450px] text-[10px]'><thead className='bg-slate-50 text-left font-bold text-slate-500'><tr>{headings.map((heading) => <th key={heading} className='px-3 py-3'>{heading}</th>)}</tr></thead><tbody className='divide-y divide-slate-100'>{loading ? <tr><td colSpan='13' className='py-12 text-center'>Loading...</td></tr> : filtered.length ? filtered.map((item, index) => <tr key={item.id}><td className='px-3 py-2'>{index + 1}</td><td className='px-3 py-2 font-semibold text-blue-700'>{item.clearanceId}</td><td className='px-3 py-2'>{item.employeeId}</td><td className='px-3 py-2 font-semibold'>{item.employeeName}</td><td className='px-3 py-2'>{item.department}</td><td className='max-w-[180px] px-3 py-2'>{item.reason}</td><td className='px-3 py-2'>{formatDate(item.requestDate)}</td><td className='px-3 py-2'>{formatDate(item.lastWorkingDate)}</td><td className='px-3 py-2'>{item.status}</td><td className='px-3 py-2'>{item.verifiedBy}</td><td className='px-3 py-2'>{item.finalApprovedBy}</td><td className='px-3 py-2'>{formatDate(item.approvalDate)}</td><td className='px-3 py-2'><button type='button' aria-label='View clearance details' onClick={() => setSelected(item)} className='rounded border border-blue-200 p-1.5 text-blue-700'><Eye size={13} /></button></td></tr>) : <tr><td colSpan='13' className='py-12 text-center text-slate-500'>No clearance history found.</td></tr>}</tbody></table></div></section>
    {selected && <div className='fixed inset-0 z-50 flex justify-end bg-slate-950/40' onClick={() => setSelected(null)}><aside className='h-full w-full max-w-md overflow-y-auto bg-white p-4 shadow-2xl' onClick={(event) => event.stopPropagation()}><div className='flex justify-between border-b pb-3'><h2 className='font-bold'>Clearance Details</h2><button type='button' aria-label='Close details' onClick={() => setSelected(null)}><X size={17} /></button></div><h3 className='mt-4 border-b pb-2 text-xs font-bold text-blue-700'>Employee Information</h3>{[['Employee ID', selected.employeeId], ['Full Name', selected.employeeName], ['Department', selected.department], ['Position', selected.clearance.employeeId?.designation], ['Employment Status', selected.clearance.employeeId?.employmentType], ['Clearance Reason', selected.reason], ['Last Working Date', formatDate(selected.lastWorkingDate)], ['Request Date', formatDate(selected.requestDate)]].map(([label, value]) => <p key={label} className='grid grid-cols-[130px_1fr] py-1 text-xs'><span className='text-slate-500'>{label}</span><strong>{value || '-'}</strong></p>)}<h3 className='mt-4 border-b pb-2 text-xs font-bold text-blue-700'>Verification Summary</h3><p className='py-2 text-xs'><strong>Verified By:</strong> {selected.verifiedBy}<br /><strong>Final Approved By:</strong> {selected.finalApprovedBy}<br /><strong>Approval Date:</strong> {formatDate(selected.approvalDate)}</p>{steps.map(([label, key]) => <p key={key} className='flex justify-between border-b py-2 text-xs'><span>{label}</span><strong>{selected.clearance.approvals?.[key]?.status || 'Pending'}</strong></p>)}<h3 className='mt-4 border-b pb-2 text-xs font-bold text-blue-700'>HR Final Review</h3><p className='py-2 text-xs'><strong>Decision:</strong> {selected.status}<br /><strong>Remark:</strong> {selected.remarks || '-'}</p></aside></div>}
  </div>;
}

const Input = ({ label, value, onChange, type = 'text' }) => <label className='block text-[10px] font-semibold text-slate-500'>{label}<input type={type} value={value} onChange={(event) => onChange(event.target.value)} className='mt-1 h-8 w-full rounded border border-slate-200 px-2 text-[11px] outline-none focus:border-blue-500' /></label>;
const Select = ({ label, value, onChange, options }) => <label className='block text-[10px] font-semibold text-slate-500'>{label}<select value={value} onChange={(event) => onChange(event.target.value)} className='mt-1 h-8 w-full rounded border border-slate-200 bg-white px-2 text-[11px] outline-none focus:border-blue-500'>{options.map((option) => <option key={option}>{option}</option>)}</select></label>;
