import React, { useEffect, useMemo, useState } from "react";
import { Download, Filter, Printer, Search, Send } from "lucide-react";
import api from "../../utils/api";
import { exportReportToCSV } from "../../utils/PropertyHelper";

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
};

const toTitleCase = (value) =>
  String(value || "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());

const statusClass = (status) => {
  switch (String(status || "").toLowerCase()) {
    case "assigned":
      return "bg-emerald-100 text-emerald-700 border border-emerald-200";
    case "returned":
      return "bg-blue-100 text-blue-700 border border-blue-200";
    case "maintenance":
      return "bg-amber-100 text-amber-700 border border-amber-200";
    case "retired":
      return "bg-slate-100 text-slate-700 border border-slate-200";
    case "available":
      return "bg-cyan-100 text-cyan-700 border border-cyan-200";
    default:
      return "bg-slate-100 text-slate-700 border border-slate-200";
  }
};

const getConditionClass = (condition) => {
  const value = String(condition || "").toLowerCase();

  if (["excellent", "good"].includes(value)) return "bg-emerald-100 text-emerald-700 border border-emerald-200";
  if (["fair"].includes(value)) return "bg-amber-100 text-amber-700 border border-amber-200";
  if (["poor", "damaged"].includes(value)) return "bg-rose-100 text-rose-700 border border-rose-200";

  return "bg-slate-100 text-slate-700 border border-slate-200";
};

const getDepartmentName = (asset) => {
  const value = asset?.departmentName || asset?.department?.dep_name || asset?.department;
  return typeof value === "object" ? value?.name || value?.dep_name || "" : String(value || "");
};

const getCampusName = (asset) => String(asset?.campus || asset?.location || "");

const DEFAULT_DEPARTMENTS = [
  "Library",
  "Finance",
  "Human Resource",
  "Property and Asset Management Directorate",
  "Computer Science",
  "Software Engineering",
  "Information Technology",
  "Information Systems",
  "Electrical and Computer Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Chemical Engineering",
  "Accounting and Finance",
  "Management",
  "Economics",
  "Marketing Management",
  "Law (School of Law)",
  "Medicine (School of Medicine)",
  "Public Health",
  "Nursing",
  "Pharmacy",
  "Biology",
  "Chemistry",
  "Physics",
  "Mathematics",
  "Statistics",
  "ICT Directorate",
];

const DEFAULT_CAMPUSES = [
  "Main Campus",
  "BiT Campus (Bahr Dar Institute of Technology)",
  "Selam Campus",
  "College of Medicine and Health Sciences",
  "Poly Campus",
  "Agriculture and Environmental Sciences Campus",
  "Yelle Campus",
  "Zenzelma Campus",
  "Piazza Campus",
];

const toSafeArray = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.assets)) return value.assets;
  if (Array.isArray(value?.activities)) return value.activities;
  return [];
};

