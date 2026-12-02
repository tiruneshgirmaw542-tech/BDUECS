import React, { useState, useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, UploadCloud, CheckCircle2 } from 'lucide-react';

const clearanceDetails = {
  hr: {
    title: 'HR Clearance',
    status: 'Pending',
    statusStyle: 'text-slate-700 bg-slate-100 border-slate-200',
    description: 'Complete employee separation paperwork, exit interviews, and final HR signoff.',
    checklist: [
      'Signed resignation letter',
      'Final settlement agreement',
      'Exit interview completed',
      'Company ID returned',
    ],
    actionLabel: 'Request HR clearance',
    uploadLabel: 'Upload HR document',
  },
  finance: {
    title: 'Finance Clearance',
    status: 'In Progress',
    statusStyle: 'text-blue-700 bg-blue-100 border-blue-200',
    description: 'Submit final financial documents and resolve any outstanding balances.',
    checklist: [
      'Loan clearance certificate',
      'Expense report submitted',
      'Final payroll verified',
      'Allowance reconciliation completed',
    ],
    actionLabel: 'Submit finance request',
    uploadLabel: 'Upload finance file',
  },
  library: {
    title: 'Library Clearance',
    status: 'Approved',
    statusStyle: 'text-emerald-700 bg-emerald-100 border-emerald-200',
    description: 'Confirm all library items are returned and your account is cleared.',
    checklist: [
      'All borrowed books returned',
      'Overdue fines resolved',
      'Reading room materials returned',
      'Library access deactivated',
    ],
    actionLabel: 'Confirm library clearance',
    uploadLabel: 'Upload library receipt',
  },
  ict: {
    title: 'ICT Clearance',
    status: 'Pending',
    statusStyle: 'text-purple-700 bg-purple-100 border-purple-200',
    description: 'Return IT equipment and close access to network and software systems.',
    checklist: [
      'Laptop and accessories returned',
      'Email account deactivated',
      'Network access removed',
      'Software licenses closed',
    ],
    actionLabel: 'Submit ICT clearance',
    uploadLabel: 'Upload ICT asset receipt',
  },
  sport: {
    title: 'Sport Clearance',
    status: 'Pending',
    statusStyle: 'text-orange-700 bg-orange-100 border-orange-200',
    description: 'Return sport equipment, clear facility obligations, and complete sport directorate signoff.',
    checklist: [
      'Sport equipment returned',
      'Uniforms or gear returned',
      'Facility obligations cleared',
      'Sport directorate approval completed',
    ],
    actionLabel: 'Submit sport clearance',
    uploadLabel: 'Upload sport clearance proof',
  },
  property: {
    title: 'Property Clearance',
    status: 'Pending',
    statusStyle: 'text-indigo-700 bg-indigo-100 border-indigo-200',
    description: 'Hand over all assigned property and confirm institutional asset transfer.',
    checklist: [
      'Office keys returned',
      'Furniture and equipment handed over',
      'Vehicle pass returned',
      'Property handover certificate signed',
    ],
    actionLabel: 'Submit property request',
    uploadLabel: 'Upload handover proof',
  },
  department: {
    title: 'Department Clearance',
    status: 'In Progress',
    statusStyle: 'text-teal-700 bg-teal-100 border-teal-200',
    description: 'Transfer active projects and receive department head approval.',
    checklist: [
      'Project documentation shared',
      'Pending tasks delegated',
      'Department handover approved',
      'Final department acknowledgment signed',
    ],
    actionLabel: 'Request department clearance',
    uploadLabel: 'Upload handover document',
  },
  security: {
    title: 'Security Clearance',
    status: 'Pending',
    statusStyle: 'text-rose-700 bg-rose-100 border-rose-200',
    description: 'Complete all security protocols and return access credentials.',
    checklist: [
      'ID card returned',
      'Facility passes deactivated',
      'Security equipment returned',
      'Security release authorized',
    ],
    actionLabel: 'Submit security request',
    uploadLabel: 'Upload security proof',
  },
  support: {
    title: 'Additional Support',
    status: 'Available',
    statusStyle: 'text-sky-700 bg-sky-100 border-sky-200',
    description: 'Submit special clearance requests or exceptions for administrative support.',
    checklist: [
      'Support request form completed',
      'Exception justification provided',
      'Supervisor acknowledgment added',
      'Required approvals attached',
    ],
    actionLabel: 'Open support request',
    uploadLabel: 'Upload support documents',
  },
};

