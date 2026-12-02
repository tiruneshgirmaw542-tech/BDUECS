import React, { useState, useEffect } from 'react'
import { FileText, Clock, CheckCircle, XCircle } from 'lucide-react'
import axios from 'axios'

const PendingClearance = () => {
  const [clearances, setClearances] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedClearance, setSelectedClearance] = useState(null)
  const [actionLoading, setActionLoading] = useState(false)

  const getAuthToken = () => localStorage.getItem('token') ||
    localStorage.getItem('accessToken') ||
    localStorage.getItem('authToken')

  useEffect(() => {
    fetchPendingClearances()
  }, [])

  const fetchPendingClearances = async () => {
    try {
      setLoading(true)
      setError('')
      const token = getAuthToken()
      if (!token || token === 'null' || token === 'undefined') {
        setClearances([])
        setLoading(false)
        return
      }

      const response = await axios.get('/api/library/requests', {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (response.data?.success) {
        const data = response.data.requests || response.data.clearances || response.data.data || []
        const pendingClearances = data
          .filter((item) => {
            const status = item.approvals?.library?.status || item.libraryStatus || 'Pending'
            return status.toLowerCase() === 'pending'
          })
          .map((item) => ({
            ...item,
            employeeName: item.employeeId?.userId?.name || item.name || 'Unknown',
            employeeId: item.employeeId?.employeeId || item.employeeId || 'N/A',
            email: item.employeeId?.userId?.email || item.email || 'N/A',
            department: item.employeeId?.department?.dep_name || item.dept || 'N/A',
            requestDate: new Date(item.requestDate || item.createdAt).toLocaleDateString(),
            status: item.approvals?.library?.status || item.libraryStatus || 'Pending',
            fines: item.fines || item.outstandingFines || 0,
          }))
        setClearances(pendingClearances)
      } else {
        setClearances([])
      }
    } catch (err) {
      console.error('Failed to fetch pending clearances:', err)
      setError('Failed to load pending clearances')
      setClearances([])
    } finally {
      setLoading(false)
    }
  }

  const handleApprove = async () => {
    if (!selectedClearance?._id) return

    try {
      setActionLoading(true)
      await axios.put(`/api/library/requests/${selectedClearance._id}/approve`, {}, {
        headers: { Authorization: `Bearer ${getAuthToken()}` },
      })
      setClearances((current) => current.filter((item) => item._id !== selectedClearance._id))
      setSelectedClearance(null)
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to approve clearance')
    } finally {
      setActionLoading(false)
    }
  }

  const handleReject = async () => {
    if (!selectedClearance?._id) return

    const remarks = 'Rejected by library officer.'

    try {
      setActionLoading(true)
      await axios.put(`/api/library/requests/${selectedClearance._id}/reject`, { remarks }, {
        headers: { Authorization: `Bearer ${getAuthToken()}` },
      })
      setClearances((current) => current.filter((item) => item._id !== selectedClearance._id))
      setSelectedClearance(null)
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to reject clearance')
    } finally {
      setActionLoading(false)
    }
  }

  const getStatusIcon = (status) => {
    switch (status?.toLowerCase()) {
      case 'pending':
        return <Clock className="w-4 h-4 text-amber-600" />
      case 'approved':
        return <CheckCircle className="w-4 h-4 text-emerald-600" />
      case 'rejected':
        return <XCircle className="w-4 h-4 text-rose-600" />
      default:
        return <FileText className="w-4 h-4 text-slate-600" />
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Pending Library Clearances</h2>
        <p className="text-sm text-slate-600 mt-1">
          Review and manage pending library clearance requests
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <p className="text-slate-500">Loading pending clearances...</p>
        </div>
      ) : clearances.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 bg-white rounded-lg border border-slate-200">
          <FileText className="w-12 h-12 text-slate-300 mb-3" />
          <p className="text-slate-600 font-medium">No pending clearances</p>
          <p className="text-slate-500 text-sm">All clearance requests have been processed</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {clearances.map((clearance) => (
            <div
              key={clearance._id}
              className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <h3 className="text-lg font-semibold text-slate-900">
                      {clearance.employeeName}
                    </h3>
                    <div className="flex items-center gap-1 text-xs font-medium px-2 py-1 bg-amber-50 text-amber-700 rounded-full">
                      {getStatusIcon(clearance.status)}
                      <span>{clearance.status}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-slate-500">Employee ID</p>
                      <p className="font-semibold text-slate-900">{clearance.employeeId}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Department</p>
                      <p className="font-semibold text-slate-900">{clearance.department}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Request Date</p>
                      <p className="font-semibold text-slate-900">{clearance.requestDate}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Outstanding Fines</p>
                      <p className="font-semibold text-rose-600">{clearance.fines} ETB</p>
                    </div>
                  </div>

                  {clearance.items && clearance.items.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-slate-200">
                      <p className="text-xs font-semibold text-slate-600 mb-2">
                        Borrowed Items ({clearance.items.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {clearance.items.map((item, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-1 bg-blue-50 text-blue-700 text-xs rounded"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  onClick={() => setSelectedClearance(clearance)}
                  className="ml-4 px-4 py-2 bg-teal-600 text-white text-sm font-semibold rounded-lg hover:bg-teal-700 transition-colors"
                >
                  Review
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {selectedClearance && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-[2px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !actionLoading) setSelectedClearance(null)
          }}
        >
          <div
            className="my-auto flex max-h-[calc(100vh-2rem)] w-full max-w-lg flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
            role="dialog"
            aria-modal="true"
            aria-labelledby="review-clearance-title"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 p-5">
              <h3 id="review-clearance-title" className="text-lg font-bold text-slate-900">Review Clearance Request</h3>
              <button
                type="button"
                onClick={() => setSelectedClearance(null)}
                disabled={actionLoading}
                className="text-2xl leading-none text-slate-400 hover:text-slate-700"
                aria-label="Close review"
              >
                &times;
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5 text-sm">
              <div className="grid grid-cols-2 gap-4 rounded-lg bg-slate-50 p-4">
                <div>
                  <p className="text-slate-500">Employee Name</p>
                  <p className="font-semibold text-slate-900">{selectedClearance.employeeName}</p>
                </div>
                <div>
                  <p className="text-slate-500">Employee ID</p>
                  <p className="font-semibold text-slate-900">{selectedClearance.employeeId}</p>
                </div>
                <div>
                  <p className="text-slate-500">Email</p>
                  <p className="font-semibold text-slate-900">{selectedClearance.email}</p>
                </div>
                <div>
                  <p className="text-slate-500">Department</p>
                  <p className="font-semibold text-slate-900">{selectedClearance.department}</p>
                </div>
                <div>
                  <p className="text-slate-500">Request Date</p>
                  <p className="font-semibold text-slate-900">{selectedClearance.requestDate}</p>
                </div>
                <div>
                  <p className="text-slate-500">Outstanding Fines</p>
                  <p className="font-semibold text-rose-600">{selectedClearance.fines} ETB</p>
                </div>
              </div>
              {selectedClearance.reason && (
                <div>
                  <p className="text-slate-500">Reason</p>
                  <p className="font-medium text-slate-900">{selectedClearance.reason}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-3 border-t border-slate-200 bg-slate-50 p-5">
              <button
                type="button"
                onClick={() => setSelectedClearance(null)}
                disabled={actionLoading}
                className="rounded-lg bg-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-300"
              >
                Close
              </button>
              <button
                type="button"
                onClick={handleReject}
                disabled={actionLoading}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                {actionLoading ? 'Processing...' : 'Return'}
              </button>
              <button
                type="button"
                onClick={handleApprove}
                disabled={actionLoading}
                className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-700"
              >
                {actionLoading ? 'Processing...' : 'Approve'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default PendingClearance
