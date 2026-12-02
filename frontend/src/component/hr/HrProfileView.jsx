import React from "react";

export default function HrProfileView() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">HR Profile</h1>
      <p className="mt-2 text-sm text-slate-600">View and update HR officer profile information.</p>
      <div className="mt-6 space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase text-slate-500">Name</p>
            <p className="font-semibold text-slate-900">Amanuel Gebre</p>
          </div>
          <div>
            <p className="text-xs uppercase text-slate-500">Email</p>
            <p className="font-semibold text-slate-900">hr@bdu.edu.et</p>
          </div>
          <div>
            <p className="text-xs uppercase text-slate-500">Role</p>
            <p className="font-semibold text-slate-900">HR Officer</p>
          </div>
          <div>
            <p className="text-xs uppercase text-slate-500">Status</p>
            <p className="font-semibold text-slate-900">Active</p>
          </div>
        </div>
      </div>
    </div>
  );
}
