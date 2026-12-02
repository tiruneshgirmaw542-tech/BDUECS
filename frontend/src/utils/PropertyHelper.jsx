import React from "react";
import { useNavigate } from "react-router-dom";
import api from "./api";

// API Base URL for direct requests if needed
const API_URL = "";

// ==========================================
// 1. STATUS BADGE HELPER
// ==========================================
export const getStatusBadgeClass = (status) => {
  switch (status?.toLowerCase()) {
    case "approved":
    case "assigned":
      return "bg-green-100 text-green-800 border border-green-300 px-2.5 py-0.5 rounded-full text-xs font-semibold";
    case "pending":
      return "bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-0.5 rounded-full text-xs font-semibold";
    case "rejected":
    case "lost":
      return "bg-red-100 text-red-800 border border-red-300 px-2.5 py-0.5 rounded-full text-xs font-semibold";
    case "completed":
    case "returned":
      return "bg-blue-100 text-blue-800 border border-blue-300 px-2.5 py-0.5 rounded-full text-xs font-semibold";
    default:
      return "bg-gray-100 text-gray-800 border border-gray-300 px-2.5 py-0.5 rounded-full text-xs font-semibold";
  }
};

// ==========================================
// 2. ACTION BUTTONS COMPONENTS
// ==========================================

// Clearance Requests View Button Component
export const PropertyClearanceButtons = ({ requestId }) => {
  const navigate = useNavigate();

  return (
    <button
      onClick={() => navigate(`/property/clearance-decision/${requestId}`)}
      className="px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 transition shadow-sm"
    >
      View
    </button>
  );
};

// Asset Action Buttons (Edit & Delete) Component
export const AssetButtons = ({ asset, id, onAssetDelete }) => {
  const navigate = useNavigate();
  const assetId = asset?._id || asset?.id || id;

  const handleDelete = async (idToDelete) => {
    if (!idToDelete) {
      alert("Asset ID is missing.");
      return;
    }

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this asset item?"
    );

    if (!confirmDelete) return;

    try {
      const response = await api.delete(`/assets/${idToDelete}`);

      if (response.data.success) {
        if (typeof onAssetDelete === "function") {
          onAssetDelete(idToDelete);
        }
      } else {
        alert(response?.data?.message || "Failed to delete asset");
      }
    } catch (error) {
      console.error("Asset delete error:", error);
      alert(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Failed to delete asset"
      );
    }
  };

  return (
    <div className="flex space-x-2">
      <button
        onClick={() => {
          if (!assetId) {
            alert("Asset ID is missing.");
            return;
          }
          navigate(`/property/assets/edit/${assetId}`);
        }}
        className="px-3 py-1 bg-teal-600 text-white text-xs rounded hover:bg-teal-700 transition"
      >
        Edit
      </button>
      <button
        onClick={() => handleDelete(assetId)}
        className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 transition"
      >
        Delete
      </button>
    </div>
  );
};

// ==========================================
// 3. TABLE COLUMNS CONFIGURATIONS
// ==========================================

// A. Property Clearance Requests Columns (Screens 2-6)
export const ClearanceColumns = [
  {
    name: "No",
    selector: (row) => row.sno,
    width: "70px",
  },
  {
    name: "Employee",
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
    cell: (row) => (
      <span className={getStatusBadgeClass(row.status)}>{row.status}</span>
    ),
    center: true,
  },
  {
    name: "Action",
    cell: (row) => <PropertyClearanceButtons requestId={row._id} />,
    center: true,
  },
];

// B. Asset Management Columns (Screens 10-12)
export const AssetColumns = [
  {
    name: "No",
    selector: (row) => row.sno,
    width: "70px",
  },
  {
    name: "Asset Name",
    selector: (row) => row.assetName,
    sortable: true,
  },
  {
    name: "Asset Type",
    selector: (row) => row.assetType,
    sortable: true,
  },
  {
    name: "Serial Number",
    selector: (row) => row.serialNumber,
  },
  {
    name: "Status",
    cell: (row) => (
      <span className={getStatusBadgeClass(row.status)}>{row.status}</span>
    ),
    center: true,
  },
  {
    name: "Assigned To",
    selector: (row) => row.assignedTo || "—",
  },
  {
    name: "Actions",
    cell: (row) => <AssetButtons asset={row} />,
    center: true,
  },
];

// C. Employee Directory Columns (Screens 7-8)
export const EmployeeColumns = [
  {
    name: "No",
    selector: (row) => row.sno,
    width: "70px",
  },
  {
    name: "Employee ID",
    selector: (row) => row.employeeId,
    sortable: true,
  },
  {
    name: "Name",
    selector: (row) => row.name,
    sortable: true,
  },
  {
    name: "Department",
    selector: (row) => row.department,
    sortable: true,
  },
  {
    name: "Position",
    selector: (row) => row.position,
  },
];

// D. Approval History Columns (Screen 15)
export const ApprovalHistoryColumns = [
  {
    name: "No",
    selector: (row) => row.sno,
    width: "70px",
  },
  {
    name: "Employee",
    selector: (row) => row.employeeName,
    sortable: true,
  },
  {
    name: "Department",
    selector: (row) => row.department,
    sortable: true,
  },
  {
    name: "Approved By",
    selector: (row) => row.approvedBy,
  },
  {
    name: "Date",
    selector: (row) => row.date,
    sortable: true,
  },
  {
    name: "Status",
    cell: (row) => (
      <span className={getStatusBadgeClass(row.status)}>{row.status}</span>
    ),
    center: true,
  },
  {
    name: "Comment",
    selector: (row) => row.comment || "N/A",
  },
];

// ==========================================
// 4. REPORT EXPORT HELPERS (PDF & Excel)
// ==========================================

export const exportReportToCSV = (data, filename = "Property_Report.csv") => {
  if (!data || !data.length) {
    alert("No data available to export");
    return;
  }

  const headers = Object.keys(data[0]).join(",");
  const rows = data.map((row) => Object.values(row).map((value) => `"${value}"`).join(","));
  const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};