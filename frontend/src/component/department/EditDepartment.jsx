import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../utils/api";

export default function EditDepartment() {
  const { id } = useParams();
  const [employees, setEmployees] = useState([]);
  const [depName, setDepName] = useState("");
  const [depHead, setDepHead] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    if (!id || id === "undefined") {
      setError("Invalid department id.");
      setLoading(false);
      return;
    }

    const fetchDepartment = async () => {
      try {
        const response = await API.get(`/department/${id}`);

        if (response.data.success && response.data.department) {
          const dep = response.data.department;
          setDepName(dep.dep_name || "");
          setDepHead(dep.dep_head?._id || dep.dep_head || "");
          setDescription(dep.description || "");
          setError("");
        } else if (response.data.success && !response.data.department) {
          setError("Department not found.");
          console.error("EditDepartment fetch returned no department:", response.data);
        } else {
          const message =
            response?.data?.message || response?.data?.error || "Failed to fetch department details.";
          setError(message);
          console.error("EditDepartment fetch response error:", response.data);
        }
      } catch (err) {
        console.error("EditDepartment fetch error:", err?.response || err);
        const backendMessage =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          err?.message ||
          "Failed to fetch department details.";

        setError(backendMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchDepartment();
  }, [id]);

  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const response = await API.get("/employee");
        setEmployees(response.data?.employees || []);
      } catch (err) {
        setError(err?.response?.data?.error || "Failed to load department heads.");
      }
    };
    fetchEmployees();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const response = await API.put(
        `/department/${id}`,
        {
          dep_name: depName.trim(),
          description: description.trim(),
          dep_head: depHead || null,
        }
      );

      if (response.data.success && response.data.department) {
        navigate("/admin-dashboard/departments");
      } else {
        const message =
          response?.data?.message || response?.data?.error || "Failed to update department.";
        setError(message);
        console.error("EditDepartment update response error:", response.data);
      }
    } catch (err) {
      console.error("EditDepartment update error:", err?.response || err);
      const backendMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        err?.message ||
        "Failed to update department.";

      setError(backendMessage);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-slate-600">Loading details...</div>;
  }

  return (
    <div className="p-6 bg-slate-50 min-h-screen flex items-center justify-center">
      <div className="w-full max-w-lg bg-white rounded-xl shadow-sm border border-slate-200 p-6">
        <h2 className="text-xl font-bold text-slate-800 mb-4">Edit Department</h2>

        {error && (
          <div className="mb-4 p-3 bg-red-100 text-red-600 rounded-lg text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Department Name
            </label>
            <input
              type="text"
              required
              value={depName}
              onChange={(e) => setDepName(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              required
              rows="4"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full p-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            ></textarea>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Department Head
            </label>
            <select
              value={depHead}
              onChange={(event) => setDepHead(event.target.value)}
              className="w-full rounded-lg border border-slate-300 p-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="">Not assigned</option>
              {employees
                .filter((employee) => String(employee.department?._id || employee.department) === String(id))
                .map((employee) => (
                <option key={employee.userId?._id || employee._id} value={employee.userId?._id || employee._id}>
                  {employee.userId?.name || employee.employeeId} ({employee.employeeId})
                </option>
                ))}
            </select>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate("/admin-dashboard/departments")}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-medium rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg transition disabled:opacity-50"
            >
              {submitting ? "Updating..." : "Update Department"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}