import React, { useEffect, useState } from "react";
import { Eye, X, CheckCircle, XCircle, RefreshCw, ChevronLeft, ChevronRight } from "lucide-react";
import { useNavigate } from "react-router-dom";
import API from "../../utils/api.jsx";

const displayFinanceStatus = (status) => status === "Rejected" ? "Returned" : status;

export default function FinanceRequests() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("Pending");
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const limit = 10;

  useEffect(() => {
    setPage(1);
  }, [activeTab]);

  useEffect(() => {
    fetchRequests();
  }, [activeTab, page]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError("");
      const status = activeTab === "Returned" ? "Rejected" : activeTab;
      const response = await API.get("/finance/requests", { params: { status, page, limit } });
      const data = response.data.requests || response.data.data || response.data.items || response.data || [];
      setRequests(Array.isArray(data) ? data : []);
      setTotalPages(response.data.pages || 1);
    } catch (requestError) {
      console.error("Error fetching finance requests:", requestError);
      setError("Failed to load finance requests.");
      setRequests([]);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (requestId, decision) => {
    try {
      setActionLoading(true);
      setError("");
      setMessage("");
      await API.patch(`/finance/requests/${requestId}/decision`, { decision });
      setSelectedRequest(null);
      setMessage(decision === "Approved"
        ? "Clearance request approved successfully."
        : "Clearance request returned successfully.");
      await fetchRequests();
    } catch (requestError) {
      console.error("Error updating finance request:", requestError);
      setError(requestError.response?.data?.message || requestError.response?.data?.error || "Failed to update the finance request.");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-slate-800">Finance Requests - {activeTab}</h1>
        <button onClick={fetchRequests} className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      <div className="flex overflow-x-auto rounded-t-xl border-b border-slate-200 bg-white px-4 pt-2 shadow-sm">
        {["ALL", "Pending", "Approved", "Returned", "Completed"].map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`whitespace-nowrap border-b-2 px-5 py-2.5 text-sm font-semibold transition ${activeTab === tab ? "border-blue-600 text-blue-600" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
            {tab}
          </button>
        ))}
      </div>

      <div className="rounded-b-xl border border-slate-200 bg-white p-5 shadow-sm">
        {message && <div role="status" aria-live="polite" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-800">{message}</div>}
        {error && <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">{error}</div>}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-500"><tr><th className="p-3">No</th><th className="p-3">Employee Name</th><th className="p-3">Department</th><th className="p-3">Request Date</th><th className="p-3">Status</th><th className="p-3 text-center">Action</th></tr></thead>
            <tbody>
              {loading ? <tr><td colSpan="6" className="p-10 text-center font-medium text-slate-400">Loading requests...</td></tr> : requests.length ? requests.map((request, index) => {
                const employeeName = request.employeeName || request.employeeId?.name || request.name || "N/A";
                const department = request.department || request.employeeId?.department || "N/A";
                const requestDate = request.requestDate || request.createdAt;
                const currentStatus = displayFinanceStatus(request.status || activeTab);
                const rowNumber = (page - 1) * limit + index + 1;
                return (
                  <tr key={request._id || request.id || index} className="border-b transition-colors hover:bg-slate-50">
                    <td className="p-3 font-medium text-slate-400">{rowNumber}</td>
                    <td className="p-3 font-semibold text-slate-700">{employeeName}</td>
                    <td className="p-3 text-slate-500">{department}</td>
                    <td className="p-3 text-slate-600">{requestDate ? new Date(requestDate).toLocaleDateString() : "N/A"}</td>
                    <td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${currentStatus === "Approved" || currentStatus === "Completed" ? "bg-emerald-100 text-emerald-800" : currentStatus === "Returned" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"}`}>{currentStatus}</span></td>
                    <td className="p-3 text-center"><button onClick={() => navigate(`/finance/requests/${request._id || request.id}`)} className="inline-flex items-center gap-1 rounded bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-teal-800"><Eye className="h-3.5 w-3.5" /> View Detail</button></td>
                  </tr>
                );
              }) : <tr><td colSpan="6" className="p-12 text-center font-medium text-slate-400">No {activeTab.toLowerCase()} finance requests found.</td></tr>}
            </tbody>
          </table>
        </div>

        {!loading && totalPages > 1 && <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4">
          <p className="text-xs text-slate-500">Page <span className="font-semibold text-slate-700">{page}</span> of <span className="font-semibold text-slate-700">{totalPages}</span></p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage((current) => Math.max(current - 1, 1))} disabled={page === 1} className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"><ChevronLeft className="h-4 w-4" /> Previous</button>
            <button onClick={() => setPage((current) => Math.min(current + 1, totalPages))} disabled={page === totalPages} className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50">Next <ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>}
      </div>

      {selectedRequest && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
        <div className="w-full max-w-lg space-y-6 rounded-xl border border-slate-100 bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3"><h3 className="text-lg font-bold text-slate-800">Clearance Request Details</h3><button onClick={() => setSelectedRequest(null)} className="rounded-lg p-1 text-slate-400 hover:text-slate-600"><X className="h-5 w-5" /></button></div>
          <div className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200/60 bg-slate-50 p-4 text-xs">
            <Detail label="Employee ID" value={selectedRequest.employeeId?.employeeId || selectedRequest.empId || "EMP-N/A"} />
            <Detail label="Employee Name" value={selectedRequest.employeeName || selectedRequest.employeeId?.name || "N/A"} />
            <Detail label="Department" value={selectedRequest.department || selectedRequest.employeeId?.department || "N/A"} />
            <Detail label="Request Date" value={selectedRequest.requestDate ? new Date(selectedRequest.requestDate).toLocaleDateString() : "N/A"} />
            <div className="col-span-2"><p className="text-[10px] font-semibold uppercase text-slate-400">Finance Status</p><span className={`mt-0.5 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${selectedRequest.status === "Approved" || selectedRequest.status === "Completed" ? "bg-emerald-100 text-emerald-800" : displayFinanceStatus(selectedRequest.status) === "Returned" ? "bg-rose-100 text-rose-800" : "bg-amber-100 text-amber-800"}`}>{displayFinanceStatus(selectedRequest.status || activeTab)}</span></div>
          </div>
          <div className="flex items-center justify-between border-t border-slate-100 pt-3">
            <button onClick={() => setSelectedRequest(null)} className="rounded-lg bg-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-300">Close</button>
            {selectedRequest.status === "Pending" && <div className="flex items-center gap-2">
              <button onClick={() => handleDecision(selectedRequest._id || selectedRequest.id, "Rejected")} disabled={actionLoading} className="flex items-center gap-1.5 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-rose-700 disabled:opacity-50"><XCircle className="h-4 w-4" /> Return</button>
              <button onClick={() => handleDecision(selectedRequest._id || selectedRequest.id, "Approved")} disabled={actionLoading} className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-emerald-700 disabled:opacity-50"><CheckCircle className="h-4 w-4" /> Approve</button>
            </div>}
          </div>
        </div>
      </div>}
    </div>
  );
}

function Detail({ label, value }) {
  return <div><p className="text-[10px] font-semibold uppercase text-slate-400">{label}</p><p className="mt-0.5 font-semibold text-slate-800">{value || "N/A"}</p></div>;
}