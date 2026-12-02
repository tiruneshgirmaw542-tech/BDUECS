import React from "react";

export default function CertificatesManager() {
  const certificates = [
    { id: 'C-001', employee: 'Amanuel Gebre', type: 'Final Clearance' },
    { id: 'C-002', employee: 'Selamawit Bekele', type: 'Service Letter' }
  ];

  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Certificates</h1>
      <p className="mt-2 text-sm text-slate-600">Generate and manage certificates.</p>
      <div className="mt-6 space-y-4">
        {certificates.map((certificate) => (
          <div key={certificate.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="font-semibold text-slate-900">{certificate.type}</p>
            <p className="text-sm text-slate-600">Employee: {certificate.employee}</p>
            <p className="text-sm text-slate-500">ID: {certificate.id}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
