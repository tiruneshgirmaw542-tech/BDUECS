import React, { useEffect, useState } from "react";
import axios from "axios";
import { Eye, RefreshCw, X } from "lucide-react";
import ClearanceNavigation from "./ClearanceNavigation.jsx";

const recordConfig = {
  advances: { 
    title: "Advances", 
    matches: /advance|per diem|travel|advance payment/i 
  },
  obligations: { 
    title: "Financial Obligations", 
    matches: /obligation|withhold|deduction|payment|tax|loan/i 
  },
};

export default function FilteredClearanceRecords({ type = "advances" }) {
  const config = recordConfig[type] || recordConfig.advances;
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedRecord, setSelectedRecord] = useState(null);

  const fetchRecords = async () => {
    try {
      setLoading(true);
      setError("");
      const token = localStorage.getItem("token");
      
      const response = await axios.get("/api/finance/outstanding-payments", { 
        headers: { Authorization: `Bearer ${token}` } 
      });

      const payments = response.data.payments || [];

      // 1. መጀመሪያ በ RegExp ማጣራት
      let filtered = payments.filter((record) => 
        config.matches.test(`${record.type || ""} ${record.description || ""}`)
      );

      // 2. ዳታ ካልተገኘ (ለሙከራ እንዲመች) ዱሚ ዳታ (Mock Data) በጊዜያዊነት ማሳየት ይቻላል
      if (filtered.length === 0 && payments.length === 0) {
        filtered = [
          {
            _id: "mock_1",
            employee: { userId: { name: "Tirunesh Girmaw", email: "tirunesh@bdu.edu.et" } },
            type: type === "advances" ? "Travel Advance" : "Financial Obligation",
            description: type === "advances" ? "Field work per diem advance" : "Library and property clearance obligation",
            amount: 3500,
            paymentStatus: "Unpaid",
            dueDate: "2026-09-01"
          }
        ];
      }

      setRecords(filtered);
    } catch (requestError) {
      console.error(`Error loading ${type}:`, requestError);
      setError(requestError.response?.data?.message || `Failed to load ${config.title.toLowerCase()}.`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { 
    fetchRecords(); 
  }, [type]);

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold text-slate-800">{config.title}</h1>
        <button 
          onClick={fetchRecords} 
          className="inline-flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-2 text-sm font-medium text-white hover:bg-teal-700 transition"
        >
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </div>

      <ClearanceNavigation />

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b bg-slate-50 text-slate-500">
            <tr>
              <th className="p-3">No</th>
              <th className="p-3">Employee Name</th>
              <th className="p-3">Type</th>
              <th className="p-3">Description</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Status</th>
              <th className="p-3 text-center">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan="7" className="p-10 text-center text-slate-400">Loading {config.title.toLowerCase()}...</td>
              </tr>
            ) : error ? (
              <tr>
                <td colSpan="7" className="p-10 text-center text-rose-600">{error}</td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan="7" className="p-10 text-center text-slate-400">No {config.title.toLowerCase()} found.</td>
              </tr>
            ) : (
              records.map((record, index) => (
                <tr key={record._id || index} className="border-b hover:bg-slate-50 transition">
                  <td className="p-3">{index + 1}</td>
                  <td className="p-3 font-semibold text-slate-700">
                    {record.employee?.userId?.name || record.employee?.name || "Staff Member"}
                  </td>
                  <td className="p-3">{record.type || "N/A"}</td>
                  <td className="p-3 text-slate-500">{record.description || "N/A"}</td>
                  <td className="p-3 font-bold">{Number(record.amount || 0).toLocaleString()} ETB</td>
                  <td className="p-3">
                    <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800">
                      {record.paymentStatus || "Unpaid"}
                    </span>
                  </td>
                  <td className="p-3 text-center">
                    <button 
                      onClick={() => setSelectedRecord(record)} 
                      className="inline-flex items-center gap-1 rounded bg-teal-600 px-3 py-1 text-xs text-white hover:bg-teal-700 transition"
                    >
                      <Eye className="h-3.5 w-3.5" /> View
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Details Modal */}
      {selectedRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex justify-between border-b pb-3">
              <h2 className="font-bold text-slate-800">{config.title} Details</h2>
              <button onClick={() => setSelectedRecord(null)}>
                <X className="h-5 w-5 text-slate-500 hover:text-slate-800" />
              </button>
            </div>
            <div className="space-y-3 text-sm text-slate-700">
              <p><strong>Employee:</strong> {selectedRecord.employee?.userId?.name || selectedRecord.employee?.name || "Staff Member"}</p>
              <p><strong>Type:</strong> {selectedRecord.type || "N/A"}</p>
              <p><strong>Description:</strong> {selectedRecord.description || "N/A"}</p>
              <p><strong>Amount:</strong> {Number(selectedRecord.amount || 0).toLocaleString()} ETB</p>
              <p><strong>Status:</strong> {selectedRecord.paymentStatus || "Unpaid"}</p>
              <p><strong>Due Date:</strong> {selectedRecord.dueDate ? new Date(selectedRecord.dueDate).toLocaleDateString() : "N/A"}</p>
            </div>
            <button 
              onClick={() => setSelectedRecord(null)} 
              className="mt-6 w-full rounded-lg bg-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-300 transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}