const PropertyReportsDashboard = () => {
  const [assets, setAssets] = useState([]);
  const [activities, setActivities] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({
    reportType: "Asset Report",
    department: "All Departments",
    campus: "All Campuses",
    status: "All Status",
    fromDate: "",
    toDate: "",
    search: "",
  });
  const [sendingToHr, setSendingToHr] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [sendMessage, setSendMessage] = useState("");

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const assetsRes = await api.get("/property/assets");
      const assetList = toSafeArray(assetsRes.data);

      setAssets(assetList);
      try {
        const requestsResponse = await api.get("/property/requests", { params: { status: "All", limit: 500 } });
        setRequests(toSafeArray(requestsResponse.data));
      } catch (requestError) {
        console.error("Clearance request report fetch error:", requestError);
        setRequests([]);
      }
      try {
        const activityResponse = await api.get("/report/system-activity");
        setActivities(toSafeArray(activityResponse.data));
      } catch (activityError) {
        console.error("System activity report fetch error:", activityError);
        setActivities([]);
      }
    } catch (requestError) {
      console.error("Property report fetch error:", requestError);
      setError(requestError?.response?.data?.message || "Unable to load property reports.");
      setAssets([]);
      setRequests([]);
      setActivities([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const departmentOptions = useMemo(() => {
    const names = assets
      .map(getDepartmentName)
      .filter(Boolean);

    return ["All Departments", ...Array.from(new Set([...DEFAULT_DEPARTMENTS, ...names.map((item) => String(item))]))];
  }, [assets]);

  const campusOptions = useMemo(() => {
    const campuses = assets
      .map(getCampusName)
      .filter(Boolean)
      .map((item) => String(item));

    return ["All Campuses", ...Array.from(new Set([...DEFAULT_CAMPUSES, ...campuses]))];
  }, [assets]);

  const summary = useMemo(() => {
    const assetCount = assets.length;
    const returnedCount = assets.filter((asset) => String(asset.status).toLowerCase() === "returned").length;
    const outstandingCount = assets.filter((asset) => String(asset.status).toLowerCase() === "assigned").length;
    const clearanceCount = requests.length;
    const pendingCount = requests.filter((entry) => String(entry.status).toLowerCase() === "pending").length;

    return {
      totalAssets: assetCount,
      returnedAssets: returnedCount,
      outstandingAssets: outstandingCount,
      totalRequests: clearanceCount,
      pendingRequests: pendingCount,
    };
  }, [assets, requests]);

  const filteredRows = useMemo(() => {
    return assets.filter((asset) => {
      const department = getDepartmentName(asset);
      const status = String(asset?.status || "");
      const campus = getCampusName(asset);
      const name = String(asset?.assetName || "");
      const type = String(asset?.assetType || "");
      const serial = String(asset?.serialNumber || "");
      const assignedTo = asset?.assignedTo?.name || asset?.assignedTo?.employeeId || asset?.assignedTo || "";
      const searchText = `${name} ${type} ${serial} ${assignedTo} ${department}`.toLowerCase();

      const matchesSearch = !filters.search || searchText.includes(filters.search.toLowerCase());
      const matchesDepartment = filters.department === "All Departments" || department === filters.department;
      const matchesStatus = filters.status === "All Status" || status === filters.status;
      const matchesCampus = filters.campus === "All Campuses" || campus === filters.campus;

      const dateValue = new Date(asset?.createdAt || asset?.updatedAt || asset?.purchaseDate || Date.now());
      const fromDate = filters.fromDate ? new Date(filters.fromDate) : null;
      const toDate = filters.toDate ? new Date(filters.toDate) : null;

      let matchesDate = true;
      if (fromDate && dateValue < fromDate) matchesDate = false;
      if (toDate && dateValue > new Date(toDate.getTime() + 86400000)) matchesDate = false;

      return matchesSearch && matchesDepartment && matchesCampus && matchesStatus && matchesDate;
    });
  }, [assets, filters]);

  const filteredActivities = useMemo(() => activities.filter((activity) => {
    const search = filters.search.toLowerCase();
    const matchesSearch = !search || `${activity.type} ${activity.module} ${activity.actor} ${activity.status} ${activity.details}`.toLowerCase().includes(search);
    const matchesStatus = filters.status === "All Status" || activity.status === filters.status;
    const dateValue = new Date(activity.date || 0);
    const fromDate = filters.fromDate ? new Date(filters.fromDate) : null;
    const toDate = filters.toDate ? new Date(`${filters.toDate}T23:59:59`) : null;
    return matchesSearch && matchesStatus && (!fromDate || dateValue >= fromDate) && (!toDate || dateValue <= toDate);
  }), [activities, filters]);

  const filteredClearanceRows = useMemo(() => requests.filter((request) => {
    const department = String(request?.department || "");
    const campus = String(request?.campus || request?.employee?.campus || "");
    const employee = `${request?.employee?.name || ""} ${request?.employeeCustomId || ""}`;
    const status = String(request?.status || "");
    const search = filters.search.toLowerCase();
    const dateValue = new Date(request?.requestDate || 0);
    const fromDate = filters.fromDate ? new Date(filters.fromDate) : null;
    const toDate = filters.toDate ? new Date(`${filters.toDate}T23:59:59`) : null;
    return (!search || `${employee} ${department} ${request?._id || ""}`.toLowerCase().includes(search))
      && (filters.department === "All Departments" || department === filters.department)
      && (filters.campus === "All Campuses" || campus === filters.campus)
      && (filters.status === "All Status" || status === filters.status)
      && (!fromDate || dateValue >= fromDate)
      && (!toDate || dateValue <= toDate);
  }), [requests, filters]);

  const reportRows = filters.reportType === "System Activity Report"
    ? filteredActivities
    : filters.reportType === "Clearance Request Report"
      ? filteredClearanceRows
      : filteredRows;

  const resetFilters = () => {
    setFilters({
      reportType: "Asset Report",
      department: "All Departments",
      campus: "All Campuses",
      status: "All Status",
      fromDate: "",
      toDate: "",
      search: "",
    });
    setSendMessage("");
  };

  const sendToHr = async () => {
    if (!reportRows.length) {
      setError("There are no records to send to HR.");
      return;
    }

    try {
      setSendingToHr(true);
      setError("");
      setSendMessage("");
      const response = await api.post("/report/send-to-hr", {
        reportType: filters.reportType,
        fromDate: filters.fromDate,
        toDate: filters.toDate,
        reportData: { filters, records: reportRows },
      });
      setSendMessage(response.data?.message || "Asset report sent to HR successfully.");
    } catch (requestError) {
      setError(requestError?.response?.data?.message || "Unable to send asset report to HR.");
    } finally {
      setSendingToHr(false);
    }
  };

  const generateReport = async () => {
    if (!reportRows.length) {
      setError("There are no records to generate a report.");
      return;
    }

    try {
      setGenerating(true);
      setError("");
      setSendMessage("");
      const response = await api.post("/report/generate", {
        reportType: filters.reportType,
        reportData: { filters, records: reportRows },
        fromDate: filters.fromDate,
        toDate: filters.toDate,
      });
      setSendMessage(response.data?.message || "Asset report generated successfully.");
    } catch (requestError) {
      setError(requestError?.response?.data?.message || "Unable to generate asset report.");
    } finally {
      setGenerating(false);
    }
  };

  const exportCurrentData = () => {
    const data = filteredRows.map((asset, index) => ({
      "#": index + 1,
      "Asset ID": asset.serialNumber || asset._id || "N/A",
      "Asset Name": asset.assetName || "N/A",
      "Asset Type": asset.assetType || "N/A",
      "Assigned To": asset.assignedTo?.name || asset.assignedTo || "Unassigned",
      "Department": getDepartmentName(asset) || "N/A",
      "Assigned Date": formatDate(asset.createdAt || asset.assignedDate),
      "Condition": asset.condition || "Good",
      "Status": asset.status || "Assigned",
    }));

    exportReportToCSV(data, `${filters.reportType.replace(/\s+/g, "_")}.csv`);
  };

  const cards = [
  
   
  
 
  
  ];

  return (
    <div className="min-h-screen bg-slate-100 p-5 text-slate-900">
      <div className="mx-auto max-w-[1500px] space-y-5">
        

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
          {cards.map((card) => (
            <div key={card.label} className={`rounded-xl border bg-white p-4 shadow-sm ${card.tone}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="rounded-xl bg-white/80 p-2 shadow-sm">{card.icon}</div>
                <button type="button" className="text-xs font-medium text-slate-600 hover:text-slate-800">
                  {card.action}
                </button>
              </div>
              <div className="mt-5">
                <p className="text-sm font-medium text-slate-600">{card.label}</p>
                <p className="mt-2 text-4xl font-bold tracking-tight">{card.value}</p>
              </div>
            </div>
          ))}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="mb-4 text-2xl font-bold text-slate-900">Report Filters</h2>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Report Type
              <select
                value={filters.reportType}
                onChange={(e) => setFilters((prev) => ({ ...prev, reportType: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:bg-white"
              >
                <option>Asset Report</option>
                <option>Clearance Request Report</option>
                <option>System Activity Report</option>
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Department
              <select
                value={filters.department}
                onChange={(e) => setFilters((prev) => ({ ...prev, department: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:bg-white"
              >
                {departmentOptions.map((department) => (
                  <option key={department} value={department}>{department}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Campus
              <select
                value={filters.campus}
                onChange={(e) => setFilters((prev) => ({ ...prev, campus: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:bg-white"
              >
                {campusOptions.map((campus) => (
                  <option key={campus} value={campus}>{campus}</option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Status
              <select
                value={filters.status}
                onChange={(e) => setFilters((prev) => ({ ...prev, status: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 outline-none focus:border-blue-500 focus:bg-white"
              >
                <option>All Status</option>
                <option>Assigned</option>
                <option>Returned</option>
                <option>Available</option>
                <option>Maintenance</option>
                <option>Retired</option>
                <option>Pending</option>
                <option>Approved</option>
                <option>Rejected</option>
                <option>Completed</option>
              </select>
            </label>

            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              From Date
              <input
                type="date"
                value={filters.fromDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, fromDate: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white"
              />
            </label>

            <label className="space-y-1 text-xs font-semibold uppercase tracking-wide text-slate-500">
              To Date
              <input
                type="date"
                value={filters.toDate}
                onChange={(e) => setFilters((prev) => ({ ...prev, toDate: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white"
              />
            </label>
          </div>

          <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full max-w-[680px]">
              <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
                placeholder="Search by Employee ID, Name, Asset ID, Asset Name..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={generateReport}
                disabled={generating}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Filter size={16} />
                {generating ? "Generating..." : "Generate"}
              </button>
              <button
                type="button"
                onClick={sendToHr}
                disabled={sendingToHr}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={16} />
                {sendingToHr ? "Sending..." : "Send to HR"}
              </button>
              <button
                type="button"
                onClick={() => fetchData()}
                className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-sky-700"
              >
                <Filter size={16} />
                Filter
              </button>
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-lg border border-slate-200 bg-slate-50 px-5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                Reset
              </button>
            </div>
          </div>
          {sendMessage && <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{sendMessage}</p>}
        </section>

        {filters.reportType === "Clearance Request Report" && (
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-1 text-2xl font-bold text-slate-900">Clearance Request Report</h2>
            <p className="mb-4 text-sm text-slate-500">Property clearance requests and their current status</p>
            <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-100 text-slate-700"><tr><th className="px-3 py-3">Clearance ID</th><th className="px-3 py-3">Employee ID</th><th className="px-3 py-3">Employee</th><th className="px-3 py-3">Department</th><th className="px-3 py-3">Request Date</th><th className="px-3 py-3">Status</th></tr></thead><tbody>{filteredClearanceRows.length ? filteredClearanceRows.map((request) => <tr key={request._id} className="border-t border-slate-200"><td className="px-3 py-3 font-mono text-xs">{String(request._id).slice(-12)}</td><td className="px-3 py-3">{request.employeeCustomId || "N/A"}</td><td className="px-3 py-3 font-medium">{request.employee?.name || "Unknown employee"}</td><td className="px-3 py-3">{request.department || "N/A"}</td><td className="px-3 py-3">{formatDate(request.requestDate)}</td><td className="px-3 py-3">{toTitleCase(request.status || "Pending")}</td></tr>) : <tr><td colSpan="6" className="px-3 py-10 text-center text-slate-500">No clearance requests found for the selected filters.</td></tr>}</tbody></table></div>
          </section>
        )}

        {filters.reportType === "System Activity Report" && (
          <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="mb-1 text-2xl font-bold text-slate-900">System Activity Report</h2>
            <p className="mb-4 text-sm text-slate-500">Clearance requests, approvals, assets, and system actions</p>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-100 text-slate-700"><tr><th className="px-3 py-3">Date</th><th className="px-3 py-3">Type</th><th className="px-3 py-3">Module</th><th className="px-3 py-3">Actor</th><th className="px-3 py-3">Status/Action</th><th className="px-3 py-3">Details</th></tr></thead>
                <tbody>{filteredActivities.length ? filteredActivities.map((activity) => <tr key={activity._id} className="border-t border-slate-200"><td className="px-3 py-3">{formatDate(activity.date)}</td><td className="px-3 py-3">{activity.type}</td><td className="px-3 py-3">{activity.module}</td><td className="px-3 py-3">{activity.actor}</td><td className="px-3 py-3">{toTitleCase(activity.status)}</td><td className="px-3 py-3">{activity.details || "—"}</td></tr>) : <tr><td colSpan="6" className="px-3 py-10 text-center text-slate-500">No system activity found for the selected filters.</td></tr>}</tbody>
              </table>
            </div>
          </section>
        )}

        <section className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm ${filters.reportType !== "Asset Report" ? "hidden" : ""}`}>
          <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">Asset Report</h2>
              <p className="text-sm text-slate-500">View all assets and their assignment details</p>
            </div>

            <div className="flex gap-3 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Printer size={15} />
                Print
              </button>
              <button
                type="button"
                onClick={exportCurrentData}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
              >
                <Download size={15} />
                Export PDF
              </button>
              <button
                type="button"
                onClick={exportCurrentData}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700"
              >
                <Download size={15} />
                Export Excel
              </button>
            </div>
          </div>

          {error && (
            <div className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full min-w-[1200px] text-left text-sm">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="px-3 py-3 font-semibold">#</th>
                  <th className="px-3 py-3 font-semibold">Asset ID</th>
                  <th className="px-3 py-3 font-semibold">Asset Name</th>
                  <th className="px-3 py-3 font-semibold">Asset Type</th>
                  <th className="px-3 py-3 font-semibold">Assigned To (Employee)</th>
                  <th className="px-3 py-3 font-semibold">Department</th>
                  <th className="px-3 py-3 font-semibold">Assigned Date</th>
                  <th className="px-3 py-3 font-semibold">Condition</th>
                  <th className="px-3 py-3 font-semibold">Status</th>
                  <th className="px-3 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="10" className="px-3 py-10 text-center text-slate-500">
                      Loading asset report...
                    </td>
                  </tr>
                ) : filteredRows.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="px-3 py-10 text-center text-slate-500">
                      No asset records found for the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredRows.map((asset, index) => (
                    <tr key={asset._id || `${asset.serialNumber}-${index}`} className="border-t border-slate-200 hover:bg-slate-50">
                      <td className="px-3 py-3 text-slate-700">{index + 1}</td>
                      <td className="px-3 py-3 font-mono text-xs text-slate-700">{asset.serialNumber || asset._id || "N/A"}</td>
                      <td className="px-3 py-3 font-medium text-slate-800">{asset.assetName || "N/A"}</td>
                      <td className="px-3 py-3 text-slate-700">{asset.assetType || "N/A"}</td>
                      <td className="px-3 py-3 text-slate-700">{asset.assignedTo?.name || asset.assignedTo || "Unassigned"}</td>
                      <td className="px-3 py-3 text-slate-700">{getDepartmentName(asset) || "N/A"}</td>
                      <td className="px-3 py-3 text-slate-700">{formatDate(asset.createdAt || asset.assignedDate)}</td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getConditionClass(asset.condition || "Good")}`}>
                          {toTitleCase(asset.condition || "Good")}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(asset.status || "Assigned")}`}>
                          {toTitleCase(asset.status || "Assigned")}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          className="rounded-full border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100"
                          aria-label="View asset details"
                        >
                          <Search size={14} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 text-sm text-slate-500">
            <span>
              Showing {filteredRows.length ? "1" : "0"} to {filteredRows.length} of {filteredRows.length} entries
            </span>
            <div className="flex items-center gap-2">
              <button className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600">1</button>
              <button className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600">2</button>
              <button className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-600">3</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export const AssetReport = PropertyReportsDashboard;
export const ClearanceReport = PropertyReportsDashboard;

export default PropertyReportsDashboard;