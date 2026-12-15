import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BarChart3, BookOpen, FlaskConical, Handshake, Microscope, Plus, Users } from "lucide-react";
import API from "../../utils/api.jsx";
import campusImage from "../../assets/image3.png";
import { useApp } from "../../context/AppContext.jsx";

export default function ResearchDashboard() {
  const navigate = useNavigate();
  const { translateMenuLabel } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    API.get("/research/dashboard")
      .then((response) => setData(response.data))
      .catch((requestError) => setError(requestError.response?.data?.message || "Unable to load dashboard data."))
      .finally(() => setLoading(false));
  }, []);

  const stats = data?.stats || {};
  const cards = [
    ["Research Projects", "bg-blue-50 text-blue-700", FlaskConical, "/research-community/projects"],
    ["Community Engagement", "bg-emerald-50 text-emerald-700", Users, "/research-community/community-engagement"],
    ["Research Publications", "bg-purple-50 text-purple-700", BookOpen, "/research-community/publications"],
    ["Partnerships", "bg-orange-50 text-orange-700", Handshake, "/research-community/partnerships"],
    ["Research Equipment & Resources", "bg-emerald-50 text-emerald-700", Microscope, "/research-community/equipment"],
  ];

  if (loading) return <div className="rounded-lg border bg-white p-10 text-center text-sm text-slate-500">Loading dashboard...</div>;
  if (error) return <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div>;

  const clearanceTotal = stats.totalClearances || 0;
  const approved = stats.approvedClearances || 0;
  const pending = stats.pendingClearances || 0;
  const returned = stats.returnedClearances || 0;
  const totalDisplay = clearanceTotal || approved + pending + returned;
  const approvedPercent = totalDisplay ? (approved / totalDisplay) * 100 : 0;
  const pendingPercent = totalDisplay ? (pending / totalDisplay) * 100 : 0;
  const chartData = data?.monthlyActivities || [];
  const months = chartData.map((item) => item.month);
  const maxActivityCount = Math.max(1, ...chartData.flatMap((item) => [
    Number(item.research || 0),
    Number(item.community || 0),
    Number(item.publication || 0),
  ]));
  const chartBarHeight = (value) => `${Math.max(0, (Number(value || 0) / maxActivityCount) * 78)}px`;
  const clearanceChart = totalDisplay
    ? `conic-gradient(#10b981 0 ${approvedPercent}%, #f59e0b ${approvedPercent}% ${approvedPercent + pendingPercent}%, #ef4444 ${approvedPercent + pendingPercent}% 100%)`
    : "#e2e8f0";

  const relativeTime = (value) => {
    if (!value) return "Recently";
    const elapsedMinutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
    if (elapsedMinutes < 60) return `${elapsedMinutes || 1} min ago`;
    const elapsedHours = Math.floor(elapsedMinutes / 60);
    if (elapsedHours < 24) return `${elapsedHours} hours ago`;
    return `${Math.floor(elapsedHours / 24)} days ago`;
  };

  return (
    <div className="space-y-4">
      <div className="relative h-[138px] overflow-hidden rounded-xl bg-[#073b78] text-white shadow-sm">
        <div className="absolute inset-y-0 left-0 z-10 flex w-[68%] flex-col justify-center px-6">
          <p className="text-sm font-bold">{translateMenuLabel("Research and Community Engagement Directorate")}</p>
          <h1 className="mt-0.5 text-4xl font-black tracking-tight">{translateMenuLabel("Dashboard")}</h1>
          <p className="mt-0.5 max-w-xl text-sm leading-5 text-white">{translateMenuLabel("Manage research projects, community engagement activities, and monitor progress.")}</p>
        </div>
        <img src={campusImage} alt="Bahir Dar University" className="absolute right-0 top-0 h-full w-[38%] object-cover" />
        <div className="absolute inset-y-0 left-0 w-[72%] bg-gradient-to-r from-[#073b78] via-[#073b78] to-transparent" />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {cards.map(([label, color, Icon, path], index) => (
          <button type="button" key={label} onClick={() => navigate(path)} className={`flex h-[82px] flex-col items-center justify-center gap-1 rounded-lg border px-3 text-center shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${index === 0 ? "border-blue-700 bg-blue-700 text-white" : "border-blue-100 bg-white text-slate-900 hover:border-blue-400"}`}>
            <Icon size={22} className={index === 0 ? "text-white" : color.split(" ")[1]} />
            <span className="text-sm font-bold leading-4">{label}</span>
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900"><BarChart3 size={18} className="text-[#173d73]" />Clearance Status Distribution</h2>
          <div className="mt-5 flex items-center justify-center gap-7">
            <div className="relative h-36 w-36 shrink-0 rounded-full" style={{ background: clearanceChart }}>
              <div className="absolute inset-[24px] flex flex-col items-center justify-center rounded-full bg-white"><span className="text-2xl font-black text-slate-900">{totalDisplay}</span><span className="text-xs text-slate-500">Total</span></div>
            </div>
            <div className="space-y-3 text-xs">
              {[["Approved", approved, "bg-emerald-500"], ["Pending", pending, "bg-amber-400"], ["Returned", returned, "bg-rose-500"]].map(([label, value, color]) => (
                <div key={label} className="flex min-w-40 items-center justify-between gap-5"><span className="flex items-center gap-2"><i className={`h-2.5 w-2.5 rounded-full ${color}`} />{label}</span><b>{value}</b></div>
              ))}
            </div>
          </div>
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-sm font-bold"><BarChart3 size={18} className="text-[#173d73]" />Research &amp; Engagement Activities</h2><span className="rounded border px-2 py-1 text-[10px] text-slate-600">Last 6 Months</span></div>
          <div className="mt-5 flex h-36 items-end gap-3 border-b border-l border-slate-200 bg-[linear-gradient(to_bottom,transparent_24%,#e2e8f0_25%,transparent_26%,transparent_49%,#e2e8f0_50%,transparent_51%,transparent_74%,#e2e8f0_75%,transparent_76%)] px-3">
            {chartData.map((item) => (
              <div key={item.month} className="flex flex-1 items-end justify-center gap-1">
                <div className="w-3 rounded-t bg-blue-500" style={{ height: chartBarHeight(item.research) }} />
                <div className="w-3 rounded-t bg-emerald-500" style={{ height: chartBarHeight(item.community) }} />
                <div className="w-3 rounded-t bg-purple-500" style={{ height: chartBarHeight(item.publication) }} />
              </div>
            ))}
          </div>
          <div className="mt-2 grid text-center text-[10px] text-slate-500" style={{ gridTemplateColumns: `repeat(${Math.max(months.length, 1)}, minmax(0, 1fr))` }}>{months.map((month) => <span key={month}>{month}</span>)}</div>
          <div className="mt-3 flex justify-center gap-4 text-[10px] text-slate-500"><span className="flex items-center gap-1"><i className="h-2 w-2 bg-blue-500" />Research Projects</span><span className="flex items-center gap-1"><i className="h-2 w-2 bg-emerald-500" />Community Engagement</span><span className="flex items-center gap-1"><i className="h-2 w-2 bg-purple-500" />Publications</span></div>
        </section>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.55fr_1fr]">
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-sm font-bold"><BarChart3 size={18} className="text-[#173d73]" />Recent Activities</h2><button type="button" onClick={() => navigate("/research-community/projects")} className="text-xs font-bold text-blue-600">View All</button></div>
          <div className="mt-3 divide-y">{(data?.recentActivities || []).map((item, index) => <div key={item._id} className="flex items-center justify-between gap-2 py-2.5 text-xs"><span className="flex min-w-0 items-center gap-2"><i className={`h-2.5 w-2.5 shrink-0 rounded-full ${["bg-emerald-500", "bg-blue-500", "bg-orange-400"][index % 3]}`} /><span className="truncate"><b>{item.title}</b><span className="ml-1 text-slate-600">{item.category}</span></span></span><span className="shrink-0 text-slate-400">{relativeTime(item.updatedAt)}</span></div>)}</div>
          {!data?.recentActivities?.length && <p className="py-8 text-center text-sm text-slate-500">No recent activities.</p>}
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-bold"><span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white">✓</span>Quick Actions</h2>
          <div className="mt-4 grid grid-cols-3 gap-3">
            <button type="button" onClick={() => navigate("/research-community/projects")} className="flex h-20 flex-col items-center justify-center rounded-lg bg-blue-600 text-xs font-bold text-white"><Plus size={18} />Add Project</button>
            <button type="button" onClick={() => navigate("/research-community/community-engagement")} className="flex h-20 flex-col items-center justify-center rounded-lg bg-emerald-600 text-xs font-bold text-white"><Users size={18} />Register Engagement</button>
            <button type="button" onClick={() => navigate("/research-community/publications")} className="flex h-20 flex-col items-center justify-center rounded-lg bg-purple-600 text-xs font-bold text-white"><BookOpen size={18} />Add Publication</button>
          </div>
        </section>
      </div>
    </div>
  );
}
