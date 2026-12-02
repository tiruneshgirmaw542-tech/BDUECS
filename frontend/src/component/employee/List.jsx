import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DataTable from "react-data-table-component";
import { Eye, Pencil } from "lucide-react";
import API from "../../utils/api";

const customStyles = {
  headRow: {
    style: {
      backgroundColor: '#f8fafc',
      borderBottom: '2px solid #e2e8f0',
      fontWeight: '600',
      color: '#475569',
      fontSize: '12px',
    },
  },
  rows: {
    style: {
      minHeight: '52px',
      fontSize: '12px',
      color: '#334155',
      '&:hover': {
        backgroundColor: '#f1f5f9',
      },
    },
  },
  pagination: {
    style: {
      backgroundColor: '#f8fafc',
      borderTop: '1px solid #e2e8f0',
      padding: '8px 16px',
    },
  },
};

const List = () => {
  const [employees, setEmployees] = useState([]);
  const [empLoading, setEmpLoading] = useState(false);
  const [filteredEmployees, setFilteredEmployees] = useState([]);

  const columns = [
    {
      name: "#",
      selector: (row) => row.sno,
      width: "50px",
    },
    {
      name: "ID",
      selector: (row) => row.employeeId,
      sortable: true,
      width: "110px",
    },
    {
      name: "Full Name",
      selector: (row) => row.name,
      sortable: true,
      cell: (row) => (
        <span className="font-medium text-slate-800 truncate">{row.name}</span>
      ),
      width: "200px",
    },
    {
      name: "Photo",
      selector: (row) => row.profileImage,
      cell: (row) => (
        <div className="flex items-center justify-center w-10 h-10">
          {row.profileImage ? (
            <img
              src={row.profileImage}
              alt={`${row.name} profile`}
              className="w-9 h-9 rounded-full object-cover border border-slate-200 shadow-sm"
              onError={(event) => {
                event.currentTarget.style.display = "none";
                event.currentTarget.nextElementSibling.style.display = "flex";
              }}
            />
          ) : null}
          <span className={`${row.profileImage ? "hidden" : "flex"} w-9 h-9 rounded-full border border-teal-200 bg-teal-50 text-xs font-semibold text-teal-700 items-center justify-center`}>
            {(row.name || "E").charAt(0).toUpperCase()}
          </span>
        </div>
      ),
      width: "80px",
    },
    {
      name: "Department",
      selector: (row) => row.dep_name,
      sortable: true,
      width: "130px",
    },
    {
      name: "Position",
      selector: (row) => row.designation,
      sortable: true,
      width: "110px",
    },
    {
      name: "Email",
      selector: (row) => row.email,
      sortable: true,
      width: "180px",
    },
    {
      name: "Phone",
      selector: (row) => row.phone,
      width: "110px",
    },
    {
      name: "Status",
      selector: (row) => row.status,
      width: "90px",
      cell: (row) => (
        <span
          className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
            row.status === "Active"
              ? "bg-emerald-100 text-emerald-700"
              : "bg-amber-100 text-amber-700"
          }`}
        >
          {row.status || "Active"}
        </span>
      ),
    },
    {
      name: "Actions",
      cell: (row) => row.action,
      width: "120px",
    },
  ];

  useEffect(() => {
    const fetchEmployees = async () => {
      setEmpLoading(true);
      try {
        const response = await API.get("/employee");

        if (response.data.success) {
          let sno = 1;
          const data = response.data.employees.map((emp) => {
            const imagePath = emp.userId?.profileImage;
            const fullImageUrl = imagePath
              ? imagePath.startsWith("http") || imagePath.startsWith("data:")
                ? imagePath
                : `/${imagePath.replace(/^\/+/, "").startsWith("uploads/") ? imagePath.replace(/^\/+/, "") : `uploads/${imagePath.replace(/^\/+/, "")}`}`
              : "";

            return {
              _id: emp._id,
              sno: sno++,
              employeeId: emp.employeeId || "N/A",
              name: emp.userId ? emp.userId.name : "N/A",
              email: emp.userId ? emp.userId.email : "N/A",
              dep_name: emp.department ? emp.department.dep_name : "Unassigned",
              designation: emp.designation || "N/A",
              phone: emp.phone || "+251 9...",
              status: emp.status || "Active",
              profileImage: fullImageUrl,
              action: (
                <div className="flex items-center gap-1.5">
                  <Link
                    to={`/hr-dashboard/employees/${emp._id}`}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-sky-50 text-sky-600 rounded hover:bg-sky-100 transition text-xs font-medium"
                    title="View"
                  >
                    <Eye size={14} />
                    View
                  </Link>
                  <Link
                    to={`/hr-dashboard/employees/edit/${emp._id}`}
                    className="inline-flex items-center gap-1 px-2 py-1 bg-amber-50 text-amber-600 rounded hover:bg-amber-100 transition text-xs font-medium"
                    title="Edit"
                  >
                    <Pencil size={14} />
                    Edit
                  </Link>
                 
                </div>
              ),
            };
          });
          setEmployees(data);
          setFilteredEmployees(data);
        }
      } catch (error) {
        console.error("Failed to fetch employees:", error);
      } finally {
        setEmpLoading(false);
      }
    };

    fetchEmployees();
  }, []);

  const handleFilter = (e) => {
    const query = e.target.value.toLowerCase();
    const records = employees.filter(
      (emp) =>
        emp.name.toLowerCase().includes(query) ||
        emp.employeeId.toLowerCase().includes(query) ||
        emp.email.toLowerCase().includes(query)
    );
    setFilteredEmployees(records);
  };

  return (
    <div className="p-4 md:p-6 bg-slate-50 min-h-screen">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Employees</h1>
         
        </div>
        <Link
          to="/hr-dashboard/add-employee"
          className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-xs font-medium transition shadow-sm"
        >
          + Add Employee
        </Link>
      </div>

      <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-sm mb-4">
        <input
          type="text"
          placeholder="Search by name, email or ID..."
          className="w-full max-w-sm px-3 py-1.5 border border-slate-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-teal-500"
          onChange={handleFilter}
        />
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <DataTable
          columns={columns}
          data={filteredEmployees}
          pagination
          paginationPerPage={10}
          paginationRowsPerPageOptions={[5, 10, 15, 20]}
          progressPending={empLoading}
          customStyles={customStyles}
          highlightOnHover
          pointerOnHover
          striped
          responsive
          noDataComponent={
            <div className="p-6 text-center text-slate-500 text-xs">
              No employees found
            </div>
          }
        />
      </div>
    </div>
  );
};

export default List;