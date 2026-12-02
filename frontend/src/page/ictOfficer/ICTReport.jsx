import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, CalendarRange, CheckCircle2, CircleDashed, Download, FileText, Filter, Printer, Send, XCircle } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import api from '../../utils/api.jsx';
import { exportToCSV, printReport } from '../../utils/ICTHelper.jsx';

const initialFrom = () => {
  const date = new Date();
  date.setDate(date.getDate() - 29);
  return date.toISOString().slice(0, 10);
};

const initialTo = () => new Date().toISOString().slice(0, 10);

const normalizeStatus = (value) => {
  const status = String(value || '').trim();
  if (!status) return 'Pending';
  const lower = status.toLowerCase();

  if (lower.includes('progress')) return 'In Progress';
  if (lower.includes('rejected') || lower.includes('returned')) return 'Returned';
  if (lower.includes('approved') || lower.includes('clear')) return 'ICT Cleared';
  if (lower.includes('complete')) return 'Completed';
  if (lower.includes('pending')) return 'Pending';
  return status;
};

const formatDate = (value) => {
  if (!value) return 'N/A';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'N/A';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const getChartColor = (status) => {
  switch (status) {
    case 'Pending':
      return '#f59e0b';
    case 'In Progress':
      return '#3b82f6';
    case 'ICT Cleared':
      return '#10b981';
    case 'Returned':
      return '#ef4444';
    default:
      return '#94a3b8';
  }
};

const ICTReport = () => {
  const [allRequests, setAllRequests] = useState([]);
  const [fromDate, setFromDate] = useState(initialFrom());
  const [toDate, setToDate] = useState(initialTo());
  const [selectedDepartment, setSelectedDepartment] = useState('All Departments');
  const [selectedCampus, setSelectedCampus] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('All Status');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');

  const baseCampusOptions = [
    'Main Campus (Peda)',
    'Polytechnic Campus (BiT)',
    'Business and Economics Campus',
    'Agriculture and Environmental Sciences Campus',
    'Medicine and Health Sciences Campus',
    'Zenzelma Campus',
    'Textile Campus (EiTEX)',
    'Maritime Academy Campus',
    'Wisdom Tower Campus',
  ];

  const departments = useMemo(
    () => ['All Departments', ...new Set(allRequests.map((request) => request.department || 'Department Not Set'))],
    [allRequests],
  );

  const campuses = useMemo(() => {
    const uniqueCampuses = new Set(
      allRequests
        .map((request) => {
          const campus = request.campus || request.employee?.campus || request.employeeId?.campus;
          return campus && campus !== 'undefined' ? campus : 'Main Campus (Peda)';
        })
        .filter((campus) => campus && campus !== 'undefined' && campus.trim() !== ''),
    );

    if (!uniqueCampuses.size) {
      return baseCampusOptions;
    }

    const sorted = Array.from(uniqueCampuses).sort();
    return [...new Set([
      ...baseCampusOptions.filter((campus) => uniqueCampuses.has(campus)),
      ...sorted.filter((campus) => !baseCampusOptions.includes(campus)),
    ])];
  }, [allRequests]);

  useEffect(() => {
    if (!campuses.length) {
      setSelectedCampus('');
      return;
    }

    if (!selectedCampus || !campuses.includes(selectedCampus)) {
      setSelectedCampus(campuses[0]);
    }
  }, [campuses, selectedCampus]);

  useEffect(() => {
    const loadReport = async () => {
      setLoading(true);
      try {
        const response = await api.get('/ict/clearance');
        const requests = response.data?.data || [];
        
        // Enhance with campus and employee data
        const enrichedRequests = requests.map(request => ({
          ...request,
          campus: request.campus || request.employee?.campus || request.employeeId?.campus || 'Main Campus (Peda)',
          employee: {
            name: request.employee?.name || request.employeeId?.userId?.name || 'N/A',
            employeeId: request.employee?.employeeId || request.employeeId?.employeeId || 'N/A',
            email: request.employee?.email || request.employeeId?.userId?.email || 'N/A',
            campus: request.campus || request.employee?.campus || request.employeeId?.campus || 'Main Campus (Peda)',
          },
          department: request.department || request.departmentId?.dep_name || 'Department Not Set',
        }));
        
        setAllRequests(enrichedRequests);
      } catch (error) {
        console.error('ICT report load error:', error);
        setMessage(error.response?.data?.message || 'Unable to load ICT clearance data.');
      } finally {
        setLoading(false);
      }
    };

    loadReport();
  }, []);

  const filteredRequests = useMemo(() => {
    const start = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
    const end = toDate ? new Date(`${toDate}T23:59:59.999`) : null;

    return allRequests.filter((request) => {
      const dateValue = new Date(request.requestDate || request.createdAt || Date.now());
      const inDateRange = (!start || dateValue >= start) && (!end || dateValue <= end);
      
      const requestCampus = request.campus || request.employee?.campus || request.employeeId?.campus || 'Main Campus (Peda)';
      const inCampus = !selectedCampus || requestCampus === selectedCampus;
      
      const requestDept = request.department || request.departmentId?.dep_name || 'Department Not Set';
      const inDepartment = selectedDepartment === 'All Departments' || requestDept === selectedDepartment;
      
      const normalizedStatus = normalizeStatus(request.status || request.approvals?.ict?.status);
      const inStatus = selectedStatus === 'All Status' || normalizedStatus === selectedStatus;
      
      return inDateRange && inCampus && inDepartment && inStatus;
    });
  }, [allRequests, fromDate, toDate, selectedDepartment, selectedCampus, selectedStatus]);

  const stats = useMemo(() => {
    const counts = {
      total: filteredRequests.length,
      pending: 0,
      inProgress: 0,
      cleared: 0,
      rejected: 0,
    };

    filteredRequests.forEach((request) => {
      const status = normalizeStatus(request.status || request.approvals?.ict?.status);
      if (status === 'Pending') counts.pending += 1;
      else if (status === 'In Progress') counts.inProgress += 1;
      else if (status === 'ICT Cleared') counts.cleared += 1;
      else if (status === 'Returned') counts.rejected += 1;
    });

    return counts;
  }, [filteredRequests]);

  const chartData = [
    { name: 'Pending', value: stats.pending, color: getChartColor('Pending') },
    { name: 'In Progress', value: stats.inProgress, color: getChartColor('In Progress') },
    { name: 'ICT Cleared', value: stats.cleared, color: getChartColor('ICT Cleared') },
    { name: 'Returned', value: stats.rejected, color: getChartColor('Returned') },
  ];

  const exportRows = filteredRequests.map((request, index) => ({
    No: index + 1,
    Employee: request.employee?.name || 'N/A',
    EmployeeID: request.employee?.employeeId || 'N/A',
    Department: request.department || 'N/A',
    Campus: request.campus || 'Main Campus',
    RequestDate: formatDate(request.requestDate || request.createdAt),
    Status: normalizeStatus(request.status || request.approvals?.ict?.status),
    'ICT Verified': request.approvals?.ict?.status === 'Approved' || normalizeStatus(request.approvals?.ict?.status) === 'ICT Cleared' ? 'Yes' : 'No',
    'ICT Verified Date': formatDate(request.approvals?.ict?.approvedAt),
    Remarks: request.approvals?.ict?.reason || request.remarks || '',
  }));

  const handleGenerateReport = () => {
    if (!fromDate || !toDate || new Date(fromDate) > new Date(toDate)) {
      setMessage('Please select a valid date range.');
      return;
    }

    setMessage('Report refreshed successfully.');
  };

  const handleSendToHr = async () => {
    if (!fromDate || !toDate || new Date(fromDate) > new Date(toDate)) {
      setMessage('Please select a valid date range before sending the report.');
      return;
    }

    try {
      setSending(true);
      setMessage('');
      await api.post('/report/send-to-hr', {
        reportType: 'ICT Clearance Report',
        fromDate,
        toDate,
        reportData: {
          rows: exportRows,
          filters: { campus: selectedCampus, department: selectedDepartment, status: selectedStatus },
        },
      });
      setMessage('ICT clearance report sent to HR successfully.');
    } catch (error) {
      setMessage(error.response?.data?.message || error.response?.data?.error || 'Unable to send ICT report to HR.');
    } finally {
      setSending(false);
    }
  };

  const handlePrintPDF = () => {
    printReport('ICT Clearance Report', 'ict-report-table');
  };

  const handleExportExcel = () => {
    exportToCSV(exportRows, 'ICT_Clearance_Report.csv');
  };

  const summaryCards = [
    { label: 'Total ICT Clearance', value: stats.total, color: 'bg-blue-100 text-blue-700', icon: <FileText className="h-5 w-5" />, bgColor: 'bg-blue-50' },
    { label: 'Pending', value: stats.pending, color: 'bg-amber-100 text-amber-700', icon: <CircleDashed className="h-5 w-5" />, bgColor: 'bg-amber-50' },
    { label: 'In Progress', value: stats.inProgress, color: 'bg-indigo-100 text-indigo-700', icon: <BarChart3 className="h-5 w-5" />, bgColor: 'bg-indigo-50' },
    { label: 'ICT Cleared', value: stats.cleared, color: 'bg-emerald-100 text-emerald-700', icon: <CheckCircle2 className="h-5 w-5" />, bgColor: 'bg-emerald-50' },
    { label: 'Returned', value: stats.rejected, color: 'bg-rose-100 text-rose-700', icon: <XCircle className="h-5 w-5" />, bgColor: 'bg-rose-50' },
  ];

  return (
    <div className="min-h-screen bg-slate-100 p-4 text-slate-900 sm:p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm sm:flex-row sm:items-center">
          <div>
           
            <h1 className="mt-1 text-2xl font-bold text-slate-900">ICT Officer Reports</h1>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2.5 text-sm font-medium text-slate-700">
            <CalendarRange className="h-4 w-4 text-blue-600" />
            {formatDate(fromDate)} - {formatDate(toDate)}
          </div>
        </header>

        {message && (
          <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-700">
            {message}
          </div>
        )}

        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
          <div className="grid gap-4 lg:grid-cols-[1fr_1fr_1fr_1fr_1fr_auto]">
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Date Range</label>
              <div className="flex gap-2">
                <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">To</label>
              <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Campus</label>
              <select value={selectedCampus} onChange={(e) => setSelectedCampus(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                {campuses.map((campus) => (
                  <option key={campus} value={campus}>{campus}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Department</label>
              <select value={selectedDepartment} onChange={(e) => setSelectedDepartment(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                {departments.map((department) => (
                  <option key={department} value={department}>{department}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500">Status</label>
              <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                {['All Status', 'Pending', 'In Progress', 'ICT Cleared', 'Returned'].map((status) => (
                  <option key={status} value={status}>{status}</option>
                ))}
              </select>
            </div>

            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={handleGenerateReport}
                disabled={loading}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Filter className="h-4 w-4" />
                {loading ? 'Loading...' : 'Generate Report'}
              </button>
              <button
                type="button"
                onClick={handleSendToHr}
                disabled={loading || sending}
                title="Send report to HR"
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Send className="h-4 w-4" />
                {sending ? 'Sending...' : 'Send to HR'}
              </button>
            </div>
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {summaryCards.map((card) => (
            <div key={card.label} className={`rounded-2xl border border-slate-200 ${card.bgColor} p-4 shadow-sm`}>
              <div className="flex items-center justify-between">
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${card.color}`}>{card.icon}</div>
                <div className="text-3xl font-bold text-slate-900">{card.value}</div>
              </div>
              <p className="mt-3 text-sm font-medium text-slate-600">{card.label}</p>
            </div>
          ))}
        </section>

        <section className="grid gap-4 xl:grid-cols-[1.1fr_1fr_1.1fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-800">
              <BarChart3 className="h-5 w-5 text-blue-600" />
              ICT Clearance Status Overview
            </h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={82} paddingAngle={3}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value}`, 'Count']} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-3 space-y-2 text-sm">
              {chartData.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-3 text-slate-700">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-full" style={{ backgroundColor: item.color }} />
                    <span>{item.name}</span>
                  </div>
                  <span className="font-semibold">{item.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-slate-800">Department Summary</h2>
            <div className="space-y-3">
              {(() => {
                const summary = filteredRequests.reduce((acc, request) => {
                  const department = request.department || 'Department Not Set';
                  acc[department] = (acc[department] || 0) + 1;
                  return acc;
                }, {});

                return Object.entries(summary)
                  .sort(([, a], [, b]) => Number(b) - Number(a))
                  .slice(0, 6)
                  .map(([name, value]) => (
                    <div key={name}>
                      <div className="mb-1 flex items-center justify-between text-sm text-slate-700">
                        <span>{name}</span>
                        <span className="font-semibold">{value}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                        <div className="h-full rounded-full bg-gradient-to-r from-blue-500 to-indigo-500" style={{ width: `${Math.min((value / Math.max(stats.total, 1)) * 100, 100)}%` }} />
                      </div>
                    </div>
                  ));
              })()}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-slate-800">Export & Download</h2>
            <div className="space-y-3">
              <button type="button" onClick={handleExportExcel} className="flex w-full items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 transition hover:bg-emerald-100">
                <span className="flex items-center gap-2"><Download className="h-4 w-4" /> Export Excel</span>
                <span className="text-xs">CSV</span>
              </button>
              <button type="button" onClick={handlePrintPDF} className="flex w-full items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 transition hover:bg-rose-100">
                <span className="flex items-center gap-2"><Printer className="h-4 w-4" /> Export PDF</span>
                <span className="text-xs">Print</span>
              </button>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                <p className="font-semibold text-slate-800">Current filter summary</p>
                <ul className="mt-2 space-y-1">
                  <li>Records: {filteredRequests.length}</li>
                  <li>Campus: {selectedCampus}</li>
                  <li>Department: {selectedDepartment}</li>
                  <li>Status: {selectedStatus}</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table id="ict-report-table" className="min-w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-semibold">No</th>
                  <th className="px-4 py-3 font-semibold">Employee</th>
                  <th className="px-4 py-3 font-semibold">Employee ID</th>
                  <th className="px-4 py-3 font-semibold">Department</th>
                  <th className="px-4 py-3 font-semibold">Campus</th>
                  <th className="px-4 py-3 font-semibold">Request Date</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">ICT Verified</th>
                  <th className="px-4 py-3 font-semibold">Remarks</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.length > 0 ? (
                  filteredRequests.map((request, index) => {
                    const status = normalizeStatus(request.status || request.approvals?.ict?.status);
                    return (
                      <tr key={request._id || index} className="border-t border-slate-200 hover:bg-slate-50">
                        <td className="px-4 py-3 text-slate-600">{index + 1}</td>
                        <td className="px-4 py-3 font-medium text-slate-800">{request.employee?.name || " "}</td>
                        <td className="px-4 py-3 text-slate-600">{request.employee?.employeeId || " "}</td>
                        <td className="px-4 py-3 text-slate-600">{request.department || " "}</td>
                        <td className="px-4 py-3 text-slate-600">{request.campus || 'Main Campus'}</td>
                        <td className="px-4 py-3 text-slate-600">{formatDate(request.requestDate || request.createdAt)}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap" style={{ backgroundColor: `${getChartColor(status)}20`, color: getChartColor(status), borderColor: `${getChartColor(status)}60` }}>
                            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: getChartColor(status) }} />
                            {status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600">{status === 'ICT Cleared' ? 'Yes' : 'No'}</td>
                        <td className="px-4 py-3 text-slate-600">{request.approvals?.ict?.reason || request.remarks || '—'}</td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="9" className="px-4 py-8 text-center text-sm text-slate-500">
                      No clearance records match the selected filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};

export default ICTReport;