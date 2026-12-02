import { useNavigate } from "react-router-dom";
import API from "./api";

export const fetchDepartments = async () => {
  try {
    if (!localStorage.getItem("token")) {
      console.warn("fetchDepartments: No authentication token available");
      return [];
    }

    const response = await API.get("/department");

    if (response.data && response.data.success) {
      // Handle multiple possible response keys
      const departments = response.data.departments || response.data.data || [];
      return Array.isArray(departments) ? departments : [];
    }

    console.error("fetchDepartments failed - invalid response:", response.data);
    return [];
  } catch (error) {
    console.error("fetchDepartments error:", error.response?.status, error.response?.data || error.message);
    return [];
  }
};

// Columns configuration for React Data Table
export const columns = [
  {
    name: " No",
    selector: (row) => row.sno,
    width: "70px",
  },
  {
    name: "Name",
    selector: (row) => row.name,
    sortable: true,
    width: "100px",
  },
  {
    name: "Image",
    selector: (row) => row.profileImage,
    width: "90px",
  },
  {
    name: "Department",
    selector: (row) => row.dep_name,
    width: "120px",
  },
  {
    name: "DOB",
    selector: (row) => row.dob,
    sortable: true,
    width: "130px",
  },
  {
    name: "Action",
    selector: (row) => row.action,
    center: "true",
  },
];

// Action buttons component for each row
export const EmployeeButtons = ({ Id }) => {
  const navigate = useNavigate();

  return (
    <div className="flex space-x-3">
      <button
        className="px-3 py-1 bg-teal-600 text-white rounded hover:bg-teal-700"
        onClick={() => navigate(`/hr-dashboard/employees/${Id}`)}
      >
        View
      </button>
      <button
        className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700"
        onClick={() => navigate(`/hr-dashboard/employees/edit/${Id}`)}
      >
        Edit
      </button>
      
      
    </div>
  );
};