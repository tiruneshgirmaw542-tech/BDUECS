import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";

const API_URL = "";

const ViewClearance = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [clearance, setClearance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  const fetchClearanceDetails = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API_URL}/api/clearance/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.success) {
        setClearance(res.data.clearance);
      }
    } catch (error) {
      console.error("Error fetching clearance detail:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClearanceDetails();
  }, [id]);

  const handleStatusUpdate = async (newStatus) => {
    try {
      setUpdating(true);
      const token = localStorage.getItem("token");
      const res = await axios.put(
        `${API_URL}/api/clearance/${id}`,
        { status: newStatus },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        alert(`Status updated to ${newStatus}`);
        fetchClearanceDetails();
      }
    } catch (error) {
      alert(error.response?.data?.message || "Failed to update status");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-gray-500">Loading details...</div>;
  }

  if (!clearance) {
    return (
      <div className="text-center py-12 text-red-500">
        Clearance request record not found.
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto my-8 p-6 bg-white rounded-lg shadow border border-gray-200">
      
      {/* Top Title Bar */}
      <div className="flex justify-between items-center border-b pb-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Clearance Request Details</h2>
          <p className="text-sm text-gray-500">ID: {clearance._id}</p>
        </div>
        <button
          onClick={() => navigate("/admin-dashboard/clearance")}
          className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded text-sm transition"
        >
          Back to List
        </button>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <div className="bg-slate-50 p-4 rounded-md border border-gray-100">
          <h3 className="text-xs uppercase font-bold text-gray-400 mb-2">
            Employee Information
          </h3>
          <p className="text-sm font-semibold text-gray-800">
            Name: <span className="font-normal">{clearance.employeeId?.userId?.name || "N/A"}</span>
          </p>
          <p className="text-sm font-semibold text-gray-800 mt-1">
            Department: <span className="font-normal">{clearance.departmentId?.dep_name || "N/A"}</span>
          </p>
        </div>

        <div className="bg-slate-50 p-4 rounded-md border border-gray-100">
          <h3 className="text-xs uppercase font-bold text-gray-400 mb-2">
            Request Status
          </h3>
          <p className="text-sm font-semibold text-gray-800">
            Current Status:{" "}
            <span className="font-bold text-teal-700">{clearance.status}</span>
          </p>
          <p className="text-sm font-semibold text-gray-800 mt-1">
            Requested On:{" "}
            <span className="font-normal">
              {new Date(clearance.requestDate).toLocaleDateString()}
            </span>
          </p>
        </div>
      </div>

      {/* Reason Section */}
      <div className="bg-slate-50 p-4 rounded-md border border-gray-100 mb-6">
        <h3 className="text-xs uppercase font-bold text-gray-400 mb-1">
          Reason for Clearance
        </h3>
        <p className="text-sm text-gray-700 leading-relaxed">{clearance.reason}</p>
      </div>

    
     
      </div>
   
  );
};

export default ViewClearance;