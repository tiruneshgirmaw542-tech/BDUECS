import React, { useEffect, useState } from "react";
import axios from "axios";
import { Eye } from "lucide-react";

const API_URL = "/api";
const normalizeStatus = (value) => {
  const status = String(value || "Pending").trim();
  const normalized = status.toLowerCase();

  if (["pending", "pending dept head approval", "pending department approval"].includes(normalized)) return "Pending";
  if (["in progress", "in-progress", "processing", "under review"].includes(normalized)) return "In Progress";
  if (["approved", "department approved", "verified"].includes(normalized)) return "Approved";
  if (["rejected", "returned"].includes(normalized)) return "Returned";
  if (["completed", "completed successfully", "cleared"].includes(normalized)) return "Completed";

  return status;
};

const ClearanceList = () => {
  const [clearances, setClearances] = useState([]);
  const [filteredClearances, setFilteredClearances] = useState([]);
  const [activeTab, setActiveTab] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDepartment, setSelectedDepartment] = useState("All Departments");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [loading, setLoading] = useState(true);

  // Drawer / Details State
  const [selectedItem, setSelectedItem] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const fetchClearances = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API_URL}/clearance`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.success) {
        const data = res.data.clearances || res.data.data?.clearances || [];
        setClearances(data);
        setFilteredClearances(data);
      }
    } catch (error) {
      console.error("Error fetching clearances:", error);
      setClearances([]);
      setFilteredClearances([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClearances();
  }, []);

  // Filter & Search Logic
  useEffect(() => {
    let result = clearances;

    // 1. Status Filter Tab
    if (activeTab !== "All") {
      result = result.filter(
        (item) => normalizeStatus(item.status) === normalizeStatus(activeTab)
      );
    }

    // 2. Dropdown Status Filter
    if (selectedStatus !== "All Status") {
      result = result.filter(
        (item) => normalizeStatus(item.status) === normalizeStatus(selectedStatus)
      );
    }

    // 3. Department Filter
    if (selectedDepartment !== "All Departments") {
      result = result.filter(
        (item) => (item.departmentId?.dep_name || item.employeeId?.department?.dep_name) === selectedDepartment
      );
    }

    // 4. Search Query Filter
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      result = result.filter((item) => {
        const empName = item.employeeId?.userId?.name || "";
        const depName = item.departmentId?.dep_name || "";
        const reqId = item._id || "";
        return (
          empName.toLowerCase().includes(q) ||
          depName.toLowerCase().includes(q) ||
          reqId.toLowerCase().includes(q)
        );
      });
    }

    setFilteredClearances(result);
  }, [activeTab, searchQuery, selectedDepartment, selectedStatus, clearances]);

  const handleViewDetails = (item) => {
    setSelectedItem(item);
    setIsDrawerOpen(true);
  };

  const renderStatusBadge = (status) => {
    const statusClasses = {
      Pending: "bg-amber-100 text-amber-700 border-amber-300",
      "Pending Dept Head Approval": "bg-amber-100 text-amber-700 border-amber-300",
      Approved: "bg-emerald-100 text-emerald-700 border-emerald-300",
      Returned: "bg-rose-100 text-rose-700 border-rose-300",
      Completed: "bg-teal-100 text-teal-800 border-teal-300",
      "In Progress": "bg-blue-100 text-blue-700 border-blue-300",
    };

    return (
      <span
        className={`px-3 py-1 rounded-md text-xs font-semibold border ${
          statusClasses[status] || "bg-gray-100 text-gray-700"
        }`}
      >
        {status || "Pending"}
      </span>
    );
  };

  return (
    <div className="p-6 bg-slate-50 min-h-screen relative flex">

      {/* Main Container */}
      <div className={`flex-1 transition-all duration-300 ${isDrawerOpen ? "mr-[420px]" : ""}`}>

        {/* Main Content Box */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">

          {/* Top Header Controls & Tabs */}
          <div className="flex flex-col md:flex-row justify-between items-center mb-6 pb-4 border-b border-gray-100 gap-4">
            <div className="flex space-x-6 text-sm font-medium overflow-x-auto w-full md:w-auto">
              {["All", "Pending", "In Progress", "Approved", "Returned", "Completed"].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`pb-2 relative transition ${
                    activeTab === tab
                      ? "text-teal-700 font-bold border-b-2 border-teal-600"
                      : "text-gray-500 hover:text-gray-700"
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            <div className="flex items-center space-x-3 w-full md:w-auto justify-end" />
          </div>

          {/* Search and Filters Row */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <input
              type="text"
              placeholder="Search by Employee Name, ID or Request ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="px-3.5 py-2 border border-gray-300 rounded-md text-sm outline-none focus:ring-2 focus:ring-teal-500 flex-1 min-w-[240px]"
            />

            <div className="flex items-center gap-3">
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm outline-none bg-white text-gray-600"
              >
                <option value="All Departments">All Departments</option>
                <option value="Library">Library</option>
                <option value="Finance">Finance</option>
                <option value="Property">Property</option>
                <option value="ICT Department">ICT Department</option>
                <option value="HR Department">HR Department</option>
                <option value="Academic">Academic</option>
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm outline-none bg-white text-gray-600"
              >
                <option value="All Status">All Status</option>
                <option value="Pending">Pending</option>
                <option value="In Progress">In Progress</option>
                <option value="Approved">Approved</option>
                <option value="Returned">Returned</option>
                <option value="Completed">Completed</option>
              </select>
            </div>
          </div>

          {/* Table Content */}
          {loading ? (
            <div className="text-center py-10 text-gray-500">Loading Clearance Requests...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-gray-600 font-semibold">
                    <th className="py-3.5 px-4">Request ID</th>
                    <th className="py-3.5 px-4">Employee Name</th>
                    <th className="py-3.5 px-4">Employee ID</th>
                    <th className="py-3.5 px-4">Department</th>
                    <th className="py-3.5 px-4">Request Date</th>
                    <th className="py-3.5 px-4">Reason</th>
                    <th className="py-3.5 px-4">Progress</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredClearances.length > 0 ? (
                    filteredClearances.map((item) => (
                      <tr key={item._id} className="hover:bg-slate-50 transition">
                        <td className="py-3.5 px-4 font-medium text-teal-700">
                          REQ-{item._id.slice(-6).toUpperCase()}
                        </td>
                        <td className="py-3.5 px-4 text-gray-800 font-medium flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-teal-600 text-white flex items-center justify-center text-xs font-bold">
                            {(item.employeeId?.userId?.name || "E").charAt(0)}
                          </div>
                          {item.employeeId?.userId?.name || "N/A"}
                        </td>
                        <td className="py-3.5 px-4 text-gray-600">
                          {item.employeeId?.employeeId || "BDU-EMP-1001"}
                        </td>
                        <td className="py-3.5 px-4 text-gray-600">
                          {item.departmentId?.dep_name || item.employeeId?.department?.dep_name || "ICT Department"}
                        </td>
                        <td className="py-3.5 px-4 text-gray-600">
                          {new Date(item.createdAt || item.requestDate).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-4 text-gray-600">{item.reason || "Resignation"}</td>
                        <td className="py-3.5 px-4 w-28">
                          <div className="flex items-center gap-2">
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className="bg-teal-600 h-2 rounded-full" 
                                style={{ width: `${item.status === 'Completed' || item.status === 'Approved' ? '100%' : '50%'}` }}
                              ></div>
                            </div>
                            <span className="text-xs text-gray-500 font-medium">
                              {item.status === 'Completed' || item.status === 'Approved' ? '100%' : '50%'}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">{renderStatusBadge(item.status)}</td>
                        <td className="py-3.5 px-4 text-center">
                          <div className="flex items-center justify-center gap-2">
                            {/* View Details (Opens Drawer - View Only) */}
                            <button 
                              onClick={() => handleViewDetails(item)}
                              className="p-1.5 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition" 
                              title="View Details"
                            >
                                <Eye size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="9" className="text-center py-8 text-gray-400">
                        No clearance requests found matching criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Right Drawer for Request Details (View Only) */}
      {isDrawerOpen && selectedItem && (
        <div className="fixed top-0 right-0 w-[400px] h-full bg-white shadow-2xl border-l border-gray-200 z-50 overflow-y-auto p-6 flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center pb-4 border-b border-gray-200 mb-4">
              <h2 className="text-lg font-bold text-gray-800">Request Details</h2>
              <button 
                onClick={() => setIsDrawerOpen(false)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold"
              >
                &times;
              </button>
            </div>

            <div className="flex justify-between items-center mb-4">
              <span className="text-sm font-semibold text-gray-600">
                Request ID: REQ-{selectedItem._id.slice(-6).toUpperCase()}
              </span>
              {renderStatusBadge(selectedItem.status)}
            </div>

            {/* Employee Information */}
            <div className="bg-slate-50 p-4 rounded-lg border border-gray-200 mb-4 text-sm">
              <h3 className="font-semibold text-gray-700 mb-2 flex items-center gap-1">👤 Employee Information</h3>
              <div className="space-y-1.5 text-gray-600">
                <p><strong className="text-gray-700">Full Name:</strong> {selectedItem.employeeId?.userId?.name || "N/A"}</p>
                <p><strong className="text-gray-700">Employee ID:</strong> {selectedItem.employeeId?.employeeId || "BDU-EMP-1001"}</p>
                <p><strong className="text-gray-700">Department:</strong> {selectedItem.departmentId?.dep_name || "ICT Department"}</p>
                <p><strong className="text-gray-700">Position:</strong> {selectedItem.employeeId?.designation || "System Analyst"}</p>
                <p><strong className="text-gray-700">Contact:</strong> {selectedItem.employeeId?.userId?.email || "employee@bdu.edu.et"}</p>
              </div>
            </div>

            {/* Clearance Progress Steps */}
            <div className="mb-4">
              <h3 className="font-semibold text-gray-700 mb-3 text-sm">📋 Clearance Progress</h3>
              <div className="space-y-3 text-sm border-l-2 border-teal-500 pl-4 ml-2">
                {["Department Head", "Library", "Finance", "Property", "ICT", "HR", "Academic"].map((dept, idx) => (
                  <div key={idx} className="flex justify-between items-center">
                    <span className="text-gray-700 font-medium">{dept}</span>
                    <span className="px-2 py-0.5 text-xs rounded bg-emerald-100 text-emerald-700 font-semibold">Approved</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Drawer footer remains view-only. */}
          <div className="pt-4 border-t border-gray-200 flex justify-end">
            <button 
              onClick={() => setIsDrawerOpen(false)}
              className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded text-sm font-medium transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default ClearanceList;