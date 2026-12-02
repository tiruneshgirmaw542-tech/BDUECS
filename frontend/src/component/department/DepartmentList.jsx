import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Edit3,
  Mail,
  MapPin,
  Phone,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import API from "../../utils/api";

const DepartmentList = () => {
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [actionId, setActionId] = useState(null);

  const fetchDepartments = async () => {
    setLoading(true);
    setError("");
    try {
      const response = await API.get("/department");
      if (!response.data?.success)
        throw new Error(response.data?.error || "Unable to fetch departments.");
      setDepartments(response.data.departments || []);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          requestError.message ||
          "Failed to load departments.",
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDepartments();
  }, []);

  const filteredDepartments = useMemo(() => {
    const query = search.trim().toLowerCase();
    return departments.filter((department) => {
      const searchable = [
        department.dep_name,
        department.dep_code,
        department.description,
        department.campus,
        department.email,
        department.phone,
        department.location,
      ]
        .join(" ")
        .toLowerCase();
      return (
        (!query || searchable.includes(query)) &&
        (statusFilter === "All Status" ||
          (department.status || "Active") === statusFilter)
      );
    });
  }, [departments, search, statusFilter]);

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All Status");
  };

  const updateStatus = async (department) => {
    const nextStatus =
      (department.status || "Active") === "Active" ? "Inactive" : "Active";
    setActionId(department._id);
    try {
      await API.put(`/department/${department._id}`, { status: nextStatus });
      setDepartments((current) =>
        current.map((item) =>
          item._id === department._id ? { ...item, status: nextStatus } : item,
        ),
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          "Unable to update department status.",
      );
    } finally {
      setActionId(null);
    }
  };

  const activeCount = departments.filter(
    (department) => (department.status || "Active") === "Active",
  ).length;
  const inactiveCount = departments.length - activeCount;

  if (loading)
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-slate-500">
        Loading departments...
      </div>
    );

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {" "}
            Manage Departments
          </h1>
        </div>
        <Link
          to="/admin-dashboard/add-department"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
        >
          <Plus size={17} /> Add Department
        </Link>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row">
          <label className="flex flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-400 focus-within:border-teal-500">
            <Search size={16} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search department, code, description, contact..."
              className="w-full bg-transparent text-slate-700 outline-none"
            />
          </label>
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none"
          >
            <option>All Status</option>
            <option>Active</option>
            <option>Inactive</option>
          </select>
          <button
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RotateCcw size={15} /> Reset
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-[1000px] w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-4 py-3">No.</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Contact Information</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredDepartments.map((department, index) => {
                const status = department.status || "Active";
                return (
                  <tr key={department._id} className="hover:bg-teal-50/40">
                    <td className="px-4 py-4 text-slate-400">{index + 1}</td>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-800">
                        {department.dep_name}
                      </p>
                      <p className="mt-1 font-mono text-xs text-slate-400">
                        {department.dep_code}
                      </p>
                    </td>
                    <td className="px-4 py-4 align-top">
                      <p className="flex items-start gap-1 text-xs break-all">
                        <Mail size={13} /> {department.email || "Not provided"}
                      </p>
                      <p className="mt-1 flex items-start gap-1 text-xs text-slate-500">
                        <Phone size={13} /> {department.phone || "Not provided"}
                      </p>
                    </td>
                    <td className="px-4 py-4 align-top text-xs text-slate-600">
                      <p>{department.description || "No description provided"}</p>
                      <p className="mt-1 text-slate-500">Campus: {department.campus || "Not provided"}</p>
                    </td>
                    <td className="px-4 py-4 align-top">
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={14} /> {department.location || "BDU"}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-md px-2 py-1 text-xs font-semibold ${status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}
                      >
                        {status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <Link
                          to={`/admin-dashboard/department/${department._id}`}
                          aria-label={`Edit ${department.dep_name}`}
                          className="rounded-md border border-blue-200 p-2 text-blue-700 hover:bg-blue-50"
                        >
                          <Edit3 size={15} />
                        </Link>
                        <button
                          disabled={actionId === department._id}
                          onClick={() => updateStatus(department)}
                          className="rounded-md border border-amber-200 px-2 py-1 text-xs font-semibold text-amber-700 hover:bg-amber-50"
                        >
                          {status === "Active" ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredDepartments.length === 0 && (
          <div className="p-12 text-center text-sm text-slate-500">
            No departments match your filters.
          </div>
        )}
        <div className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500">
          Showing {filteredDepartments.length} of {departments.length}{" "}
          departments
        </div>
      </section>
    </div>
  );
};

const Summary = ({ icon, label, value, tone }) => {
  const tones = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
  };
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <span
        className={`flex h-10 w-10 items-center justify-center rounded-lg ${tones[tone]}`}
      >
        {icon}
      </span>
      <div>
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <p className="mt-1 text-xl font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
};
export default DepartmentList;
