import React from "react";

export default function DepartmentsList() {
  const departments = [
    { id: 1, name: 'Human Resources', head: 'Berhane Alemu' },
    { id: 2, name: 'Finance', head: 'Almaz Tesfaye' },
    { id: 3, name: 'Academic Affairs', head: 'Yared Tadesse' }
  ];

  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Departments</h1>
      <p className="mt-2 text-sm text-slate-600">HR department overview.</p>
      <div className="mt-6 space-y-4">
        {departments.map((department) => (
          <div key={department.id} className="rounded-2xl border border-slate-200 p-4 bg-slate-50">
            <h2 className="font-semibold text-slate-900">{department.name}</h2>
            <p className="text-sm text-slate-600">Head: {department.head}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
