import React from "react";

export default function ClearanceRequests() {
  const requests = [
    { id: 101, employee: 'Amanuel Gebre', status: 'Pending' },
    { id: 102, employee: 'Selamawit Bekele', status: 'Approved' },
    { id: 103, employee: 'Daniel Kassa', status: 'In review' }
  ];

  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Clearance Requests</h1>
      <p className="mt-2 text-sm text-slate-600">Review and manage final clearance workflows.</p>
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-600 uppercase text-xs">
            <tr>
              <th className="px-4 py-3">Request</th>
              <th className="px-4 py-3">Employee</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id} className="border-t border-slate-200 hover:bg-slate-50">
                <td className="px-4 py-3">#{request.id}</td>
                <td className="px-4 py-3">{request.employee}</td>
                <td className="px-4 py-3">{request.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
