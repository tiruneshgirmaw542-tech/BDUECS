import React, { useEffect, useState } from "react";
import axios from "axios";
import {
  Activity,
  Database,
  FileText,
  Info,
  Layers,
  Server,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";

const formatDate = (value) => (value ? new Date(value).toLocaleString() : "Not available");
const formatBytes = (value) => value ? `${(value / 1024 / 1024).toFixed(1)} MB` : "0 MB";
const formatDuration = (value) => {
  if (!value) return "0 minutes";
  const days = Math.floor(value / 86400);
  const hours = Math.floor((value % 86400) / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  return `${days ? `${days} days, ` : ""}${hours} hours, ${minutes} minutes`;
};

const SystemInformation = ({ settings }) => {
  const [information, setInformation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const university = settings?.universityInfo || {};
  const system = settings?.systemSettings || {};
  const browserVersion = typeof navigator !== "undefined" ? navigator.userAgent.match(/(?:Chrome|Firefox|Edg)\/([\d.]+)/)?.[1] || "Available" : "Available";

  const loadInformation = async () => {
    setLoading(true);
    setError("");
    try {
      const token = localStorage.getItem("token");
      const response = await axios.get("/api/setting/system-information", { headers: { Authorization: `Bearer ${token}` } });
      setInformation(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.message || "Unable to load system information.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadInformation(); }, []);

  const application = information?.application || {};
  const database = information?.database || {};
  const server = information?.server || {};
  const status = information?.status || {};
  const organization = information?.organization || {};
  const [serverDetailsOpen, setServerDetailsOpen] = useState(false);

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <span className="rounded-full bg-slate-800 p-2.5 text-white"><Info size={22} /></span>
        <div>
          <h2 className="text-2xl font-bold text-slate-900">System Information</h2>
          <p className="text-sm text-slate-500">View detailed information about the system, version, and environment.</p>
        </div>
        <button type="button" onClick={loadInformation} disabled={loading} className="ml-auto inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:border-teal-300 disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh</button>
      </div>

      {error && <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      <div className="grid gap-4 xl:grid-cols-3 md:grid-cols-2">
        <InfoCard icon={<Layers size={20} />} iconClass="bg-blue-100 text-blue-600" title="Application Information">
          <InfoRow label="Application Name" value={application.name || system.systemName || "BDU Employee Clearance System"} />
          <InfoRow label="Version" value={application.version || "v1.0.0"} />
          <InfoRow label="Build Date" value="2026-08-01" />
          <InfoRow label="Environment" value={application.environment || import.meta.env.MODE} />
          <InfoRow label="Language" value={application.language || "English"} />
        </InfoCard>

        <InfoCard icon={<Database size={20} />} iconClass="bg-emerald-100 text-emerald-600" title="Database Information">
          <InfoRow label="Database Name" value={database.name || "MongoDB"} />
          <InfoRow label="Host" value={database.host || "Not available"} />
          <InfoRow label="Port" value={database.port || "Not available"} />
          <InfoRow label="Connection Status" value={database.status || "Unknown"} badge={database.status === "Connected" ? "success" : "neutral"} />
          <InfoRow label="Database Size" value={formatBytes(database.sizeBytes)} />
          <InfoRow label="Collections / Indexes" value={`${database.collections || 0} / ${database.indexes || 0}`} />
        </InfoCard>

        <InfoCard icon={<Server size={20} />} iconClass="bg-violet-100 text-violet-600" title="Server Information" expandable onToggle={() => setServerDetailsOpen(true)}>
          <InfoRow label="Server Name" value="Node.js / Express" />
          <InfoRow label="Server Version" value={server.nodeVersion || "Node.js runtime"} />
          <InfoRow label="Host" value={server.host || "Not available"} />
          <InfoRow label="Port" value={server.port || "Not available"} />
          <InfoRow label="Operating System" value={server.operatingSystem || "Not available"} />
          <InfoRow label="Uptime" value={formatDuration(server.uptimeSeconds)} />
        </InfoCard>

        <InfoCard icon={<ShieldCheck size={20} />} iconClass="bg-teal-100 text-teal-600" title="System Status">
          <InfoRow label="System Status" value={status.online ? "Online" : "Offline"} badge={status.online ? "success" : "neutral"} />
          <InfoRow label="Last Backup" value={formatDate(status.lastBackup)} />
          <InfoRow label="Backup Frequency" value="Daily" />
          <InfoRow label="Maintenance Mode" value={status.maintenanceMode ? "Enabled" : "Disabled"} badge="neutral" />
          <InfoRow label="SSL Status" value={status.ssl ? "Enabled" : "Local HTTP"} badge="neutral" />
          <InfoRow label="Memory Usage" value={`${formatBytes(server.memoryUsedBytes)} / ${formatBytes(server.memoryTotalBytes)}`} />
        </InfoCard>

        <InfoCard icon={<FileText size={20} />} iconClass="bg-blue-100 text-blue-600" title="Version Details">
          <InfoRow label="Frontend Version" value="v1.0.0" />
          <InfoRow label="Backend Version" value="v1.0.0" />
          <InfoRow label="API Version" value="v1.0.0" />
          <InfoRow label="Build Number" value="#20260801" />
          <InfoRow label="Browser Version" value={browserVersion} />
        </InfoCard>

        <InfoCard icon={<Activity size={20} />} iconClass="bg-indigo-100 text-indigo-600" title="Additional Information">
          <InfoRow label="System Name" value={application.name || system.systemName || "BDU Employee Clearance System"} />
          <InfoRow label="Organization" value={organization.name || university.universityName || "Bahir Dar University"} />
          <InfoRow label="Contact Email" value={organization.email || university.email || "Not configured"} />
          <InfoRow label="Website" value={organization.website || university.website || "Not configured"} />
          <InfoRow label="Support" value="IT Department" />
        </InfoCard>
      </div>
      {serverDetailsOpen && <ServerDetailsDialog server={server} onClose={() => setServerDetailsOpen(false)} />}
    </div>
  );
};

const ServerDetailsDialog = ({ server, onClose }) => (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-2xl">
      <div className="flex items-center gap-3 border-b border-slate-200 bg-violet-50 px-6 py-4">
        <span className="rounded-lg bg-violet-100 p-2 text-violet-600"><Server size={22} /></span>
        <div><h2 className="text-lg font-bold text-slate-900">Node.js / Express Server</h2><p className="text-xs text-slate-500">Detailed runtime and backend file information</p></div>
        <button type="button" onClick={onClose} className="ml-auto rounded-md px-3 py-2 text-sm font-semibold text-slate-500 hover:bg-white">Close</button>
      </div>
      <div className="grid gap-4 p-6 sm:grid-cols-2">
        <InfoRow label="Node.js Version" value={server.nodeVersion || "Not available"} />
        <InfoRow label="Host" value={server.host || "Not available"} />
        <InfoRow label="Port" value={server.port || "Not available"} />
        <InfoRow label="Operating System" value={server.operatingSystem || "Not available"} />
        <InfoRow label="Uptime" value={formatDuration(server.uptimeSeconds)} />
        <InfoRow label="Memory Used" value={formatBytes(server.memoryUsedBytes)} />
      </div>
      <div className="border-t border-slate-100 px-6 py-5"><h3 className="mb-3 text-sm font-bold text-slate-800">Backend files</h3><div className="grid gap-2 sm:grid-cols-2">{["server/index.js", "server/routes/setting.js", "server/controllers/settingController.js", "server/db/db.js", "server/package.json"].map((file) => <div key={file} className="rounded-md bg-slate-50 px-3 py-2 font-mono text-xs text-violet-700">{file}</div>)}</div></div>
    </section>
  </div>
);

const InfoCard = ({ icon, iconClass, title, children, expandable, onToggle }) => (
  <section className="overflow-hidden rounded-xl border border-blue-100 bg-white shadow-sm">
    <div onClick={onToggle} role={expandable ? "button" : undefined} tabIndex={expandable ? 0 : undefined} onKeyDown={(event) => expandable && event.key === "Enter" && onToggle()} className={`flex items-center gap-3 border-b border-blue-100 bg-blue-50/50 px-5 py-3.5 ${expandable ? "cursor-pointer hover:bg-violet-50/70" : ""}`}>
      <span className={`rounded-lg p-2 ${iconClass}`}>{icon}</span>
      <h3 className="text-sm font-bold text-slate-800">{title}</h3>
      {expandable && <span className="ml-auto text-xs font-semibold text-violet-600">View details</span>}
    </div>
    <div className="px-5 py-1">{children}</div>
  </section>
);

const InfoRow = ({ label, value, badge }) => (
  <div className="grid grid-cols-[minmax(110px,0.85fr)_minmax(0,1.15fr)] items-center gap-3 border-b border-slate-100 py-2.5 text-xs last:border-0">
    <span className="text-slate-500">{label}</span>
    {badge ? <span className={`w-fit rounded-full px-3 py-1 font-semibold ${badge === "success" ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{value}</span> : <span className="break-words font-semibold text-slate-700">{value}</span>}
  </div>
);

export default SystemInformation;
