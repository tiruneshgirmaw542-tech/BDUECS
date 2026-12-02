import React, { useEffect, useState } from "react";
import { ArrowLeft, Check, CheckCircle2, CircleAlert, FileText, RefreshCw, RotateCcw, Save, XCircle } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import API from "../../utils/api.jsx";

const money = (value) => Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const date = (value) => value ? new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "-";
const displayFinanceStatus = (status) => status === "Rejected" ? "Returned" : status;
const statusStyle = (status) => status === "Approved" || status === "Completed" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : status === "Rejected" || status === "Returned" ? "bg-rose-50 text-rose-700 border-rose-200" : "bg-amber-50 text-amber-700 border-amber-200";

export default function FinanceRequestDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [recordChecked, setRecordChecked] = useState(false);
  const [noOutstandingObligation, setNoOutstandingObligation] = useState(false);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadRequest = async () => {
    try {
      setLoading(true); setError("");
      const response = await API.get(`/finance/requests/${id}`);
      const nextRequest = response.data?.request;
      setRequest(nextRequest || null); setRemarks(nextRequest?.financeReason || "");
      setRecordChecked(Boolean(nextRequest?.recordChecked)); setNoOutstandingObligation(Boolean(nextRequest?.noOutstandingObligation));
    } catch (requestError) { setError(requestError.response?.data?.message || "Unable to load this finance request."); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadRequest(); }, [id]);

  const canApprove = recordChecked && noOutstandingObligation;

  const submitDecision = async (decision) => {
    if (decision === "Rejected" && !remarks.trim()) { setError("Add a remark explaining why the request is being returned."); return; }
    if (decision === "Approved" && (!recordChecked || !noOutstandingObligation)) { setError("Confirm both the record check and no outstanding obligation before approval."); return; }
    try {
      setActionLoading(true); setError("");
      await API.patch(`/finance/requests/${id}/decision`, { decision, comment: remarks, recordChecked, noOutstandingObligation });
      setMessage(decision === "Approved" ? "Clearance request approved successfully." : "Clearance request returned successfully."); await loadRequest();
    } catch (requestError) { setError(requestError.response?.data?.message || "Unable to update this finance request."); }
    finally { setActionLoading(false); }
  };

  const saveDraft = async () => {
    try {
      setActionLoading(true); setError("");
      await API.patch(`/finance/requests/${id}/draft`, { comment: remarks, recordChecked, noOutstandingObligation });
      setMessage("Finance verification draft saved.");
    } catch (requestError) { setError(requestError.response?.data?.message || "Unable to save the finance draft."); }
    finally { setActionLoading(false); }
  };

  if (loading) return <div className="p-8 text-sm text-slate-500">Loading clearance request...</div>;
  if (!request) return <div className="p-8"><p className="text-sm text-rose-600">{error || "Finance request not found."}</p><button onClick={() => navigate("/finance/requests")} className="mt-4 text-xs font-semibold text-blue-600">Back to Requests</button></div>;
  const isPending = request.status === "Pending";

  return <div className="min-h-full bg-[#eef3f8] p-4 text-slate-800 sm:p-6"><div className="mx-auto max-w-[1240px] space-y-4">
    <header className="flex flex-wrap items-end justify-between gap-3"><div><button onClick={() => navigate("/finance/requests")} className="mb-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-600"><ArrowLeft className="h-3.5 w-3.5" />Back to Requests</button><p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-blue-600">Finance Clearance Request</p><h1 className="mt-1 text-xl font-bold">{request.requestId}</h1></div><div className="flex items-center gap-2"><span className={`rounded border px-3 py-1.5 text-[10px] font-bold ${statusStyle(displayFinanceStatus(request.status))}`}>{displayFinanceStatus(request.status)}</span><button onClick={() => navigate(`/finance/records?employeeId=${encodeURIComponent(request.employeeId || '')}`)} className="inline-flex items-center gap-1.5 rounded border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700"><FileText className="h-3.5 w-3.5" />Check Financial Record</button><button onClick={loadRequest} className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600"><RefreshCw className="h-3.5 w-3.5" />Refresh</button></div></header>
    {error && <div className="rounded border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}{message && <div className="rounded border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{message}</div>}
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center gap-2 border-b border-slate-100 pb-3"><FileText className="h-4 w-4 text-blue-600" /><h2 className="text-sm font-bold">Clearance Request</h2></div><div className="grid grid-cols-1 gap-x-12 gap-y-4 text-xs sm:grid-cols-2 lg:grid-cols-4"><Info label="Request ID" value={request.requestId} /><Info label="Employee ID" value={request.employeeId} /><Info label="Employee Name" value={request.employeeName} /><Info label="Department" value={request.department} /><Info label="Campus" value={request.campus} /><Info label="Request Date" value={date(request.requestDate)} /><Info label="Clearance Type" value="Finance Clearance" /><Info label="Reason" value={request.reason} /></div></section>
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 px-5 py-3"><h2 className="text-sm font-bold">Department Record</h2><p className="mt-1 text-[10px] text-slate-500">Records are automatically loaded from the department module.</p></div><div className="overflow-x-auto"><table className="w-full min-w-[680px] text-left text-xs"><thead className="bg-slate-50 text-[10px] font-bold uppercase text-slate-500"><tr><th className="px-5 py-3">Record Item</th><th className="px-5 py-3">Description</th><th className="px-5 py-3">Amount (ETB)</th><th className="px-5 py-3">Status</th></tr></thead><tbody>{request.obligations.length ? request.obligations.map((item, index) => <tr key={`${item.item}-${index}`} className="border-t border-slate-100"><td className="px-5 py-3 font-semibold">{item.item || `Item ${index + 1}`}</td><td className="px-5 py-3 text-slate-500">{item.remarks || "No additional details"}</td><td className="px-5 py-3 font-semibold">{money(item.amount)}</td><td className="px-5 py-3"><span className={`inline-flex items-center gap-1 rounded border px-2 py-1 text-[10px] font-semibold ${item.amount ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}>{item.amount ? <XCircle className="h-3 w-3" /> : <Check className="h-3 w-3" />}{item.amount ? "Outstanding" : "Cleared"}</span></td></tr>) : <tr><td colSpan="4" className="px-5 py-8 text-center text-slate-400">No department records found.</td></tr>}<tr className="border-t-2 border-slate-200 bg-slate-50 font-bold"><td colSpan="2" className="px-5 py-3">Total Outstanding Amount</td><td className={`px-5 py-3 ${request.totalOutstanding ? "text-rose-600" : "text-emerald-600"}`}>{money(request.totalOutstanding)} ETB</td><td className="px-5 py-3">{request.totalOutstanding ? "Action required" : "All records cleared"}</td></tr></tbody></table></div>{request.totalOutstanding > 0 && <div className="m-4 flex gap-2 rounded border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800"><CircleAlert className="h-4 w-4 shrink-0" />Outstanding records must be resolved before finance clearance can be approved.</div>}</section>
    <section className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.2fr]"><div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-bold">Verification</h2><div className="mt-4 space-y-4 text-xs"><label className="flex cursor-pointer items-center gap-3"><input type="checkbox" checked={recordChecked} onChange={(event) => { setRecordChecked(event.target.checked); setError(""); }} className="h-4 w-4 accent-blue-600" />Record checked</label><label className="flex cursor-pointer items-center gap-3"><input type="checkbox" checked={noOutstandingObligation} onChange={(event) => { setNoOutstandingObligation(event.target.checked); setError(""); }} className="h-4 w-4 accent-emerald-600" />No outstanding obligation</label></div></div><div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-bold">Remarks</h2><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows="5" placeholder="Add remarks or additional information..." className="mt-4 w-full resize-y rounded border border-slate-200 p-3 text-xs outline-none focus:border-blue-500" /></div></section>
    <footer className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><button onClick={saveDraft} disabled={actionLoading || !isPending} className="inline-flex items-center gap-2 rounded border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-blue-700 disabled:opacity-50"><Save className="h-4 w-4" />Save Draft</button>{isPending && <div className="flex flex-wrap gap-2"><button onClick={() => submitDecision("Rejected")} disabled={actionLoading} className="inline-flex items-center gap-2 rounded border border-rose-300 bg-white px-5 py-2 text-xs font-semibold text-rose-600 disabled:cursor-not-allowed disabled:opacity-50"><RotateCcw className="h-4 w-4" />Return</button><button onClick={() => submitDecision("Approved")} disabled={actionLoading || !canApprove} className="inline-flex items-center gap-2 rounded bg-emerald-600 px-5 py-2 text-xs font-semibold text-white shadow-sm disabled:cursor-not-allowed disabled:opacity-50"><CheckCircle2 className="h-4 w-4" />Approve</button></div>}</footer>
  </div></div>;
}

function Info({ label, value }) { return <div><p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p><p className="mt-1 font-semibold text-slate-700">{value || "-"}</p></div>; }
