import React from "react";
import { useNavigate } from "react-router-dom";

// 1. የ Clearance Table Columns መግለጫ (columns array)
export const Columns = [
  {
    name: "No",
    selector: (row) => row.sno,
    width: "80px",
  },
  {
    name: "Employee Name",
    selector: (row) => row.employeeName,
    sortable: true,
  },
  {
    name: "Department",
    selector: (row) => row.department,
    sortable: true,
  },
  {
    name: "Request Date",
    selector: (row) => row.requestDate,
    sortable: true,
  },
  {
    name: "Status",
    selector: (row) => row.status,
    sortable: true,
  },
  {
    name: "Actions",
    selector: (row) => row.action,
    center: true,
  },
];

export const columns = Columns;

// 2. Action button for viewing a clearance request
export const ClearanceButtons = ({ clearance, id }) => {
  const navigate = useNavigate();

  // የ ID አወሳሰድ ፍሌክሲብል እንዲሆን (ከ Object ወይም በቀጥታ ከ Prop)
  const clearanceId = clearance?._id || clearance?.id || clearance?.Id || id;

  return (
    <div className="flex space-x-2">
      {/* View Button */}
      <button
        onClick={() => {
          if (!clearanceId) {
            alert("Clearance request ID is missing.");
            return;
          }

          navigate(`/admin-dashboard/clearance/${clearanceId}`);
        }}
        className="px-3 py-1 bg-teal-600 text-white text-xs font-medium rounded hover:bg-teal-700 transition"
      >
        View
      </button>

    </div>
  );
};