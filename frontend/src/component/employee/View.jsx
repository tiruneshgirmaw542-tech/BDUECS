import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import axios from "axios";

const View = () => {
  const { id } = useParams();
  const [employee, setEmployee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchEmployee = async () => {
      try {
        const response = await axios.get(
          `/api/employee/${id}`,
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        if (response.data.success) {
          setEmployee(response.data.employee);
        }
      } catch (error) {
        setError(
          error.response?.data?.error ||
            error.response?.data?.message ||
            "Failed to load employee details."
        );
      } finally {
        setLoading(false);
      }
    };
    fetchEmployee();
  }, [id]);

  if (loading) {
    return <div className="p-8 text-center text-slate-600">Loading employee details...</div>;
  }

  if (error || !employee) {
    return (
      <div className="max-w-3xl mx-auto mt-10 bg-white p-8 rounded-md shadow-md text-center">
        <p className="text-rose-600">{error || "Employee not found."}</p>
        <Link to="/hr-dashboard/employees" className="inline-block mt-4 px-4 py-2 bg-teal-600 text-white rounded hover:bg-teal-700">
          Back to Employees
        </Link>
      </div>
    );
  }

  const profileImage = employee.userId?.profileImage;
  const profileImageUrl = profileImage
    ? profileImage.startsWith("http") || profileImage.startsWith("data:")
      ? profileImage
      : `/${profileImage.replace(/^\/+/, "").startsWith("uploads/") ? profileImage.replace(/^\/+/, "") : `uploads/${profileImage.replace(/^\/+/, "")}`}`
    : "";

  return (
    <div className="max-w-3xl mx-auto mt-10 bg-white p-8 rounded-md shadow-md">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold text-slate-800">Employee Details</h2>
        <Link to="/hr-dashboard/employees" className="px-4 py-2 bg-slate-100 text-slate-700 rounded hover:bg-slate-200">
          Back
        </Link>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="flex justify-center">
          {profileImageUrl ? (
            <img
              src={profileImageUrl}
              alt={`${employee.userId?.name || "Employee"} profile`}
              className="rounded-full w-72 h-72 object-cover border"
              onError={(event) => {
                event.currentTarget.style.display = "none";
                event.currentTarget.nextElementSibling.style.display = "flex";
              }}
            />
          ) : null}
          <div className={`${profileImageUrl ? "hidden" : "flex"} rounded-full w-72 h-72 items-center justify-center bg-teal-50 text-teal-700 text-7xl font-bold border border-teal-200`}>
            {(employee.userId?.name || "E").charAt(0).toUpperCase()}
          </div>
        </div>
        <div className="space-y-3">
          <div className="flex space-x-3">
            <p className="text-lg font-bold">Name:</p>
            <p className="text-lg">{employee.userId?.name || "N/A"}</p>
          </div>
          <div className="flex space-x-3">
            <p className="text-lg font-bold">Employee ID:</p>
            <p className="text-lg">{employee.employeeId || "N/A"}</p>
          </div>
          <div className="flex space-x-3">
            <p className="text-lg font-bold">Date of Birth:</p>
            <p className="text-lg">{employee.dob ? new Date(employee.dob).toLocaleDateString() : "N/A"}</p>
          </div>
          <div className="flex space-x-3">
            <p className="text-lg font-bold">Gender:</p>
            <p className="text-lg">{employee.gender || "N/A"}</p>
          </div>
          <div className="flex space-x-3">
            <p className="text-lg font-bold">Department:</p>
            <p className="text-lg">{employee.department?.dep_name || "N/A"}</p>
          </div>
          <div className="flex space-x-3">
            <p className="text-lg font-bold">Marital Status:</p>
            <p className="text-lg">{employee.maritalStatus || "N/A"}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default View;