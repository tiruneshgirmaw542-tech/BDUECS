import React, { useEffect, useState } from 'react';
import { Eye, Download } from 'lucide-react';
import API from '../../utils/api';

const reportTypes = [
  'Employee Report',
  'Clearance Report',
  'Department Report',
  'Asset Report',
  'Monthly Report',
];

const formatDate = (value) => {
  if (!value) return 'N/A';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString();
};

const GenerateReport = () => {
  const [reportType, setReportType] = useState(reportTypes[0]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [selectedReport, setSelectedReport] = useState(null);

  const fetchReports = async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get('/report');
      setReports(response.data?.reports || []);
    } catch (requestError) {
      console.error('Failed to fetch reports:', requestError);
      setReports([]);
      setError(requestError.response?.data?.message || requestError.response?.data?.error || requestError.message || 'Unable to load reports.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleGenerate = async () => {
    try {
      setGenerating(true);
      setError('');
      const response = await API.post('/report/generate', { reportType });
      if (!response.data?.success) {
        throw new Error(response.data?.message || 'Failed to generate report.');
      }
      await fetchReports();
    } catch (requestError) {
      console.error('Generate report error:', requestError);
      setError(requestError.response?.data?.message || requestError.response?.data?.error || requestError.message || 'Failed to generate report.');
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = (report) => {
    const content = JSON.stringify(report.details || report, null, 2);
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(report.reportName || 'report').replace(/\s+/g, '_')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="mx-auto max-w-5xl space-y-5">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Generate Report</h2>
          <p className="mt-1 text-sm text-slate-500">Create and manage administrative reports.</p>
        </div>

        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-end gap-3">
            <label className="text-sm font-semibold text-slate-700">
              <span className="mb-1 block">Report type</span>
              <select value={reportType} onChange={(event) => setReportType(event.target.value)} className="rounded border border-slate-300 bg-white px-3 py-2 font-normal">
                {reportTypes.map((type) => <option key={type}>{type}</option>)}
              </select>
            </label>
            <button type="button" onClick={handleGenerate} disabled={generating} className="rounded bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700 disabled:opacity-60">
              {generating ? 'Generating...' : 'Generate Report'}
            </button>
          </div>
          {error && <p className="mt-4 rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        </section>

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-200 p-5"><h3 className="font-semibold text-slate-800">Generated Reports</h3></div>
          {loading ? <p className="p-8 text-center text-slate-500">Loading reports...</p> : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm text-slate-600">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500"><tr><th className="px-5 py-3">No</th><th className="px-5 py-3">Report Name</th><th className="px-5 py-3">Generated Date</th><th className="px-5 py-3 text-center">Action</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {!reports.length ? <tr><td colSpan="4" className="p-8 text-center">No reports generated yet.</td></tr> : reports.map((report, index) => (
                    <tr key={report._id || index} className="hover:bg-slate-50"><td className="px-5 py-3">{index + 1}</td><td className="px-5 py-3 font-medium text-slate-800">{report.reportName || report.reportType || 'Report'}</td><td className="px-5 py-3">{formatDate(report.generatedDate || report.createdAt)}</td><td className="space-x-2 px-5 py-3 text-center"><button type="button" onClick={() => setSelectedReport(report)} className="inline-flex items-center gap-1 rounded bg-teal-600 px-3 py-1.5 text-xs text-white hover:bg-teal-700"><Eye size={14} /> View</button><button type="button" onClick={() => handleDownload(report)} className="inline-flex items-center gap-1 rounded bg-blue-600 px-3 py-1.5 text-xs text-white hover:bg-blue-700"><Download size={14} /> Download</button></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {selectedReport && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" role="dialog" aria-modal="true"><div className="max-h-[80vh] w-full max-w-2xl overflow-auto rounded-lg bg-white p-5 shadow-xl"><div className="mb-4 flex items-center justify-between"><h3 className="font-semibold text-slate-800">{selectedReport.reportName || selectedReport.reportType}</h3><button type="button" onClick={() => setSelectedReport(null)} className="text-xl text-slate-500" aria-label="Close">&times;</button></div><pre className="overflow-auto rounded border border-slate-200 bg-slate-50 p-4 text-xs">{JSON.stringify(selectedReport.details || selectedReport, null, 2)}</pre></div></div>}
      </div>
    </div>
  );
};

export default GenerateReport;