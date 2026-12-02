import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, FileText, XCircle, Save, Send } from 'lucide-react';
import API from '../../utils/api.jsx';

const VerifyRequest = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [clearance, setClearance] = useState(null);
  const [borrowedBooks, setBorrowedBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pageMessage, setPageMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [clearanceDecision, setClearanceDecision] = useState({ remark: '' });
  const [markedReturned, setMarkedReturned] = useState({});
  const [recordChecked, setRecordChecked] = useState(() => sessionStorage.getItem(`library-material-checked-${id}`) === 'true');
  const [noOutstandingObligation, setNoOutstandingObligation] = useState(false);
  const [otherObligation, setOtherObligation] = useState(false);


  useEffect(() => {
    fetchClearanceDetails();
  }, [id]);

  const fetchClearanceDetails = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch clearance details
      const clearanceRes = await API.get(`/library/requests/${id}`);

      if (clearanceRes.data?.success && clearanceRes.data?.clearance) {
        setClearance(clearanceRes.data.clearance);

        // Fetch borrowed books for this employee
        try {
          const assetsRes = await API.get('/library/assets');

          let allAssets = [];
          if (Array.isArray(assetsRes.data?.data)) {
            allAssets = assetsRes.data.data;
          } else if (Array.isArray(assetsRes.data?.assets)) {
            allAssets = assetsRes.data.assets;
          } else if (Array.isArray(assetsRes.data)) {
            allAssets = assetsRes.data;
          }

          // Filter borrowed books for this employee
          const employeeId = clearanceRes.data.clearance.employeeId?._id || clearanceRes.data.clearance.employeeId;
          const employeeBorrowedBooks = allAssets.filter(
            asset => asset.employeeId === employeeId || 
                     asset.employeeId?._id === employeeId ||
                     (asset.employeeId && typeof asset.employeeId === 'object' && asset.employeeId._id === employeeId)
          );

          setBorrowedBooks(employeeBorrowedBooks);
        } catch (assetsErr) {
          console.error('Error fetching assets:', assetsErr);
          setBorrowedBooks([]);
        }
      }
    } catch (err) {
      console.error('Error fetching clearance details:', err);
      setError(err.response?.data?.error || 'Failed to load clearance details');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkReturned = (bookId) => {
    setMarkedReturned(prev => ({
      ...prev,
      [bookId]: !prev[bookId]
    }));
  };

  const handleCheckLibraryMaterial = () => {
    sessionStorage.setItem(`library-material-checked-${id}`, 'true');
    setRecordChecked(true);
    navigate(`/library/assets?employeeId=${encodeURIComponent(employee?.employeeId || '')}&requestId=${encodeURIComponent(id)}`);
  };

  const handleSaveAsDraft = async () => {
    try {
      setSubmitting(true);
      setPageMessage(null);

      await API.put(`/library/requests/${id}/draft`, {
        remarks: clearanceDecision.remark,
      });

      setPageMessage({ type: 'success', text: 'Clearance saved as draft successfully.' });
      navigate('/library/requests');
    } catch (err) {
      setPageMessage({ type: 'error', text: err.response?.data?.error || 'Failed to save draft' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitToHR = async () => {
    if (hasLibraryObligation) {
      setPageMessage({ type: 'error', text: 'Cannot approve: an outstanding loan, fine, or other obligation was found.' });
      return;
    }

    // Validate that all borrowed books are marked as returned
    const unreturned = borrowedBooks.filter(book => ['Assigned', 'Borrowed', 'Overdue'].includes(book.status) && !markedReturned[book._id]);
    
    if (unreturned.length > 0) {
      setPageMessage({ type: 'error', text: 'Please mark all borrowed books as returned before submitting.' });
      return;
    }

    try {
      setSubmitting(true);
      setPageMessage(null);

      // Submit clearance approval
      for (const book of borrowedBooks.filter((item) => markedReturned[item._id] && item.status !== 'Returned')) {
        await API.put(`/library/assets/${book._id}/return`, {});
      }

      const response = await API.put(`/library/requests/${id}/approve`, {
        remarks: clearanceDecision.remark,
        markedReturned,
        recordChecked,
      });

      setClearance(response.data?.clearance || clearance);
      setBorrowedBooks(current => current.map(book => markedReturned[book._id] ? { ...book, status: 'Returned' } : book));
      setPageMessage({ type: 'success', text: 'Clearance request approved successfully.' });
    } catch (err) {
      setPageMessage({ type: 'error', text: err.response?.data?.error || err.message || 'Failed to submit clearance' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleReturn = async () => {
    if (!clearanceDecision.remark.trim()) {
      setPageMessage({ type: 'error', text: 'Please enter a remark before returning this clearance.' });
      return;
    }

    try {
      setSubmitting(true);
      setPageMessage(null);
      const response = await API.put(`/library/requests/${id}/reject`, {
        remarks: clearanceDecision.remark,
      });
      setClearance(response.data?.clearance || clearance);
      setPageMessage({ type: 'success', text: 'Clearance request returned successfully.' });
    } catch (err) {
      setPageMessage({ type: 'error', text: err.response?.data?.error || 'Failed to return clearance.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-slate-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600">Loading clearance details...</p>
        </div>
      </div>
    );
  }

  if (error || !clearance) {
    return (
        <div className="p-6 max-w-6xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex gap-4">
            <AlertCircle className="w-6 h-6 text-red-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="font-semibold text-red-900">Error Loading Details</h3>
              <p className="text-red-700 mt-2">{error || 'Clearance request not found'}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const employee = clearance.employeeId || {};
  const libraryDecision = clearance.approvals?.library?.status || '';
  const isDecisionComplete = ['Approved', 'Rejected', 'Returned', 'Completed'].includes(libraryDecision);
  const requestId = clearance.requestId || `CLR-${new Date(clearance.createdAt || Date.now()).getFullYear()}-${String(clearance._id || '').slice(-6).toUpperCase()}`;
  const employeeName = employee?.userId?.name || clearance.employeeName || 'N/A';
  const departmentName = employee?.department?.dep_name || clearance.department?.dep_name || clearance.department || 'N/A';
  const campusName = employee?.campus || employee?.location || clearance.campus || 'N/A';
  const separationDate = clearance.effectiveSeparationDate
    ? new Date(clearance.effectiveSeparationDate).toLocaleDateString()
    : 'N/A';
  const returnedBooks = borrowedBooks.filter(b => markedReturned[b._id]).length;
  const outstandingLoans = borrowedBooks.filter(b => ['Assigned', 'Borrowed', 'Overdue'].includes(b.status));
  const fines = borrowedBooks.filter(b => Number(b.fineAmount || 0) > 0 && !b.isFinePaid);
  const hasLibraryObligation = outstandingLoans.length > 0 || fines.length > 0 || otherObligation;

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h1 className="text-3xl font-bold text-slate-900">Library Clearance Request</h1><p className="text-slate-600 mt-1">Verify employee borrowed books / materials</p></div>
            <button type="button" onClick={handleCheckLibraryMaterial} className={`inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-white transition ${recordChecked ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'}`}><FileText size={16} />{recordChecked ? 'Library Material Checked' : 'Check Library Material'}</button>
          </div>
        </div>

        {pageMessage && (
          <div className={`mb-6 rounded-lg border px-4 py-3 text-sm ${pageMessage.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-rose-200 bg-rose-50 text-rose-700'}`}>
            {pageMessage.text}
          </div>
        )}

        {/* Employee Information Section */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6 mb-6">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Employee Information</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Clearance ID</p>
              <p className="text-sm font-bold text-slate-900 mt-1">{requestId}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Employee ID</p>
              <p className="text-sm font-bold text-slate-900 mt-1">{employee?.employeeId || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Employee Name</p>
              <p className="text-sm font-bold text-slate-900 mt-1">{employeeName}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Department</p>
              <p className="text-sm font-semibold text-slate-700 mt-1">{departmentName}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Campus</p>
              <p className="text-sm font-semibold text-slate-700 mt-1">{campusName}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Position</p>
              <p className="text-sm font-semibold text-slate-700 mt-1">{employee?.designation || 'N/A'}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Request Date</p>
              <p className="text-sm font-semibold text-slate-700 mt-1">
                {clearance.createdAt ? new Date(clearance.createdAt).toLocaleDateString() : 'N/A'}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Separation Date</p>
              <p className="text-sm font-semibold text-slate-700 mt-1">{separationDate}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase">Employment Status</p>
              <p className="text-sm font-semibold text-emerald-600 mt-1">Active</p>
            </div>
          </div>
        </div>

        {/* Return Details Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6">
            <h3 className="font-bold text-slate-900 mb-4">Return Details (For Selected Item)</h3>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full min-w-[480px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="p-3">Item</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Serial</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {borrowedBooks.length ? borrowedBooks.map((book) => {
                    const status = markedReturned[book._id] ? 'Returned' : book.status || 'Unknown';
                    const isReturned = status === 'Returned';
                    return (
                      <tr key={book._id}>
                        <td className="p-3 font-medium text-slate-900">{book.materialName || book.bookTitle || 'Library item'}</td>
                        <td className="p-3 text-slate-700">{book.materialType || book.type || 'Book / Reference'}</td>
                        <td className="p-3 font-mono text-slate-700">{book.bookAccessionNo || book.serialNumber || book.code || 'N/A'}</td>
                        <td className={`p-3 font-semibold ${isReturned ? 'text-emerald-700' : 'text-amber-700'}`}>{status}</td>
                      </tr>
                    );
                  }) : (
                    <tr><td colSpan="4" className="p-4 text-center text-slate-500">No library items assigned.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Library Clearance Decision Section */}
          <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6">
            <h3 className="font-bold text-slate-900 mb-4">Library Clearance Decision</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">Remark (mandatory if returned)</label>
                <textarea
                  placeholder="Enter reason if returning this clearance..."
                  value={clearanceDecision.remark}
                  onChange={(e) => setClearanceDecision(prev => ({ ...prev, remark: e.target.value }))}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm resize-none"
                  rows={4}
                />
                <p className="text-right text-xs text-slate-500 mt-1">0 / 500</p>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-4">
          {isDecisionComplete ? <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-600">Library decision already recorded: {libraryDecision || clearance.status || clearance.overallStatus}</div> : <>
          <button
            onClick={handleSaveAsDraft}
            disabled={submitting}
            className="px-6 py-2 border border-slate-300 bg-white text-slate-700 font-semibold rounded-lg hover:bg-slate-50 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Save size={18} /> Save Draft
          </button>
          <button
            onClick={handleReturn}
            disabled={submitting}
            className="px-6 py-2 border border-rose-200 bg-rose-50 text-rose-700 font-semibold rounded-lg hover:bg-rose-100 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <XCircle size={18} /> Return
          </button>
          <button
            onClick={handleSubmitToHR}
            disabled={submitting || hasLibraryObligation || !recordChecked}
            className="px-6 py-2 bg-emerald-600 text-white font-semibold rounded-lg hover:bg-emerald-700 transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <CheckCircle2 size={18} /> Approve
          </button>
          {!recordChecked && <p className="self-center text-xs text-amber-700">Check library material before approving.</p>}
          {recordChecked && hasLibraryObligation && <p className="self-center text-xs text-rose-700">Approve is unavailable until all library materials are returned and fines are cleared.</p>}
          </>}
        </div>
      </div>
    </div>
  );
};

export default VerifyRequest;
