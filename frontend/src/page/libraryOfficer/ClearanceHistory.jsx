import React, { useState, useEffect, useMemo } from 'react'
import StatusBadge from '../../component/commonlibrary/StatusBadge'
import { Eye, RefreshCw, Search, X } from 'lucide-react'
import API from '../../utils/api.jsx'
import { displayClearanceStatus } from '../../utils/clearanceStatus.js';

const ApprovalHistory = () => {
  const [historyData, setHistoryData] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('All Status')
  const [departmentFilter, setDepartmentFilter] = useState('All Department')
  const [fromDate, setFromDate] = useState('')
  const [toDate, setToDate] = useState('')
  const [selectedRow, setSelectedRow] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // ከባክኤንድ አፕሩቫል ሂስትሪ ዴታውን መሳብ
  const fetchApprovalHistory = async () => {
    try {
      setLoading(true)
      setError('')
      const response = await API.get('/library/history')

      if (response.data.success || response.data) {
        const data = response.data.history || response.data.data || response.data.requests || []
        setHistoryData(data.map((row) => ({ ...row, decision: displayClearanceStatus(row.decision || row.status), status: displayClearanceStatus(row.status) })))
      }
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to load approval history.')
      setHistoryData([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchApprovalHistory()
  }, [])

  // Search filtering logic
  const filteredHistory = useMemo(() => historyData.filter((row) => {
    const name = row.name || row.employeeName || ''
    const dept = row.dept || row.department || ''
    const remark = row.remark || row.comment || ''
    const decision = displayClearanceStatus(row.decision || row.status || '')
    const department = (row.dept || row.department || '').toLowerCase()
    const date = new Date(row.date || row.createdAt)

    return (
      `${name} ${dept} ${remark} ${row.requestId || ''}`.toLowerCase().includes(searchTerm.toLowerCase()) &&
      (statusFilter === 'All Status' || decision === displayClearanceStatus(statusFilter)) &&
      (departmentFilter === 'All Department' || department === departmentFilter.toLowerCase()) &&
      (!fromDate || date >= new Date(`${fromDate}T00:00:00`)) &&
      (!toDate || date <= new Date(`${toDate}T23:59:59`))
    )
  }), [historyData, searchTerm, statusFilter, departmentFilter, fromDate, toDate])

  const departments = [...new Set(historyData
    .map((row) => row.dept || row.department)
    .filter(Boolean))].sort()

  return (
    <div className="space-y-5 p-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div><h2 className="text-xl font-bold text-slate-800">Clearance History</h2></div>
        
        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search history by name, dept..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:outline-none focus:ring-1 focus:ring-teal-500 bg-white"
          />
        </div>
        <button type="button" onClick={fetchApprovalHistory} disabled={loading} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"><RefreshCw size={14} className={loading ? 'animate-spin' : ''} />Refresh</button>
      </div>

      {error && <div role="alert" className="rounded-md border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5"><label className="text-xs font-semibold text-slate-600">Status<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-xs"><option>All Status</option><option>Pending</option><option>Approved</option><option>Returned</option><option>Completed</option></select></label><label className="text-xs font-semibold text-slate-600">Department<select value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-xs"><option>All Department</option>{departments.map((department) => <option key={department}>{department}</option>)}</select></label><label className="text-xs font-semibold text-slate-600">Date From<input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-xs" /></label><label className="text-xs font-semibold text-slate-600">Date To<input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-xs" /></label><button type="button" onClick={() => { setSearchTerm(''); setStatusFilter('All Status'); setDepartmentFilter('All Department'); setFromDate(''); setToDate('') }} className="self-end rounded-md border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600">Reset filters</button></div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase border-b border-slate-200">
            <tr>
              <th className="p-3">No.</th>
              <th className="p-3">Employee Name</th>
              <th className="p-3">Department</th>
              <th className="p-3">Decision</th>
              <th className="p-3">Comment</th>
              <th className="p-3">Date & Time</th>
              <th className="p-3">Approved By</th>
              <th className="p-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 font-medium">
            {loading ? (
              <tr>
                <td colSpan="8" className="p-10 text-center text-slate-400">Loading approval history...</td>
              </tr>
            ) : filteredHistory.length > 0 ? (
              filteredHistory.map((row, idx) => (
                <tr key={row._id || row.id || idx} className="hover:bg-slate-50">
                  <td className="p-3 text-slate-400">{idx + 1}</td>
                  <td className="p-3 font-semibold text-slate-800">{row.name || row.employeeName || 'N/A'}</td>
                  <td className="p-3 text-slate-600">{row.dept || row.department || 'N/A'}</td>
                  <td className="p-3">
                    <StatusBadge status={displayClearanceStatus(row.decision || row.status || 'Approved')} />
                  </td>
                  <td className="p-3 text-slate-600">{row.remark || row.comment || '-'}</td>
                  <td className="p-3 text-slate-500">{row.date || (row.createdAt ? new Date(row.createdAt).toLocaleString() : 'N/A')}</td>
                  <td className="p-3 text-slate-700">{row.by || row.approvedBy || 'Library Officer'}</td>
                  <td className="p-3"><button type="button" onClick={() => setSelectedRow(row)} className="inline-flex items-center gap-1 rounded border border-blue-200 px-2 py-1 text-[10px] font-semibold text-blue-700"><Eye size={13} /> View Details</button></td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="8" className="p-10 text-center text-slate-400 font-medium">
                  No approval history records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {selectedRow && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"><div className="w-full max-w-lg rounded-lg bg-white p-5 shadow-xl"><div className="flex items-center justify-between border-b border-slate-100 pb-3"><h3 className="font-semibold text-slate-800">Clearance Details</h3><button type="button" onClick={() => setSelectedRow(null)} aria-label="Close details"><X size={18} className="text-slate-500" /></button></div><div className="grid gap-3 py-4 text-sm"><Detail label="Request ID" value={selectedRow.requestId || selectedRow._id} /><Detail label="Employee" value={selectedRow.name || selectedRow.employeeName} /><Detail label="Department" value={selectedRow.department || selectedRow.dept} /><Detail label="Decision" value={selectedRow.decision || selectedRow.status} /><Detail label="Remarks" value={selectedRow.remark || selectedRow.comment} /><Detail label="Verified By" value={selectedRow.by || selectedRow.approvedBy} /><Detail label="Verification Date" value={selectedRow.date ? new Date(selectedRow.date).toLocaleString() : 'N/A'} /></div></div></div>}
    </div>
  )
}

export default ApprovalHistory;

const Detail = ({ label, value }) => <div className="flex justify-between gap-4 border-b border-slate-100 pb-2"><span className="text-slate-500">{label}</span><strong className="text-right text-slate-800">{value || 'N/A'}</strong></div>;