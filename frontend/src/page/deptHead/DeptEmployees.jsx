import React, { useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, Download, Eye, Filter, Search } from 'lucide-react';
import { useAuth } from '../../context/authContext';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api.jsx';

const employeesFrom = (payload) => [
  payload?.employees,
  payload?.data?.employees,
  payload?.data?.data,
  payload?.data,
  payload?.results,
  payload?.result?.employees,
  payload?.result?.data,
  payload,
].find(Array.isArray) || [];

const employeeStatus = (employee) => {
  const value = String(employee.status || employee.userId?.status || '').toLowerCase();
  return ['inactive', 'resigned', 'suspended'].includes(value) ? 'Inactive' : 'Active';
};

const clearanceStatus = (employee) => {
  const value = employee.latestClearance?.overallStatus || employee.latestClearance?.status;
  return !value || value === 'Pending Dept Head Approval' ? 'Not Started' : value;
};

export default function DeptEmployees() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('All Status');
  const [designation, setDesignation] = useState('All Designation');
  const [department, setDepartment] = useState('All Departments');
  const [campus, setCampus] = useState('All Campuses');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  useEffect(() => {
    const fetchDepartmentEmployees = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await API.get('/dept-head/employees');
        console.log('API Response:', response.data);
        if (!response.data?.success) throw new Error(response.data?.message || 'Failed to fetch employees');
        setEmployees(employeesFrom(response.data));
      } catch (requestError) {
        console.error('Error fetching department employees:', requestError);
        setError(requestError.response?.data?.message || requestError.response?.data?.error || requestError.message || 'Failed to load department employees');
      } finally {
        setLoading(false);
      }
    };
    if (user) fetchDepartmentEmployees();
  }, [user]);

  const designations = useMemo(() => [...new Set(employees.map((employee) => employee.designation).filter(Boolean))].sort(), [employees]);
  const departments = useMemo(() => [...new Set(employees.map((employee) => employee.department?.dep_name || employee.department).filter(Boolean))].sort(), [employees]);
  const campuses = useMemo(() => [...new Set(employees.map((employee) => employee.campus).filter(Boolean))].sort(), [employees]);
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return employees.filter((employee) => {
      const values = [employee.userId?.name, employee.name, employee.employeeId, employee.email, employee.userId?.email];
      const employeeDepartment = employee.department?.dep_name || employee.department || '';
      return (!term || values.some((value) => String(value || '').toLowerCase().includes(term)))
        && (status === 'All Status' || employeeStatus(employee) === status)
        && (designation === 'All Designation' || employee.designation === designation)
        && (department === 'All Departments' || employeeDepartment === department)
        && (campus === 'All Campuses' || employee.campus === campus);
    });
  }, [employees, search, status, designation, department, campus]);
  useEffect(() => setPage(1), [search, status, designation, department, campus]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const exportEmployees = () => {
    const rows = filtered.map((employee) => [employee.employeeId || '', employee.userId?.name || employee.name || '', employee.userId?.email || employee.email || '', employee.department?.dep_name || employee.department || '', employee.campus || '', employee.designation || '', employeeStatus(employee), clearanceStatus(employee)]);
    const csv = [['Employee ID', 'Employee', 'Email', 'Department', 'Campus', 'Designation', 'Status', 'Clearance Status'], ...rows].map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    link.download = 'department-employees.csv';
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return <div className="min-h-full space-y-6 bg-slate-50 p-6 text-slate-700">
    <h1 className="text-2xl font-bold text-slate-900">Employee List</h1>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap gap-3 border-b border-slate-200 bg-slate-50/50 p-4">
        <label className="relative min-w-[240px] flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name, ID or email..." className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-xs outline-none focus:border-emerald-600" /></label>
        <Select label="Department" value={department} onChange={setDepartment} options={['All Departments', ...departments]} />
        <Select label="Campus" value={campus} onChange={setCampus} options={['All Campuses', ...campuses]} />
        <Select label="Status" value={status} onChange={setStatus} options={['All Status', 'Active', 'Inactive']} />
        <Select label="Designation" value={designation} onChange={setDesignation} options={['All Designation', ...designations]} />
        <button type="button" onClick={() => { setSearch(''); setStatus('All Status'); setDesignation('All Designation'); setDepartment('All Departments'); setCampus('All Campuses'); }} className="inline-flex h-9 items-center gap-2 rounded-lg bg-slate-200 px-4 text-xs font-semibold"><Filter size={14} />Reset Filter</button>
        <button type="button" onClick={exportEmployees} className="inline-flex h-9 items-center gap-2 rounded-lg bg-emerald-700 px-4 text-xs font-semibold text-white"><Download size={14} />Export CSV</button>
      </div>
      {error && <div className="border-b border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
      {loading ? <div className="p-12 text-center text-sm text-slate-500">Loading department employees...</div> : filtered.length === 0 ? <div className="p-12 text-center text-sm text-slate-500">{employees.length === 0 ? 'No employees found for this department.' : 'No employees match the selected filters.'}</div> : <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs"><thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold"><tr>{['#', 'Employee', 'Designation', 'Status', 'Clearance', 'Action'].map((heading) => <th key={heading} className="px-6 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{visible.map((employee, index) => <tr key={employee._id || index} className="hover:bg-slate-50"><td className="px-6 py-4">{(page - 1) * pageSize + index + 1}</td><td className="px-6 py-4"><p className="font-bold text-slate-800">{employee.userId?.name || employee.name || 'Unknown Employee'}</p><p className="text-[10px] text-slate-500">{employee.employeeId || 'N/A'} · {employee.userId?.email || employee.email || 'N/A'}</p></td><td className="px-6 py-4">{employee.designation || 'Not assigned'}</td><td className="px-6 py-4">{employeeStatus(employee)}</td><td className="px-6 py-4">{clearanceStatus(employee)}</td><td className="px-6 py-4"><button type="button" onClick={() => navigate(`/dept-head/employees/${employee._id}`)} className="inline-flex items-center gap-1 rounded border border-emerald-600 px-3 py-1.5 font-semibold text-emerald-700"><Eye size={14} />View Profile</button></td></tr>)}</tbody></table></div>}
      {!loading && filtered.length > 0 && <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4 text-xs"><span>Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, filtered.length)} of {filtered.length}</span><div className="flex items-center gap-2"><button type="button" disabled={page === 1} onClick={() => setPage((current) => current - 1)} className="rounded border p-2 disabled:opacity-40"><ChevronLeft size={14} /></button><span>{page} / {totalPages}</span><button type="button" disabled={page === totalPages} onClick={() => setPage((current) => current + 1)} className="rounded border p-2 disabled:opacity-40"><ChevronRight size={14} /></button></div></div>}
    </section>
  </div>;
}

const Select = ({ label, value, onChange, options }) => <label className="relative"><span className="mb-1 block text-[10px] font-semibold text-slate-500">{label}</span><select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} className="h-9 min-w-[155px] appearance-none rounded-lg border border-slate-300 bg-white px-3 pr-8 text-xs outline-none focus:border-emerald-600">{options.map((option) => <option key={option} value={option}>{option}</option>)}</select><ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-7 text-slate-500" /></label>;
