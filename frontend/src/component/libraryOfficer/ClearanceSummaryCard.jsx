import React from 'react'
import { BookOpen, CheckCircle2 } from 'lucide-react'

const ClearanceSummaryCard = ({ summary }) => {
  const details = summary || {
    borrowedBooks: 2,
    libraryFines: '0 ETB',
    lostBooks: 0,
    returnedBooks: 2,
    status: 'No outstanding items',
  }

  return (
    <div className="bg-slate-50 p-5 rounded-lg border border-slate-200">
      <h4 className="text-sm font-bold text-slate-800 mb-4 pb-2 border-b border-slate-200 flex items-center gap-2">
        <BookOpen className="w-4 h-4 text-teal-600" />
        Clearance Summary
      </h4>

      <div className="space-y-3 text-xs font-medium text-slate-600">
        <div className="flex justify-between py-1 border-b border-slate-100">
          <span>Borrowed Books :</span>
          <span className="font-bold text-slate-800">{details.borrowedBooks}</span>
        </div>
        <div className="flex justify-between py-1 border-b border-slate-100">
          <span>Library Fines :</span>
          <span className="font-bold text-slate-800">{details.libraryFines}</span>
        </div>
        <div className="flex justify-between py-1 border-b border-slate-100">
          <span>Lost Books :</span>
          <span className="font-bold text-slate-800">{details.lostBooks}</span>
        </div>
        <div className="flex justify-between py-1 border-b border-slate-100">
          <span>Returned Books :</span>
          <span className="font-bold text-slate-800">{details.returnedBooks}</span>
        </div>
        <div className="flex justify-between py-1 pt-2">
          <span>Status :</span>
          <span className="font-semibold text-emerald-600 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {details.status}
          </span>
        </div>
      </div>
    </div>
  )
}

export default ClearanceSummaryCard