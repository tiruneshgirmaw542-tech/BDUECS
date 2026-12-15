import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle, Archive, BarChart3, CalendarClock, CheckCircle2,
  ClipboardList, Eye, FlaskConical, MapPin, PackageCheck, Pencil, Plus,
  RefreshCw, Search, ShieldCheck, Users, Wrench, X,
} from "lucide-react";
import API from "../../utils/api.jsx";
import campusImage from "../../assets/image3.png";
import ResearchManagementNav from "./ResearchManagementNav.jsx";

const views = [
  ["dashboard", "Equipment Dashboard"],
  ["inventory", "All Equipment"],
  ["assignments", "Equipment Assignment"],
  ["returns", "Equipment Return"],
  ["maintenance", "Maintenance & Repair"],
  ["condition", "Equipment Condition"],
  ["locations", "Equipment Location"],
  ["requests", "Equipment Requests"],
  ["reports", "Equipment Reports"],
];
const categories = ["Laboratory Equipment", "Research ICT Equipment", "Scientific Instruments", "Field Research Equipment", "Other"];
const conditions = ["New", "Excellent", "Good", "Fair", "Poor", "Damaged"];
const equipmentStatuses = ["Available", "Assigned", "Under Maintenance", "Damaged", "Lost", "Retired"];
const returnConditions = [...conditions, "Lost"];
const inputClass = "mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100";
const today = () => new Date().toISOString().slice(0, 10);
const emptyData = { equipment: [], assignments: [], returns: [], maintenance: [], requests: [] };
const emptyAsset = {
  equipmentName: "", category: "Laboratory Equipment", description: "", serialNumber: "", model: "", manufacturer: "",
  purchaseDate: "", purchaseCost: 0, supplier: "", fundingSource: "", department: "", laboratory: "", location: "", condition: "Good",
};
const emptyAssignment = {
  assignedEmployee: "", assignedDepartment: "", assignedLaboratory: "", assignedAt: today(),
  expectedReturnDate: "", handoverCondition: "Good", handoverNotes: "",
};
const emptyReturn = { returnedAt: today(), condition: "Good", inspectionNotes: "" };
const emptyMaintenance = { serviceType: "Repair", date: today(), description: "", cost: 0, performedBy: "", notes: "" };
const emptyRequest = { equipment: "", requestedCategory: "", department: "", purpose: "", expectedReturnDate: "" };
const dateLabel = (value) => value ? new Date(value).toLocaleDateString() : "—";
const currency = (value) => new Intl.NumberFormat(undefined, { style: "currency", currency: "ETB", maximumFractionDigits: 0 }).format(Number(value || 0));

