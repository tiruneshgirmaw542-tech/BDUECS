import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { 
  User, 
  ArrowLeft, 
  CheckCircle, 
  RotateCcw,
  Search,
  Paperclip
} from 'lucide-react';
import api from '../../utils/api';
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const DeptRequests = () => {
  const { id: requestedRequestId } = useParams();
  const [searchParams] = useSearchParams();
  const requestIdFromQuery = searchParams.get('id');
  const selectedRequestId = requestedRequestId || requestIdFromQuery;
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(selectedRequestId ? 'All' : 'Pending');
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Fetch Requests from Backend
  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await api.get('/dept-head/requests', {
        params: { status: activeTab === 'Returned' ? 'Rejected' : activeTab !== 'All' ? activeTab : 'All' }
      });

      if (res.data.success) {
        const requestsList = res.data.requests || res.data.data || [];
        const uniqueRequests = Array.from(
          new Map(
            requestsList
              .filter((req) => req && (req._id || req.id))
              .map((req) => [req._id || req.id, req])
          ).values()
        ).sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

        setRequests(uniqueRequests);
        setError(null);
      } else {
        setError(res.data.message || 'Failed to load requests');
      }
    } catch (err) {
      console.error('Error fetching requests:', err);
      setError(err.response?.data?.message || 'Failed to load requests');
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, [activeTab]);

  useEffect(() => {
    if (!selectedRequestId || !requests.length) return;
    const requestedRequest = requests.find((request) => String(request._id || request.id) === selectedRequestId);
    if (requestedRequest) setSelectedRequest(requestedRequest);
  }, [selectedRequestId, requests]);

  // Handle Approve / Reject Actions
  const handleApprovalAction = async (status) => {
    if (['Rejected', 'Returned'].includes(status) && !comment.trim()) {
      setFeedback({ type: 'error', message: `Please provide a reason for ${status.toLowerCase()} in the comment field.` });
      return;
    }

    try {
      setSubmitting(true);
      setFeedback(null);
      const endpoint =
        status === 'Approved'
          ? `/dept-head/approve/${selectedRequest._id}`
          : `/dept-head/reject/${selectedRequest._id}`;

      const payload =
        status === 'Approved'
          ? { comment: comment || 'Approved by Department Head' }
          : { reason: comment || `${status} by Department Head`, status };

      const res = await api.put(endpoint, payload);

      if (res.data.success) {
        const clearance = res.data.clearance || {};
        const updatedRequest = {
          ...selectedRequest,
          ...clearance,
          approvals: {
            ...selectedRequest.approvals,
            ...clearance.approvals,
            deptHead: {
              ...selectedRequest.approvals?.deptHead,
              ...clearance.approvals?.deptHead,
              status,
            },
          },
        };
        setSelectedRequest(updatedRequest);
        setRequests((current) => current.map((request) =>
          String(request._id || request.id) === String(selectedRequest._id || selectedRequest.id)
            ? updatedRequest
            : request
        ));
        setFeedback({ type: 'success', message: `Request successfully ${status === 'Rejected' || status === 'Returned' ? 'returned' : status.toLowerCase()}!` });
        setComment('');
        fetchRequests();
      } else {
        setFeedback({ type: 'error', message: res.data.message || 'Unable to process request.' });
      }
    } catch (err) {
      console.error('Error processing approval:', err);
      const errorMsg = err.response?.data?.message || err.message || 'Failed to process request action';
      setFeedback({ type: 'error', message: errorMsg });
    } finally {
      setSubmitting(false);
    }
  };

  // Status Badge Styling
  const getStatusBadge = (status) => {
    switch (status) {
      case 'Approved':
      case 'Completed':
        return 'bg-emerald-50 text-emerald-600 border-emerald-200';
      case 'Rejected':
      case 'Returned':
        return 'bg-rose-50 text-rose-600 border-rose-200';
      case 'Resubmitted':
        return 'bg-indigo-50 text-indigo-600 border-indigo-200';
      case 'In Progress':
        return 'bg-blue-50 text-blue-600 border-blue-200';
      default:
        return 'bg-amber-50 text-amber-600 border-amber-200';
    }
  };

  // Helper function to resolve Employee Name safely
  const getEmployeeName = (req) => {
    return req?.employeeName || req?.employeeId?.userId?.name || req?.userId?.name || 'N/A';
  };

  // Helper function to resolve Employee Code safely
  const getEmployeeCode = (req) => {
    return req?.employeeCode || req?.employeeId?.employeeId || 'N/A';
  };

  const getEmployeePhone = (req) => {
    const employee = req?.employeeId || {};
    return req?.phoneNumber || req?.phone || employee?.phone || employee?.userId?.phone || 'N/A';
  };

  const getEmployeePhoto = (req) => {
    const employee = req?.employeeId || {};
    const profileImage = req?.profileImage || employee?.userId?.profileImage || employee?.profileImage || req?.userId?.profileImage;

    if (!profileImage) return '';
    if (profileImage.startsWith('http') || profileImage.startsWith('data:')) return profileImage;
    const normalized = profileImage.replace(/^\/+/, '');
    return normalized.startsWith('uploads/') ? `/${normalized}` : `/uploads/${normalized}`;
  };

  const getRequestStatus = (req) => {
    const rawStatus = req?.approvals?.deptHead?.status || req?.overallStatus || req?.status || 'Pending';
    return {
      PENDING_DEPARTMENT_HEAD: 'Pending',
      'Pending Dept Head Approval': 'Pending',
      DEPARTMENT_HEAD_APPROVED: 'Approved',
      'In Progress': 'Approved',
      IN_PROGRESS: 'Approved',
      REJECTED: 'Returned',
      RETURNED: 'Returned',
    }[rawStatus] || displayClearanceStatus(rawStatus);
  };

  // Client-side Filtering
  const filteredRequests = requests.filter((req) => {
    const status = getRequestStatus(req);

    let matchesTab = true;
    if (activeTab === 'Pending') {
      matchesTab = status === 'Pending Dept Head Approval' || status === 'Pending';
    } else if (activeTab === 'In Progress') {
      matchesTab = status === 'In Progress';
    } else if (activeTab === 'Approved') {
      matchesTab = status === 'Approved' || status === 'Completed';
    } else if (activeTab === 'Returned') {
      matchesTab = status === 'Returned';
    } else if (activeTab === 'Resubmitted') {
      matchesTab = status === 'Resubmitted';
    }

    const name = getEmployeeName(req).toLowerCase();
    const code = getEmployeeCode(req).toLowerCase();
    const search = searchTerm.toLowerCase();

    const matchesSearch = !searchTerm || name.includes(search) || code.includes(search);

    return matchesTab && matchesSearch;
  });
  const selectedStatus = selectedRequest ? getRequestStatus(selectedRequest) : 'Pending';
  const canDecide = ['Pending', 'Resubmitted'].includes(selectedStatus);

  return (
    <div className="bg-slate-50 min-h-screen p-4 md:p-6">
      {/* Top Header Bar */}
      <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
        <h1 className="text-lg font-bold text-slate-800">
          Clearance Requests – {selectedRequest ? 'Request Details' : 'Pending Requests'}
        </h1>
        {selectedRequest && (
          <button
            onClick={() => {
              if (selectedRequestId) {
                navigate('/dept-head/requests');
                return;
              }
              setSelectedRequest(null);
              setComment('');
            }}
            className="flex items-center gap-1.5 text-xs bg-white hover:bg-slate-100 text-slate-700 px-3 py-1.5 rounded-lg border border-slate-300 font-medium transition-all shadow-sm"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Requests
          </button>
        )}
      </div>

      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`mb-4 rounded-lg border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.type === 'success' ? '✓ ' : ''}{feedback.message}
        </div>
      )}

      {!selectedRequest ? (
        <>
          {/* Tabs & Search Header */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden mb-6">
            <div className="flex flex-col sm:flex-row justify-between items-center border-b border-slate-200 bg-slate-50/50 px-4 pt-2 gap-4">
              <div className="flex space-x-1 overflow-x-auto w-full sm:w-auto">
                {['Pending', 'In Progress', 'Approved', 'Returned', 'Resubmitted', 'All'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => {
                      setActiveTab(tab);
                      setSelectedRequest(null);
                    }}
                    className={`py-3 px-5 text-xs font-semibold transition-all whitespace-nowrap ${
                      activeTab === tab
                        ? 'text-teal-700 border-b-2 border-teal-600 font-bold bg-white'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="relative pb-2 sm:pb-0 w-full sm:w-64">
                <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search by Name or ID..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
                />
              </div>
            </div>
          </div>

          {/* Table Listing */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 uppercase">
                  <tr>
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Employee ID</th>
                    <th className="py-3 px-4">Employee Name</th>
                    <th className="py-3 px-4">Department</th>
                    <th className="py-3 px-4">Request Date</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-slate-400">Loading requests...</td>
                    </tr>
                  ) : error ? (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-rose-500 font-medium">{error}</td>
                    </tr>
                  ) : filteredRequests.length > 0 ? (
                    filteredRequests.map((req, idx) => (
                      <tr key={req._id || req.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-medium">{idx + 1}</td>
                        <td className="py-3 px-4 font-semibold text-slate-800">{getEmployeeCode(req)}</td>
                        <td className="py-3 px-4 font-medium text-slate-900">{getEmployeeName(req)}</td>
                        <td className="py-3 px-4">{req.department || req.departmentId?.dep_name || ""}</td>
                        <td className="py-3 px-4">
                          {req.createdAt ? new Date(req.createdAt).toLocaleDateString() : 'N/A'}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full border ${getStatusBadge(getRequestStatus(req))}`}>
                            {getRequestStatus(req)}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            onClick={() => setSelectedRequest(req)}
                            className="bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-medium px-3 py-1 rounded shadow-sm transition-all"
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="py-8 text-center text-slate-400">No requests found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* Detailed Request View */
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 max-w-5xl mx-auto space-y-6">
          <h2 className="text-base font-bold text-slate-800 border-b border-slate-100 pb-3">
            Request Details
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Left Column: Profile Card */}
            <div className="md:col-span-1 bg-slate-50/80 rounded-2xl p-6 border border-slate-200/60 flex flex-col items-center text-center justify-center">
              <div className="mb-4 h-24 w-24 overflow-hidden rounded-full border-2 border-blue-200 bg-blue-100/70 text-blue-600 shadow-sm">
                {getEmployeePhoto(selectedRequest) ? (
                  <img
                    src={getEmployeePhoto(selectedRequest)}
                    alt={getEmployeeName(selectedRequest)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <User className="h-12 w-12" />
                  </div>
                )}
              </div>
              <h3 className="text-base font-bold text-slate-800">{getEmployeeName(selectedRequest)}</h3>
              <p className="text-xs font-bold text-slate-500 mt-0.5">{getEmployeeCode(selectedRequest)}</p>
              <p className="text-xs text-slate-600 mt-1 font-medium">
                {selectedRequest.department || selectedRequest.departmentId?.dep_name || 'N/A'}
              </p>
              <p className="text-xs text-slate-400 font-medium">
                {selectedRequest.designation || selectedRequest.employeeId?.designation || 'Lecturer'}
              </p>
              
              <span className={`mt-3 text-[11px] font-semibold border px-3 py-0.5 rounded-full ${getStatusBadge(selectedStatus)}`}>
                {selectedStatus}
              </span>
            </div>

            {/* Right Column: Key Details */}
            <div className="md:col-span-2 bg-slate-50/80 rounded-2xl p-6 border border-slate-200/60 space-y-3 text-xs text-slate-700 flex flex-col justify-center">
              <div className="grid grid-cols-3 border-b border-slate-200/60 pb-2">
                <span className="text-slate-500 font-medium">Request Date</span>
                <span className="col-span-2 font-semibold text-slate-800">
                  : {selectedRequest.createdAt ? new Date(selectedRequest.createdAt).toLocaleString() : 'N/A'}
                </span>
              </div>

              <div className="grid grid-cols-3 border-b border-slate-200/60 pb-2">
                <span className="text-slate-500 font-medium">Clearance Type</span>
                <span className="col-span-2 font-semibold text-slate-800">
                  : {selectedRequest.clearanceType || 'Regular Clearance'}
                </span>
              </div>

              <div className="grid grid-cols-3 border-b border-slate-200/60 pb-2">
                <span className="text-slate-500 font-medium">Reason</span>
                <span className="col-span-2 font-semibold text-slate-800">
                  : {selectedRequest.reason || 'N/A'}
                </span>
              </div>

              <div className="grid grid-cols-3 border-b border-slate-200/60 pb-2">
                <span className="text-slate-500 font-medium">Phone Number</span>
                <span className="col-span-2 font-semibold text-slate-800">
                  : {getEmployeePhone(selectedRequest)}
                </span>
              </div>

              <div className="grid grid-cols-3 border-b border-slate-200/60 pb-2">
                <span className="text-slate-500 font-medium">Email</span>
                <span className="col-span-2 font-semibold text-slate-800">
                  : {selectedRequest.email || selectedRequest.employeeId?.userId?.email || 'N/A'}
                </span>
              </div>

              <div className="grid grid-cols-3 items-center">
                <span className="text-slate-500 font-medium">Attachments</span>
                <span className="col-span-2 font-semibold text-slate-800 flex items-center gap-1.5">
                  : {selectedRequest.attachmentUrl || selectedRequest.attachment ? (
                    <>
                      <Paperclip className="w-3.5 h-3.5 text-rose-500" />
                      <a 
                        href={selectedRequest.attachmentUrl || selectedRequest.attachment} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className="text-rose-600 hover:underline"
                      >
                        View Attachment
                      </a>
                    </>
                  ) : (
                    <span className="text-slate-400 font-normal">No attachment uploaded</span>
                  )}
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Grid: Statement + Decision Input */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800">Employee Statement</h4>
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 italic h-28 overflow-y-auto">
                "{selectedRequest.statement || selectedRequest.reason || 'No statement provided.'}"
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800">Department Head Decision</h4>
              {canDecide ? <>
                <textarea
                  rows="3"
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write your decision comments here..."
                  className="w-full text-xs p-3 border border-slate-300 rounded-xl focus:ring-2 focus:ring-teal-500 focus:outline-none bg-white"
                ></textarea>

                <div className="flex justify-end gap-3 pt-1">
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleApprovalAction('Approved')}
                    className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium px-5 py-2 rounded-lg transition-colors shadow disabled:opacity-50"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Approve
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => handleApprovalAction('Returned')}
                    className="flex items-center gap-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-medium px-5 py-2 rounded-lg transition-colors shadow disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Return
                  </button>
                </div>
              </> : <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">This request has already been {selectedStatus.toLowerCase()}. No further department-head action is required.</div>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeptRequests;