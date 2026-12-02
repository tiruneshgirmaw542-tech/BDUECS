import React from 'react'

const ClearancePieChart = ({ data }) => {
  const defaultData = data || [
    { label: 'Pending', count: 25, color: '#f59e0b' },
    { label: 'Approved', count: 65, color: '#0d9488' },
    { label: 'Returned', count: 15, color: '#f43f5e' },
    { label: 'Completed', count: 16, color: '#3b82f6' },
  ]

  const total = defaultData.reduce((acc, curr) => acc + curr.count, 0)

  return (
    <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">Clearance Status</h3>
      
      <div className="flex flex-col sm:flex-row items-center justify-around gap-6">
        {/* CSS Donut Graphic */}
        <div className="relative w-36 h-36 rounded-full flex items-center justify-center bg-gradient-to-tr from-teal-500 via-amber-400 to-rose-500 p-3 shadow-inner">
          <div className="w-24 h-24 bg-white rounded-full flex flex-col items-center justify-center shadow-md">
            <span className="text-xl font-bold text-slate-800">{total}</span>
            <span className="text-[10px] text-slate-400 font-medium">Total</span>
          </div>
        </div>

        {/* Legend */}
        <div className="space-y-2.5 w-full sm:w-auto">
          {defaultData.map((item, idx) => (
            <div key={idx} className="flex items-center justify-between gap-6 text-xs font-medium">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full inline-block"
                  style={{ backgroundColor: item.color }}
                />
                <span className="text-slate-600">{item.label}</span>
              </div>
              <span className="font-bold text-slate-800">{item.count}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default ClearancePieChart