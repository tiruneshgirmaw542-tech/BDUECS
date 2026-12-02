import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Filter, Printer, RefreshCw, Search } from "lucide-react";
import API from "../../utils/api.jsx";
import { displayClearanceStatus } from "../../utils/clearanceStatus.js";

const getError = (error) => error.response?.data?.error || error.response?.data?.message || "Unable to load the sport report.";
const chartColors = ["#2563eb", "#10b981", "#f97316", "#e11d48", "#8b5cf6"];

const pieGradient = (items, total) => {
	if (!total) return "#e2e8f0 0deg 360deg";
	let start = 0;
	return items.map((item, index) => {
		const end = start + (item.count / total) * 360;
		const segment = `${chartColors[index % chartColors.length]} ${start}deg ${end}deg`;
		start = end;
		return segment;
	}).join(", ");
};

export default function SportReport() {
  const [requests, setRequests] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    reportType: "Sport Activity Report",
    department: "All Departments",
    campus: "All Campuses",
    status: "All Status",
    fromDate: "",
    toDate: "",
    search: "",
  });

  const loadReport = useCallback(async () => {
		try {
			setLoading(true);
			setError("");
      const response = await API.get("/sport/requests", { params: { status: "All" } });
	setRequests((Array.isArray(response.data?.data) ? response.data.data : []).map((request) => ({ ...request, status: displayClearanceStatus(request.status) })));
		} catch (requestError) {
			setError(getError(requestError));
		} finally {
			setLoading(false);
		}
  }, []);

	useEffect(() => { loadReport(); }, [loadReport]);

	const departmentOptions = useMemo(() => [
		"All Departments",
		...new Set(requests.map((request) => request.department).filter(Boolean)),
	], [requests]);
	const campusOptions = useMemo(() => [
		"All Campuses",
		...new Set(requests.map((request) => request.campus || request.employee?.campus).filter(Boolean)),
	], [requests]);
	const filteredRequests = useMemo(() => requests.filter((request) => {
		const department = request.department || "";
		const campus = request.campus || request.employee?.campus || "";
		const status = displayClearanceStatus(request.status || "Pending");
		const requestType = request.clearanceType || request.reason || "Unspecified";
		const employee = `${request.employee?.name || ""} ${request.employee?.employeeId || ""}`;
		const searchText = `${employee} ${requestType} ${department} ${campus} ${request._id || ""}`.toLowerCase();
		const requestDate = new Date(request.requestedDate || request.requestDate || request.createdAt || 0);
		const fromDate = filters.fromDate ? new Date(`${filters.fromDate}T00:00:00`) : null;
		const toDate = filters.toDate ? new Date(`${filters.toDate}T23:59:59.999`) : null;
		return (filters.department === "All Departments" || department === filters.department)
			&& (filters.campus === "All Campuses" || campus === filters.campus)
			&& (filters.status === "All Status" || status.toLowerCase() === filters.status.toLowerCase())
			&& (!filters.search || searchText.includes(filters.search.trim().toLowerCase()))
			&& (!fromDate || requestDate >= fromDate)
			&& (!toDate || requestDate <= toDate);
	}), [requests, filters]);
	const report = useMemo(() => {
		const countStatus = (status) => filteredRequests.filter((request) => displayClearanceStatus(request.status || "Pending").toLowerCase() === status.toLowerCase()).length;
		const byTypeMap = new Map();
		filteredRequests.forEach((request) => {
			const type = request.clearanceType || request.reason || "Unspecified";
			byTypeMap.set(type, (byTypeMap.get(type) || 0) + 1);
		});
		return {
			total: filteredRequests.length,
			approved: countStatus("Approved"),
			pending: countStatus("Pending"),
			returned: countStatus("Returned") + countStatus("Rejected"),
			byType: Array.from(byTypeMap, ([_id, count]) => ({ _id, count })).sort((left, right) => right.count - left.count),
		};
	}, [filteredRequests]);
	const typeRows = report.byType.map((item) => ({
		label: item._id || "Unspecified",
		category: "Request type",
		count: item.count,
		share: `${report.total ? Math.round((item.count / report.total) * 100) : 0}%`,
		status: "Recorded",
	}));
	const summaryRows = [
		{ label: "All clearance requests", category: "Overall", count: report.total, share: "100%", status: "Recorded" },
		{ label: "Approved requests", category: "Status", count: report.approved, share: `${report.total ? Math.round((report.approved / report.total) * 100) : 0}%`, status: "Approved" },
		{ label: "Requests requiring action", category: "Status", count: report.pending, share: `${report.total ? Math.round((report.pending / report.total) * 100) : 0}%`, status: "Pending" },
		{ label: "Returned requests", category: "Status", count: report.returned, share: `${report.total ? Math.round((report.returned / report.total) * 100) : 0}%`, status: "Returned" },
		...typeRows,
	];
	const tableRows = filters.reportType === "Request Type Report" ? typeRows : summaryRows;
	const exportRows = filters.reportType === "Clearance Request Report"
		? filteredRequests.map((request, index) => [index + 1, request.employee?.employeeId || "N/A", request.employee?.name || "Unknown employee", request.department || "Unassigned", request.campus || request.employee?.campus || "Unassigned", request.clearanceType || request.reason || "Unspecified", request.requestedDate || request.requestDate || "", request.status || "Pending"])
		: (filters.reportType === "Request Type Report" ? typeRows : summaryRows).map((row, index) => [index + 1, row.label, row.category, row.count, row.share, row.status]);

	const exportCsv = () => {
		const rows = [
			["Sport Directorate Report", ""],
			["Generated", new Date().toLocaleString()],
			[filters.reportType, ""],
			...(filters.reportType === "Clearance Request Report"
				? [["#", "Employee ID", "Employee", "Department", "Campus", "Request Type", "Request Date", "Status"], ...exportRows]
				: [["#", "Report Information", "Category", "Count", "Share", "Status"], ...exportRows]),
		];
		const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
		const link = document.createElement("a");
		link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
		link.download = `sport-directorate-report-${new Date().toISOString().slice(0, 10)}.csv`;
		link.click();
		URL.revokeObjectURL(link.href);
	};
	const resetFilters = () => setFilters({ reportType: "Sport Activity Report", department: "All Departments", campus: "All Campuses", status: "All Status", fromDate: "", toDate: "", search: "" });

	return <div className="space-y-5 print:p-4">
		<header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300 pb-3">
			<div><p className="text-xs text-blue-600">Sport Directorate / Reporting</p><h1 className="mt-1 text-xl font-bold text-slate-900">Sport Activity Report</h1><p className="mt-1 text-xs text-slate-500">Live clearance performance and request distribution.</p></div>
			<div className="flex flex-wrap gap-2 print:hidden"><button type="button" onClick={loadReport} disabled={loading} className="inline-flex items-center gap-2 rounded border bg-white px-3 py-2 text-xs disabled:opacity-50"><RefreshCw size={14} /> Refresh</button><button type="button" onClick={exportCsv} disabled={loading} className="inline-flex items-center gap-2 rounded bg-blue-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"><Download size={14} /> Export CSV</button><button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded border bg-white px-3 py-2 text-xs font-semibold"><Printer size={14} /> Print</button></div>
		</header>
		{error && <div className="rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}
		{loading ? <section className="rounded-lg border bg-white p-10 text-center text-sm text-slate-500">Loading sport report...</section> : <div className="flex flex-col gap-5">
			<section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm print:hidden">
				<h2 className="mb-4 flex items-center gap-2 text-lg font-bold text-slate-900"><Filter size={17} />Report Filters</h2>
				<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
					<label className="space-y-1 text-xs font-semibold uppercase text-slate-500">Report Type<select value={filters.reportType} onChange={(event) => setFilters((current) => ({ ...current, reportType: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium normal-case text-slate-700"><option>Sport Activity Report</option><option>Clearance Request Report</option><option>Request Type Report</option></select></label>
					<label className="space-y-1 text-xs font-semibold uppercase text-slate-500">Department<select value={filters.department} onChange={(event) => setFilters((current) => ({ ...current, department: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium normal-case text-slate-700">{departmentOptions.map((department) => <option key={department}>{department}</option>)}</select></label>
					<label className="space-y-1 text-xs font-semibold uppercase text-slate-500">Campus<select value={filters.campus} onChange={(event) => setFilters((current) => ({ ...current, campus: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium normal-case text-slate-700">{campusOptions.map((campus) => <option key={campus}>{campus}</option>)}</select></label>
					<label className="space-y-1 text-xs font-semibold uppercase text-slate-500">Status<select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium normal-case text-slate-700"><option>All Status</option><option>Pending</option><option>Approved</option><option>Returned</option></select></label>
					<label className="space-y-1 text-xs font-semibold uppercase text-slate-500">From Date<input type="date" value={filters.fromDate} onChange={(event) => setFilters((current) => ({ ...current, fromDate: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium normal-case text-slate-700" /></label>
					<label className="space-y-1 text-xs font-semibold uppercase text-slate-500">To Date<input type="date" value={filters.toDate} onChange={(event) => setFilters((current) => ({ ...current, toDate: event.target.value }))} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-medium normal-case text-slate-700" /></label>
					<label className="relative space-y-1 text-xs font-semibold uppercase text-slate-500 sm:col-span-2 xl:col-span-3">Search<div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={filters.search} onChange={(event) => setFilters((current) => ({ ...current, search: event.target.value }))} placeholder="Search employee, ID, department, campus, or request type" className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm font-normal normal-case text-slate-700" /></div></label>
					<div className="flex items-end justify-end"><button type="button" onClick={resetFilters} className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Reset filters</button></div>
				</div>
			</section>
			<section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
				<div className="border-b border-slate-200 p-5"><h2 className="font-bold text-slate-900">{filters.reportType}</h2><p className="mt-1 text-xs text-slate-500">{filteredRequests.length} matching sport clearance requests.</p></div>
				<div className="overflow-x-auto">
					{filters.reportType === "Clearance Request Report" ? <table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-100 text-xs uppercase text-slate-600"><tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Employee ID</th><th className="px-4 py-3">Employee</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Campus</th><th className="px-4 py-3">Request Type</th><th className="px-4 py-3">Request Date</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredRequests.length ? filteredRequests.map((request, index) => <tr key={request._id || index} className="hover:bg-slate-50"><td className="px-4 py-3 text-slate-500">{index + 1}</td><td className="px-4 py-3">{request.employee?.employeeId || "N/A"}</td><td className="px-4 py-3 font-medium">{request.employee?.name || "Unknown employee"}</td><td className="px-4 py-3">{request.department || "Unassigned"}</td><td className="px-4 py-3">{request.campus || request.employee?.campus || "Unassigned"}</td><td className="px-4 py-3">{request.clearanceType || request.reason || "Unspecified"}</td><td className="px-4 py-3">{request.requestedDate ? new Date(request.requestedDate).toLocaleDateString() : "N/A"}</td><td className="px-4 py-3">{request.status || "Pending"}</td></tr>) : <tr><td colSpan="8" className="px-4 py-10 text-center text-slate-500">No clearance requests match these filters.</td></tr>}</tbody></table> : <table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-100 text-xs uppercase text-slate-600"><tr><th className="px-4 py-3">#</th><th className="px-4 py-3">Report Information</th><th className="px-4 py-3">Category</th><th className="px-4 py-3">Count</th><th className="px-4 py-3">Share</th><th className="px-4 py-3">Status</th></tr></thead><tbody className="divide-y divide-slate-100">{tableRows.length ? tableRows.map((row, index) => <tr key={`${row.category}-${row.label}`} className="hover:bg-slate-50"><td className="px-4 py-3 text-slate-500">{index + 1}</td><td className="px-4 py-3 font-medium text-slate-900">{row.label}</td><td className="px-4 py-3 text-slate-600">{row.category}</td><td className="px-4 py-3 font-semibold">{row.count}</td><td className="px-4 py-3">{row.share}</td><td className="px-4 py-3"><span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{row.status}</span></td></tr>) : <tr><td colSpan="6" className="px-4 py-10 text-center text-slate-500">No sport report information is available.</td></tr>}</tbody></table>}
				</div>
			</section>
			<section className="order-last rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
				<h2 className="mb-5 font-bold text-slate-900">Report Charts</h2>
				<div className="grid gap-5 lg:grid-cols-2">
					<section aria-label="Requests by type"><h3 className="font-bold text-slate-900">Requests by Type</h3><p className="mt-1 text-xs text-slate-500">Live distribution of sport clearance requests.</p><div className="mt-5 flex flex-wrap items-center justify-center gap-8"><div className="flex h-44 w-44 items-center justify-center rounded-full" style={{ background: `conic-gradient(${pieGradient(report?.byType || [], report?.total || 0)})` }}><div className="flex h-24 w-24 items-center justify-center rounded-full bg-white text-center"><span><strong className="block text-2xl text-slate-900">{report?.total || 0}</strong><small className="text-[10px] text-slate-500">Requests</small></span></div></div><div className="space-y-3 text-xs">{(report?.byType || []).map((item, index) => <div key={item._id || index} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ backgroundColor: chartColors[index % chartColors.length] }} /><span>{item._id || "Unspecified"}</span><strong>{item.count}</strong></div>)}</div></div>{!report?.byType?.length && <p className="text-center text-xs text-slate-500">No request type data available.</p>}</section>
						<section aria-label="Status overview"><h3 className="font-bold text-slate-900">Status Overview</h3><p className="mt-1 text-xs text-slate-500">Current request totals by workflow status.</p><div className="mt-6 flex h-52 items-end gap-4 border-b border-l border-slate-200 px-4">{[["Approved", report?.approved || 0, "#10b981"], ["Pending", report?.pending || 0, "#f97316"], ["Returned", report?.returned || 0, "#8b5cf6"]].map(([label, value, color]) => { const max = Math.max(report?.total || 0, 1); return <div key={label} className="flex h-full flex-1 flex-col items-center justify-end gap-2 text-[10px] text-slate-500"><span className="font-semibold text-slate-700">{value}</span><div className="w-full max-w-12 rounded-t" style={{ height: `${Math.max((value / max) * 100, value ? 5 : 0)}%`, backgroundColor: color }} /><span>{label}</span></div>; })}</div></section>
				</div>
			</section>
		</div>}
	</div>;
}
