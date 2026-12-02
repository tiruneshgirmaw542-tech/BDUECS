import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api.jsx';
import FilterBar from '../../component/libraryOfficer/FilterBar';
import StatusBadge from '../../component/commonlibrary/StatusBadge';
import { Eye, User, AlertCircle, X, CheckCircle, XCircle } from 'lucide-react';

const ClearanceRequests = ({ requests = [] }) => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('All');
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All Department');
  const [localRequests, setLocalRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);


  const handleViewRequest = (request) => {
    const requestId = getRequestId(request);
    navigate(`/library/requests/${requestId}`);
  };

  const hasFetched = useRef(false);

  useEffect(() => {
    if (requests && requests.length > 0) {
      setLocalRequests(requests);
      setLoading(false);
      return;
    }

    if (hasFetched.current) return;

    const fetchClearanceRequests = async () => {
      hasFetched.current = true;
      setLoading(true);
      setError(null);
      
      try {
        const response = await API.get('/library/requests');
        
        let requestsData = [];
        if (response.data?.data && Array.isArray(response.data.data)) {
          requestsData = response.data.data;
        } else if (response.data?.requests && Array.isArray(response.data.requests)) {
          requestsData = response.data.requests;
        } else if (response.data?.clearances && Array.isArray(response.data.clearances)) {
          requestsData = response.data.clearances;
        } else if (Array.isArray(response.data)) {
          requestsData = response.data;
        }
        
        setLocalRequests(requestsData);
      } catch (err) {
        console.error("Fetch Error details:", err);
        setError(err.response?.data?.message || err.response?.data?.error || 'Failed to fetch clearance requests');
        setLocalRequests([]);
        hasFetched.current = false;
      } finally {
        setLoading(false);
      }
    };

    fetchClearanceRequests();
  }, [requests]);

  const getRequestId = (req) => {
    return req?._id || req?.id || req?.requestId;
  };

  const handleApproveRequest = async (requestObj) => {
    const requestId = getRequestId(requestObj);
    if (!requestId) {
      setError('Clearance request ID is missing.');
      return;
    }

    try {
      await API.put(`/library/requests/${requestId}/approve`, {});

      setLocalRequests(prev => prev.map(req => {
        if (getRequestId(req) === requestId) {
          return {
            ...req,
            approvals: {
              ...req.approvals,
              library: {
                ...req.approvals?.library,
                status: 'Approved'
              }
            },
            libraryStatus: 'Approved',
            status: 'Approved'
          };
        }
        return req;
      }));

      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to approve request.');
    }
  };

  const handleRejectRequest = async (requestObj) => {
    const requestId = getRequestId(requestObj);
    if (!requestId) {
      setError('Clearance request ID is missing.');
      return;
    }

    const reason = 'Rejected by library officer.';

    try {
      await API.put(`/library/requests/${requestId}/reject`, { remarks: reason });

      setLocalRequests(prev => prev.map(req => {
        if (getRequestId(req) === requestId) {
          return {
            ...req,
            approvals: {
              ...req.approvals,
              library: {
                ...req.approvals?.library,
                status: 'Rejected'
              }
            },
            libraryStatus: 'Rejected',
            status: 'Rejected'
          };
        }
        return req;
      }));

      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to reject request.');
    }
  };

  const filteredRequests = localRequests.filter((req) => {
    const rawStatus = (
      req.approvals?.library?.status || 
      req.libraryStatus || 
      req.status || 
      'Pending'
    ).trim().toLowerCase();

    const currentTab = (activeTab || 'all').trim().toLowerCase();

    let matchesStatus = true;
    if (currentTab !== 'all' && currentTab !== '') {
      if (currentTab === 'pending') {
        matchesStatus = ['pending', 'in progress', 'submitted', ''].includes(rawStatus);
      } else if (currentTab === 'approved' || currentTab === 'completed') {
        matchesStatus = ['approved', 'approve', 'completed', 'complete'].includes(rawStatus);
      } else if (['rejected', 'returned', 'return'].includes(currentTab)) {
        matchesStatus = ['rejected', 'reject', 'declined', 'returned', 'return'].includes(rawStatus);
      }
    }

    const empId = String(req.employeeId?.employeeId || req.employeeId || '').toLowerCase();
    const empName = String(req.name || req.employeeId?.userId?.name || '').toLowerCase();
    const deptName = String(req.dept || req.employeeId?.department?.dep_name || '').toLowerCase();
    const query = (search || '').toLowerCase();
    const selectedDepartment = departmentFilter.toLowerCase();

    return matchesStatus &&
      (selectedDepartment === 'all department' || deptName === selectedDepartment) &&
      (empId.includes(query) || empName.includes(query) || deptName.includes(query));
  });

  const departments = [...new Set(localRequests
    .map((req) => req.department || req.dept || req.employeeId?.department?.dep_name)
    .filter(Boolean))].sort();

  return (
    <div className="space-y-5 relative">
      <h2 className="text-xl font-bold text-slate-800">Library Clearance Requests</h2>

      {loading && (
        <div className="flex items-center justify-center p-8 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-blue-700 font-medium">Loading clearance requests...</p>
        </div>
      )}

      {error && (
        <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <h3 className="font-semibold text-red-800">Error Loading Requests</h3>
            <p className="text-sm text-red-700 mt-1">{error}</p>
          </div>
        </div>
      )}

      {!loading && !error && (
        <>
          <FilterBar
            searchTerm={search}
            onSearchChange={setSearch}
            activeFilterTab={activeTab}
            onFilterTabChange={setActiveTab}
            department={departmentFilter}
            departments={departments}
            onDepartmentChange={setDepartmentFilter}
          />

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="p-3">No.</th>
                    <th className="p-3">Employee ID</th>
                    <th className="p-3">Employee Name</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Request Date</th>
                    <th className="p-3">Library Status</th>
                    <th className="p-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {filteredRequests.length > 0 ? (
                    filteredRequests.map((row, idx) => {
                      const empId = row.employeeId?.employeeId || row.employeeId || 'N/A';
                      const empName = row.employeeName || row.name || row.employeeId?.userId?.name || 'N/A';
                      const deptName = row.department || row.dept || row.employeeId?.department?.dep_name || 'N/A';
                      
                      const rawDate = row.requestDate || row.createdAt || row.date || row.updatedAt;
                      const reqDate = rawDate ? new Date(rawDate).toLocaleDateString() : 'N/A';
                      
                      const rawLibraryStatus = row.approvals?.library?.status || row.libraryStatus || row.status || 'Pending';
                      const libraryStatus = rawLibraryStatus.toLowerCase() === 'rejected' ? 'Returned' : rawLibraryStatus;

                      return (
                        <tr key={getRequestId(row) || idx} className="hover:bg-slate-50 transition-colors">
                          <td className="p-3 text-slate-400">{idx + 1}</td>
                          <td className="p-3 text-slate-700 font-bold">{empId}</td>
                          <td className="p-3 text-slate-800 font-semibold">
                            <div className="flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-teal-600" />
                              <span>{empName}</span>
                            </div>
                          </td>
                          <td className="p-3 text-slate-600">{deptName}</td>
                          <td className="p-3 text-slate-500">{reqDate}</td>
                          <td className="p-3">
                            <StatusBadge status={libraryStatus} />
                          </td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => handleViewRequest(row)}
                              className="bg-teal-600 hover:bg-teal-700 text-white px-3 py-1.5 rounded text-[11px] font-semibold transition-colors inline-flex items-center gap-1 shadow-sm cursor-pointer"
                            >
                              <Eye className="w-3 h-3" /> View Detail
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan="7" className="p-8 text-center text-slate-400">
                        <p className="text-sm">No clearance requests found.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Detail Modal - Navigation to dedicated page instead */}
    </div>
  );
};

export default ClearanceRequests;