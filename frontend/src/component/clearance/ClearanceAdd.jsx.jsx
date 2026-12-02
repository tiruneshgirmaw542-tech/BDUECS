import React, { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { BriefcaseBusiness, CalendarDays, Mail, Phone, UserRound } from "lucide-react";

const API_URL = "";

const formatDate = (value) => {
  if (!value) return "Not provided";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
};

const getEmployeePhone = (employee) =>
  employee?.phone || employee?.phoneNumber || employee?.userId?.phone || "";

const AddClearance = () => {
  const [employees, setEmployees] = useState([]);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [employeePhone, setEmployeePhone] = useState("");

  const [formData, setFormData] = useState({
    employeeId: "",
    departmentId: "",
    reason: "Resignation",
    lastWorkingDate: "",
    expectedClearanceDate: "",
    additionalDetails: "",
    priority: "Normal",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const navigate = useNavigate();

  // Fetch Employees
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const token = localStorage.getItem("token");
        const headers = { Authorization: `Bearer ${token}` };
        const res = await axios.get(`${API_URL}/api/employee`, { headers });

        if (res.data.success) {
          setEmployees(res.data.employees || res.data.employeesList || []);
        }
      } catch (err) {
        console.error("Error fetching employees:", err);
      }
    };

    fetchEmployees();
  }, []);

  // Handle Employee Selection & Auto-fill
  const handleEmployeeChange = (e) => {
    const empId = e.target.value;
    const emp = employees.find((item) => item._id === empId);
    setSelectedEmployee(emp || null);
    setEmployeePhone(getEmployeePhone(emp));

    if (emp) {
      const depId = emp.department?._id || emp.department || "";
      
      setFormData((prev) => ({
        ...prev,
        employeeId: emp._id,
        departmentId: depId,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        employeeId: "",
        departmentId: "",
      }));
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.employeeId) {
      setError("Please select an employee.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      const token = localStorage.getItem("token");

      const res = await axios.post(`${API_URL}/api/clearance/add`, formData, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.data.success) {
        alert("Clearance request created successfully!");
        navigate("/admin-dashboard/clearance");
      }
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Failed to create clearance request."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen flex justify-center">
      <div className="w-full max-w-4xl bg-white rounded-xl shadow-md border border-gray-200 p-8">
        
        {/* Header */}
        <div className="flex justify-between items-center mb-6 pb-4 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">
            Create Clearance Request
          </h2>
          <button
            type="button"
            onClick={() => navigate("/admin-dashboard/clearance")}
            className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-sm font-medium rounded-md transition"
          >
            &larr; Back to Requests
          </button>
        </div>

        {error && (
          <div className="mb-6 p-3 bg-red-100 border border-red-400 text-red-700 rounded text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          
          {/* Section 1: Employee Selection & Auto-fill Info */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-teal-700 uppercase tracking-wider">
              1. Employee Information
            </h3>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Select Employee <span className="text-red-500">*</span>
              </label>
              <select
                onChange={handleEmployeeChange}
                value={formData.employeeId}
                required
                className="w-full p-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-teal-500 outline-none text-sm bg-white"
              >
                <option value="" disabled>-- Choose Employee --</option>
                {employees.map((emp) => (
                  <option key={emp._id} value={emp._id}>
                    {emp.userId?.name || emp.name || "Unnamed"} ({emp.employeeId || "EMP-ID"})
                  </option>
                ))}
              </select>
            </div>

            {/* Auto-filled Preview Box */}
            {selectedEmployee && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-lg border border-gray-200 text-sm">
                {[
                  { label: "Employee ID", value: selectedEmployee.employeeId, icon: BriefcaseBusiness },
                  { label: "Full Name", value: selectedEmployee.userId?.name || selectedEmployee.name, icon: UserRound },
                  { label: "Department", value: selectedEmployee.department?.dep_name, icon: BriefcaseBusiness },
                  { label: "Position / Designation", value: selectedEmployee.designation, icon: BriefcaseBusiness },
                  { label: "Email", value: selectedEmployee.userId?.email || selectedEmployee.email, icon: Mail },
                  { label: "Phone", value: employeePhone, icon: Phone, editable: true },
                  { label: "Employment Status", value: selectedEmployee.userId?.status || selectedEmployee.status || selectedEmployee.employmentStatus, icon: UserRound },
                  { label: "Date of Joining", value: selectedEmployee.dateOfJoining || selectedEmployee.createdAt, format: true, icon: CalendarDays },
                ].map(({ label, value, format, icon: Icon, editable }) => (
                  <div key={label}>
                    <span className="text-xs text-gray-500 flex items-center gap-1.5 mb-1">
                      <Icon className="w-3.5 h-3.5 text-slate-400" />
                      {label}
                    </span>
                    {editable ? (
                      <input
                        type="tel"
                        value={value}
                        onChange={(e) => setEmployeePhone(e.target.value)}
                        placeholder="Enter phone number"
                        className="w-full border-b border-gray-300 bg-transparent py-1 font-semibold text-gray-800 outline-none focus:border-teal-500"
                      />
                    ) : (
                      <p className="font-semibold text-gray-800">
                        {format ? formatDate(value) : value || "Not provided"}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Section 2: Clearance Specifics */}
          <div className="space-y-4 pt-2">
            <h3 className="text-sm font-bold text-teal-700 uppercase tracking-wider">
              2. Clearance Information
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Reason for Clearance <span className="text-red-500">*</span>
                </label>
                <select
                  name="reason"
                  value={formData.reason}
                  onChange={handleChange}
                  className="w-full p-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-teal-500 outline-none text-sm bg-white"
                >
                  <option value="Resignation">Resignation</option>
                  <option value="Retirement">Retirement</option>
                  <option value="Contract End">Contract End</option>
                  <option value="Transfer">Transfer</option>
                  <option value="Study Leave">Study Leave</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Priority
                </label>
                <select
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                  className="w-full p-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-teal-500 outline-none text-sm bg-white"
                >
                  <option value="Normal">Normal</option>
                  <option value="Urgent">Urgent</option>
                  <option value="Immediate">Immediate</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Last Working Date
                </label>
                <input
                  type="date"
                  name="lastWorkingDate"
                  value={formData.lastWorkingDate}
                  onChange={handleChange}
                  className="w-full p-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-teal-500 outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Expected Clearance Date
                </label>
                <input
                  type="date"
                  name="expectedClearanceDate"
                  value={formData.expectedClearanceDate}
                  onChange={handleChange}
                  className="w-full p-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-teal-500 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Additional Details / Notes
              </label>
              <textarea
                name="additionalDetails"
                rows="3"
                value={formData.additionalDetails}
                onChange={handleChange}
                placeholder="Provide any additional information about the clearance request..."
                className="w-full p-2.5 border border-gray-300 rounded-md focus:ring-2 focus:ring-teal-500 outline-none text-sm"
              ></textarea>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 pt-4 border-t border-gray-200">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-teal-600 hover:bg-teal-700 text-white font-medium py-2.5 rounded-md transition text-sm disabled:opacity-50"
            >
              {loading ? "Submitting..." : "Submit Request"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin-dashboard/clearance")}
              className="px-6 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium py-2.5 rounded-md transition text-sm"
            >
              Cancel
            </button>
          </div>
        </form>

      </div>
    </div>
  );
};

export default AddClearance;