export default function ClearanceDetails() {
  const navigate = useNavigate();
  const { type } = useParams();
  const [selectedFile, setSelectedFile] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  const selectedClearance = useMemo(
    () => clearanceDetails[type] || {
      title: 'General Clearance',
      status: 'Pending',
      statusStyle: 'text-slate-700 bg-slate-100 border-slate-200',
      description: 'Follow the checklist below to complete your clearance request.',
      checklist: ['Review required items', 'Upload supporting files', 'Submit the request', 'Await confirmation'],
      actionLabel: 'Submit clearance request',
      uploadLabel: 'Upload supporting file',
    },
    [type],
  );

  const handleFileChange = (event) => {
    setSelectedFile(event.target.files?.[0] ?? null);
    setSubmitted(false);
  };

  const handleSubmit = () => {
    setSubmitted(true);
  };

  return (
    <main className="min-h-screen bg-slate-50 py-10">
      <div className="mx-auto max-w-6xl px-6 lg:px-8">
        <button
          onClick={() => navigate('/services')}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-blue-600 transition mb-8"
        >
          <ArrowLeft size={18} />
          Back to Services
        </button>

        <div className="rounded-[2rem] border border-slate-200 bg-white p-8 shadow-xl">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm uppercase tracking-[0.35em] text-slate-500 font-semibold">
                Clearance details
              </p>
              <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold text-slate-900">
                {selectedClearance.title}
              </h1>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-600">
                {selectedClearance.description}
              </p>
            </div>

            <span className={`inline-flex items-center rounded-full border px-4 py-2 text-sm font-semibold ${selectedClearance.statusStyle}`}>
              <CheckCircle2 size={16} className="mr-2" />
              {selectedClearance.status}
            </span>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
            <div className="space-y-6">
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm font-semibold text-slate-900">Department checklist</p>
                  <span className="text-xs uppercase tracking-[0.35em] text-slate-500">{selectedClearance.checklist.length} items</span>
                </div>

                <ul className="space-y-3">
                  {selectedClearance.checklist.map((item) => (
                    <li key={item} className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
                      <FileText size={18} className="mt-1 text-blue-600" />
                      <p className="text-sm leading-6 text-slate-700">{item}</p>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-3xl border border-slate-200 bg-white p-6">
                <p className="text-sm font-semibold text-slate-900">Clearance request</p>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Use the form below to upload supporting documents and submit your clearance request for this department.
                </p>

                <div className="mt-6 space-y-4">
                  <label className="block text-sm font-medium text-slate-700" htmlFor="clearanceUpload">
                    {selectedClearance.uploadLabel}
                  </label>
                  <input
                    id="clearanceUpload"
                    type="file"
                    onChange={handleFileChange}
                    className="block w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-700 transition focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                  />

                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="inline-flex items-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.98]"
                  >
                    <UploadCloud size={18} />
                    {selectedClearance.actionLabel}
                  </button>

                  {selectedFile && (
                    <p className="text-sm text-slate-600">Selected file: <span className="font-medium text-slate-900">{selectedFile.name}</span></p>
                  )}

                  {submitted && (
                    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
                      Your request has been recorded. A clearance officer will review it shortly.
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6">
              <p className="text-sm font-semibold text-slate-900">Department summary</p>
              <p className="mt-3 text-sm leading-6 text-slate-600">
                This view helps you complete the required handover and submit supporting documentation for the selected clearance department.
              </p>
              <div className="mt-6 space-y-4">
                <div className="rounded-3xl border border-slate-200 bg-white p-4">
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Department</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{selectedClearance.title}</p>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-white p-4">
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Current status</p>
                  <p className="mt-2 text-sm font-semibold text-slate-900">{selectedClearance.status}</p>
                </div>
                <div className="rounded-3xl border border-slate-200 bg-white p-4">
                  <p className="text-xs uppercase tracking-[0.35em] text-slate-500">Next step</p>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Upload the requested documents and submit the request for review.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
