import React from 'react';
import { User, Paperclip } from 'lucide-react';
import StatusBadge from '../common/StatusBadge';

const RequestDetails = ({ request }) => {
  if (!request) return <div className="p-6 text-center text-xs text-gray-400">Select a request to view details.</div>;

  return (
    <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm space-y-6">
      <div className="flex justify-between items-start border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-base font-bold text-gray-800">Request Details</h2>
          <p className="text-xs text-gray-400">ID: {request._id || 'N/A'}</p>
        </div>
        <StatusBadge status={request.status} />
      </div>

      {/* Applicant Meta */}
      <div className="flex items-center space-x-4 bg-slate-50 p-4 rounded-xl">
        <div className="w-12 h-12 bg-slate-200 rounded-full flex items-center justify-center text-slate-500">
          <User className="w-6 h-6" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-gray-800">{request.employeeName || request.employeeId?.fullName}</h4>
          <p className="text-xs text-gray-500">{request.employeeId?.employeeCode || 'EMP-XXXX'} • {request.departmentName || 'Computer Science'}</p>
        </div>
      </div>

      {/* Request Specifications */}
      <div className="grid grid-cols-2 gap-4 text-xs">
        <div>
          <span className="text-gray-400 block font-medium">Request Date</span>
          <span className="text-gray-700 font-semibold">{new Date(request.createdAt).toLocaleDateString()}</span>
        </div>
        <div>
          <span className="text-gray-400 block font-medium">Clearance Type</span>
          <span className="text-gray-700 font-semibold">{request.clearanceType || 'Regular Clearance'}</span>
        </div>
        <div className="col-span-2">
          <span className="text-gray-400 block font-medium">Reason</span>
          <p className="text-gray-700 font-medium mt-0.5">{request.reason || 'End of contract / resignation.'}</p>
        </div>
      </div>

      {/* Statement */}
      <div className="border-t border-gray-100 pt-4">
        <span className="text-xs font-bold text-gray-700 block mb-1">Employee Statement</span>
        <p className="text-xs text-gray-600 leading-relaxed bg-gray-50 p-3 rounded-lg italic">
          "{request.statement || 'I hereby request clearance as I am leaving the university after completing my service.'}"
        </p>
      </div>

      {/* Attachments */}
      {request.attachments?.length > 0 && (
        <div className="border-t border-gray-100 pt-4">
          <span className="text-xs font-bold text-gray-700 block mb-2">Attachments</span>
          <div className="flex flex-wrap gap-2">
            {request.attachments.map((file, idx) => (
              <a
                key={idx}
                href={file.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-blue-50 text-blue-600 rounded-lg text-xs font-medium hover:bg-blue-100 transition-colors"
              >
                <Paperclip className="w-3.5 h-3.5" />
                <span>{file.name || `Document_${idx + 1}`}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default RequestDetails;