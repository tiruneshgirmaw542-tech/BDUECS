import React from "react";

export default function EmployeesList() {
  const employees = [
    { id: 1, name: 'Amanuel Gebre', role: 'Finance Officer' },
    { id: 2, name: 'Selamawit Bekele', role: 'HR Assistant' },
    { id: 3, name: 'Daniel Kassa', role: 'Research Coordinator' }
  ];

  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Employees</h1>
      <p className="mt-2 text-sm text-slate-600">HR-managed employee records.</p>
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-100 text-slate-600 uppercase text-xs">
            <tr>
              <th className="px-4 py-3">ID</th>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Role</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((employee) => (
              <tr key={employee.id} className="border-t border-slate-200 hover:bg-slate-50">
                <td className="px-4 py-3">{employee.id}</td>
                <td className="px-4 py-3">{employee.name}</td>
                <td className="px-4 py-3">{employee.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
