import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Eye, PackageOpen, RefreshCw, Search, X, XCircle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import API from "../../utils/api.jsx";
import { displayClearanceStatus } from "../../utils/clearanceStatus.js";

const tabs = ["All Requests", "Pending", "Approved", "Returned"];
const checksList = [
	["equipment", "Equipment returned or accounted for"],
	["condition", "Equipment condition checked"],
	["facility", "Facility access and keys cleared"],
	["uniform", "Uniform or kit obligations cleared"],
	["outstanding", "No outstanding sport obligation"],
];

const getError = (error) => error.response?.data?.error || error.response?.data?.message || "Something went wrong. Please try again.";
const dateOf = (value) => value ? new Date(value).toLocaleDateString() : "-";
const statusOf = (request) => displayClearanceStatus(request.approvals?.sport?.status || request.status || "Pending");
const Info = ({ label, value }) => <p className="mb-2 text-xs"><span className="inline-block w-24 font-semibold text-slate-500">{label}</span>: {value || "-"}</p>;
const Status = ({ value }) => <span className={`rounded-full px-2 py-1 text-[11px] font-semibold ${value === "Approved" ? "bg-emerald-100 text-emerald-700" : ["Rejected", "Returned"].includes(value) ? "bg-rose-100 text-rose-700" : "bg-orange-100 text-orange-700"}`}>{value}</span>;

