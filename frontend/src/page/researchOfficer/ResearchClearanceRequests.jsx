import React, { useCallback, useEffect, useState } from "react";
import { Eye, RefreshCw, Search, X } from "lucide-react";
import API from "../../utils/api.jsx";

const requestTabs = ["All", "Pending", "Approved", "Returned", "Completed"];

const formatDate = (value) => value ? new Date(value).toLocaleDateString() : "N/A";

const statusClass = (status) => {
  if (status === "Approved" || status === "Completed") return "bg-emerald-100 text-emerald-800";
  if (status === "Returned") return "bg-amber-100 text-amber-800";
  if (status === "Rejected") return "bg-rose-100 text-rose-800";
  return "bg-amber-100 text-amber-800";
};

export default function ResearchClearanceRequests() {
  const [requests, setRequests] = useState([]);
  const [tab, setTab] = useState("Pending");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [comments, setComments] = useState("");
  const [loading, setLoading] = useState(true);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ status: tab, search });
      const response = await API.get(`/research/clearances?${params}`);
      setRequests(response.data?.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load clearance requests.");
    } finally {
      setLoading(false);
    }
  }, [search, tab]);

  useEffect(() => {
    load();
  }, [load]);

  const decide = async (decision) => {
    if (!selected) return;
    if (selected.status !== "Pending") {
      setError("This clearance request has already been processed.");
      return;
    }
    if (decision === "Returned" && !comments.trim()) {
      setError("Enter a remark before returning this clearance request.");
      return;
    }
    try {
      setWorking(true);
      setError("");
      const response = await API.put(`/research/clearances/${selected._id}/decision`, { decision, comments });
      setMessage(response.data?.message || `Clearance ${decision.toLowerCase()} successfully.`);
      setSelected(null);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to process decision.");
    } finally {
      setWorking(false);
    }
  };

  const employeeDetails = selected ? [
    ["Full Name", selected.employee?.name],
    ["Employee ID", selected.employee?.employeeId],
    ["Email", selected.employee?.email],
    ["Department", selected.department],
    ["Phone", selected.employee?.phone],
    ["Position", selected.employee?.position],
    ["Campus", selected.employee?.campus],
    ["Request Date", formatDate(selected.requestedDate)],
  ] : [];

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold text-slate-900">Clearance Requests - {tab}</h1>
        <button type="button" onClick={load} disabled={loading} className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50">
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />Refresh
        </button>
      </header>

      {error && <div role="alert" className="rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
      {message && <div role="status" className="rounded border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">{message}</div>}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <nav aria-label="Clearance request status" className="overflow-x-auto border-b border-slate-200 px-4">
          <div className="flex min-w-max gap-2">
            {requestTabs.map((item) => (
              <button
                type="button"
                key={item}
                onClick={() => setTab(item)}
                className={`border-b-2 px-4 py-4 text-sm font-medium transition-colors ${tab === item ? "border-blue-600 text-blue-700" : "border-transparent text-slate-600 hover:text-blue-700"}`}
              >
                {item}
              </button>
            ))}
          </div>
        </nav>

        <div className="border-b border-slate-200 p-4">
          <label className="relative block">
            <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search employee, ID, or reason..."
              className="w-full rounded border border-slate-300 py-2 pl-9 pr-3 text-xs outline-none focus:border-blue-600"
            />
          </label>
        </div>

        {loading ? (
          <p className="p-10 text-center text-sm text-slate-500">Loading requests...</p>
        ) : requests.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-500">No clearance requests found.</p>
        ) : (
          <div className="overflow-x-auto px-4 pb-4">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-300 bg-slate-50 text-slate-500">
                <tr>
                  {["No.", "Employee Name", "Department", "Request Date", "Status", "Action"].map((heading) => (
                    <th key={heading} className="px-3 py-4 font-semibold">{heading}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {requests.map((request, index) => (
                  <tr key={request._id} className="hover:bg-slate-50">
                    <td className="px-3 py-4 text-slate-500">{index + 1}</td>
                    <td className="px-3 py-4 font-medium text-slate-800">{request.employee?.name || "Unknown employee"}</td>
                    <td className="px-3 py-4 text-slate-600">{request.department || "N/A"}</td>
                    <td className="px-3 py-4 text-slate-600">{formatDate(request.requestedDate)}</td>
                    <td className="px-3 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusClass(request.status)}`}>{request.status}</span>
                    </td>
                    <td className="px-3 py-4">
                      <button
                        type="button"
                        onClick={() => { setSelected(request); setComments(""); }}
                        className="inline-flex items-center gap-1.5 rounded bg-teal-700 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                      >
                        <Eye size={14} />View Detail
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-5">
          <section role="dialog" aria-modal="true" aria-labelledby="clearance-review-title" className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-2xl">
            <header className="flex items-center justify-between border-b border-slate-200 p-5">
              <div>
                <p className="text-xs font-semibold text-teal-700">Clearance Request Review</p>
                <h2 id="clearance-review-title" className="mt-1 text-lg font-bold text-slate-900">{selected.employee?.name || "Employee"}</h2>
                <p className="mt-1 text-xs text-slate-500">{selected.employee?.employeeId || "N/A"}</p>
              </div>
              <button type="button" onClick={() => setSelected(null)} aria-label="Close review" className="rounded p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button>
            </header>

            <div className="space-y-5 p-5">
              <section>
                <h3 className="mb-3 text-sm font-bold text-slate-800">Employee Information</h3>
                <dl className="grid gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                  {employeeDetails.map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs font-medium text-slate-500">{label}</dt>
                      <dd className="mt-1 break-words text-sm font-semibold text-slate-800">{value || "N/A"}</dd>
                    </div>
                  ))}
                </dl>
              </section>

              <section className="grid gap-3 sm:grid-cols-2">
                <div><p className="text-xs font-medium text-slate-500">Clearance Type</p><p className="mt-1 text-sm font-semibold">{selected.clearanceType || "N/A"}</p></div>
                <div><p className="text-xs font-medium text-slate-500">Reason</p><p className="mt-1 text-sm font-semibold">{selected.reason || "N/A"}</p></div>
              </section>

              {selected.status === "Pending" ? (
                <label className="block text-xs font-semibold text-slate-600">
                  Review remark
                  <textarea rows="3" value={comments} onChange={(event) => setComments(event.target.value)} className="mt-1 w-full rounded border border-slate-300 p-3 text-sm font-normal" />
                  <span className="mt-1 block font-normal text-slate-500">A remark is required to return this request.</span>
                </label>
              ) : (
                <div>
                  <p className="text-xs font-semibold text-slate-600">Review remark</p>
                  <p className="mt-1 rounded border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">{selected.approvals?.researchCommunityEngagement?.reason || "No review remark recorded."}</p>
                </div>
              )}
              {error && <div role="alert" className="rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
            </div>

            {selected.status === "Pending" && (
              <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 p-5">
                <button type="button" disabled={working} onClick={() => decide("Returned")} className="rounded border border-amber-300 px-3 py-2 text-xs font-bold text-amber-700 disabled:opacity-50">Return</button>
                <button type="button" disabled={working} onClick={() => decide("Approved")} className="rounded bg-emerald-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{working ? "Processing..." : "Approve"}</button>
              </footer>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
