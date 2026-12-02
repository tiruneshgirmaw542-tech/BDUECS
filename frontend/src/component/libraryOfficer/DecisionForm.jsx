import React, { useState } from 'react'
import { CheckCircle, XCircle } from 'lucide-react'

const DecisionForm = ({ onApprove, onReject, isLoading }) => {
  const [remark, setRemark] = useState('')

  return (
    <div className="bg-white p-5 rounded-lg border border-slate-200 shadow-sm">
      <h4 className="text-sm font-bold text-slate-800 mb-3">Decision</h4>
      
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-500 mb-1">
            Comment (If any)
          </label>
          <textarea
            rows="4"
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
            placeholder="Write your comment here..."
            className="w-full p-3 text-xs border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 focus:outline-none resize-none"
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => onApprove && onApprove(remark)}
            className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-semibold py-2.5 px-4 rounded-md text-xs transition-colors duration-150 flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            <CheckCircle className="w-4 h-4" />
            Approve
          </button>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => onReject && onReject(remark)}
            className="flex-1 bg-rose-600 hover:bg-rose-700 text-white font-semibold py-2.5 px-4 rounded-md text-xs transition-colors duration-150 flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
          >
            <XCircle className="w-4 h-4" />
            Reject
          </button>
        </div>
      </div>
    </div>
  )
}

export default DecisionForm