import React from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

const API_URL = "";

// ========================================================
// 1. UTILITY HELPER FUNCTIONS (Currency & Status Badges)
// ========================================================

// ቁጥሮችን ወደ ብር ፎርማት መቀየሪያ (e.g., 25000 -> 25,000.00 ETB)
export const formatCurrency = (amount) => {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "ETB",
    minimumFractionDigits: 2,
  })
    .format(amount || 0)
    .replace("ETB", "")
    .trim() + " ETB";
};

// የ Net Salary ስሌት (Basic + Allowances - Deductions)
export const calculateNetSalary = (basic = 0, allowances = 0, deductions = 0) => {
  return Number(basic) + Number(allowances) - Number(deductions);
};

// የ Status Badge ቀለሞች
export const getStatusBadgeClass = (status) => {
  switch (String(status).toLowerCase()) {
    case "approved":
    case "completed":
    case "paid":
    case "cleared":
      return "bg-green-100 text-green-800 border-green-300";
    case "pending":
    case "ongoing":
      return "bg-yellow-100 text-yellow-800 border-yellow-300";
    case "rejected":
    case "unpaid":
      return "bg-red-100 text-red-800 border-red-300";
    default:
      return "bg-gray-100 text-gray-800 border-gray-300";
  }
};

// ========================================================
// 2. SALARY MANAGEMENT (Columns & Action Buttons) - Screens 2, 3, 7
// ========================================================

export const salaryColumns = [
  {
    name: "No",
    selector: (row) => row.sno,
    width: "70px",
  },
  {
    name: "Employee Name",
    selector: (row) => row.employeeName,
    sortable: true,
  },
  {
    name: "Employee ID",
    selector: (row) => row.empId,
    sortable: true,
  },
  {
    name: "Basic Salary",
    selector: (row) => formatCurrency(row.basicSalary),
    sortable: true,
  },
  {
    name: "Allowances",
    selector: (row) => formatCurrency(row.allowances),
  },
  {
    name: "Deductions",
    selector: (row) => formatCurrency(row.deductions),
  },
  {
    name: "Net Salary",
    selector: (row) => formatCurrency(row.netSalary),
    sortable: true,
  },
  {
    name: "Actions",
    selector: (row) => row.action,
    center: true,
  },
];

export const SalaryButtons = ({ salary, id, onSalaryDelete }) => {
  const navigate = useNavigate();
  const salaryId = salary?._id || salary?.id || id;

  const handleDelete = async (idToDelete) => {
    if (!idToDelete) {
      alert("Salary record ID is missing.");
      return;
    }

    const confirmDelete = window.confirm(
      "Are you sure you want to delete this salary record?"
    );

    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");
      const response = await axios.delete(
        `${API_URL}/api/finance/salaries/${idToDelete}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data.success) {
        if (typeof onSalaryDelete === "function") {
          onSalaryDelete(idToDelete);
        }
      } else {
        alert(response?.data?.message || "Failed to delete salary record");
      }
    } catch (error) {
      console.error("Salary delete error:", error);
      alert(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Failed to delete salary record"
      );
    }
  };

  return (
    <div className="flex space-x-2">
      <button
        onClick={() => {
          if (!salaryId) {
            alert("Salary record ID is missing.");
            return;
          }
          navigate(`/finance/salary/${salaryId}`);
        }}
        className="px-3 py-1 bg-teal-600 text-white text-sm rounded hover:bg-teal-700 transition"
      >
        View
      </button>
      <button
        onClick={() => handleDelete(salaryId)}
        className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition"
      >
        Delete
      </button>
    </div>
  );
};

// ========================================================
// 3. FINANCE REQUESTS (Columns & Action Buttons) - Screen 4
// ========================================================

export const financeRequestColumns = [
  {
    name: "No",
    selector: (row) => row.sno,
    width: "70px",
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
    selector: (row) => new Date(row.requestDate).toLocaleDateString(),
    sortable: true,
  },
  {
    name: "Status",
    selector: (row) => (
      <span
        className={`px-2 py-1 text-xs font-semibold rounded-full border ${getStatusBadgeClass(
          row.status
        )}`}
      >
        {row.status}
      </span>
    ),
    center: true,
  },
  {
    name: "Action",
    selector: (row) => row.action,
    center: true,
  },
];

export const FinanceRequestButtons = ({ request, onRequestDecision }) => {
  const navigate = useNavigate();
  const requestId = request?._id || request?.id;

  const handleDecision = async (decision) => {
    if (!requestId) {
      alert("Request ID is missing.");
      return;
    }

    const comment = prompt(`Enter comment for ${decision} action (optional):`);

    try {
      const token = localStorage.getItem("token");
      const response = await axios.patch(
        `${API_URL}/api/finance/requests/${requestId}/decision`,
        { decision, comment },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.data.success) {
        if (typeof onRequestDecision === "function") {
          onRequestDecision(requestId, decision);
        }
      } else {
        alert(response?.data?.message || "Failed to update request status");
      }
    } catch (error) {
      console.error("Decision update error:", error);
      alert(
        error?.response?.data?.message ||
          error?.response?.data?.error ||
          "Failed to update request status"
      );
    }
  };

  return (
    <div className="flex space-x-2">
      {request?.status === "Pending" ? (
        <>
          <button
            onClick={() => handleDecision("Approved")}
            className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition"
          >
            Approve
          </button>
          <button
            onClick={() => handleDecision("Rejected")}
            className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 transition"
          >
            Reject
          </button>
        </>
      ) : (
        <button
          onClick={() => navigate(`/finance/dashboard/requests/${requestId}`)}
          className="px-3 py-1 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 transition"
        >
          View Details
        </button>
      )}
    </div>
  );
};

// ========================================================
// 4. OUTSTANDING PAYMENTS & LOANS (Columns) - Screens 5 & 6
// ========================================================

export const outstandingPaymentColumns = [
  {
    name: "No",
    selector: (row) => row.sno,
    width: "70px",
  },
  {
    name: "Employee Name",
    selector: (row) => row.employeeName,
    sortable: true,
  },
  {
    name: "Type",
    selector: (row) => row.type,
    sortable: true,
  },
  {
    name: "Description",
    selector: (row) => row.description,
  },
  {
    name: "Amount",
    selector: (row) => formatCurrency(row.amount),
    sortable: true,
  },
  {
    name: "Due Date",
    selector: (row) => new Date(row.dueDate).toLocaleDateString(),
  },
  {
    name: "Status",
    selector: (row) => (
      <span
        className={`px-2 py-1 text-xs font-semibold rounded-full border ${getStatusBadgeClass(
          row.paymentStatus
        )}`}
      >
        {row.paymentStatus}
      </span>
    ),
    center: true,
  },
];

export const loanColumns = [
  {
    name: "No",
    selector: (row) => row.sno,
    width: "70px",
  },
  {
    name: "Employee Name",
    selector: (row) => row.employeeName,
    sortable: true,
  },
  {
    name: "Loan Type",
    selector: (row) => row.loanType,
    sortable: true,
  },
  {
    name: "Loan Amount",
    selector: (row) => formatCurrency(row.loanAmount),
    sortable: true,
  },
  {
    name: "Paid Amount",
    selector: (row) => formatCurrency(row.paidAmount),
  },
  {
    name: "Balance",
    selector: (row) => formatCurrency(row.balance),
    sortable: true,
  },
  {
    name: "Status",
    selector: (row) => (
      <span
        className={`px-2 py-1 text-xs font-semibold rounded-full border ${getStatusBadgeClass(
          row.loanStatus
        )}`}
      >
        {row.loanStatus}
      </span>
    ),
    center: true,
  },
];