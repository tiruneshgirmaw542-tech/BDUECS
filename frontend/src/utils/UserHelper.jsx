import React from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

// Columns configuration for React Data Table
export const columns = [
  {
    name: "S No",
    selector: (row) => row.sno,
    width: "70px",
  },
  {
    name: "Name",
    selector: (row) => row.name,
    sortable: true,
    width: "120px",
  },
  {
    name: "Image",
    selector: (row) => row.profileImage,
    width: "90px",
  },
  {
    name: "Department",
    selector: (row) => row.dep_name,
    width: "130px",
  },
  {
    name: "DOB",
    selector: (row) => row.dob,
    sortable: true,
    width: "120px",
  },
  {
    name: "Action",
    selector: (row) => row.action,
    center: true,
  },
];

// Action buttons component for each row
export const UserButtons = ({ Id, onResetPassword }) => {
  const navigate = useNavigate();

  const handleDelete = async () => {
    const confirmDelete = window.confirm("Are you sure you want to delete this user?");
    if (confirmDelete) {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.delete(`/api/user/${Id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (res.data.success) {
          window.location.reload();
        }
      } catch (error) {
        alert(error.response?.data?.error || "Failed to delete user.");
      }
    }
  };

  return (
    <div className="flex space-x-2">
      <button
        className="px-3 py-1 bg-teal-600 text-white rounded hover:bg-teal-700 text-xs font-medium"
        onClick={() => navigate(`/admin-dashboard/users/${Id}`)}
      >
        View
      </button>
      <button
        className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-xs font-medium"
        onClick={() => navigate(`/admin-dashboard/users/edit/${Id}`)}
      >
        Edit
      </button>
      <button
        className="px-3 py-1 bg-yellow-600 text-white rounded hover:bg-yellow-700 text-xs font-medium"
        onClick={() => onResetPassword?.(Id)}
      >
        Reset Password
      </button>
      <button
        className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700 text-xs font-medium"
        onClick={handleDelete}
      >
        Delete
      </button>
    </div>
  );
};

export const EmployeeButtons = UserButtons;