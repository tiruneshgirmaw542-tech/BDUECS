import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { displayClearanceStatus } from "../../utils/clearanceStatus.js";

const API_URL = "";

const getStatusBadge = (status) => {
  const displayStatus = displayClearanceStatus(status);
  switch (displayStatus) {
    case "Approved":
      return <span className="px-3 py-1 text-xs font-semibold rounded bg-emerald-100 text-emerald-700">Approved</span>;
    case "Returned":
      return <span className="px-3 py-1 text-xs font-semibold rounded bg-red-100 text-red-700">Returned</span>;
    default:
      return <span className="px-3 py-1 text-xs font-semibold rounded bg-amber-100 text-amber-700">Pending</span>;
  }
};

const ViewApproval = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [approvalData, setApprovalData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchApprovalDetail();
  }, [id]);

  const fetchApprovalDetail = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API_URL}/api/department-approval/detail/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.success) {
        setApprovalData(res.data.clearance);
      }
    } catch (error) {
      console.error("Error fetching approval details:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-gray-500">Loading details...</div>;
  }

  if (!approvalData) {
    return (
      <div className="p-6 text-center text-red-500">
        Approval details not found.
        <button
          onClick={() => navigate(-1)}
          className="ml-4 text-teal-600 underline"
        >
          Go Back
        </button>
      </div>
    );
  }

  // Employee name እና Department ስም በተለያዩ መንገዶች ሊመጡ ስለሚችሉ ማረጋገጫ (Fallback) መስጠት
  const employeeName = 
    approvalData.employeeId?.userId?.name || 
    approvalData.employeeId?.name || 
    "N/A";

  const departmentName = 
    approvalData.departmentId?.dep_name || 
    approvalData.employeeId?.department?.dep_name || 
    "N/A";

  return (
    <div className="max-w-4xl mx-auto m-6 bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
      {/* Header Bar */}
      <div className="bg-teal-700 text-white px-6 py-4 flex justify-between items-center">
        <h2 className="text-xl font-bold">Clearance Approval Details</h2>
        <button
          onClick={() => navigate(-1)}
          className="bg-white text-teal-800 text-xs px-3 py-1.5 rounded font-semibold hover:bg-gray-100 transition"
        >
          Back
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* Employee Info Section */}
        <div className="bg-gray-50 p-4 rounded-lg border border-gray-100">
          <h3 className="text-md font-semibold text-gray-700 mb-3 border-b pb-2">
            Employee Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <span className="text-gray-500 block">Employee Name:</span>
              <span className="font-medium text-gray-800">
                {employeeName}
              </span>
            </div>
            <div>
              <span className="text-gray-500 block">Department:</span>
              <span className="font-medium text-gray-800">
                {departmentName}
              </span>
            </div>
            <div>
              <span className="text-gray-500 block">Request Date:</span>
              <span className="font-medium text-gray-800">
                {new Date(approvalData.requestDate).toLocaleDateString()}
              </span>
            </div>
          </div>
          <div className="mt-4">
            <span className="text-gray-500 block">Clearance Reason:</span>
            <span className="font-medium text-gray-800">
              {approvalData.reason || "N/A"}
            </span>
          </div>
        </div>

        {/* Department Approvals Status */}
        <div className="border border-teal-100 rounded-lg p-4 bg-teal-50/30">
          <h3 className="text-md font-semibold text-teal-800 mb-3">
            Department Approvals Status
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500 block mb-1">Status:</span>
              {getStatusBadge(approvalData.departmentApprovals?.it?.status || approvalData.approvals?.ict?.status || "Pending")}
            </div>
            <div>
              <span className="text-gray-500 block mb-1">Comment:</span>
              <p className="bg-white p-2.5 rounded border border-gray-200 text-gray-700">
                {approvalData.departmentApprovals?.it?.comment || approvalData.approvals?.ict?.reason || "-"}
              </p>
            </div>
          </div>
        </div>

        {/* Summary Status of Other Departments */}
        <div>
          <h3 className="text-md font-semibold text-gray-700 mb-3">
            All Department Approvals Breakdown
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-3 border rounded text-center bg-gray-50">
              <span className="block font-medium text-gray-600 mb-1">IT</span>
              {getStatusBadge(approvalData.departmentApprovals?.it?.status || "Pending")}
            </div>
            <div className="p-3 border rounded text-center bg-gray-50">
              <span className="block font-medium text-gray-600 mb-1">Finance</span>
              {getStatusBadge(approvalData.departmentApprovals?.finance?.status || "Pending")}
            </div>
            <div className="p-3 border rounded text-center bg-gray-50">
              <span className="block font-medium text-gray-600 mb-1">Library</span>
              {getStatusBadge(approvalData.departmentApprovals?.library?.status || "Pending")}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ViewApproval;