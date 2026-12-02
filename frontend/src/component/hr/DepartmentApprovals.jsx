import React from "react";

export default function DepartmentApprovals() {
  const approvals = [
    { id: 201, department: 'Research', outcome: 'Approved' },
    { id: 202, department: 'Finance', outcome: 'Pending' },
    { id: 203, department: 'Library', outcome: 'Rejected' }
  ];

  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Department Approvals</h1>
      <p className="mt-2 text-sm text-slate-600">Track approvals for department requests.</p>
      <div className="mt-6 space-y-3">
        {approvals.map((item) => (
          <div key={item.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-900">{item.department}</span>
              <span className="rounded-full bg-slate-200 px-3 py-1 text-xs uppercase text-slate-600">{item.outcome}</span>
            </div>
            <p className="mt-1 text-sm text-slate-600">Approval #{item.id}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
