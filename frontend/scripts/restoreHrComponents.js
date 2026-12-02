const fs = require('fs');
const path = require('path');
const base = path.join(__dirname, '..');
const files = {
  'src/component/hr/DashboardOverview.jsx': `import React from "react";

export default function DashboardOverview() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">HR Dashboard Overview</h1>
      <p className="mt-2 text-sm text-slate-600">Welcome to the HR officer dashboard.</p>
    </div>
  );
}
`,
  'src/component/hr/EmployeesList.jsx': `import React from "react";

export default function EmployeesList() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Employees List</h1>
      <p className="mt-2 text-sm text-slate-600">Employee records will appear here.</p>
    </div>
  );
}
`,
  'src/component/hr/DepartmentsList.jsx': `import React from "react";

export default function DepartmentsList() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Departments</h1>
      <p className="mt-2 text-sm text-slate-600">Department details will appear here.</p>
    </div>
  );
}
`,
  'src/component/hr/ClearanceRequests.jsx': `import React from "react";

export default function ClearanceRequests() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Clearance Requests</h1>
      <p className="mt-2 text-sm text-slate-600">Clearance requests will appear here.</p>
    </div>
  );
}
`,
  'src/component/hr/DepartmentApprovals.jsx': `import React from "react";

export default function DepartmentApprovals() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Department Approvals</h1>
      <p className="mt-2 text-sm text-slate-600">Approval tasks will appear here.</p>
    </div>
  );
}
`,
  'src/component/hr/CertificatesManager.jsx': `import React from "react";

export default function CertificatesManager() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Certificates Manager</h1>
      <p className="mt-2 text-sm text-slate-600">Certificate management tools will appear here.</p>
    </div>
  );
}
`,
  'src/component/hr/ReportsGenerator.jsx': `import React from "react";

export default function ReportsGenerator() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Reports Generator</h1>
      <p className="mt-2 text-sm text-slate-600">Generate reports from HR data here.</p>
    </div>
  );
}
`,
  'src/component/hr/DocumentsManager.jsx': `import React from "react";

export default function DocumentsManager() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Documents Manager</h1>
      <p className="mt-2 text-sm text-slate-600">HR documents will appear here.</p>
    </div>
  );
}
`,
  'src/component/hr/NotificationsList.jsx': `import React from "react";

export default function NotificationsList() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">Notifications</h1>
      <p className="mt-2 text-sm text-slate-600">All notifications for HR actions appear here.</p>
    </div>
  );
}
`,
  'src/component/hr/HrProfileView.jsx': `import React from "react";

export default function HrProfileView() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">HR Profile</h1>
      <p className="mt-2 text-sm text-slate-600">HR profile details appear here.</p>
    </div>
  );
}
`,
  'src/component/hr/HrSettings.jsx': `import React from "react";

export default function HrSettings() {
  return (
    <div className="p-6 bg-white rounded-3xl shadow-sm">
      <h1 className="text-2xl font-semibold text-slate-900">HR Settings</h1>
      <p className="mt-2 text-sm text-slate-600">HR settings will appear here.</p>
    </div>
  );
}
`
};
for (const [relativePath, content] of Object.entries(files)) {
  const fullPath = path.join(base, relativePath);
  fs.writeFileSync(fullPath, content, 'utf8');
}
console.log('HR component files restored.');
