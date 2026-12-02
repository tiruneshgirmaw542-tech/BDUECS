import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link, useParams } from "react-router-dom";
import {
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Eye,
  FileCheck2,
  Filter,
  Search,
  XCircle,
} from "lucide-react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { displayClearanceStatus } from "../../utils/clearanceStatus.js";

const API_URL = "";

const statusStyles = {
  Pending: "bg-amber-50 text-amber-700 border-amber-200",
  Approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Returned: "bg-rose-50 text-rose-700 border-rose-200",
  Completed: "bg-sky-50 text-sky-700 border-sky-200",
};

const statusIcons = {
  Pending: Clock3,
  Approved: CheckCircle2,
  Returned: XCircle,
  Completed: FileCheck2,
};

const getStatusBadge = (status) => {
  const displayStatus = displayClearanceStatus(status || "Pending");
  const Icon = statusIcons[displayStatus] || CircleAlert;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${statusStyles[status] || statusStyles.Pending}`}>
      <Icon size={13} />
      {displayStatus}
    </span>
  );
};

const departmentOptions = [
  { value: "all", label: "All Departments" },
  { value: "deptHead", label: "Department Head" },
  { value: "library", label: "Library" },
  { value: "finance", label: "Finance" },
  { value: "property", label: "Property" },
  { value: "it", label: "ICT" },
  { value: "academic", label: "Academic" },
  { value: "hr", label: "HR" },
];

const departmentKeys = departmentOptions.filter((option) => option.value !== "all").map((option) => option.value);

const ApprovalList = ({ defaultDept = "all" }) => {
  const { dept: urlDept } = useParams();
  const dept = urlDept || defaultDept;
  const [selectedDepartment, setSelectedDepartment] = useState(dept);
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedStatus, setSelectedStatus] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const departmentLabel = departmentOptions.find((option) => option.value === selectedDepartment)?.label || "All Departments";

  const fetchApprovals = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const departments = selectedDepartment === "all" ? departmentKeys : [selectedDepartment];
      const responses = await Promise.all(departments.map(async (department) => ({
        department,
        response: await axios.get(`${API_URL}/api/department-approval/${department}?status=${selectedStatus === "Returned" ? "Rejected" : selectedStatus}`, {
          headers: { Authorization: `Bearer ${token}` },
        }),
      })));
      const merged = responses.flatMap(({ department, response }) => (
        response.data?.success && Array.isArray(response.data.approvals)
          ? response.data.approvals.map((item) => ({ ...item, _approvalDepartment: department }))
          : []
      ));
      const uniqueApprovals = Array.from(new Map(merged.map((item) => [item._id, item])).values());
      setApprovals(uniqueApprovals.map((item) => ({ ...item, status: displayClearanceStatus(item.status) })));
    } catch (error) {
      console.error("Error fetching approvals:", error);
      setApprovals([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, [selectedDepartment, selectedStatus]);

  const filteredApprovals = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return approvals.filter((item) => {
      const requestDate = new Date(item.requestDate);
      const matchesSearch = !query || `${item.employeeName} ${item.department} ${item.employeeCode || item.employeeId} ${item._id}`.toLowerCase().includes(query);
      const matchesFromDate = !fromDate || requestDate >= new Date(`${fromDate}T00:00:00`);
      const matchesToDate = !toDate || requestDate <= new Date(`${toDate}T23:59:59`);
      return matchesSearch && matchesFromDate && matchesToDate;
    });
  }, [approvals, searchQuery, fromDate, toDate]);

  const counts = useMemo(() => ({
    total: approvals.length,
    pending: approvals.filter((item) => item.status === "Pending").length,
    approved: approvals.filter((item) => item.status === "Approved").length,
    rejected: approvals.filter((item) => item.status === "Returned").length,
    completed: approvals.filter((item) => item.status === "Completed").length,
  }), [approvals]);

  const chartData = [
    { name: "Pending", value: counts.pending, color: "#f59e0b" },
    { name: "Approved", value: counts.approved, color: "#10b981" },
    { name: "Returned", value: counts.rejected, color: "#f43f5e" },
  ].filter((item) => item.value > 0);

  const statCards = [
  
  ];
 return (
    <div className="min-h-screen bg-slate-50 p-4 md:p-6">
      <div className="mx-auto max-w-7xl space-y-5">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="mt-2 text-2xl font-bold text-slate-900">Clearance Approval</h1>
            
          </div>
          <button type="button" onClick={fetchApprovals} className="inline-flex items-center justify-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
            <FileCheck2 size={16} /> Refresh Requests
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {statCards.map(({ label, value, note, icon: Icon, color, bg, border }) => (
            <div key={label} className={`border-l-4 ${border} rounded-lg border border-slate-200 bg-white p-4 shadow-sm`}>
              <div className="flex items-start justify-between gap-3">
                <div><p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{value}</p><p className="mt-1 text-xs text-slate-500">{note}</p></div>
                <span className={`rounded-full p-2.5 ${bg} ${color}`}><Icon size={20} /></span>
              </div>
            </div>
          ))}
        </div>

        <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative w-full max-w-md">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search by employee name or ID..." className="w-full rounded-md border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select value={selectedDepartment} onChange={(event) => setSelectedDepartment(event.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500">
                {departmentOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
              <select value={selectedStatus} onChange={(event) => setSelectedStatus(event.target.value)} className="rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500">
                <option value="All">All Status</option><option value="Pending">Pending</option><option value="Approved">Approved</option><option value="Returned">Returned</option><option value="Completed">Completed</option>
              </select>
              <input type="date" value={fromDate} onChange={(event) => setFromDate(event.target.value)} aria-label="From date" className="rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500" />
              <input type="date" value={toDate} onChange={(event) => setToDate(event.target.value)} aria-label="To date" className="rounded-md border border-slate-300 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500" />
              <button type="button" onClick={() => { setSearchQuery(""); setSelectedDepartment("all"); setSelectedStatus("All"); setFromDate(""); setToDate(""); }} className="inline-flex items-center gap-2 rounded-md border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"><Filter size={15} /> Clear filters</button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">No</th><th className="px-4 py-3">Employee Name</th><th className="px-4 py-3">Employee ID</th><th className="px-4 py-3">Department</th><th className="px-4 py-3">Request Date</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">{departmentLabel} Comment</th><th className="px-4 py-3 text-center">Action</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? <tr><td colSpan="8" className="px-4 py-12 text-center text-slate-500">Loading approvals...</td></tr> : filteredApprovals.length === 0 ? <tr><td colSpan="8" className="px-4 py-12 text-center text-slate-500">No matching approval requests found.</td></tr> : filteredApprovals.map((item, index) => (
                  <tr key={item._id || index} className="transition hover:bg-blue-50/40">
                    <td className="px-4 py-4 text-slate-500">{index + 1}</td>
                    <td className="px-4 py-4"><div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">{(item.employeeName || "E").charAt(0).toUpperCase()}</span><span className="font-semibold text-slate-800">{item.employeeName}</span></div></td>
                    <td className="px-4 py-4 font-mono text-xs text-slate-500">{item.employeeCode || item.employeeId || item._id?.slice(-8).toUpperCase()}</td>
                    <td className="px-4 py-4 text-slate-600">{item.department}</td>
                    <td className="px-4 py-4 text-slate-600"><span className="inline-flex items-center gap-1.5"><CalendarDays size={14} className="text-slate-400" />{new Date(item.requestDate).toLocaleDateString()}</span></td>
                    <td className="px-4 py-4">{getStatusBadge(item.status)}</td>
                    <td className="max-w-[180px] px-4 py-4 text-slate-600">{item.comment || "-"}</td>
                    <td className="px-4 py-4 text-center"><div className="flex flex-wrap justify-center gap-2"><Link to={`/admin-dashboard/department-approvals/${item._id}`} className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"><Eye size={14} /> {item.status === "Pending" ? "Review" : "View"}
                    </Link>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-800">{departmentLabel} Approval Overview</h2><div className="mt-4 flex items-center gap-8"><div className="h-44 w-44"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={chartData.length ? chartData : [{ name: "No data", value: 1, color: "#e2e8f0" }]} dataKey="value" innerRadius={48} outerRadius={70} paddingAngle={3}>{(chartData.length ? chartData : [{ color: "#e2e8f0" }]).map((entry, index) => <Cell key={index} fill={entry.color} />)}</Pie></PieChart></ResponsiveContainer></div><div className="space-y-3 text-sm">{chartData.map((item) => <div key={item.name} className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.color }} />{item.name} ({item.value})</div>)}{!chartData.length && <span className="text-slate-500">No approval activity yet.</span>}</div></div></section>
          <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="font-semibold text-slate-800">Recent {departmentLabel} Activity</h2><div className="mt-4 space-y-4">{approvals.slice(0, 3).map((item) => <div key={item._id} className="flex items-start gap-3 border-b border-slate-100 pb-3 last:border-0"><span className="mt-0.5 rounded-full bg-blue-50 p-2 text-blue-600"><FileCheck2 size={15} /></span><div className="min-w-0"><p className="text-sm font-medium text-slate-800">{item.employeeName} request is {item.status.toLowerCase()}</p><p className="mt-1 truncate text-xs text-slate-500">{item.comment || "No comment recorded"}</p></div><time className="ml-auto whitespace-nowrap text-xs text-slate-400">{new Date(item.requestDate).toLocaleDateString()}</time></div>)}{!approvals.length && <p className="text-sm text-slate-500">No recent activity.</p>}</div></section>
        </div>
      </div>
    </div>
  );
};

export default ApprovalList;