function StatusBadge({ value }) {
  const classes = {
    Available: "bg-emerald-100 text-emerald-800",
    Approved: "bg-emerald-100 text-emerald-800",
    Completed: "bg-emerald-100 text-emerald-800",
    Assigned: "bg-blue-100 text-blue-800",
    "In Progress": "bg-blue-100 text-blue-800",
    Pending: "bg-amber-100 text-amber-800",
    Open: "bg-amber-100 text-amber-800",
    "Under Maintenance": "bg-orange-100 text-orange-800",
    Damaged: "bg-rose-100 text-rose-800",
    Lost: "bg-rose-100 text-rose-800",
    Rejected: "bg-rose-100 text-rose-800",
    Retired: "bg-slate-100 text-slate-700",
    Returned: "bg-slate-100 text-slate-700",
  };
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-[10px] font-semibold ${classes[value] || "bg-slate-100 text-slate-700"}`}>{value || "—"}</span>;
}

function EmptyState({ children }) {
  return <div className="p-10 text-center text-sm text-slate-500"><PackageCheck size={25} className="mx-auto mb-2 text-slate-300" />{children}</div>;
}

export default function ResearchEquipmentManagement() {
  const [view, setView] = useState("dashboard");
  const [data, setData] = useState(emptyData);
  const [stats, setStats] = useState({});
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [modal, setModal] = useState("");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [documentFile, setDocumentFile] = useState(null);

  const equipment = data.equipment || [];
  const assignments = data.assignments || [];
  const returns = data.returns || [];
  const maintenance = data.maintenance || [];
  const legacyMaintenance = equipment.flatMap((asset) => (asset.maintenanceHistory || []).map((item) => ({
    ...item,
    _id: `${asset._id}-${item._id}`,
    equipment: { _id: asset._id, equipmentId: asset.equipmentId, equipmentName: asset.equipmentName },
    serviceType: "Legacy maintenance record",
    status: "Completed",
    legacy: true,
  })));
  const maintenanceRecords = [...maintenance, ...legacyMaintenance].sort((left, right) => new Date(right.date) - new Date(left.date));
  const requests = data.requests || [];
  const departmentOptions = [...new Set([...departments, editing?.department].filter(Boolean))].sort((a, b) => a.localeCompare(b));

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const response = await API.get("/research/equipment/workspace");
      setData({ ...emptyData, ...response.data?.data });
      setStats(response.data?.stats || {});
      setDepartments(response.data?.filters?.departments || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load research equipment.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const activeAssignments = assignments.filter((item) => item.status === "Active");
  const filterEquipment = (records) => records.filter((item) => {
    const text = [item.equipmentId, item.equipmentName, item.serialNumber, item.category, item.location, item.department, item.assignedEmployee]
      .join(" ").toLowerCase();
    return (!search || text.includes(search.trim().toLowerCase()))
      && (!statusFilter || item.availabilityStatus === statusFilter)
      && (!categoryFilter || item.category === categoryFilter)
      && (!departmentFilter || item.department === departmentFilter);
  });
  const visibleEquipment = filterEquipment(equipment);
  const locations = [...new Set(equipment.map((item) => item.location).filter(Boolean))].sort();
  const cards = [
    ["Total Equipment", stats.totalEquipment ?? 0, PackageCheck, "bg-blue-50 text-blue-700"],
    ["Available Equipment", stats.availableEquipment ?? 0, CheckCircle2, "bg-emerald-50 text-emerald-700"],
    ["Assigned Equipment", stats.assignedEquipment ?? 0, Users, "bg-sky-50 text-sky-700"],
    ["Under Maintenance", stats.underMaintenance ?? 0, Wrench, "bg-orange-50 text-orange-700"],
    ["Damaged Equipment", stats.damagedEquipment ?? 0, AlertTriangle, "bg-rose-50 text-rose-700"],
    ["Total Equipment Value", currency(stats.totalValue), BarChart3, "bg-purple-50 text-purple-700"],
  ];

  const openForm = (type, record = null, asset = null) => {
    const todayDate = today();
    const initial = type === "asset" ? { ...emptyAsset }
      : type === "assignment" ? { ...emptyAssignment, handoverCondition: asset?.condition || "Good" }
        : type === "return" ? { ...emptyReturn, condition: asset?.condition || "Good" }
          : type === "maintenance" ? { ...emptyMaintenance }
            : { ...emptyRequest, equipment: asset?._id || "", requestedCategory: asset?.category || "", expectedReturnDate: "" };
    if (type === "asset" && record) {
      Object.keys(initial).forEach((key) => {
        const value = record[key];
        initial[key] = key === "purchaseDate" ? (value ? new Date(value).toISOString().slice(0, 10) : "")
          : value ?? "";
      });
    }
    if (type === "return" && record) {
      initial.assignmentId = record._id;
      initial.equipmentId = record.equipment?._id;
      initial.condition = record.equipment?.condition || "Good";
    }
    if (type === "assignment" && record?.status === "Approved") {
      initial.equipmentId = record.equipment?._id || "";
      initial.requestId = record._id;
      initial.assignedEmployee = record.requestedBy?.name || record.requestedBy?.username || record.requestedBy?.email || "";
      initial.assignedDepartment = record.department || "";
      initial.expectedReturnDate = record.expectedReturnDate ? new Date(record.expectedReturnDate).toISOString().slice(0, 10) : "";
    }
    if (type === "maintenance" && asset) initial.equipmentId = asset._id;
    if (type === "assignment" && asset) initial.equipmentId = asset._id;
    if (type === "request") initial.requestDate = todayDate;
    setForm(initial);
    setSelected(asset || (type === "return" ? record : null));
    setEditing(record);
    setImageFile(null);
    setDocumentFile(null);
    setError("");
    setModal(type);
  };

  const setField = (event) => {
    const { name, value } = event.target;
    setForm((current) => {
      const next = { ...current, [name]: value };
      if (name === "equipment" && value) {
        next.requestedCategory = equipment.find((item) => item._id === value)?.category || next.requestedCategory;
      }
      return next;
    });
  };

  const save = async (event) => {
    event.preventDefault();
    if ((imageFile || documentFile) && [imageFile, documentFile].some((file) => file && file.size > 10 * 1024 * 1024)) {
      setError("Each attachment must be 10 MB or smaller.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      let response;
      if (modal === "asset") {
        const payload = new FormData();
        Object.entries(form).forEach(([key, value]) => payload.append(key, String(value ?? "")));
        if (imageFile) payload.append("image", imageFile);
        if (documentFile) payload.append("document", documentFile);
        response = editing
          ? await API.put(`/research/equipment/assets/${editing._id}`, payload)
          : await API.post("/research/equipment/assets", payload);
      } else if (modal === "assignment") {
        response = form.requestId
          ? await API.post(`/research/equipment/requests/${form.requestId}/handover`, { ...form, equipmentId: form.equipmentId })
          : await API.post(`/research/equipment/assets/${form.equipmentId}/assign`, form);
      } else if (modal === "return") {
        response = await API.post(`/research/equipment/assignments/${form.assignmentId}/return`, form);
      } else if (modal === "maintenance") {
        response = await API.post(`/research/equipment/assets/${form.equipmentId}/maintenance`, form);
      } else {
        const payload = { ...form };
        delete payload.requestDate;
        if (!payload.equipment) delete payload.equipment;
        response = await API.post("/research/equipment/requests", payload);
      }
      setModal("");
      setNotice(response.data?.message || "Equipment record saved.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to save equipment record.");
    } finally {
      setSaving(false);
    }
  };

  const retire = async (record) => {
    if (!window.confirm(`Retire "${record.equipmentName}"? Its record and history will be preserved.`)) return;
    try {
      setError("");
      const response = await API.post(`/research/equipment/assets/${record._id}/retire`);
      setNotice(response.data?.message || "Equipment retired.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to retire equipment.");
    }
  };

  const changeStatus = async (record, availabilityStatus) => {
    try {
      setError("");
      const response = await API.patch(`/research/equipment/assets/${record._id}/status`, { availabilityStatus });
      setNotice(response.data?.message || "Equipment status updated.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update equipment status.");
    }
  };

  const updateMaintenance = async (record, status) => {
    try {
      setError("");
      const response = await API.patch(`/research/equipment/maintenance/${record._id}`, { status });
      setNotice(response.data?.message || "Maintenance status updated.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update maintenance record.");
    }
  };

  const decideRequest = async (record, status) => {
    const decisionNotes = window.prompt(`Optional note for this ${status.toLowerCase()} decision:`);
    if (decisionNotes === null) return;
    try {
      setError("");
      const response = await API.patch(`/research/equipment/requests/${record._id}/decision`, { status, decisionNotes });
      setNotice(response.data?.message || `Request ${status.toLowerCase()}.`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to process equipment request.");
    }
  };

  const exportReport = () => {
    const rows = filterEquipment(equipment);
    const columns = ["equipmentId", "equipmentName", "category", "serialNumber", "department", "laboratory", "location", "availabilityStatus", "condition", "purchaseCost"];
    const escapeCsv = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
    const csv = [columns.join(","), ...rows.map((record) => columns.map((key) => escapeCsv(record[key])).join(","))].join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "research-equipment-report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const activeAssignmentFor = (record) => activeAssignments.find((item) => String(item.equipment?._id || item.equipment) === String(record._id));
  const visibleTitle = views.find(([key]) => key === view)?.[1] || "Equipment Dashboard";
  const searchableViews = ["inventory", "condition", "locations", "reports"];

  const renderAssetTable = (rows, includeActions = true) => (
    rows.length ? <div className="overflow-x-auto"><table className="w-full min-w-[1000px] text-left text-xs">
      <thead className="bg-slate-50 text-slate-600"><tr>{["Equipment ID", "Equipment", "Category", "Department / Lab", "Location", "Condition", "Status", "Actions"].map((item) => <th key={item} className="px-3 py-3 font-semibold">{item}</th>)}</tr></thead>
      <tbody className="divide-y divide-slate-100">{rows.map((item) => <tr key={item._id} className="hover:bg-slate-50">
        <td className="px-3 py-3 font-semibold text-blue-800">{item.equipmentId}</td>
        <td className="px-3 py-3"><button type="button" onClick={() => { setSelected(item); setModal("details"); }} className="text-left font-semibold text-slate-800 hover:text-blue-700">{item.equipmentName}</button><div className="text-slate-500">{item.serialNumber || "No serial number"}</div></td>
        <td className="px-3 py-3">{item.category}</td>
        <td className="px-3 py-3">{item.department || item.assignedDepartment || "—"}<div className="text-slate-500">{item.laboratory || "—"}</div></td>
        <td className="px-3 py-3">{item.location}</td>
        <td className="px-3 py-3"><StatusBadge value={item.condition} /></td>
        <td className="px-3 py-3">{view === "condition" && !["Assigned", "Under Maintenance", "Retired"].includes(item.availabilityStatus)
          ? <select aria-label={`Set status for ${item.equipmentName}`} value={item.availabilityStatus} onChange={(event) => changeStatus(item, event.target.value)} className="rounded border border-slate-300 bg-white px-2 py-1">{["Available", "Damaged", "Lost", "Retired"].map((status) => <option key={status}>{status}</option>)}</select>
          : <StatusBadge value={item.availabilityStatus} />}</td>
        {includeActions && <td className="px-3 py-3"><div className="flex items-center gap-1">
          <button type="button" onClick={() => { setSelected(item); setModal("details"); }} aria-label="View equipment" className="rounded border p-1.5 text-blue-700"><Eye size={14} /></button>
          {item.availabilityStatus !== "Retired" && <button type="button" onClick={() => openForm("asset", item)} aria-label="Edit equipment" className="rounded border p-1.5 text-slate-700"><Pencil size={14} /></button>}
          {item.availabilityStatus === "Available" && <button type="button" onClick={() => openForm("assignment", null, item)} className="rounded border px-2 py-1 font-semibold text-blue-700">Assign</button>}
          {item.availabilityStatus === "Assigned" && activeAssignmentFor(item) && <button type="button" onClick={() => openForm("return", activeAssignmentFor(item))} className="rounded border px-2 py-1 font-semibold text-emerald-700">Return</button>}
          {["Available", "Damaged"].includes(item.availabilityStatus) && <button type="button" onClick={() => openForm("maintenance", null, item)} aria-label="Add maintenance" className="rounded border p-1.5 text-amber-700"><Wrench size={14} /></button>}
          {item.availabilityStatus !== "Retired" && item.availabilityStatus !== "Assigned" && <button type="button" onClick={() => retire(item)} aria-label="Retire equipment" title="Retire (preserve history)" className="rounded border p-1.5 text-slate-600"><Archive size={14} /></button>}
        </div></td>}
      </tr>)}</tbody>
    </table></div> : <EmptyState>No equipment records match this view.</EmptyState>
  );

  const renderFormField = (field) => {
    const common = { name: field.name, required: field.required, value: form[field.name] ?? "", onChange: setField, className: inputClass };
    return <label key={field.name} className={`text-xs font-semibold text-slate-700 ${field.wide ? "sm:col-span-2" : ""}`}>{field.label}{field.required && <span className="text-rose-600"> *</span>}
      {field.type === "select" ? <select {...common}><option value="">Select...</option>{field.options.map((option) => <option key={option}>{option}</option>)}</select>
        : field.type === "department" ? (departmentOptions.length ? <select {...common}><option value="">Select department...</option>{departmentOptions.map((option) => <option key={option}>{option}</option>)}</select> : <input {...common} />)
          : field.type === "equipment" ? <select {...common}><option value="">{field.required ? "Select equipment..." : "Select specific equipment (optional)"}</option>{equipment.filter((item) => field.includeDamaged ? ["Available", "Damaged"].includes(item.availabilityStatus) : item.availabilityStatus === "Available").map((item) => <option key={item._id} value={item._id}>{item.equipmentId} — {item.equipmentName}</option>)}</select>
            : field.type === "textarea" ? <textarea {...common} rows={3} />
              : <input {...common} type={field.type || "text"} min={field.min} max={field.max} />}
    </label>;
  };

  const formFields = modal === "asset" ? [
    { name: "equipmentName", label: "Equipment Name", required: true },
    { name: "category", label: "Category", type: "select", options: categories, required: true },
    { name: "serialNumber", label: "Serial Number" },
    { name: "model", label: "Model" },
    { name: "manufacturer", label: "Manufacturer" },
    { name: "purchaseDate", label: "Purchase Date", type: "date" },
    { name: "purchaseCost", label: "Purchase Cost (ETB)", type: "number", min: 0 },
    { name: "supplier", label: "Supplier" },
    { name: "fundingSource", label: "Funding Source" },
    { name: "department", label: "Department", type: "department" },
    { name: "laboratory", label: "Laboratory" },
    { name: "location", label: "Location", required: true },
    { name: "condition", label: "Condition", type: "select", options: conditions, required: true },
    { name: "description", label: "Description", type: "textarea", wide: true },
  ] : modal === "assignment" ? [
    { name: "equipmentId", label: "Equipment", type: "equipment", required: true },
    { name: "assignedEmployee", label: "Researcher / Employee", required: true },
    { name: "assignedDepartment", label: "Department", type: "department", required: true },
    { name: "assignedLaboratory", label: "Laboratory" },
    { name: "assignedAt", label: "Handover Date", type: "date", required: true },
    { name: "expectedReturnDate", label: "Expected Return Date", type: "date" },
    { name: "handoverCondition", label: "Condition at Handover", type: "select", options: conditions, required: true },
    { name: "handoverNotes", label: "Handover Notes", type: "textarea", wide: true },
  ] : modal === "return" ? [
    { name: "returnedAt", label: "Return Date", type: "date", required: true },
    { name: "condition", label: "Inspected Condition", type: "select", options: returnConditions, required: true },
    { name: "inspectionNotes", label: "Inspection Notes", type: "textarea", wide: true },
  ] : modal === "maintenance" ? [
    { name: "equipmentId", label: "Equipment", type: "equipment", includeDamaged: true, required: true },
    { name: "serviceType", label: "Maintenance Type", type: "select", options: ["Repair", "Preventive Maintenance", "Calibration", "Inspection", "Other"], required: true },
    { name: "date", label: "Service Date", type: "date", required: true },
    { name: "description", label: "Description", type: "textarea", required: true, wide: true },
    { name: "cost", label: "Cost (ETB)", type: "number", min: 0 },
    { name: "performedBy", label: "Performed By" },
    { name: "notes", label: "Notes", type: "textarea", wide: true },
  ] : [
    { name: "equipment", label: "Available Equipment", type: "equipment" },
    { name: "requestedCategory", label: "Equipment Category", type: "select", options: categories, required: true },
    { name: "department", label: "Requesting Department", type: "department", required: true },
    { name: "expectedReturnDate", label: "Expected Return Date", type: "date" },
    { name: "purpose", label: "Request Purpose", type: "textarea", required: true, wide: true },
  ];

  const toolbarAction = view === "inventory" ? ["asset", "Register New Equipment"]
    : view === "assignments" ? ["assignment", "Record Handover"]
      : view === "maintenance" ? ["maintenance", "Add Maintenance Record"]
        : view === "requests" ? ["request", "Request Equipment"] : null;

  return (
    <div className="space-y-4">
      <section className="relative flex min-h-[140px] overflow-hidden rounded-xl bg-gradient-to-r from-[#073b78] via-[#0b4d91] to-[#0b4d91] text-white shadow-sm">
        <div className="relative z-10 flex items-center gap-4 px-5 py-6 sm:px-8"><FlaskConical size={42} className="shrink-0" /><div><p className="text-xl font-black sm:text-2xl">Research Equipment &amp; Resources Management</p><p className="mt-1 max-w-2xl text-xs text-blue-100 sm:text-sm">Register, assign, maintain, and monitor research equipment throughout its lifecycle.</p></div></div>
        <img src={campusImage} alt="" className="absolute inset-y-0 right-0 h-full w-[42%] object-cover" /><div className="absolute inset-0 bg-gradient-to-r from-[#073b78] via-[#073b78]/95 to-transparent" />
      </section>

      <ResearchManagementNav />
      <nav aria-label="Research equipment sections" className="overflow-x-auto rounded-lg border border-slate-200 bg-white p-1.5 shadow-sm">
        <div className="flex min-w-max gap-1">{views.map(([key, label]) => <button key={key} type="button" onClick={() => { setView(key); setSearch(""); setStatusFilter(""); setCategoryFilter(""); setDepartmentFilter(""); }} aria-current={view === key ? "page" : undefined} className={`whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold ${view === key ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{label}</button>)}
          <button type="button" onClick={() => openForm("asset")} className="whitespace-nowrap rounded-md px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50"><Plus size={14} className="mr-1 inline" />Register New Equipment</button>
        </div>
      </nav>

      {error && <div role="alert" className="rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
      {notice && <div role="status" className="rounded border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">{notice}</div>}

      {view === "dashboard" && <>
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">{cards.map(([label, value, Icon, color]) => <article key={label} className="flex min-h-[82px] items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${color}`}><Icon size={21} /></span><div><p className="text-xl font-black leading-none text-slate-900">{loading ? "—" : value}</p><p className="mt-1 text-xs font-semibold text-slate-600">{label}</p></div></article>)}</div>
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-base font-bold text-slate-900">Research Equipment &amp; Resources – Main Functions</h2><p className="mt-1 text-xs text-slate-500">Lifecycle management for laboratory, scientific, field, and research ICT assets.</p></div><button type="button" onClick={() => openForm("asset")} className="inline-flex items-center gap-2 rounded bg-emerald-700 px-3 py-2 text-xs font-bold text-white"><Plus size={14} />Register New Equipment</button></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{[
            [PackageCheck, "Register Research Equipment", "Register laboratory equipment, scientific instruments, computers, and research tools.", "inventory"],
            [ClipboardList, "Manage All Equipment", "View specifications, serial numbers, purchase details, assigned department, and location.", "inventory"],
            [Users, "Assign Equipment", "Record authorized handovers, responsible staff, department, laboratory, and expected return.", "assignments"],
            [Wrench, "Maintenance and Repair", "Track service activities, repair costs, providers, status, and maintenance history.", "maintenance"],
            [ShieldCheck, "Monitor Equipment Condition", "Track available, assigned, damaged, under-maintenance, lost, and retired assets.", "condition"],
            [CalendarClock, "Equipment Return", "Inspect returned items and update their condition and availability.", "returns"],
            [MapPin, "Equipment Location", "Review the inventory by physical location and research laboratory.", "locations"],
            [BarChart3, "Equipment Reports", "Review inventory, assignments, maintenance, and total equipment value.", "reports"],
            [ClipboardList, "Equipment Requests", "Submit and approve research equipment requests before handover.", "requests"],
          ].map(([Icon, title, description, target]) => <button type="button" key={title} onClick={() => setView(target)} className="rounded-lg border border-slate-200 p-4 text-left transition hover:border-blue-300 hover:bg-blue-50/50"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-50 text-blue-700"><Icon size={18} /></span><h3 className="mt-3 text-sm font-bold text-slate-800">{title}</h3><p className="mt-1 text-xs leading-5 text-slate-600">{description}</p></button>)}</div>
        </section>
        <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><h2 className="text-sm font-bold">Equipment Workflow</h2><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{["Register equipment", "Check availability", "Request & approve", "Handover and assign", "Return inspection"].map((step, index) => <div key={step} className="flex items-center gap-3 rounded border border-slate-100 bg-slate-50 p-3"><span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-700 text-xs font-bold text-white">{index + 1}</span><span className="text-xs font-semibold text-slate-700">{step}</span></div>)}</div></section>
      </>}

      {view !== "dashboard" && <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4"><div><h2 className="text-base font-bold text-slate-900">{visibleTitle}</h2><p className="mt-1 text-xs text-slate-500">Live equipment records and lifecycle history.</p></div><div className="flex flex-wrap items-center gap-2">
          {searchableViews.includes(view) && <label className="relative"><Search size={14} className="absolute left-3 top-2.5 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search equipment..." className="rounded border border-slate-300 py-2 pl-8 pr-3 text-xs" /></label>}
          {toolbarAction && <button type="button" onClick={() => openForm(toolbarAction[0])} className="inline-flex items-center gap-1.5 rounded bg-emerald-700 px-3 py-2 text-xs font-bold text-white"><Plus size={14} />{toolbarAction[1]}</button>}
          {view === "reports" && <button type="button" onClick={exportReport} className="rounded border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700">Export CSV</button>}
          <button type="button" onClick={load} disabled={loading} aria-label="Refresh equipment data" className="rounded border border-slate-300 p-2 text-slate-600 disabled:opacity-50"><RefreshCw size={14} className={loading ? "animate-spin" : ""} /></button>
        </div></header>

        {["inventory", "condition", "locations", "reports"].includes(view) && <div className="flex flex-wrap gap-2 border-b border-slate-200 p-3">
          <select aria-label="Filter by equipment status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Statuses</option>{equipmentStatuses.map((status) => <option key={status}>{status}</option>)}</select>
          <select aria-label="Filter by equipment category" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Categories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select>
          <select aria-label="Filter by equipment department" value={departmentFilter} onChange={(event) => setDepartmentFilter(event.target.value)} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Departments</option>{departmentOptions.map((department) => <option key={department}>{department}</option>)}</select>
          <span className="self-center text-xs text-slate-500">{visibleEquipment.length} equipment records</span>
        </div>}

        {loading ? <div className="p-10 text-center text-sm text-slate-500"><RefreshCw size={18} className="mx-auto mb-2 animate-spin" />Loading equipment records…</div> : <>
          {["inventory", "condition", "reports"].includes(view) && renderAssetTable(visibleEquipment)}
          {view === "locations" && (locations.length ? <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">{locations.map((location) => {
            const assetsAtLocation = visibleEquipment.filter((item) => item.location === location);
            return <article key={location} className="rounded-lg border border-slate-200 p-4"><h3 className="flex items-center gap-2 font-bold text-slate-800"><MapPin size={16} className="text-blue-700" />{location}</h3><p className="mt-1 text-xs text-slate-500">{assetsAtLocation.length} item{assetsAtLocation.length === 1 ? "" : "s"}</p><ul className="mt-3 space-y-2">{assetsAtLocation.map((item) => <li key={item._id} className="flex justify-between gap-2 border-t pt-2 text-xs"><span>{item.equipmentName}</span><StatusBadge value={item.availabilityStatus} /></li>)}</ul></article>;
          })}</div> : <EmptyState>No equipment locations found.</EmptyState>)}
          {view === "assignments" && (assignments.length ? <div className="overflow-x-auto"><table className="w-full min-w-[900px] text-left text-xs"><thead className="bg-slate-50"><tr>{["Assignment ID", "Equipment", "Assigned To", "Department / Lab", "Handover", "Expected Return", "Status"].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y">{assignments.map((item) => <tr key={item._id}><td className="px-3 py-3 font-semibold text-blue-800">{item.assignmentId}</td><td className="px-3 py-3">{item.equipment?.equipmentName || "—"}<div className="text-slate-500">{item.equipment?.equipmentId}</div></td><td className="px-3 py-3">{item.assignedEmployee}</td><td className="px-3 py-3">{item.assignedDepartment}<div className="text-slate-500">{item.assignedLaboratory || "—"}</div></td><td className="px-3 py-3">{dateLabel(item.assignedAt)}<div className="text-slate-500">{item.handoverCondition}</div></td><td className="px-3 py-3">{dateLabel(item.expectedReturnDate)}</td><td className="px-3 py-3">{item.status === "Active" ? <div className="space-y-2"><StatusBadge value={item.status} /><br /><button type="button" onClick={() => openForm("return", item)} className="rounded border border-emerald-200 px-2 py-1 text-emerald-700">Inspect Return</button></div> : <StatusBadge value={item.status} />}</td></tr>)}</tbody></table></div> : <EmptyState>No equipment handovers have been recorded.</EmptyState>)}
          {view === "returns" && (returns.length ? <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs"><thead className="bg-slate-50"><tr>{["Equipment", "Assignment", "Returned", "Inspected Condition", "Inspection Notes"].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y">{returns.map((item) => <tr key={item._id}><td className="px-3 py-3 font-semibold">{item.equipment?.equipmentName || "—"}<div className="text-slate-500">{item.equipment?.equipmentId}</div></td><td className="px-3 py-3">{item.assignment?.assignmentId}<div className="text-slate-500">{item.assignment?.assignedEmployee}</div></td><td className="px-3 py-3">{dateLabel(item.returnedAt)}</td><td className="px-3 py-3"><StatusBadge value={item.condition} /></td><td className="px-3 py-3">{item.inspectionNotes || "—"}</td></tr>)}</tbody></table></div> : <EmptyState>No equipment returns have been recorded.</EmptyState>)}
          {view === "maintenance" && (maintenanceRecords.length ? <div className="overflow-x-auto"><table className="w-full min-w-[950px] text-left text-xs"><thead className="bg-slate-50"><tr>{["Equipment", "Service Type", "Date", "Description", "Cost", "Performed By", "Status", "Actions"].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y">{maintenanceRecords.map((item) => <tr key={item._id}><td className="px-3 py-3 font-semibold">{item.equipment?.equipmentName || "—"}<div className="text-slate-500">{item.equipment?.equipmentId}</div></td><td className="px-3 py-3">{item.serviceType}</td><td className="px-3 py-3">{dateLabel(item.date)}</td><td className="px-3 py-3">{item.description}</td><td className="px-3 py-3">{currency(item.cost)}</td><td className="px-3 py-3">{item.performedBy || "—"}</td><td className="px-3 py-3"><StatusBadge value={item.status} /></td><td className="px-3 py-3">{!item.legacy && item.status !== "Completed" && <div className="flex gap-2">{item.status === "Open" && <button type="button" onClick={() => updateMaintenance(item, "In Progress")} className="rounded border px-2 py-1 text-blue-700">Start</button>}<button type="button" onClick={() => updateMaintenance(item, "Completed")} className="rounded border px-2 py-1 text-emerald-700">Complete</button></div>}</td></tr>)}</tbody></table></div> : <EmptyState>No maintenance records have been recorded.</EmptyState>)}
          {view === "requests" && (requests.length ? <div className="overflow-x-auto"><table className="w-full min-w-[1000px] text-left text-xs"><thead className="bg-slate-50"><tr>{["Request ID", "Requester", "Equipment", "Department", "Purpose", "Expected Return", "Status", "Decision"].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y">{requests.map((item) => <tr key={item._id}><td className="px-3 py-3 font-semibold text-blue-800">{item.requestId}</td><td className="px-3 py-3">{item.requestedBy?.name || item.requestedBy?.username || "User"}<div className="text-slate-500">{item.requestedBy?.email}</div></td><td className="px-3 py-3">{item.equipment?.equipmentName || item.requestedCategory || "General request"}</td><td className="px-3 py-3">{item.department}</td><td className="max-w-xs px-3 py-3">{item.purpose}</td><td className="px-3 py-3">{dateLabel(item.expectedReturnDate)}</td><td className="px-3 py-3"><StatusBadge value={item.status} /></td><td className="px-3 py-3">{item.status === "Pending" ? <div className="flex gap-2"><button type="button" onClick={() => decideRequest(item, "Approved")} className="rounded bg-emerald-700 px-2 py-1 text-white">Approve</button><button type="button" onClick={() => decideRequest(item, "Rejected")} className="rounded bg-rose-700 px-2 py-1 text-white">Reject</button></div> : item.status === "Approved" ? <button type="button" onClick={() => openForm("assignment", item)} className="rounded bg-blue-700 px-2 py-1 text-white">Handover</button> : item.decisionNotes || "—"}</td></tr>)}</tbody></table></div> : <EmptyState>No equipment requests are waiting for action.</EmptyState>)}
        </>}
      </section>}

      {modal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-5"><form onSubmit={save} className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-5"><div><p className="text-xs font-semibold text-teal-700">Research Equipment &amp; Resources</p><h2 className="mt-1 text-lg font-bold">{modal === "asset" ? `${editing ? "Edit" : "Register"} Equipment` : modal === "assignment" ? "Equipment Handover & Assignment" : modal === "return" ? "Return Inspection" : modal === "maintenance" ? "Maintenance & Repair Record" : "Equipment Request"}</h2><p className="mt-1 text-xs text-slate-500">{selected?.equipmentName || selected?.equipment?.equipmentName || ""}</p></div><button type="button" onClick={() => setModal("")} aria-label="Close form" className="rounded p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button></header>
        {error && <div role="alert" className="mx-5 mt-4 rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
        <div className="grid gap-4 p-5 sm:grid-cols-2">{formFields.map(renderFormField)}
          {modal === "asset" && <>
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Equipment Image<input type="file" accept=".jpg,.jpeg,.png" onChange={(event) => setImageFile(event.target.files?.[0] || null)} className="mt-1 block w-full rounded border border-slate-300 p-2 text-xs" />{editing?.equipmentImage?.originalName && <span className="mt-1 block font-normal text-slate-500">Current: {editing.equipmentImage.originalName}</span>}</label>
            <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Invoice / Warranty / Supporting Document<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setDocumentFile(event.target.files?.[0] || null)} className="mt-1 block w-full rounded border border-slate-300 p-2 text-xs" />{editing?.supportingDocument?.originalName && <span className="mt-1 block font-normal text-slate-500">Current: {editing.supportingDocument.originalName}</span>}</label>
          </>}
        </div>
        <footer className="sticky bottom-0 flex justify-end gap-2 border-t bg-white p-5"><button type="button" onClick={() => setModal("")} className="rounded border border-slate-300 px-4 py-2 text-xs font-semibold">Cancel</button><button type="submit" disabled={saving} className="rounded bg-blue-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{saving ? "Saving..." : modal === "asset" ? (editing ? "Save Changes" : "Register Equipment") : modal === "assignment" ? "Confirm Handover" : modal === "return" ? "Record Return" : modal === "maintenance" ? "Save Maintenance" : "Submit Request"}</button></footer>
      </form></div>}

      {modal === "details" && selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-5"><section role="dialog" aria-modal="true" aria-labelledby="equipment-detail-title" className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b p-5"><div><p className="text-xs font-semibold text-teal-700">{selected.equipmentId}</p><h2 id="equipment-detail-title" className="mt-1 text-lg font-bold">{selected.equipmentName}</h2></div><button type="button" onClick={() => setModal("")} aria-label="Close equipment details" className="rounded p-2 text-slate-500 hover:bg-slate-100"><X size={19} /></button></header>
        {selected.equipmentImage?.path && <img src={selected.equipmentImage.path} alt={selected.equipmentName} className="mx-auto max-h-56 max-w-full object-contain p-4" />}
        <dl className="grid gap-4 p-5 sm:grid-cols-2">{[
          ["Category", selected.category], ["Serial Number", selected.serialNumber], ["Model", selected.model], ["Manufacturer", selected.manufacturer],
          ["Purchase Date", dateLabel(selected.purchaseDate)], ["Purchase Cost", currency(selected.purchaseCost)], ["Supplier", selected.supplier],
          ["Funding Source", selected.fundingSource], ["Department", selected.department], ["Laboratory", selected.laboratory],
          ["Location", selected.location], ["Condition", selected.condition], ["Availability", selected.availabilityStatus], ["Description", selected.description],
        ].map(([label, value]) => <div key={label}><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm text-slate-800">{value || "—"}</dd></div>)}
          {selected.supportingDocument?.path && <div className="sm:col-span-2"><dt className="text-xs font-semibold text-slate-500">Supporting Document</dt><dd className="mt-1"><a href={selected.supportingDocument.path} target="_blank" rel="noreferrer" className="text-sm font-semibold text-blue-700 underline">{selected.supportingDocument.originalName || "Open document"}</a></dd></div>}
          <div className="sm:col-span-2"><dt className="text-xs font-semibold text-slate-500">Legacy Maintenance History</dt>{(selected.maintenanceHistory || []).map((item) => <dd key={item._id} className="mt-2 rounded border bg-slate-50 p-3 text-sm">{dateLabel(item.date)} — {item.description} {item.cost ? `(${currency(item.cost)})` : ""}</dd>)}{!selected.maintenanceHistory?.length && <dd className="mt-1 text-sm text-slate-500">No legacy maintenance entries.</dd>}</div>
        </dl><footer className="flex justify-end border-t p-4"><button type="button" onClick={() => setModal("")} className="rounded border px-4 py-2 text-xs">Close</button></footer>
      </section></div>}
    </div>
  );
}
