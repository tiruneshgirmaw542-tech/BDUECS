import React from 'react';

export default function EmployeeRecords() {
  return (
    <div className="p-6 bg-slate-50 min-h-screen space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-800"> Employee Records – Personnel Records</h1>
        <button className="bg-teal-800 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-teal-900">
          + Add Record
        </button>
      </div>

      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-100 text-xs font-semibold text-slate-600 uppercase">
            <tr>
              <th className="p-3">No</th>
              <th className="p-3">Employee ID</th>
              <th className="p-3">Record Type</th>
              <th className="p-3">Document</th>
              <th className="p-3">Date</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {[
              { type: 'Contract', file: 'contract_doc.pdf' },
              { type: 'Appointment', file: 'appointment_doc.pdf' },
              { type: 'Promotion', file: 'promotion_doc.pdf' },
              { type: 'Transfer', file: 'transfer_doc.pdf' },
            ].map((item, idx) => (
              <tr key={idx} className="hover:bg-slate-50">
                <td className="p-3">{idx + 1}</td>
                <td className="p-3 font-semibold text-slate-800">BDU-100{idx + 1}</td>
                <td className="p-3">{item.type}</td>
                <td className="p-3 text-teal-700 underline font-medium">{item.file}</td>
                <td className="p-3">15/05/2026</td>
                <td className="p-3 text-center space-x-2">
                  <button className="text-blue-600 hover:underline text-xs">View</button>
                  <button className="text-rose-600 hover:underline text-xs">Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}