import React from 'react'

const StatusBadge = ({ status }) => {
  const displayStatus = status?.toString().toLowerCase() === 'rejected' ? 'Returned' : status;
  const normalizedStatus = displayStatus ? displayStatus.toString().toLowerCase() : 'pending'

  const styles = {
    pending: 'bg-amber-50 text-amber-600 border-amber-200',
    approved: 'bg-teal-50 text-teal-700 border-teal-200',
    rejected: 'bg-rose-50 text-rose-600 border-rose-200',
    returned: 'bg-rose-50 text-rose-600 border-rose-200',
    completed: 'bg-blue-50 text-blue-600 border-blue-200',
    active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    resubmitted: 'bg-purple-50 text-purple-600 border-purple-200',
  }

  const currentStyle = styles[normalizedStatus] || 'bg-slate-50 text-slate-600 border-slate-200'

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${currentStyle} capitalize shadow-2xs`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-75" />
      {displayStatus}
    </span>
  )
}

export default StatusBadge