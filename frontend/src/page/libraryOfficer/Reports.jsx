import React, { useEffect, useMemo, useState } from 'react';
import { Download, Eye, FileText, RefreshCw, Send, X } from 'lucide-react';
import API from '../../utils/api.jsx';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const statusOf = (item) => displayClearanceStatus(item.approvals?.library?.status || item.status || item.overallStatus || 'Pending');
const dateOf = (item) => item.requestDate || item.createdAt;
const employeeNameOf = (item) => item.employeeId?.userId?.name || item.employee?.userId?.name || item.employeeName || 'N/A';
const employeeIdOf = (item) => item.employeeId?.employeeId || (typeof item.employeeId === 'string' ? item.employeeId : 'N/A');
const departmentOf = (item) => item.departmentId?.dep_name || item.employeeId?.department?.dep_name || item.department || 'Not assigned';
const formatDate = (value) => value ? new Date(value).toLocaleDateString() : 'N/A';

const Reports = () => {
  const [clearances, setClearances] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [generating, setGenerating] = useState(false);
  const [sending, setSending] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [selectedReportType, setSelectedReportType] = useState('Library Clearance Report');
  const [fromDate, setFromDate] = useState(new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  
  // ለ View ሞዳል (Modal) የሚረዱ ስቴቶች
  const [showModal, setShowModal] = useState(false);
  const [reportData, setReportData] = useState([]);
  const [currentReportTitle, setCurrentReportTitle] = useState('');

  const loadReportData = async () => {
    try {
      setLoadingData(true); setError('');
      const clearanceResponse = await API.get('/clearance');
      setClearances(clearanceResponse.data?.clearances || []);
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to load report data.');
    } finally { setLoadingData(false); }
  };

  useEffect(() => { loadReportData(); }, []);

  const reportDataForFilters = useMemo(() => clearances.filter((item) => {
    const date = new Date(dateOf(item));
    return (!fromDate || date >= new Date(`${fromDate}T00:00:00`)) && (!toDate || date <= new Date(`${toDate}T23:59:59`));
  }), [clearances, fromDate, toDate]);

  const reportList = useMemo(() => {
    const types = [{ name: 'Library Clearance Report', type: 'all' }, { name: 'Pending Library Clearance Report', type: 'pending' }, { name: 'Approved Library Clearance Report', type: 'approved' }, { name: 'Returned Library Clearance Report', type: 'returned' }];
    return types.map((item, index) => ({ ...item, id: index + 1, rows: reportDataForFilters.filter((row) => item.type === 'all' || (item.type === 'approved' ? ['Approved', 'Completed'].includes(statusOf(row)) : statusOf(row).toLowerCase().includes(item.type))) }));
  }, [reportDataForFilters]);

  const handleGenerateReport = async () => {
    try {
      setGenerating(true); setError(''); setMessage('');
      await API.post('/report/generate', { reportType: 'Clearance Report' });
      setMessage(`Report generated successfully for ${fromDate} to ${toDate}.`);
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to generate report.');
    } finally { setGenerating(false); }
  };

  const handleSendToHr = async () => {
    try {
      setSending(true); setError(''); setMessage('');
      await API.post('/report/send-to-hr', {
        reportType: selectedReportType,
        fromDate,
        toDate,
        reportData: { rows: reportDataForFilters },
      });
      setMessage('Report sent to HR successfully.');
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to send report to HR.');
    } finally { setSending(false); }
  };

  // 1. VIEW ቁልፍ ሲጫን ዴታውን አምጥቶ ሞዳል መክፈት
  const handleViewReport = (report) => {
    setCurrentReportTitle(report.name);
    setReportData(report.rows);
    setShowModal(true);
  };

  // 2. DOWNLOAD ቁልፍ ሲጫን ፋይሉን ଡਾውንሎድ ማድረግ (CSV format)
  const handleDownloadReport = (report) => {
    try {
      if (!report.rows.length) { setError('There is no data in this report for the selected dates.'); return; }
      const rows = [['Employee ID', 'Employee', 'Department', 'Status', 'Date'], ...report.rows.map((item) => [employeeIdOf(item), employeeNameOf(item), departmentOf(item), statusOf(item), formatDate(dateOf(item))])];
      const csvContent = "data:text/csv;charset=utf-8," + rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')).join('\n');
      
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `${report.name.toLowerCase().replace(/\s+/g, '_')}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
    } catch {
      setError(`Failed to download ${report.name}.`);
    }
  };

  return (
    <div className="space-y-5 p-6">
      <div className="flex items-end justify-between gap-3"><div><h2 className="text-xl font-bold text-slate-800">Reports</h2></div><button type="button" onClick={loadReportData} disabled={loadingData} className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600"><RefreshCw size={14} className={loadingData ? 'animate-spin' : ''} /> Refresh</button></div>
      {error && <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      {message && <div role="status" className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}

      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
        {/* Controls Bar */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pb-4 border-b border-slate-100 items-end">
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">Select Report</label>
            <select 
              value={selectedReportType}
              onChange={(e) => setSelectedReportType(e.target.value)}
              className="w-full text-xs p-2 border border-slate-300 rounded-md focus:ring-1 focus:ring-teal-500"
            >
              <option>Library Clearance Report</option>
              <option>Pending Library Clearance Report</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">From</label>
            <input 
              type="date" 
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full text-xs p-2 border border-slate-300 rounded-md" 
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-500 mb-1">To</label>
            <input 
              type="date" 
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full text-xs p-2 border border-slate-300 rounded-md" 
            />
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleGenerateReport}
              disabled={generating}
              className="flex-1 bg-teal-600 hover:bg-teal-700 text-white py-2 px-4 rounded-md text-xs font-semibold shadow-sm transition-colors disabled:opacity-60"
            >
              {generating ? 'Generating...' : 'Generate Report'}
            </button>
            <button
              type="button"
              onClick={handleSendToHr}
              disabled={sending || loadingData}
              title="Send report to HR"
              className="inline-flex items-center justify-center gap-1 rounded-md bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:opacity-60"
            >
              <Send size={14} /> {sending ? 'Sending...' : 'Send to HR'}
            </button>
          </div>
        </div>

        {/* Reports Table */}
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
            <tr>
              <th className="p-3">No.</th>
              <th className="p-3">Report Name</th>
              <th className="p-3">Generated Date</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {reportList.map((row) => (
              <tr key={row.id} className="hover:bg-slate-50">
                <td className="p-3 text-slate-400">{row.id}</td>
                <td className="p-3 font-semibold text-slate-800 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-teal-600" />
                  {row.name}
                </td>
                <td className="p-3 text-slate-500">{formatDate(new Date())}</td>
                <td className="p-3 text-center space-x-2">
                  {/* አክቲቭ የሆነው VIEW ቁልፍ */}
                  <button 
                    onClick={() => handleViewReport(row)}
                    className="bg-teal-600 hover:bg-teal-700 text-white px-2.5 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                  >
                    <Eye className="w-3 h-3" /> View
                  </button>
                  {/* አክቲቭ የሆነው DOWNLOAD ቁልፍ */}
                  <button 
                    onClick={() => handleDownloadReport(row)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-2.5 py-1 rounded text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                  >
                    <Download className="w-3 h-3" /> Download
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* VIEW MODAL (ሪፖርቱ ሲጫን የሚያሳይ ፕሪቪው መስኮት) */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full p-6 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-base font-bold text-slate-800">{currentReportTitle} - Preview</h3>
              <button 
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-64 overflow-y-auto">
              {loadingData ? (
                <p className="text-center py-4 text-slate-500">Loading report data...</p>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-100 text-slate-600">
                      <th className="p-2 border">Employee ID</th>
                      <th className="p-2 border">Department</th>
                      <th className="p-2 border">Status</th>
                      <th className="p-2 border">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reportData.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        <td className="p-2 border">{employeeIdOf(item)}</td>
                        <td className="p-2 border">{departmentOf(item)}</td>
                        <td className="p-2 border capitalize">{statusOf(item)}</td>
                        <td className="p-2 border">{formatDate(dateOf(item))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Reports;