import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { CheckCircle2, Search, XCircle } from "lucide-react";
import api from "../../utils/api";

const ClearanceDecision = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [details, setDetails] = useState(null);
  const [assets, setAssets] = useState([]);
  const [checks, setChecks] = useState(() => ({ record: sessionStorage.getItem(`property-asset-checked-${id}`) === 'true', clear: false }));
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const isPending = ['Pending', 'PENDING', 'Pending Property Approval', 'IN_PROGRESS'].includes(details?.status);

  useEffect(() => {
    fetchDetails();
  }, [id]);

  const fetchDetails = async () => {
    try {
      const response = await api.get(`/property/requests/${id}`);
      if (response.data.success) {
        const clearance = response.data.clearance || response.data.data;
        setDetails(clearance);
        setChecks({ record: false, clear: Number(clearance?.outstandingItems || 0) === 0 && Number(clearance?.unreturnedAssets || 0) === 0 && Number(clearance?.damagedItems || 0) === 0 });
        if (clearance?.employee?.employeeId) {
          const assetResponse = await api.get(`/property/employee-assets/${clearance.employee.employeeId}`);
          setAssets(assetResponse.data?.data || []);
        }
      }
    } catch (error) {
      console.error("Fetch details error:", error);
      setError(error.response?.data?.message || "Failed to load clearance details.");
    } finally {
      setLoading(false);
    }
  };

  const handleDecision = async (decisionStatus) => {
    if (decisionStatus === "Returned" && !comment.trim()) {
      setError("Enter a remark explaining why this request is being returned.");
      return;
    }
    if (decisionStatus === "Approved" && (!checks.record || !checks.clear)) {
      setError("Check the property record and confirm there are no outstanding obligations before approving.");
      return;
    }
    try {
      setActionLoading(true);
      setError("");
      setNotice("");
      const response = await api.post(`/property/requests/${id}/decision`, {
        decision: decisionStatus,
        comment,
        recordChecked: checks.record,
      });
      if (response.data.success) {
        if (decisionStatus === "Draft") {
          setDetails((current) => ({
            ...current,
            comment: response.data.clearance?.approvals?.property?.reason || comment,
            approvals: {
              ...current.approvals,
              property: { ...current.approvals?.property, reason: comment },
            },
          }));
          setNotice("Property clearance draft saved.");
        } else {
          setDetails((current) => ({
            ...current,
            status: decisionStatus === "Returned" ? "RETURNED" : decisionStatus,
            overallStatus: decisionStatus === "Approved" ? "In Progress" : decisionStatus,
            approvals: {
              ...current.approvals,
              property: {
                ...current.approvals?.property,
                status: decisionStatus,
                reason: comment,
                approvedAt: new Date().toISOString(),
              },
            },
          }));
          setNotice(decisionStatus === "Approved"
            ? "Clearance request approved successfully."
            : "Clearance request returned successfully.");
        }
      } else {
        setError(response.data.message || "Failed to submit decision.");
      }
    } catch (error) {
      const message = error.response?.data?.message || error.response?.data?.error || "Failed to submit decision";
      setError(message);
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckAssetRecords = () => {
    sessionStorage.setItem(`property-asset-checked-${id}`, 'true');
    setChecks((current) => ({ ...current, record: true }));
    navigate(`/property/assets?employeeId=${encodeURIComponent(details?.employee?.employeeId || details?.employeeCustomId || '')}&requestId=${encodeURIComponent(id)}`);
  };

  const saveDraft = () => handleDecision("Draft");

  if (loading) return <div className="p-6 text-white text-center">Loading clearance info...</div>;
  if (!details) return <div className="p-6 text-rose-700 text-center">{error || "Request record not found."}</div>;

  return (
    <div className="p-6 bg-white text-slate-900 min-h-screen">
      <h1 className="text-2xl font-bold mb-6">Property Clearance Request</h1>

      {error && <div role="alert" className="mb-4 rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>}
      {notice && <div role="status" aria-live="polite" className="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800">{notice}</div>}

      <div className="mb-6 grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm sm:grid-cols-2 lg:grid-cols-5">
        <div><span className="block text-xs text-slate-500">Request ID</span><strong>{details._id}</strong></div>
        <div><span className="block text-xs text-slate-500">Employee ID</span><strong>{details.employeeCustomId || details.employee?.employeeId || 'N/A'}</strong></div>
        <div><span className="block text-xs text-slate-500">Employee Name</span><strong>{details.employee?.name || 'N/A'}</strong></div>
        <div><span className="block text-xs text-slate-500">Department</span><strong>{details.department || 'N/A'}</strong></div>
        <div><span className="block text-xs text-slate-500">Request Date</span><strong>{details.requestDate ? new Date(details.requestDate).toLocaleDateString() : 'N/A'}</strong></div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-lg border border-slate-200 text-center shadow-sm">
          <div className="w-20 h-20 bg-cyan-50 rounded-full mx-auto flex items-center justify-center text-3xl font-bold text-cyan-600">
            {details.employee?.name?.charAt(0) || "U"}
          </div>
          <h2 className="text-lg font-semibold mt-4">{details.employee?.name || "Employee"}</h2>
          <p className="text-xs text-gray-400">{details.employeeCustomId}</p>
          <p className="text-sm text-gray-300 mt-2">{details.department}</p>
          <p className="text-xs text-gray-400">{details.employee?.position || "Staff"}</p>
        </div>

        <div className="md:col-span-2 bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
          <h2 className="text-md font-semibold mb-4 text-cyan-700 border-b border-slate-200 pb-2">
            Department Record
          </h2>

          <button
            type="button"
            onClick={handleCheckAssetRecords}
            className={`mb-4 inline-flex items-center gap-2 rounded-md px-3 py-2 text-xs font-semibold text-white transition ${checks.record ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-cyan-600 hover:bg-cyan-700'}`}
          >
            <Search size={14} /> {checks.record ? 'Asset Records Checked' : 'Check Asset Records'}
          </button>

          <p className="mb-3 text-sm text-slate-500">System automatically loads records from the property asset module.</p>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-2">Record Item</th><th className="p-2">Asset</th><th className="p-2">Status</th></tr></thead><tbody className="divide-y">{assets.length ? assets.map((asset) => <tr key={`${asset.serialNumber}-${asset.assetName}`}><td className="p-2">{asset.assetType || 'Asset'}</td><td className="p-2">{asset.assetName} ({asset.serialNumber})</td><td className="p-2"><span className={`inline-flex items-center gap-1 font-semibold ${asset.status === 'Returned' ? 'text-emerald-700' : 'text-rose-700'}`}>{asset.status === 'Returned' ? <CheckCircle2 size={13} /> : <XCircle size={13} />}{asset.status === 'Returned' ? 'Cleared' : 'Outstanding'}</span></td></tr>) : <tr><td colSpan="3" className="p-4 text-center text-slate-500">No assigned property assets found.</td></tr>}</tbody></table>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3"><div className="rounded bg-slate-50 p-3 text-center"><span className="block text-xs text-slate-500">Outstanding Items</span><strong className="text-lg text-rose-600">{details.outstandingItems || 0}</strong></div><div className="rounded bg-slate-50 p-3 text-center"><span className="block text-xs text-slate-500">Unreturned Assets</span><strong className="text-lg text-amber-600">{details.unreturnedAssets || 0}</strong></div><div className="rounded bg-slate-50 p-3 text-center"><span className="block text-xs text-slate-500">Damaged Items</span><strong className="text-lg text-rose-600">{details.damagedItems || 0}</strong></div></div>

          <h2 className="mt-6 mb-3 text-md font-semibold text-cyan-700">Verification</h2>
          <label className="flex items-center gap-2 border-b border-slate-100 py-3 text-sm"><input type="checkbox" checked={checks.record} onChange={(event) => setChecks((current) => ({ ...current, record: event.target.checked }))} />Record checked</label>
          <label className="flex items-center gap-2 py-3 text-sm"><input type="checkbox" checked={checks.clear} onChange={(event) => setChecks((current) => ({ ...current, clear: event.target.checked }))} />No outstanding obligation</label>

          <div className="mb-4">
            <label className="block text-xs text-gray-400 mb-2">Officer Decision Note / Remarks</label>
            <textarea
              rows="3"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Enter remarks or return notes..."
              className="w-full bg-white border border-slate-300 rounded p-3 text-sm text-slate-900 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              onClick={() => handleDecision("Returned")}
              type="button"
              disabled={actionLoading || !isPending}
              className="px-5 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded font-medium text-sm transition"
            >
              <XCircle size={15} /> Returned
            </button>
            <button
              type="button"
              onClick={() => handleDecision("Approved")}
              disabled={actionLoading || !isPending || !checks.record || !checks.clear}
              className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-medium text-sm transition"
            >
              {actionLoading ? "Approving..." : "Approve"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClearanceDecision;