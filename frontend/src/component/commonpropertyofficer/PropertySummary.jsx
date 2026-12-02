import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../utils/api";
import PropertySummaryCards from "./PropertySummaryCards";
import PropertyPieChart from "./PropertyPieChart";
import StatusBadge from "./StatusBadge";

const PropertySummary = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    total: 145,
    pending: 28,
    approved: 85,
    rejected: 15,
    inProgress: 17,
  });

  const [recentRequests, setRecentRequests] = useState([
    { _id: "1", employeeName: "Abebe Kebede", department: "ICT", requestDate: "28/08/2026", status: "CLEARED" },
    { _id: "2", employeeName: "Mekdes Ali", department: "Finance", requestDate: "28/08/2026", status: "PENDING" },
    { _id: "3", employeeName: "Tsegaye Getachew", department: "HR", requestDate: "27/08/2026", status: "RETURNED" },
    { _id: "4", employeeName: "Hana Desta", department: "Library", requestDate: "27/08/2026", status: "IN PROGRESS" },
  ]);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchSummaryData();
  }, []);

  const fetchSummaryData = async () => {
    try {
      setLoading(true);
      const response = await api.get("/property/dashboard-stats");
      if (response.data?.success) {
        setStats(response.data.stats || stats);
        if (response.data.recentRequests) {
          setRecentRequests(response.data.recentRequests);
        }
      }
    } catch (error) {
      console.log("Loaded default summary layout:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCardClick = (route) => {
    if (!route) return;
    navigate(route);
  };

  const handleRequestClick = (requestId) => {
    if (!requestId) return;
    navigate(`/property/clearance-decision/${requestId}`);
  };

  return (
    // 🟢 የዳሽቦርዱ ዋና ዳራ ወደ ነጭ/ላይት (bg-slate-50/50) ተቀይሯል
    <div className="space-y-6 text-slate-800 font-sans p-6 bg-slate-50/50 min-h-screen">
      {/* Top Heading */}
      <div className="flex justify-between items-center bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div>
          <h1 className="text-lg font-black tracking-tight text-slate-800">
            Dashboard
          </h1>
          <p className="text-xs text-slate-500">Welcome back, Property Officer!</p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium bg-slate-100 text-slate-600 px-3 py-1.5 rounded-xl border border-slate-200">
            Today, 30/08/2026 📅
          </span>
          <button
            onClick={fetchSummaryData}
            className="text-xs bg-slate-900 hover:bg-slate-800 text-white px-3.5 py-1.5 rounded-xl transition shadow-sm"
          >
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* KPI Cards Component */}
      <PropertySummaryCards stats={stats} onCardClick={handleCardClick} />

      {/* Split Grid Section: Recent Table + Status Donut Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Property Requests Table */}
        <div className="lg:col-span-2 bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-800 tracking-wide">
                Recent Activities
              </h2>
              <Link
                to="/property/requests/all"
                className="text-xs text-blue-600 hover:text-blue-700 font-semibold border border-slate-200 px-3 py-1 rounded-lg hover:bg-slate-50 transition"
              >
                View All
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50 text-slate-400 uppercase font-semibold border-b border-slate-100">
                  <tr>
                    <th className="p-3">#</th>
                    <th className="p-3">Employee</th>
                    <th className="p-3">Request Date</th>
                    <th className="p-3">Department</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan="5" className="p-4 text-center text-slate-400">
                        Loading summary...
                      </td>
                    </tr>
                  ) : (
                    recentRequests.map((item, idx) => (
                      <tr
                        key={item._id || idx}
                        className="hover:bg-slate-50/80 transition cursor-pointer"
                        onClick={() => handleRequestClick(item._id)}
                      >
                        <td className="p-3 font-semibold text-slate-400">{idx + 1}</td>
                        <td className="p-3 font-bold text-slate-800">
                          {item.employeeName || item.employee?.name}
                        </td>
                        <td className="p-3 text-slate-500 font-mono">{item.requestDate}</td>
                        <td className="p-3 text-slate-600">{item.department}</td>
                        <td className="p-3">
                          <StatusBadge status={item.status} />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Property Status Pie/Donut Chart */}
        <div className="lg:col-span-1">
          <PropertyPieChart stats={stats} />
        </div>
      </div>
    </div>
  );
};

export default PropertySummary;