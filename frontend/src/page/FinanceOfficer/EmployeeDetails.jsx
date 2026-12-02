import React, { useEffect, useState } from "react";
import axios from "axios";
import { ArrowLeft, User } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";

export default function EmployeeDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchEmployee = async () => {
      try {
        const token = localStorage.getItem("token");
        const response = await axios.get(`/api/employee/${id}`, {
          headers: { Authorization: token ? `Bearer ${token}` : undefined },
        });
        if (!response.data?.employee) {
          throw new Error("Employee not found.");
        }
        setEmployee(response.data.employee);
      } catch (requestError) {
        console.error("Error loading employee details:", requestError);
        setError(requestError.response?.data?.error || "Failed to load employee details.");
      } finally {
        setLoading(false);
      }
    };

    fetchEmployee();
  }, [id]);

  const department = typeof employee?.department === "object"
    ? employee.department.dep_name || employee.department.name || "N/A"
    : employee?.department || "N/A";
  const name = employee?.userId?.name || employee?.name || employee?.fullName || "N/A";
  const email = employee?.userId?.email || employee?.email || "N/A";

  return (
    <div className="p-6 bg-slate-100 min-h-screen">
      <button
        onClick={() => navigate("/finance/employees")}
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-blue-600 hover:text-blue-800"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Employees
      </button>

      <h1 className="mb-6 text-2xl font-bold text-slate-800">Employee Details</h1>

      {loading && <div className="rounded-xl bg-white p-8 text-center text-slate-500">Loading employee details...</div>}
      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}

      {!loading && !error && employee && (
        <div className="max-w-3xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-4 border-b border-slate-100 pb-5">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-blue-100 text-blue-700">
              <User className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">{name}</h2>
              <p className="text-sm text-slate-500">{employee.employeeId || "N/A"}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 text-sm md:grid-cols-2">
            <div><p className="text-xs font-semibold uppercase text-slate-400">Email</p><p className="mt-1 text-slate-700">{email}</p></div>
            <div><p className="text-xs font-semibold uppercase text-slate-400">Department</p><p className="mt-1 text-slate-700">{department}</p></div>
            <div><p className="text-xs font-semibold uppercase text-slate-400">Designation</p><p className="mt-1 text-slate-700">{employee.designation || "N/A"}</p></div>
            <div><p className="text-xs font-semibold uppercase text-slate-400">Salary</p><p className="mt-1 text-slate-700">{Number(employee.salary || 0).toLocaleString()} ETB</p></div>
            <div><p className="text-xs font-semibold uppercase text-slate-400">Gender</p><p className="mt-1 text-slate-700">{employee.gender || "N/A"}</p></div>
            <div><p className="text-xs font-semibold uppercase text-slate-400">Marital Status</p><p className="mt-1 text-slate-700">{employee.maritalStatus || "N/A"}</p></div>
          </div>
        </div>
      )}
    </div>
  );
}