export default function ClearanceRequest() {
	const [requests, setRequests] = useState([]);
	const [tab, setTab] = useState("Pending");
	const [query, setQuery] = useState("");
	const [selected, setSelected] = useState(null);
	const [assignedEquipment, setAssignedEquipment] = useState([]);
	const [comment, setComment] = useState("");
	const [checks, setChecks] = useState({ equipment: true, condition: true, facility: true, uniform: true, outstanding: true });
	const [loading, setLoading] = useState(true);
	const [working, setWorking] = useState(false);
	const [error, setError] = useState("");
	const [success, setSuccess] = useState("");

	const loadRequests = async () => {
		try {
			setLoading(true);
			setError("");
			const response = await API.get("/sport/requests");
			setRequests(response.data?.data || []);
		} catch (requestError) {
			setError(getError(requestError));
		} finally {
			setLoading(false);
		}
	};

	useEffect(() => { loadRequests(); }, []);

	const filteredRequests = useMemo(() => requests.filter((request) => {
		const status = statusOf(request);
		const searchable = `${request.employee?.name || ""} ${request.employee?.employeeId || ""} ${request.reason || ""} ${request.department || ""}`.toLowerCase();
		return (tab === "All Requests" || status === tab) && searchable.includes(query.toLowerCase());
	}), [requests, tab, query]);

	const openDetails = async (request) => {
		try {
			setError("");
			const response = await API.get(`/sport/requests/${request._id}`);
			const detail = response.data?.data || request;
			try {
				const assignmentResponse = await API.get("/sport/equipment/assignments?status=Assigned");
				const assignments = assignmentResponse.data?.data || [];
				const employeeId = detail.employeeId?._id || detail.employeeId || request.employee?._id;
				setAssignedEquipment(assignments.filter((assignment) => String(assignment.employee?._id || assignment.employee) === String(employeeId)));
			} catch {
				setAssignedEquipment([]);
			}
			setSelected(detail);
			setComment(detail.approvals?.sport?.reason || "");
			setChecks({ equipment: true, condition: true, facility: !detail.facilityName, uniform: true, outstanding: true });
		} catch (requestError) {
			setError(getError(requestError));
		}
	};

	const decide = async (decision) => {
		const allClear = Object.values(checks).every(Boolean);
		if (!selected) return;
		if (decision === "Approved" && !allClear) {
			setError("Complete every Sport Verification checkbox before approving.");
			return;
		}
		if (decision === "Returned" && !comment.trim()) {
			setError("Add a return remark so the employee knows what must be corrected.");
			return;
		}
		try {
			setWorking(true);
			setError("");
			setSuccess("");
			const response = await API.put(`/sport/requests/${selected._id}/decision`, { decision, comments: comment });
			setSelected(null);
			setSuccess(response.data?.message || `Sport clearance ${decision.toLowerCase()} successfully.`);
			await loadRequests();
		} catch (requestError) {
			setError(getError(requestError));
		} finally {
			setWorking(false);
		}
	};

	return <div className="space-y-5">
		<header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3">
			<div><p className="text-xs text-blue-600">Sport Directorate / Clearance Review</p><h1 className="mt-1 text-xl font-bold">Sport Clearance Requests</h1><p className="mt-1 text-xs text-slate-500">Verify equipment, facilities, uniforms, and sport obligations.</p></div>
			<button type="button" onClick={loadRequests} className="inline-flex items-center gap-2 rounded border bg-white px-3 py-2 text-xs"><RefreshCw size={14} /> Refresh</button>
		</header>
		{error && <div className="rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
		{success && <div className="rounded border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
		<div className="flex flex-wrap gap-2">
			{tabs.map((item) => <button type="button" key={item} onClick={() => setTab(item)} className={`rounded px-3 py-2 text-xs font-semibold ${tab === item ? "bg-blue-600 text-white" : "bg-white text-slate-600"}`}>{item}</button>)}
			<label className="ml-auto flex items-center gap-2 rounded border bg-white px-3 py-2 text-xs"><Search size={14} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search employee or request..." className="w-48 outline-none" /></label>
		</div>
		<section className="overflow-hidden rounded-lg border bg-white shadow-sm"><div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left text-xs"><thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">Request ID</th><th className="p-3">Employee</th><th className="p-3">Sport Request</th><th className="p-3">Department</th><th className="p-3">Date</th><th className="p-3">Status</th><th className="p-3">Action</th></tr></thead><tbody className="divide-y">{loading ? <tr><td colSpan="7" className="p-10 text-center">Loading sport requests...</td></tr> : filteredRequests.map((request) => <tr key={request._id} className="hover:bg-slate-50"><td className="p-3 font-mono text-blue-700">{String(request._id).slice(-10).toUpperCase()}</td><td className="p-3 font-semibold">{request.employee?.name || "N/A"}<span className="block text-[10px] font-normal text-slate-500">{request.employee?.employeeId || "N/A"}</span></td><td className="p-3">{request.reason || request.clearanceType}</td><td className="p-3">{request.department || "N/A"}</td><td className="p-3">{dateOf(request.requestedDate)}</td><td className="p-3"><Status value={statusOf(request)} /></td><td className="p-3"><button type="button" onClick={() => openDetails(request)} className="inline-flex items-center gap-1 rounded bg-blue-600 px-3 py-1.5 font-semibold text-white"><Eye size={14} /> View</button></td></tr>)}{!loading && !filteredRequests.length && <tr><td colSpan="7" className="p-10 text-center text-slate-500">No sport requests found.</td></tr>}</tbody></table></div></section>
		{selected && <DetailPanel request={selected} assignedEquipment={assignedEquipment} comment={comment} setComment={setComment} checks={checks} setChecks={setChecks} working={working} error={error} close={() => setSelected(null)} decide={decide} />}
	</div>;
}

function DetailPanel({ request, assignedEquipment, comment, setComment, checks, setChecks, working, error, close, decide }) {
	const navigate = useNavigate();
	const approved = statusOf(request).toLowerCase() === "approved";
	const allClear = Object.values(checks).every(Boolean);
	return (
		<div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 p-4">
			<div className="mx-auto max-w-6xl rounded-xl bg-white shadow-2xl">
				<div className="flex items-center justify-between border-b p-4">
					<div>
						<p className="text-xs font-semibold text-blue-600">Sport Directorate Clearance</p>
						<h2 className="text-lg font-bold">{request.employee?.name || "Employee"}</h2>
						<p className="text-xs text-slate-500">Request ID: {request._id}</p>
					</div>
					<button type="button" onClick={close} aria-label="Close request details" className="rounded p-2 text-slate-500"><X size={18} /></button>
				</div>
				<div className="grid gap-4 p-4 lg:grid-cols-[220px_1fr_260px]">
					<section className="rounded border p-4">
						<h3 className="mb-3 text-sm font-bold">Employee Information</h3>
						<Info label="Employee ID" value={request.employee?.employeeId} />
						<Info label="Name" value={request.employee?.name} />
						<Info label="Department" value={request.department} />
						<Info label="Designation" value={request.employee?.designation} />
						<Info label="Request Date" value={dateOf(request.requestedDate)} />
						<Info label="Status" value={statusOf(request)} />
					</section>
					<section className="rounded border p-4">
						<h3 className="mb-3 text-sm font-bold">Sport Request Information</h3>
						<div className="overflow-x-auto rounded border border-slate-200">
							<table className="w-full min-w-[480px] text-left text-xs">
								<thead className="bg-slate-50 text-slate-600"><tr><th className="p-3">Item</th><th className="p-3">Type</th><th className="p-3">Serial</th><th className="p-3">Status</th></tr></thead>
								<tbody className="divide-y divide-slate-100">
									{assignedEquipment.length ? assignedEquipment.map((assignment) => (
										<tr key={assignment._id}>
											<td className="p-3 font-medium text-slate-900">{assignment.equipment?.name || "Sport equipment"}</td>
											<td className="p-3 text-slate-700">{assignment.equipment?.category || "Equipment"}</td>
											<td className="p-3 font-mono text-slate-700">{assignment.serialNumber || assignment.equipment?.serialNumber || "-"}</td>
											<td className="p-3 font-semibold text-amber-700">{assignment.status || "Assigned"}</td>
										</tr>
									)) : <tr><td colSpan="4" className="p-4 text-center text-slate-500">No sport equipment assigned.</td></tr>}
								</tbody>
							</table>
						</div>
					</section>
					<section className="rounded border p-4">
						<h3 className="mb-2 text-sm font-bold">Sport Verification</h3>
						{checksList.map(([key, label]) => <label key={key} className="flex gap-2 border-b border-slate-100 py-2.5 text-xs"><input type="checkbox" checked={checks[key]} onChange={(event) => setChecks((current) => ({ ...current, [key]: event.target.checked }))} />{label}</label>)}
						<label className="mt-3 block text-xs font-semibold">Remarks<textarea value={comment} onChange={(event) => setComment(event.target.value)} rows={4} className="mt-2 w-full rounded border p-2 text-xs font-normal" placeholder="Add sport clearance remarks..." /></label>
					</section>
				</div>
				{error && <div className="mx-4 rounded border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</div>}
				<div className="flex flex-wrap justify-end gap-2 border-t bg-slate-50 p-4">
					<button type="button" onClick={() => navigate("/sport-dashboard/equipment")} className="inline-flex items-center gap-2 rounded border border-blue-200 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"><PackageOpen size={15} /> Check Sport Equipment</button>
					<button type="button" onClick={close} disabled={working} className="rounded border bg-white px-4 py-2 text-xs font-semibold disabled:opacity-50">Close</button>
					{!approved && <>
						<button type="button" disabled={working} onClick={() => decide("Returned")} className="inline-flex items-center gap-2 rounded border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 disabled:opacity-50"><XCircle size={15} /> {working ? "Saving..." : "Return"}</button>
						<button type="button" disabled={working} onClick={() => decide("Approved")} title={!allClear ? "Complete all verification checks first" : "Approve this request"} className="inline-flex items-center gap-2 rounded bg-emerald-600 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"><CheckCircle2 size={15} /> {working ? "Saving..." : "Approve"}</button>
					</>}
				</div>
			</div>
		</div>
	);
}
