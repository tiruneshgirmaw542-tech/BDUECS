import React from "react";

const FilterBar = ({
  search,
  setSearch,
  department,
  setDepartment,
  onSearch,
  departments = ["All Departments", "IT", "Finance", "Library", "HR", "Academic"],
  placeholder = "Search by ID or Name...",
}) => {
  return (
    <div className="flex flex-col md:flex-row gap-3 mb-6 bg-slate-800 p-3 rounded-lg border border-slate-700">
      <div className="flex-1 relative">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onSearch && onSearch()}
          placeholder={placeholder}
          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-cyan-500"
        />
      </div>

      {setDepartment && (
        <select
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-xs text-gray-200 focus:outline-none focus:border-cyan-500"
        >
          {departments.map((dep) => (
            <option key={dep} value={dep}>
              {dep}
            </option>
          ))}
        </select>
      )}

      {onSearch && (
        <button
          onClick={onSearch}
          className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs rounded-lg transition shadow"
        >
          Search
        </button>
      )}
    </div>
  );
};

export default FilterBar;