import React from "react";
import { useNavigate } from "react-router-dom";

export const Columns = [
  {
    name: "No",
    selector: (row) => row.sno,
    width: "60px",
  },
  {
    name: "Department Name",
    selector: (row) => row.dep_name,
    sortable: true,
  },
  {
    name: "Code",
    selector: (row) => row.dep_code,
    sortable: true,
  },
  {
    name: "Head",
    selector: (row) => row.dep_head,
  },
  {
    name: "Email",
    selector: (row) => row.email,
  },
  {
    name: "Phone",
    selector: (row) => row.phone,
  },
  {
    name: "Location",
    selector: (row) => row.location,
  },
  {
    name: "Status",
    selector: (row) => row.status,
    cell: (row) => (
      <span
        className={`px-2 py-1 rounded text-xs font-semibold ${
          row.status === "Inactive"
            ? "bg-red-100 text-red-600"
            : "bg-green-100 text-green-700"
        }`}
      >
        {row.status || "Active"}
      </span>
    ),
  },
  {
    name: "Actions",
    selector: (row) => row.action,
    center: true,
    width: "150px",
  },
];

export const columns = Columns;

export const DepartmentButtons = ({ department, id }) => {
  const navigate = useNavigate();

  const departmentId = department?._id || department?.id || department?.Id || id;

  return (
    <div className="flex space-x-2">
      <button
        onClick={() => {
          if (!departmentId) {
            alert("Department id is missing.");
            return;
          }

          navigate(`/admin-dashboard/department/${departmentId}`);
        }}
        className="px-2.5 py-1 bg-teal-600 text-white text-xs rounded hover:bg-teal-700 transition"
      >
        Edit
      </button>
    </div>
  );
};