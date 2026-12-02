import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const base = path.resolve(__dirname, '..');
const components = {
  'src/component/hr/DashboardOverview.jsx': `import React from "react";

export default function DashboardOverview() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Dashboard Overview</h1>
      <p className="mt-2 text-sm text-slate-600">Welcome to the HR dashboard overview.</p>
    </div>
  );
}
`,
  'src/component/hr/EmployeesList.jsx': `import React from "react";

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
`,
  'src/component/hr/DepartmentsList.jsx': `import React from "react";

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
`,
  'src/component/hr/ClearanceRequests.jsx': `import React from "react";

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
`,
  'src/component/hr/DepartmentApprovals.jsx': `import React from "react";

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
`,
  'src/component/hr/CertificatesManager.jsx': `import React from "react";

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
`,
  'src/component/hr/ReportsGenerator.jsx': `import React, { useState } from "react";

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
`,
  'src/component/hr/DocumentsManager.jsx': `import React from "react";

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
`,
  'src/component/hr/NotificationsList.jsx': `import React from "react";

export default function NotificationsList() {
  const notifications = [
    { id: 401, message: 'New clearance request submitted', time: '10m ago' },
    { id: 402, message: 'Department approval received', time: '1h ago' }
  ];

  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Notifications</h1>
      <p className="mt-2 text-sm text-slate-600">HR alerts and system messages.</p>
      <div className="mt-6 space-y-2">
        {notifications.map((notification) => (
          <div key={notification.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-sm text-slate-900">{notification.message}</p>
            <p className="text-xs text-slate-500">{notification.time}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
`,
  'src/component/hr/HrProfileView.jsx': `import React from "react";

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
`};

for (const [relativePath, content] of Object.entries(components)) {
  const fullPath = path.join(base, relativePath);
  fs.mkdirSync(path.dirname(fullPath), { recursive: true });
  fs.writeFileSync(fullPath, content, 'utf8');
}
console.log('HR component files rewritten successfully.');
