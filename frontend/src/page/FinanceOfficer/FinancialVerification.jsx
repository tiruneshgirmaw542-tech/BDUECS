import React, { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { ArrowLeft, CheckCircle2, CircleAlert, FileText, RefreshCw, RotateCcw, XCircle } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";

const API_URL = "/api/finance";
const money = (value) => Number(value || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const date = (value) => value ? new Date(value).toLocaleDateString("en-GB") : "-";

const getEmployeeName = (request) => request?.employeeName || request?.employeeId?.userId?.name || request?.name || "Unknown employee";

export default function FinancialVerification() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedId = searchParams.get("request");
  const [requests, setRequests] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loans, setLoans] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [decision, setDecision] = useState("Approved");
  const [remarks, setRemarks] = useState("");
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    try {
      setLoading(true); setError("");
      const token = localStorage.getItem("token");
      const config = { headers: { Authorization: token ? `Bearer ${token}` : undefined } };
      const [requestResponse, paymentResponse, loanResponse] = await Promise.all([
        axios.get(`${API_URL}/requests?status=ALL&page=1&limit=100`, config),
        axios.get(`${API_URL}/outstanding-payments`, config),
        axios.get(`${API_URL}/loans`, config),
      ]);
      const nextRequests = requestResponse.data?.requests || [];
      setRequests(nextRequests);
      setPayments(paymentResponse.data?.payments || []);
      setLoans(loanResponse.data?.loans || []);
      setSelectedId((current) => requestedId && nextRequests.some((item) => item._id === requestedId)
        ? requestedId
        : current && nextRequests.some((item) => item._id === current)
          ? current
          : nextRequests[0]?._id || "");
    } catch (requestError) {
      console.error("Financial verification load error:", requestError);
      setError(requestError.response?.data?.message || "Unable to load financial verification requests.");
    } finally { setLoading(false); }
  }, [requestedId]);

  useEffect(() => { loadData(); }, [loadData]);

  const selectedRequest = requests.find((request) => request._id === selectedId) || null;
  const employeeId = selectedRequest?.empId || selectedRequest?.employeeId?.employeeId || "N/A";
  const employeeRecords = useMemo(() => {
    const matches = (record) => String(record.employee?.employeeId || record.employee?._id || "") === String(employeeId) || String(record.employee?._id || "") === String(selectedRequest?.employeeId || "");
    return [...payments.filter(matches), ...loans.filter(matches)];
  }, [payments, loans, employeeId, selectedRequest]);
  const advanceAmount = employeeRecords.filter((record) => record.recordType !== "Loan" && /advance/i.test(`${record.type || ""} ${record.description || ""}`) && record.paymentStatus !== "Paid").reduce((sum, record) => sum + Number(record.amount || 0), 0);
  const loanAmount = employeeRecords.filter((record) => record.recordType === "Loan" && record.loanStatus !== "Cleared").reduce((sum, record) => sum + Number(record.balance ?? Number(record.loanAmount || 0) - Number(record.paidAmount || 0)), 0);
  const otherAmount = employeeRecords.filter((record) => record.recordType !== "Loan" && !/advance/i.test(`${record.type || ""} ${record.description || ""}`) && record.paymentStatus !== "Paid").reduce((sum, record) => sum + Number(record.amount || 0), 0);
  const totalOutstanding = advanceAmount + loanAmount + otherAmount;
  const checklist = [
    ["Salary Advance", advanceAmount, "No outstanding salary advance"],
    ["Salary Overpayment", 0, "No overpayment"],
    ["Loan / Deduction", loanAmount, loanAmount ? "Outstanding staff loan balance" : "No outstanding loan"],
    ["Cash Advance", 0, "No cash advance"],
    ["Other Financial Obligation", otherAmount, otherAmount ? "Outstanding financial obligation" : "No other obligation"],
  ];

  const submitDecision = async () => {
    if (!selectedRequest) return;
    if (decision === "Rejected" && !remarks.trim()) { setError("Please provide remarks when returning a request for correction."); return; }
    try {
      setActionLoading(true); setError(""); setMessage("");
      const token = localStorage.getItem("token");
      await axios.patch(`${API_URL}/requests/${selectedRequest._id}/decision`, { decision, comment: remarks }, { headers: { Authorization: token ? `Bearer ${token}` : undefined } });
      setMessage(`Clearance ${decision === "Approved" ? "approved" : "returned for correction"} successfully.`);
      setRemarks(""); await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to submit the finance decision.");
    } finally { setActionLoading(false); }
  };

  return <div className="min-h-full bg-[#f5f7fb] p-4 text-slate-800 sm:p-6"><div className="mx-auto max-w-[1500px] space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><div><h1 className="mt-1 text-xl font-bold">Financial Verification</h1></div><button onClick={() => navigate("/finance/requests")} className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-600"><ArrowLeft className="h-4 w-4" />Back to Requests</button></div>
    {error && <div className="rounded-md border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">{error}</div>}{message && <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">{message}</div>}
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_260px]">
      <main className="space-y-4">
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="text-sm font-bold">Employee Clearance Request Information</h2><div className="flex items-center gap-2"><label className="text-[10px] font-semibold text-slate-500">Pending requests<select value={selectedId} onChange={(event) => { setSelectedId(event.target.value); setMessage(""); setError(""); }} className="ml-2 rounded border border-slate-200 px-2 py-1.5 text-[11px] font-normal"><option value="">{loading ? "Loading..." : "Select request"}</option>{requests.map((request) => <option key={request._id} value={request._id}>{request.empId} - {getEmployeeName(request)}</option>)}</select></label><button onClick={loadData} className="rounded p-1.5 text-slate-400 hover:bg-slate-50" title="Refresh"><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /></button></div></div>{selectedRequest ? <div className="grid grid-cols-1 gap-x-12 gap-y-3 text-[11px] sm:grid-cols-2"><Info label="Clearance Request ID" value={`CLR-${String(selectedRequest._id).slice(-8).toUpperCase()}`} /><Info label="Last Working Date" value="Not recorded" /><Info label="Employee ID" value={employeeId} /><Info label="Clearance Reason" value={selectedRequest.reason || "-"} /><Info label="Employee Name" value={getEmployeeName(selectedRequest)} /><Info label="Request Date" value={date(selectedRequest.requestDate)} /><Info label="Department" value={selectedRequest.department || "-"} /><Info label="Requested By" value="Employee" /><Info label="Position" value="Not recorded" /><Info label="Current Step" value={<span className="rounded bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">Finance Verification</span>} /></div> : <Empty text={loading ? "Loading requests..." : "No pending finance verification requests."} />}</section>
        <section className="rounded-xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-200 px-4 py-3"><h2 className="text-sm font-bold">Finance Verification Checklist</h2></div><div className="overflow-x-auto"><table className="w-full min-w-[650px] text-left text-[11px]"><thead className="bg-slate-50 font-bold text-slate-500"><tr><th className="px-3 py-2">#</th><th className="px-3 py-2">Verification Item</th><th className="px-3 py-2">Status</th><th className="px-3 py-2">Amount (ETB)</th><th className="px-3 py-2">Remarks</th><th className="px-3 py-2">Action</th></tr></thead><tbody>{checklist.map(([name, amount, note], index) => <tr key={name} className="border-t border-slate-100"><td className="px-3 py-2">{index + 1}</td><td className="px-3 py-2 font-medium">{name}</td><td className="px-3 py-2"><span className={`rounded px-2 py-1 text-[10px] font-semibold ${amount ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>{amount ? "Outstanding" : "Clear"}</span></td><td className="px-3 py-2 font-semibold">{money(amount)}</td><td className="px-3 py-2 text-slate-500">{note}</td><td className="px-3 py-2">{amount ? <XCircle className="h-4 w-4 text-rose-600" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}</td></tr>)}<tr className="border-t-2 border-slate-200 font-bold"><td colSpan="2" className="px-3 py-2">Final Financial Balance</td><td className={`px-3 py-2 ${totalOutstanding ? "text-rose-600" : "text-emerald-600"}`}>{totalOutstanding ? "Outstanding" : "Clear"}</td><td className="px-3 py-2 text-rose-600">{money(totalOutstanding)}</td><td className="px-3 py-2 text-slate-500">{totalOutstanding ? "Employee has outstanding balance" : "Employee has no outstanding balance"}</td><td /></tr></tbody></table></div></section>
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-sm font-bold">Finance Officer Decision</h2><div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2"><div><p className="text-[10px] font-semibold text-slate-500">Decision <span className="text-rose-500">*</span></p><div className="mt-1 flex gap-2"><button onClick={() => setDecision("Approved")} className={`inline-flex items-center gap-1 rounded border px-3 py-2 text-[10px] font-semibold ${decision === "Approved" ? "border-emerald-300 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500"}`}><CheckCircle2 className="h-3.5 w-3.5" />Approve / Financially Cleared</button><button onClick={() => setDecision("Rejected")} className={`inline-flex items-center gap-1 rounded border px-3 py-2 text-[10px] font-semibold ${decision === "Rejected" ? "border-rose-300 bg-rose-50 text-rose-700" : "border-slate-200 text-slate-500"}`}><RotateCcw className="h-3.5 w-3.5" />Return for Correction</button></div></div><Info label="Amount Owed (ETB)" value={money(totalOutstanding)} /><label className="text-[10px] font-semibold text-slate-500 md:col-span-2">Remarks <span className="text-rose-500">*</span><textarea value={remarks} onChange={(event) => setRemarks(event.target.value)} rows="3" placeholder={totalOutstanding ? "Explain the outstanding balance or correction required..." : "Add verification remarks..."} className="mt-1 block w-full rounded border border-slate-200 p-2 text-xs font-normal outline-none focus:border-blue-500" /></label><Info label="Verification Date" value={date(new Date())} /><Info label="Verified By" value="Current Finance Officer" /></div><div className="mt-4 flex justify-end gap-2 border-t pt-4"><button onClick={() => { setDecision("Approved"); setRemarks(""); }} className="rounded-md bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600">Reset</button><button onClick={submitDecision} disabled={!selectedRequest || actionLoading} className="rounded-md bg-blue-600 px-5 py-2 text-xs font-semibold text-white disabled:opacity-50">{actionLoading ? "Submitting..." : "Submit Verification"}</button></div></section>
      </main>
      <aside className="space-y-4"><section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-sm font-bold">Financial Summary</h2><div className="mt-4 space-y-3 text-[11px]"><SummaryRow label="Total Advances" value={advanceAmount} /><SummaryRow label="Total Overpayment" value={0} /><SummaryRow label="Total Loans / Deductions" value={loanAmount} danger /><SummaryRow label="Total Cash Advances" value={0} /><SummaryRow label="Other Obligations" value={otherAmount} /><div className="flex justify-between border-t pt-3 font-bold"><span>Total Outstanding</span><span className={totalOutstanding ? "text-rose-600" : "text-emerald-600"}>{money(totalOutstanding)}</span></div></div>{totalOutstanding > 0 && <div className="mt-4 flex gap-2 rounded border border-rose-200 bg-rose-50 p-3 text-[10px] text-rose-700"><CircleAlert className="h-4 w-4 shrink-0" /><span><strong>Employee has outstanding balance</strong><br />Please clear the above obligations to approve financial clearance.</span></div>}</section><section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-sm font-bold">Clearance Progress</h2><div className="mt-4 space-y-2 text-[10px]">{["Employee Request", "Department Head", "Library", "Finance", "Property", "ICT", "Academic", "HR Final Approval", "Admin Completion"].map((step, index) => <div key={step} className="flex items-center gap-2"><span className={`flex h-4 w-4 items-center justify-center rounded-full border text-[9px] ${index < 3 ? "border-emerald-500 bg-emerald-500 text-white" : index === 3 ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 text-slate-400"}`}>{index < 3 ? "✓" : index + 1}</span><span className="flex-1">{step}</span><span className={index < 3 ? "text-emerald-600" : index === 3 ? "text-blue-600" : "text-slate-400"}>{index < 3 ? "Approved" : index === 3 ? "In Progress" : "Pending"}</span></div>)}</div></section><section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><h2 className="text-sm font-bold">Request History</h2><div className="mt-4 space-y-4 text-[10px]"><Timeline title="Request Submitted" detail={selectedRequest ? date(selectedRequest.requestDate) : "-"} /><Timeline title="Department Head Approved" detail="Recorded in clearance workflow" active /><Timeline title="Finance Verification" detail="In Progress" active /></div></section></aside>
    </div>
  </div></div>;
}

function Info({ label, value }) { return <div><p className="text-[10px] font-semibold text-slate-500">{label} :</p><p className="mt-1 font-medium text-slate-700">{value || "-"}</p></div>; }
function SummaryRow({ label, value, danger }) { return <div className="flex justify-between"><span>{label}</span><span className={danger && value ? "font-semibold text-rose-600" : "font-semibold text-slate-700"}>{money(value)}</span></div>; }
function Timeline({ title, detail, active }) { return <div className="flex gap-2"><span className={`mt-0.5 h-3 w-3 rounded-full border-2 ${active ? "border-blue-600 bg-blue-100" : "border-emerald-500 bg-emerald-500"}`} /><div><p className="font-semibold text-slate-700">{title}</p><p className="text-slate-500">{detail}</p></div></div>; }
function Empty({ text }) { return <div className="rounded border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400"><FileText className="mx-auto mb-2 h-5 w-5" />{text}</div>; }