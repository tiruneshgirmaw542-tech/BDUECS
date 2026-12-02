import React, { useState } from "react";

export default function ReportsGenerator() {
  const [reportType, setReportType] = useState('Attendance');
  const reportOptions = ['Attendance', 'Clearance', 'Performance'];

  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Reports Generator</h1>
          <p className="mt-2 text-sm text-slate-600">Select a report type and generate HR metrics.</p>
        </div>
        <select
          value={reportType}
          onChange={(e) => setReportType(e.target.value)}
          className="rounded-2xl border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
        >
          {reportOptions.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      </div>
      <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
        Generating <span className="font-semibold text-slate-900">{reportType}</span> report now.
      </div>
    </div>
  );
}
