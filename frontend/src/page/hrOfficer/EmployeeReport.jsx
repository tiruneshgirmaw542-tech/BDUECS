import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { BarChart3, CalendarDays, Download, Eye, FileCheck2, FileText, Filter, Loader2, Mail, Printer, Search, Users, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import API from '../../utils/api.jsx';
import { exportToCSV, formatDate } from '../../utils/HRHelper';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const today = new Date();
const startOfYear = `${today.getFullYear()}-01-01`;
const endOfToday = today.toISOString().slice(0, 10);

const getEmployeeName = (employee) => employee.userId?.name || employee.name || 'Unknown employee';
const getDepartment = (employee) => employee.department?.dep_name || employee.department?.name || 'Unassigned';
const getClearanceDepartment = (clearance) => clearance.departmentId?.dep_name || clearance.employeeId?.department?.dep_name || 'Unassigned';
const getClearanceStatus = (clearance) => displayClearanceStatus(clearance.approvals?.hr?.status || clearance.status || 'Pending');
const isApproved = (status) => ['Approved', 'Completed', 'Cleared'].includes(status);
const isRejected = (status) => displayClearanceStatus(status) === 'Returned';

export default function EmployeeReport() {
  const [fromDate, setFromDate] = useState(startOfYear);
  const [toDate, setToDate] = useState(endOfToday);
  const [department, setDepartment] = useState('All Departments');
  const [reportType, setReportType] = useState('All Reports');
  const [employees, setEmployees] = useState([]);
  const [clearances, setClearances] = useState([]);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showSendDialog, setShowSendDialog] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [sendMessage, setSendMessage] = useState('');
  const [sending, setSending] = useState(false);

  const departments = useMemo(() => ['All Departments', ...new Set(employees.map(getDepartment).sort())], [employees]);

  const loadReport = useCallback(async () => {
    try {
      setLoading(true); setError('');
      const [employeeResponse, clearanceResponse] = await Promise.all([API.get('/employee'), API.get('/hr/clearances')]);
      setEmployees(employeeResponse.data?.employees || employeeResponse.data?.data || []);
      setClearances(clearanceResponse.data?.clearances || clearanceResponse.data?.data || []);
      setGenerated(true);
    } catch (requestError) { setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to generate HR report.'); }
    finally { setLoading(false); }
  }, []);

  const generateReport = () => {
    if (fromDate > toDate) { setError('From Date must be before To Date.'); return; }
    loadReport();
  };

  useEffect(() => { loadReport(); }, [loadReport]);

  const filteredEmployees = useMemo(() => employees.filter((employee) => {
    const createdAt = new Date(employee.createdAt || employee.userId?.createdAt || 0);
    return createdAt >= new Date(`${fromDate}T00:00:00`) && createdAt <= new Date(`${toDate}T23:59:59.999`) && (department === 'All Departments' || getDepartment(employee) === department);
  }), [employees, fromDate, toDate, department]);

  const filteredClearances = useMemo(() => clearances.filter((clearance) => {
    const requestDate = new Date(clearance.requestDate || clearance.createdAt || 0);
    return requestDate >= new Date(`${fromDate}T00:00:00`) && requestDate <= new Date(`${toDate}T23:59:59.999`) && (department === 'All Departments' || getClearanceDepartment(clearance) === department);
  }), [clearances, fromDate, toDate, department]);

  const stats = useMemo(() => {
    const statuses = filteredClearances.map(getClearanceStatus);
    return {
      totalEmployees: filteredEmployees.length,
      activeEmployees: filteredEmployees.filter((employee) => employee.userId?.status !== 'Inactive' && employee.status !== 'Inactive').length,
      inactiveEmployees: filteredEmployees.filter((employee) => employee.userId?.status === 'Inactive' || employee.status === 'Inactive').length,
      newEmployees: filteredEmployees.length,
      totalClearances: statuses.length,
      pending: statuses.filter((status) => !isApproved(status) && !isRejected(status)).length,
      approved: statuses.filter(isApproved).length,
      rejected: statuses.filter(isRejected).length,
    };
  }, [filteredEmployees, filteredClearances]);

  const departmentSummary = useMemo(() => {
    const names = new Set([...filteredEmployees.map(getDepartment), ...filteredClearances.map(getClearanceDepartment)]);
    return [...names].sort().map((name) => {
      const employeesInDepartment = filteredEmployees.filter((employee) => getDepartment(employee) === name);
      const clearancesInDepartment = filteredClearances.filter((clearance) => getClearanceDepartment(clearance) === name);
      const statuses = clearancesInDepartment.map(getClearanceStatus);
      return { department: name, employees: employeesInDepartment.length, active: employeesInDepartment.filter((employee) => employee.userId?.status !== 'Inactive' && employee.status !== 'Inactive').length, inactive: employeesInDepartment.filter((employee) => employee.userId?.status === 'Inactive' || employee.status === 'Inactive').length, pending: statuses.filter((status) => !isApproved(status) && !isRejected(status)).length };
    });
  }, [filteredEmployees, filteredClearances]);

  const activity = useMemo(() => [...filteredClearances].sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt)).slice(0, 5).map((clearance) => ({
    activity: getClearanceStatus(clearance) === 'Pending' ? 'Clearance Reviewed' : `Clearance ${getClearanceStatus(clearance)}`,
    description: `${getEmployeeName(clearance.employeeId || {})} clearance request ${getClearanceStatus(clearance).toLowerCase()}.`,
    user: clearance.approvals?.hr?.approvedBy?.name || 'HR Officer',
    date: formatDate(clearance.updatedAt || clearance.createdAt),
  })), [filteredClearances]);

  const chartData = useMemo(() => [
    { name: 'Pending', value: stats.pending, color: '#f59e0b' },
    { name: 'Approved', value: stats.approved, color: '#10b981' },
    { name: 'Rejected', value: stats.rejected, color: '#ef4444' },
  ], [stats]);

  const departmentChartData = useMemo(() => departmentSummary.map((row) => ({
    name: row.department,
    employees: row.employees,
    pending: row.pending,
  })), [departmentSummary]);

  const exportReport = () => exportToCSV(departmentSummary, `hr_${reportType.toLowerCase().replaceAll(' ', '_')}_report.csv`);
  
  // View button handler function
  const handleViewReport = () => {
    if (!generated) return;
    window.alert(`Viewing ${reportType} summary for ${department} from ${fromDate} to ${toDate}.`);
  };

  const clearFilters = () => { setFromDate(startOfYear); setToDate(endOfToday); setDepartment('All Departments'); setReportType('All Reports'); };

  const sendReport = async (event) => {
    event.preventDefault();
    if (!selectedEmployeeId) return;
    try {
      setSending(true); setError('');
      const response = await API.post('/report/send-to-employee', { employeeId: selectedEmployeeId, reportType, fromDate, toDate, message: sendMessage, reportData: { stats, departmentSummary } });
      window.alert(response.data?.message || 'Report sent successfully.');
      setShowSendDialog(false); setSelectedEmployeeId(''); setSendMessage('');
    } catch (requestError) { setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to send report.'); }
    finally { setSending(false); }
  };

  return <div className="mx-auto max-w-7xl space-y-4 pb-6">
    <div className="flex flex-col justify-between gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-end">
      <div><h1 className="mt-2 text-2xl font-bold text-slate-900">Reports</h1></div>
      <div className="flex flex-wrap gap-2">
        {/* Added View Button */}
        <button 
          type="button" 
          onClick={handleViewReport} 
          disabled={!generated} 
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 disabled:opacity-50 transition"
        >
          <Eye size={14} /> View
        </button>
        <button type="button" onClick={() => window.print()} disabled={!generated} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:border-blue-300 disabled:opacity-50"><Printer size={14} /> Print</button>
        <button type="button" onClick={exportReport} disabled={!departmentSummary.length} className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"><Download size={14} /> Export Excel</button>
      </div>
    </div>
    {error && <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
    <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><label className="text-xs font-semibold text-slate-600">Date From<input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 p-2 text-sm font-normal" /></label><label className="text-xs font-semibold text-slate-600">Date To<input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 p-2 text-sm font-normal" /></label><label className="text-xs font-semibold text-slate-600">Department<select value={department} onChange={(event) => setDepartment(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 bg-white p-2 text-sm font-normal">{departments.map((item) => <option key={item}>{item}</option>)}</select></label><label className="text-xs font-semibold text-slate-600">Report Type<select value={reportType} onChange={(event) => setReportType(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 bg-white p-2 text-sm font-normal"><option>All Reports</option><option>Employee Report</option><option>Clearance Report</option><option>Department Report</option><option>Monthly / Yearly Summary</option></select></label><div className="flex items-end gap-2"><button type="button" onClick={generateReport} disabled={loading} className="inline-flex flex-1 items-center justify-center gap-2 rounded-md bg-blue-600 px-3 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60">{loading ? <Loader2 size={15} className="animate-spin" /> : <BarChart3 size={15} />} Generate Report</button><button type="button" onClick={clearFilters} title="Reset filters" className="rounded-md border border-slate-200 p-2.5 text-slate-500 hover:bg-slate-50"><Filter size={15} /></button></div></div></section>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><SummaryCard icon={Users} label="Employee Report" color="blue" values={[["Total Employees", stats.totalEmployees], ["Active Employees", stats.activeEmployees], ["Inactive Employees", stats.inactiveEmployees], ["New in Range", stats.newEmployees]]} /><SummaryCard icon={FileCheck2} label="Clearance Report" color="emerald" values={[["Total Requests", stats.totalClearances], ["Pending", stats.pending], ["Approved", stats.approved], ["Rejected", stats.rejected]]} /><SummaryCard icon={BarChart3} label="Employee Status Report" color="violet" values={[["Active", stats.activeEmployees], ["Inactive", stats.inactiveEmployees], ["On Leave", 0], ["Resigned / Terminated", 0]]} /><SummaryCard icon={CalendarDays} label="Monthly / Yearly Summary" color="amber" values={[["Employees Joined", stats.newEmployees], ["Employees Left", stats.rejected], ["Clearance Completed", stats.approved], ["Leave Requests", 0]]} /></div>
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-800">Clearance Status Overview</h2>
            <p className="mt-1 text-[11px] text-slate-500">Approval status summary for the selected date range.</p>
          </div>
          <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-blue-700">Pie chart</span>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={82} paddingAngle={3}>
                {chartData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
              </Pie>
              <Tooltip formatter={(value) => [`${value} requests`, 'Count']} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-3">
          {chartData.map((entry) => (
            <div key={entry.name} className="flex items-center gap-2 rounded-md bg-slate-50 px-2 py-2">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
              <span>{entry.name}</span>
              <strong className="ml-auto text-slate-800">{entry.value}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-sm font-bold text-slate-800">Department Activity Graph</h2>
            <p className="mt-1 text-[11px] text-slate-500">Employee count and pending clearance trend by department.</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700">Graph</span>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={departmentChartData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-10} textAnchor="end" height={50} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="employees" fill="#3b82f6" radius={[6, 6, 0, 0]} />
              <Bar dataKey="pending" fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
    <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between border-b border-slate-100 pb-3"><div><h2 className="flex items-center gap-2 text-sm font-bold text-slate-800"><Users size={17} className="text-blue-600" /> Department Report</h2><p className="mt-1 text-[11px] text-slate-500">Employee and pending clearance totals for the selected period.</p></div><Search size={17} className="text-slate-400" /></div><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">Department Name</th><th className="p-3"># of Employees</th><th className="p-3">Active</th><th className="p-3">Inactive</th><th className="p-3">Pending Clearances</th></tr></thead><tbody className="divide-y divide-slate-100">{departmentSummary.map((row) => <tr key={row.department}><td className="p-3 font-semibold text-slate-800">{row.department}</td><td className="p-3">{row.employees}</td><td className="p-3 text-emerald-600">{row.active}</td><td className="p-3 text-rose-600">{row.inactive}</td><td className="p-3 text-amber-600">{row.pending}</td></tr>)}{!departmentSummary.length && <tr><td colSpan="5" className="p-10 text-center text-slate-500">No report data for the selected filters.</td></tr>}</tbody></table></div></section>
    <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center gap-2 border-b border-slate-100 pb-3"><span className="flex h-8 w-8 items-center justify-center rounded bg-pink-50 text-pink-600"><FileText size={16} /></span><div><h2 className="text-sm font-bold text-slate-800">HR Activity Report</h2><p className="mt-1 text-[11px] text-slate-500">Recent clearance activity in the selected date range.</p></div></div><div className="mt-3 overflow-x-auto"><table className="w-full min-w-[650px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">Activity</th><th className="p-3">Description</th><th className="p-3">HR User</th><th className="p-3">Date &amp; Time</th></tr></thead><tbody className="divide-y divide-slate-100">{activity.map((item, index) => <tr key={`${item.date}-${index}`}><td className="p-3 font-semibold text-slate-800">{item.activity}</td><td className="p-3 text-slate-600">{item.description}</td><td className="p-3 text-slate-600">{item.user}</td><td className="p-3 text-slate-600">{item.date}</td></tr>)}{!activity.length && <tr><td colSpan="4" className="p-8 text-center text-slate-500">No activity for the selected filters.</td></tr>}</tbody></table></div></section>
    {showSendDialog && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" role="dialog" aria-modal="true" aria-labelledby="send-report-title"><form onSubmit={sendReport} className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl"><div className="flex items-center justify-between border-b border-slate-100 pb-3"><h2 id="send-report-title" className="text-base font-bold text-slate-900">Send report to employee</h2><button type="button" onClick={() => setShowSendDialog(false)} className="rounded p-1 text-slate-400 hover:bg-slate-100" aria-label="Close"><X size={18} /></button></div><label className="mt-4 block text-xs font-semibold text-slate-600">Employee<select required value={selectedEmployeeId} onChange={(event) => setSelectedEmployeeId(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 bg-white p-2.5 text-sm font-normal"><option value="">Select an employee</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{getEmployeeName(employee)}{employee.employeeId ? ` (${employee.employeeId})` : ''}</option>)}</select></label><label className="mt-3 block text-xs font-semibold text-slate-600">Message<span className="mt-1.5 block"><textarea value={sendMessage} onChange={(event) => setSendMessage(event.target.value)} placeholder={`Your ${reportType} report for ${fromDate} to ${toDate} is ready to review.`} rows="3" className="w-full rounded-md border border-slate-200 p-2.5 text-sm font-normal" /></span></label><div className="mt-4 flex justify-end gap-2"><button type="button" onClick={() => setShowSendDialog(false)} className="rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">Cancel</button><button type="submit" disabled={sending || !selectedEmployeeId} className="inline-flex items-center gap-1.5 rounded-md bg-amber-500 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-50">{sending ? <Loader2 size={14} className="animate-spin" /> : <Mail size={14} />} Send report</button></div></form></div>}
  </div>;
}

const SummaryCard = ({ icon: Icon, label, values, color }) => { const colors = { blue: 'text-blue-600 bg-blue-50', emerald: 'text-emerald-600 bg-emerald-50', violet: 'text-violet-600 bg-violet-50', amber: 'text-amber-600 bg-amber-50' }; return <section className="rounded-md border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center gap-2 border-b border-slate-100 pb-3"><span className={`flex h-8 w-8 items-center justify-center rounded ${colors[color]}`}><Icon size={17} /></span><h2 className={`text-xs font-bold uppercase ${colors[color].split(' ')[0]}`}>{displayClearanceStatus(label)}</h2></div><div className="mt-3 space-y-2">{values.map(([name, value]) => <div key={name} className="flex items-center justify-between text-xs"><span className="text-slate-600">{displayClearanceStatus(name)}</span><strong className="text-slate-800">{value}</strong></div>)}</div></section>; };