import React from 'react';
import { getStatusBadgeClass } from '../../utils/HRHelper';

export default function ApprovedRequests() {
  const requests = [
    { id: 1003, department: 'Finance Department', date: '13/05/2026' },
    { id: 1004, department: 'Sport Department', date: '16/05/2026' },
    { id: 1005, department: 'Library Department', date: '18/05/2026' },
  ];

  return (
    <div className="p-6 bg-slate-50 min-h-screen space-y-6">
      <h1 className="text-2xl font-bold text-slate-800"> HR Clearance – Approved</h1>

      <div className="bg-white p-5 rounded-xl shadow-sm border border-slate-200">
        <table className="w-full text-left text-sm text-slate-600">
          <thead className="bg-slate-100 text-xs font-semibold text-slate-600 uppercase">
            <tr>
              <th className="p-3">No</th>
              <th className="p-3">Employee ID</th>
              <th className="p-3">Department</th>
              <th className="p-3">Approved Date</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {requests.map((request, idx) => (
              <tr key={request.id} className="hover:bg-slate-50">
                <td className="p-3">{idx + 1}</td>
                <td className="p-3 font-semibold text-slate-800">BDU-{request.id}</td>
                <td className="p-3">{request.department}</td>
                <td className="p-3">{request.date}</td>
                <td className="p-3">
                  <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${getStatusBadgeClass('Approved')}`}>
                    Approved
                  </span>
                </td>
                <td className="p-3 text-center">
                  <button className="bg-blue-600 text-white px-3 py-1 rounded text-xs hover:bg-blue-700">View</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}