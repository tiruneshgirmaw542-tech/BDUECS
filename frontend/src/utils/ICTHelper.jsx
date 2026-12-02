import React from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API_URL = import.meta.env.VITE_API_BASE_URL || "";

// ==========================================
// 1. HELPER FUNCTIONS (Formatting & Exports)
// ==========================================

// Date Formatter (e.g., 15 May 2026)
export const formatDate = (dateString) => {
  if (!dateString) return "N/A";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// Date with Time Formatter
export const formatDateTime = (dateString) => {
  if (!dateString) return "N/A";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// CSS Badge Stylings
export const getStatusBadgeStyle = (status) => {
  const normalized = String(status || "").trim().toLowerCase();

  switch (normalized) {
    case "approved":
    case "completed":
    case "assigned":
    case "active":
      return "bg-emerald-500/10 text-emerald-600 border border-emerald-500/30 px-2 py-0.5 rounded text-xs font-medium";

    case "pending":
      return "bg-amber-500/10 text-amber-600 border border-amber-500/30 px-2 py-0.5 rounded text-xs font-medium";

    case "in progress":
      return "bg-blue-500/10 text-blue-600 border border-blue-500/30 px-2 py-0.5 rounded text-xs font-medium";

    case "rejected":
    case "lost":
    case "inactive":
    case "revoked":
      return "bg-rose-500/10 text-rose-600 border border-rose-500/30 px-2 py-0.5 rounded text-xs font-medium";

    case "returned":
    case "available":
      return "bg-teal-500/10 text-teal-600 border border-teal-500/30 px-2 py-0.5 rounded text-xs font-medium";

    case "damaged":
      return "bg-orange-500/10 text-orange-600 border border-orange-500/30 px-2 py-0.5 rounded text-xs font-medium";

    default:
      return "bg-slate-500/10 text-slate-600 border border-slate-500/30 px-2 py-0.5 rounded text-xs font-medium";
  }
};

// CSV Export Helper
export const exportToCSV = (data, fileName = "ICT_Report.csv") => {
  if (!data || !data.length) {
    alert("No data available to export.");
    return;
  }

  const headers = Object.keys(data[0]).join(",");
  const rows = data.map((row) =>
    Object.values(row)
      .map((val) => `"${String(val ?? "").replace(/"/g, '""')}"`)
      .join(",")
  );

  const csvContent = "data:text/csv;charset=utf-8," + [headers, ...rows].join("\n");
  const encodedUri = encodeURI(csvContent);

  const link = document.createElement("a");
  link.setAttribute("href", encodedUri);
  link.setAttribute("download", fileName);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

// PDF Print Helper
export const printReport = (title, tableElementId) => {
  const table = document.getElementById(tableElementId);
  if (!table) {
    alert("Report content not found!");
    return;
  }

  const printWindow = window.open("", "", "height=700,width=900");
  printWindow.document.write("<html><head><title>" + title + "</title>");
  printWindow.document.write(`
    <style>
      body { font-family: Arial, sans-serif; padding: 20px; color: #333; }
      h2 { text-align: center; color: #0f172a; margin-bottom: 20px; }
      table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      th, td { border: 1px solid #cbd5e1; padding: 8px 12px; text-align: left; font-size: 12px; }
      th { background-color: #f1f5f9; font-weight: bold; }
      .footer { margin-top: 30px; text-align: right; font-size: 10px; color: #64748b; }
    </style>
  `);
  printWindow.document.write("</head><body>");
  printWindow.document.write("<h2>BAHIR DAR UNIVERSITY - " + title + "</h2>");
  printWindow.document.write(table.outerHTML);
  printWindow.document.write(
    `<div class="footer">Generated on: ${new Date().toLocaleString()}</div>`
  );
  printWindow.document.write("</body></html>");
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
  printWindow.close();
};


// ==========================================
// 2. ACTION BUTTON COMPONENTS (DataTable)
// ==========================================

// ICT Clearance Action Buttons (View & Action)
export const ICTClearanceButtons = ({ clearance, id }) => {
  const navigate = useNavigate();
  const clearanceId = clearance?._id || clearance?.id || id;

  return (
    <div className="flex space-x-2">
      <button
        onClick={() => {
          if (!clearanceId) {
            alert("Clearance request ID is missing.");
            return;
          }
          navigate(`/library/clearance/${clearanceId}`);
        }}
        className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition"
      >
        View
      </button>
    </div>
  );
};

// ICT Asset Action Buttons (View, Edit & Delete)
export const ICTAssetButtons = ({ asset, id, onAssetDelete }) => {
  const navigate = useNavigate();
  const assetId = asset?._id || asset?.id || id;

  const handleDelete = async (idToDelete) => {
    if (!idToDelete) {
      alert("Asset ID is missing.");
      return;
    }

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this ICT asset?"
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");

      const response = await axios.delete(
        `${API_URL}/api/ict/assets/${idToDelete}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.data.success) {
        if (typeof onAssetDelete === "function") {
          onAssetDelete(idToDelete);
        }
      } else {
        alert(response?.data?.message || "Failed to delete ICT asset.");
      }
    } catch (error) {
      console.error("Asset deletion error:", error);
      alert(
        error?.response?.data?.message || "Error deleting asset from system."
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
          navigate(`/library/assets/edit/${assetId}`);
        }}
        className="px-3 py-1 bg-teal-600 text-white text-sm rounded hover:bg-teal-700 transition"
      >
        Edit
      </button>
      <button
        onClick={() => handleDelete(assetId)}
        className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition"
      >
        Delete
      </button>
    </div>
  );
};


// ==========================================
// 3. TABLE COLUMNS SCHEMAS
// ==========================================

// ICT Clearance Table Columns Definition
export const ICTClearanceColumns = [
  {
    name: "No",
    selector: (row) => row.sno,
    width: "70px",
  },
  {
    name: "Employee",
    selector: (row) => row.employeeName || row.employee?.name || "N/A",
    sortable: true,
  },
  {
    name: "Department",
    selector: (row) => row.department || row.employee?.department || "N/A",
    sortable: true,
  },
  {
    name: "Request Date",
    selector: (row) => formatDate(row.requestDate || row.createdAt),
    sortable: true,
  },
  {
    name: "Status",
    selector: (row) => (
      <span className={getStatusBadgeStyle(row.status)}>
        {row.status}
      </span>
    ),
    sortable: true,
  },
  {
    name: "Actions",
    selector: (row) => row.action,
    center: true,
  },
];

// ICT Assets Table Columns Definition
export const ICTAssetColumns = [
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
    name: "Serial Number",
    selector: (row) => row.serialNumber,
    sortable: true,
  },
  {
    name: "Device Type",
    selector: (row) => row.deviceType,
    sortable: true,
  },
  {
    name: "Assigned To",
    selector: (row) => row.assignedTo?.name || "Unassigned",
    sortable: true,
  },
  {
    name: "Status",
    selector: (row) => (
      <span className={getStatusBadgeStyle(row.status)}>
        {row.status}
      </span>
    ),
    sortable: true,
  },
  {
    name: "Actions",
    selector: (row) => row.action,
    center: true,
  },
];

export const clearanceColumns = ICTClearanceColumns;
export const assetColumns = ICTAssetColumns;