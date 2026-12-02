import React, { useEffect, useState } from "react";
import { fetchDepartments } from "../../utils/EmployeeHelper";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { validateEmployeeFields } from "../../utils/employeeValidation";

const today = new Date();
const minimumAgeDate = `${today.getFullYear() - 18}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

const normalizeDateValue = (value) => {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(value)) {
    const [day, month, year] = value.split('/');
    return `${year}-${month}-${day}`;
  }
  return value;
};

const Edit = () => {
  const [employee, setEmployee] = useState({
    name: "",
    phone: "",
    dob: "",
    gender: "",
    maritalStatus: "",
    designation: "",
    department: "",
    hireDate: "",
  });
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { id } = useParams();

  // 1. Fetch Departments & Employee Details
  useEffect(() => {
    const getDepartments = async () => {
      try {
        const departmentsData = await fetchDepartments();
        setDepartments(departmentsData || []);
      } catch (err) {
        console.error("Failed to fetch departments", err);
      }
    };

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
          const emp = response.data.employee;

          // HTML input type="date" እንዲቀበለው YYYY-MM-DD ፎርማት ማድረግ
          const formattedDob = emp.dob
            ? new Date(emp.dob).toISOString().split("T")[0]
            : "";
          const formattedHireDate = emp.hireDate
            ? new Date(emp.hireDate).toISOString().split("T")[0]
            : "";

          setEmployee({
            name: emp.userId?.name || "",
            phone: emp.phone || "",
            dob: formattedDob,
            gender: emp.gender || "",
            maritalStatus: emp.maritalStatus ? emp.maritalStatus.toLowerCase() : "",
            designation: emp.designation || "",
            department: emp.department?._id || emp.department || "",
            hireDate: formattedHireDate,
          });
        }
      } catch (error) {
        const errorMsg =
          error.response?.data?.error ||
          error.response?.data?.message ||
          "Failed to fetch employee details";
        alert(errorMsg);
      } finally {
        setLoading(false);
      }
    };

    getDepartments();
    fetchEmployee();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    const normalizedValue = ["dob", "hireDate"].includes(name) ? normalizeDateValue(value) : value;
    setEmployee((prevData) => ({ ...prevData, [name]: normalizedValue }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationError = validateEmployeeFields(employee);
    if (validationError) {
      alert(validationError);
      return;
    }
    try {
      const response = await axios.put(
        `/api/employee/${id}`,
        employee,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      if (response.data.success) {
        navigate("/hr-dashboard/employees");
      }
    } catch (error) {
      const errorMsg =
        error.response?.data?.error ||
        error.response?.data?.message ||
        "Failed to update employee details";
      alert(errorMsg);
    }
  };

  if (loading) {
    return (
      <div className="text-center mt-10 text-lg font-medium text-gray-600">
        Loading employee details...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto mt-10 bg-white p-8 rounded-md shadow-md">
      <h2 className="text-2xl font-bold mb-6 text-gray-800">Edit Employee</h2>
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Name</label>
            <input
              type="text"
              name="name"
              value={employee.name}
              onChange={handleChange}
              pattern="[A-Za-z]+([ '-][A-Za-z]+)*"
              className="mt-1 w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
              required
            />
          </div>

          {/* Date of Birth */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Date of Birth</label>
            <input
              type="date"
              name="dob"
              value={employee.dob}
              onChange={handleChange}
              max={minimumAgeDate}
              placeholder="DD/MM/YYYY"
              className="mt-1 w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">Phone Number</label>
            <input
              type="tel"
              name="phone"
              value={employee.phone}
              onChange={handleChange}
              pattern="(?:09[0-9]{8}|\+2519[0-9]{8})"
              placeholder="+251 58 123 4567"
              className="mt-1 w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Gender */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Gender</label>
            <select
              name="gender"
              value={employee.gender}
              onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
              required
            >
              <option value="">Select Gender</option>
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </div>

          {/* Marital Status */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Marital Status</label>
            <select
              name="maritalStatus"
              value={employee.maritalStatus}
              onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
              required
            >
              <option value="">Select Status</option>
              <option value="single">Single</option>
              <option value="married">Married</option>
            </select>
          </div>

          {/* Designation */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Designation</label>
            <input
              type="text"
              name="designation"
              value={employee.designation}
              onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
              required
            />
          </div>

          {/* Hire Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700">Hire Date</label>
            <input
              type="date"
              name="hireDate"
              value={employee.hireDate}
              onChange={handleChange}
              max="2026-12-31"
              placeholder="DD/MM/YYYY"
              className="mt-1 w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
              required
            />
          </div>

          {/* Department */}
          <div className="col-span-1 md:col-span-2">
            <label className="block text-sm font-medium text-gray-700">Department</label>
            <select
              name="department"
              value={employee.department}
              onChange={handleChange}
              className="mt-1 w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500"
              required
            >
              <option value="">Select Department</option>
              {departments.map((dep) => (
                <option key={dep._id} value={dep._id}>
                  {dep.dep_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Save Button */}
        <button
          type="submit"
          className="w-full mt-6 bg-teal-600 hover:bg-teal-700 text-white font-bold py-2.5 px-4 rounded transition-colors shadow-sm"
        >
          Save Changes
        </button>
      </form>
    </div>
  );
};

export default Edit;