import React from 'react';

export default function FilterBar({ searchTerm, setSearchTerm, departmentFilter, setDepartmentFilter, onAddClick, addLabel }) {
  return (
    <div className="flex flex-col sm:flex-row justify-between items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
      <div className="flex flex-1 items-center gap-3 w-full">
        <input
          type="text"
          placeholder="Search Employee by ID or Title..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full sm:w-72 px-3 py-2 border border-slate-300 rounded-lg text-xs focus:ring-2 focus:ring-teal-600 outline-none"
        />
        {setDepartmentFilter && (
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-2 border border-slate-300 rounded-lg text-xs bg-white text-slate-600 outline-none"
          >
            <option value="">All Departments</option>
            <option value="IT">IT</option>
            <option value="Finance">Finance</option>
            <option value="Academic">Academic</option>
            <option value="Library">Library</option>
          </select>
        )}
      </div>

      {onAddClick && (
        <button
          onClick={onAddClick}
          className="w-full sm:w-auto bg-teal-800 hover:bg-teal-900 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-2"
        >
          + {addLabel || 'Add New'}
        </button>
      )}
    </div>
  );
}