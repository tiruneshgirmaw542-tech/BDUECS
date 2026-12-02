import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../../utils/api";
import { getStatusBadgeClass } from "../../utils/PropertyHelper";

const normalizeRouteStatus = (status) => {
  if (!status) return "All";
  const match = String(status).trim().toLowerCase().replace(/_/g, " ");
  const map = {
    all: "All",
    pending: "Pending",
    "in progress": "In Progress",
    inprogress: "In Progress",
    approved: "Approved",
    rejected: "Returned",
    returned: "Returned",
    completed: "Completed",
  };
  return map[match] || "All";
};

const AllRequests = ({ activeTab = "All" }) => {
  const { status } = useParams();
  const [requests, setRequests] = useState([]);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("All Departments");
  const [tab, setTab] = useState(normalizeRouteStatus(status || activeTab));
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const nextTab = normalizeRouteStatus(status || activeTab);
    setTab(nextTab);
  }, [status, activeTab]);

  useEffect(() => {
    fetchRequests();
  }, [tab, department]);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/property/requests`, {
        params: { status: tab === "All" ? "All" : tab, department, search },
      });
      if (response.data.success) {
        setRequests(response.data.data || []);
      }
    } catch (error) {
      console.error("Requests fetch error:", error);
      setRequests([]);
    } finally {
      setLoading(false);
    }
  };

  const tabs = ["All", "Pending", "In Progress", "Approved", "Returned", "Completed"];

  const getTabCount = (target) => {
    if (target === "All") return requests.length;
    if (target === "Returned") {
      return requests.filter((item) => ["Returned", "Rejected"].includes(normalizeRouteStatus(item.status))).length;
    }
    return requests.filter((item) => normalizeRouteStatus(item.status) === target).length;
  };

  return (
    <div className="min-h-screen bg-slate-50 p-5 text-slate-800">
      <div className="space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h1 className="text-2xl font-bold text-slate-800">📋 Clearance Requests</h1>
        </div>

        {/* 🟢 አግድም (Horizontal Scrollable Tabs) አቀማመጥ */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
          {tabs.map((t) => {
            const isActive = tab === t;
            const colors = {
              All: "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200",
              Pending: "bg-blue-50 border-blue-100 text-blue-700 hover:bg-blue-100",
              "In Progress": "bg-amber-50 border-amber-100 text-amber-700 hover:bg-amber-100",
              Approved: "bg-emerald-50 border-emerald-100 text-emerald-700 hover:bg-emerald-100",
              Returned: "bg-rose-50 border-rose-100 text-rose-700 hover:bg-rose-100",
              Completed: "bg-sky-50 border-sky-100 text-sky-700 hover:bg-sky-100",
            };

            return (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs font-semibold whitespace-nowrap shadow-sm transition ${
                  isActive ? "ring-2 ring-blue-400 shadow-md font-bold scale-[1.02]" : "opacity-85 hover:opacity-100"
                } ${colors[t]}`}
              >
                <span>{t === "All" ? "📊" : t === "Pending" ? "🧾" : t === "In Progress" ? "⏳" : t === "Approved" ? "✅" : t === "Returned" ? "↩️" : "📋"}</span>
                <span>{t}</span>
                <span className={`ml-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${isActive ? "bg-white text-slate-900 shadow-inner" : "bg-black/5 text-slate-700"}`}>
                  {getTabCount(t)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <h2 className="text-xl font-bold text-slate-800">Clearance Requests</h2>
            <div className="flex flex-col gap-3 md:flex-row">
              <input
                type="text"
                placeholder="Search by Employee ID, Name..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && fetchRequests()}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-400 md:w-72"
              />
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-blue-400"
              >
                <option value="All Departments">All Departments</option>
                <option value="ICT">ICT</option>
                <option value="Finance">Finance</option>
                <option value="Library">Library</option>
                <option value="HR">HR</option>
              </select>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm text-slate-700">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-3 font-semibold">#</th>
                  <th className="p-3 font-semibold">Clearance ID</th>
                  <th className="p-3 font-semibold">Employee ID</th>
                  <th className="p-3 font-semibold">Employee Name</th>
                  <th className="p-3 font-semibold">Department</th>
                  <th className="p-3 font-semibold">Request Date</th>
                  <th className="p-3 font-semibold">Status</th>
                  <th className="p-3 font-semibold text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="8" className="p-6 text-center text-slate-500">
                      Loading clearance requests...
                    </td>
                  </tr>
                ) : requests.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="p-6 text-center text-slate-500">
                      No clearance requests found.
                    </td>
                  </tr>
                ) : (
                  requests.map((item, idx) => (
                    <tr key={item._id} className="border-t border-slate-100 hover:bg-slate-50">
                      <td className="p-3 text-slate-500">{idx + 1}</td>
                      <td className="p-3 font-medium text-slate-800">{item._id ? item._id.slice(-12) : "—"}</td>
                      <td className="p-3">{item.employeeCustomId || item.employee?.employeeId || "—"}</td>
                      <td className="p-3 font-semibold text-slate-800">{item.employee?.name || "—"}</td>
                      <td className="p-3">{item.department || "—"}</td>
                      <td className="p-3">
                        {item.requestDate
                          ? new Date(item.requestDate).toLocaleString("en-GB", {
                              day: "2-digit",
                              month: "2-digit",
                              year: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : "—"}
                      </td>
                      <td className="p-3"><span className={getStatusBadgeClass(item.status)}>{item.status}</span></td>
                      <td className="p-3 text-center">
                        <button
                          type="button"
                          onClick={() => navigate(`/property/clearance-decision/${item._id}`)}
                          className="rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                        >
                          Review
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AllRequests;