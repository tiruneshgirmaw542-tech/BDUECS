import React from 'react'
import { Search } from 'lucide-react'

const FilterBar = ({
  searchTerm,
  onSearchChange,
  activeFilterTab,
  onFilterTabChange,
  department = 'All Department',
  departments = [],
  onDepartmentChange,
  tabs = ['All', 'Pending', 'Approved', 'Return', 'Completed'],
}) => {
  return (
    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3 md:space-y-0 md:flex md:items-center md:justify-between gap-4">
      {/* Filter Tabs */}
      {tabs && tabs.length > 0 && (
        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
          {tabs.map((tab) => (
            <button
              key={tab}
              onClick={() => onFilterTabChange && onFilterTabChange(tab)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors ${
                activeFilterTab === tab
                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                  : 'text-slate-500 hover:bg-slate-100'
              }`}
            >
              {tab === 'Return' ? 'Returned' : tab}
            </button>
          ))}
        </div>
      )}

      {/* Search Input and Department Filter */}
      <div className="flex items-center gap-2 w-full md:w-auto">
        <div className="relative flex-1 md:w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
            placeholder="Search by employee name or ID..."
            className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-md focus:ring-2 focus:ring-teal-500 focus:outline-none"
          />
        </div>
        <select
          value={department}
          onChange={(event) => onDepartmentChange?.(event.target.value)}
          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-teal-500"
          aria-label="Filter by department"
        >
          <option>All Department</option>
          {departments.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
    </div>
  )
}

export default FilterBar