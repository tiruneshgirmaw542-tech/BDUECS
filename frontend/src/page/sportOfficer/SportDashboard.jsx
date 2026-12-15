import React from "react";
import { BarChart3, LogOut, ShieldCheck, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/authContext.jsx";
import { useApp } from "../../context/AppContext.jsx";

const SportDashboard = () => {
  const { user, logout } = useAuth();
  const { t, translateMenuLabel } = useApp();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="flex items-center justify-between bg-emerald-800 px-6 py-4 text-white shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">{t.universityName} {translateMenuLabel("Employee Clearance System")}</p>
          <h1 className="mt-1 text-xl font-bold">{translateMenuLabel("Sport Officer Dashboard")}</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="hidden text-right sm:block">
            <p className="text-sm font-semibold">{user?.name || "Sport Officer"}</p>
            <p className="text-xs text-emerald-200">{user?.email || ""}</p>
          </div>
          <button type="button" onClick={handleLogout} className="inline-flex items-center gap-2 rounded-md border border-emerald-500 px-3 py-2 text-xs font-semibold hover:bg-emerald-700">
            <LogOut size={15} /> {t.ui.common.logout}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-6 sm:p-8">
        <div className="grid gap-5 md:grid-cols-3">
          <section className="rounded-xl border border-emerald-100 bg-white p-5 shadow-sm">
            <Trophy className="text-emerald-700" size={24} />
            <h2 className="mt-4 text-lg font-bold">{translateMenuLabel("Sports Management")}</h2>
            <p className="mt-2 text-sm text-slate-500">{translateMenuLabel("Manage sports-related employee clearance activities.")}</p>
          </section>
          <section className="rounded-xl border border-blue-100 bg-white p-5 shadow-sm">
            <ShieldCheck className="text-blue-700" size={24} />
            <h2 className="mt-4 text-lg font-bold">{translateMenuLabel("Clearance Requests")}</h2>
            <p className="mt-2 text-sm text-slate-500">{translateMenuLabel("Review and process assigned clearance requests.")}</p>
          </section>
          <section className="rounded-xl border border-amber-100 bg-white p-5 shadow-sm">
            <BarChart3 className="text-amber-600" size={24} />
            <h2 className="mt-4 text-lg font-bold">{translateMenuLabel("Reports")}</h2>
            <p className="mt-2 text-sm text-slate-500">{translateMenuLabel("View sports clearance activity and reports.")}</p>
          </section>
        </div>
      </main>
    </div>
  );
};

export default SportDashboard;
