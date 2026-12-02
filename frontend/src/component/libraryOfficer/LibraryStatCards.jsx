import React from 'react'
import { FileText, Clock, CheckCircle, XCircle, Award } from 'lucide-react'

const LibraryStatCards = ({ stats }) => {
  const defaultStats = stats || {
    total: 120,
    pending: 25,
    approved: 65,
    rejected: 15,
    completed: 15,
  }

  const cards = [
    {
      title: 'Total Requests',
      value: defaultStats.total,
      icon: FileText,
      color: 'text-slate-700',
      bgColor: 'bg-slate-100',
      borderColor: 'border-slate-200',
    },
    {
      title: 'Pending',
      value: defaultStats.pending,
      icon: Clock,
      color: 'text-amber-600',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
    },
    {
      title: 'Approved',
      value: defaultStats.approved,
      icon: CheckCircle,
      color: 'text-teal-600',
      bgColor: 'bg-teal-50',
      borderColor: 'border-teal-200',
    },
    {
      title: 'Returned',
      value: defaultStats.rejected,
      icon: XCircle,
      color: 'text-rose-600',
      bgColor: 'bg-rose-50',
      borderColor: 'border-rose-200',
    },
    {
      title: 'Completed',
      value: defaultStats.completed,
      icon: Award,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
    },
  ]

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
      {cards.map((card, idx) => {
        const Icon = card.icon
        return (
          <div
            key={idx}
            className={`bg-white p-4 rounded-xl border ${card.borderColor} shadow-sm hover:shadow-md transition-shadow flex items-center justify-between`}
          >
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {card.title}
              </p>
              <h3 className={`text-2xl font-bold mt-1 ${card.color}`}>{card.value}</h3>
            </div>
            <div className={`p-3 rounded-lg ${card.bgColor}`}>
              <Icon className={`w-5 h-5 ${card.color}`} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default LibraryStatCards