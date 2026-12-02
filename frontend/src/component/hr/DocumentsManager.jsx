import React from "react";

export default function DocumentsManager() {
  const documents = [
    { id: 301, title: 'Employment Agreement', status: 'Approved' },
    { id: 302, title: 'Clearance Form', status: 'Pending' }
  ];

  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Documents</h1>
      <p className="mt-2 text-sm text-slate-600">Manage HR-related documents and records.</p>
      <div className="mt-6 space-y-3">
        {documents.map((document) => (
          <div key={document.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-4">
              <span className="font-semibold text-slate-900">{document.title}</span>
              <span className="rounded-full bg-slate-200 px-3 py-1 text-xs uppercase text-slate-600">{document.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
