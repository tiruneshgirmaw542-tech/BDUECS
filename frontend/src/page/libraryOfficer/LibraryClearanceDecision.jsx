import React, { useEffect, useState } from 'react';
import API from '../../utils/api.jsx';

const LibraryClearanceDecision = () => {
  const [clearances, setClearances] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pageMessage, setPageMessage] = useState(null);
  
  // ለ Review ሞዳል መክፈቻ እና መረጃ መያዣ የሚሆኑ ስቴቶች
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchPending = async () => {
    try {
      setLoading(true);
      setError('');
      const token = localStorage.getItem('token');

      if (!token || token === 'null') {
        setError('Authorization token missing.');
        setLoading(false);
        return;
      }

      // ከባክኤንድ ጋር በትክክል በሚስማማው /api/library/requests በኩል መረጃውን መጠየቅ
      const response = await API.get('/library/requests');

      const responseData = response.data;
      let data = [];
      
      // ከባክኤንድ የሚመጣውን መረጃ ፎርማት በትክክል መቀበል (response.data.requests)
      if (Array.isArray(responseData)) {
        data = responseData;
      } else if (responseData?.success) {
        data = responseData.requests || responseData.clearances || responseData.data || [];
      } else if (responseData?.data) {
        data = Array.isArray(responseData.data) ? responseData.data : [];
      } else {
        data = responseData.requests || responseData.clearances || [];
      }

      // ፔንዲንግ (Pending ወይም In Progress) የሆኑትን ብቻ ማጣራት
      const pendingData = data.filter(item => {
        const status = item.libraryStatus || item.status;
        return !status || status.toLowerCase() === 'pending' || status.toLowerCase() === 'in progress';
      });

      setClearances(pendingData);
    } catch (err) {
      console.error("Fetch Error:", err);
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to load pending clearances');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  // Review ቁልፍ ሲጫን ሞዳሉን የሚከፍት ተግባር
  const handleReviewClick = (request) => {
    setSelectedRequest(request);
    setShowModal(true);
  };

  // የማጽደቅ (Approve) ተግባር
  const handleApprove = async (id) => {
    try {
      setActionLoading(true);
      setPageMessage(null);
      await API.put(`/library/requests/${id}/approve`, {});
      setPageMessage({ type: 'success', text: 'Clearance approved successfully.' });
      setShowModal(false);
      fetchPending();
    } catch (err) {
      console.error('Approve Error:', err);
      setPageMessage({ type: 'error', text: err.response?.data?.message || err.response?.data?.error || 'Failed to approve request.' });
    } finally {
      setActionLoading(false);
    }
  };

  // የመቃወም/የመከልከል (Reject) ተግባር
  const handleReject = async (id) => {
    const remarks = 'Returned by library officer.';

    try {
      setActionLoading(true);
      setPageMessage(null);
      await API.put(`/library/requests/${id}/reject`, { remarks });
      setPageMessage({ type: 'success', text: 'Clearance returned.' });
      setShowModal(false);
      fetchPending();
    } catch (err) {
      console.error('Reject Error:', err);
      setPageMessage({ type: 'error', text: err.response?.data?.message || err.response?.data?.error || 'Failed to reject request.' });
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-slate-500 font-medium">Loading library requests...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {error && (
        <div className="p-3 mb-4 text-sm text-red-700 bg-red-100 rounded-lg">
          {error}
        </div>
      )}

      {pageMessage && (
        <div className={`rounded-lg border px-4 py-3 text-sm ${pageMessage.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>
          {pageMessage.text}
        </div>
      )}

      {/* የ Pending Clearance ጥያቄዎች ዝርዝር በካርድ መልክ */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Pending Library Clearances</h2>
        <p className="text-sm text-slate-500">Review and manage pending library clearance requests</p>

        {clearances.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-xl border border-slate-200 text-slate-400 space-y-2">
            <p className="text-base font-semibold text-slate-600">No pending clearances</p>
            <p className="text-xs text-slate-400">All clearance requests have been processed</p>
          </div>
        ) : (
          <div className="space-y-4">
            {clearances.map((item, index) => {
              const rawDate = item.requestDate || item.createdAt || item.date;
              const formattedDate = rawDate ? new Date(rawDate).toLocaleString() : 'N/A';
              const finesValue = item.fines || item.outstandingFines || '0 ETB';

              return (
                <div key={item._id || item.id || index} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
                  <div className="space-y-2">
                    <span className="px-2.5 py-1 text-xs font-semibold bg-amber-50 text-amber-700 rounded-full inline-block">
                      {item.status || item.libraryStatus || 'Pending'}
                    </span>
                    <div className="grid grid-cols-4 gap-6 mt-2 text-sm">
                      <div>
                        <p className="text-xs text-slate-400 uppercase font-medium">Employee ID</p>
                        <p className="font-bold text-slate-700 mt-0.5">{item.employeeId || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 uppercase font-medium">Department</p>
                        <p className="font-semibold text-slate-600 mt-0.5">{item.dept || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 uppercase font-medium">Request Date</p>
                        <p className="text-slate-600 mt-0.5">{formattedDate}</p>
                      </div>
                      <div>
                        <p className="text-xs text-slate-400 uppercase font-medium">Name</p>
                        <p className="font-bold text-slate-700 mt-0.5">{item.name || 'N/A'}</p>
                      </div>
                    </div>
                  </div>

                  {/* Review ቁልፍ */}
                  <button
                    onClick={() => handleReviewClick(item)}
                    className="bg-teal-600 hover:bg-teal-700 text-white px-5 py-2 rounded-lg text-sm font-semibold transition-colors shadow-sm cursor-pointer"
                  >
                    Review
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* የ Review ሞዳል (Modal) */}
      {showModal && selectedRequest && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-5">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="text-lg font-bold text-slate-900">Review Clearance Request Details</h3>
              <button 
                onClick={() => setShowModal(false)}
                className="text-slate-400 hover:text-slate-600 text-xl font-bold cursor-pointer"
              >
                &times;
              </button>
            </div>
            
            <div className="bg-slate-50 p-4 rounded-lg space-y-3 text-sm">
              <p><strong>Employee ID:</strong> {selectedRequest.employeeId || 'N/A'}</p>
              <p><strong>Employee Name:</strong> {selectedRequest.name || 'N/A'}</p>
              <p><strong>Email:</strong> {selectedRequest.email || 'N/A'}</p>
              <p><strong>Department:</strong> {selectedRequest.dept || 'N/A'}</p>
              <p><strong>Current Stage:</strong> {selectedRequest.currentStage || 'N/A'}</p>
              <p><strong>Request Date:</strong> {selectedRequest.requestDate ? new Date(selectedRequest.requestDate).toLocaleString() : 'N/A'}</p>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                onClick={() => setShowModal(false)}
                disabled={actionLoading}
                className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg text-sm font-medium cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(selectedRequest._id || selectedRequest.id)}
                disabled={actionLoading}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-semibold cursor-pointer"
              >
                {actionLoading ? 'Processing...' : 'Return'}
              </button>
              <button
                onClick={() => handleApprove(selectedRequest._id || selectedRequest.id)}
                disabled={actionLoading}
                className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-sm font-semibold cursor-pointer"
              >
                {actionLoading ? 'Processing...' : 'Approve'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LibraryClearanceDecision;