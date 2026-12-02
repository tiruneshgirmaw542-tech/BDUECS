import { useNavigate } from "react-router-dom";

// Columns configuration for React Data Table
export const columns = [
  {
    name: "S No",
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
    sortable: true,
  },
  {
    name: "Department",
    selector: (row) => row.department,
    sortable: true,
  },
  {
    name: "Purchase Date",
    selector: (row) => row.purchaseDate,
    sortable: true,
  },
  {
    name: "Purchase Price",
    selector: (row) => row.purchasePrice,
    sortable: true,
  },
  {
    name: "Status",
    selector: (row) => row.status,
    sortable: true,
  },
  {
    name: "Assigned To",
    selector: (row) => row.assignedTo,
    sortable: true,
  },
  {
    name: "Action",
    selector: (row) => row.action,
    center: "true",
  },
];

// Action buttons component for each row
export const AssetButtons = ({ Id }) => {
  const navigate = useNavigate();

  return (
    <div className="flex space-x-2">
      <button
        className="px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm"
        onClick={() => navigate(`/admin-dashboard/assets/edit/${Id}`)}
      >
        Edit
      </button>
    </div>
  );
};