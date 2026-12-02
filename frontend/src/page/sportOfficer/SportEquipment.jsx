import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Edit3, PackageCheck, PackageOpen, RefreshCw, Search, ShieldCheck, Trash2 } from "lucide-react";
import API from "../../utils/api.jsx";

const tabs = ["All Equipment", "Add/Register Equipment", "Assign Equipment", "Equipment Requests", "Return Requests", "Lost/Damaged Equipment"];
const equipmentOptions = {
  Football: ["Football Ball", "Football Boots", "Goalkeeper Gloves"],
  Basketball: ["Basketball", "Basketball Hoop", "Basketball Net"],
  Volleyball: ["Volleyball", "Volleyball Net"],
  Tennis: ["Tennis Racket", "Tennis Ball"],
  "Table Tennis": ["Table Tennis Racket", "Table Tennis Ball"],
  Badminton: ["Badminton Racket", "Shuttlecock"],
  Athletics: ["Javelin", "Discus", "Shot Put"],
  "Gym & Fitness": ["Dumbbell", "Treadmill"],
  Boxing: ["Boxing Gloves", "Punching Bag"],
  "Sports Uniform & Clothing": ["Jersey", "Shorts"],
  "Sports Shoes": ["Football Shoes", "Running Shoes"],
  "Protective Equipment": ["Shin Guard", "Knee Pad"],
  "Sports Facility Equipment": ["Goal Post", "Scoreboard"],
};
const equipmentCategories = Object.keys(equipmentOptions);
const blankEquipment = { name: "", category: equipmentCategories[0], quantity: 1, available: 1, status: "Available", condition: "Good", notes: "" };
const blankAssignment = { equipmentId: "", employeeId: "", quantity: 1, condition: "Good", assignedDate: new Date().toISOString().slice(0, 10), remarks: "", requestId: "" };
const messageOf = (error, fallback) => error.response?.data?.error || error.response?.data?.message || fallback;
const personName = (item) => item?.userId?.name || item?.name || "Unknown employee";
const personId = (item) => item?.employeeId || item?.userId?.employeeId || "N/A";
const Badge = ({ value }) => <span className="rounded-full bg-slate-100 px-2 py-1 text-[11px] font-semibold text-slate-700">{value || "N/A"}</span>;

export default function SportEquipment() {
  const [tab, setTab] = useState(tabs[0]);
  const [equipment, setEquipment] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [requests, setRequests] = useState([]);
  const [materialRequests, setMaterialRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [equipmentForm, setEquipmentForm] = useState(blankEquipment);
  const [assignmentForm, setAssignmentForm] = useState(blankAssignment);
  const [returnInspection, setReturnInspection] = useState({ assignmentId: "", status: "Returned", condition: "Good", repairReplacementCost: "0", remarks: "" });
  const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = async () => {
    try {
      setLoading(true);
      const [inventory, assigned, clearance, employeeList, materialRequestList] = await Promise.all([API.get("/sport/equipment"), API.get("/sport/equipment/assignments"), API.get("/sport/requests"), API.get("/employee"), API.get("/sport/equipment/material-requests")]);
      setEquipment(inventory.data?.data || []);
      setAssignments(assigned.data?.data || []);
      setRequests((clearance.data?.data || []).filter((item) => item.clearanceType === "Equipment" || item.equipment));
      setMaterialRequests(materialRequestList.data?.data || []);
      setEmployees(employeeList.data?.employees || employeeList.data?.data || []);
      setError("");
    } catch (loadError) {
      setError(messageOf(loadError, "Unable to load sport equipment data."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filteredEquipment = useMemo(() => equipment.filter((item) => `${item.name} ${item.category} ${item.notes || ""}`.toLowerCase().includes(search.toLowerCase())), [equipment, search]);
  const filteredAssignments = useMemo(() => assignments.filter((item) => `${item.equipment?.name || ""} ${personName(item.employee)} ${personId(item.employee)}`.toLowerCase().includes(search.toLowerCase())), [assignments, search]);

  const saveEquipment = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      const payload = { ...equipmentForm, quantity: Number(equipmentForm.quantity), available: Number(equipmentForm.available) };
      const response = editing ? await API.put(`/sport/equipment/${editing._id}`, payload) : await API.post("/sport/equipment", payload);
      setEquipment((current) => editing ? current.map((item) => item._id === editing._id ? response.data.data : item) : [response.data.data, ...current]);
      setEquipmentForm(blankEquipment); setEditing(null); setTab(tabs[0]);
    } catch (saveError) { setError(messageOf(saveError, "Unable to save equipment.")); } finally { setSaving(false); }
  };
  const removeEquipment = async (item) => {
    if (!window.confirm(`Remove ${item.name} from inventory?`)) return;
    try { await API.delete(`/sport/equipment/${item._id}`); setEquipment((current) => current.filter((entry) => entry._id !== item._id)); }
    catch (removeError) { setError(messageOf(removeError, "Unable to remove equipment.")); }
  };
  const assignEquipment = async (event) => {
    event.preventDefault();
    try { setSaving(true); const requestId = assignmentForm.requestId; await API.post("/sport/equipment/assign", { ...assignmentForm, quantity: Number(assignmentForm.quantity) }); setAssignmentForm(blankAssignment); await load(); setTab(requestId ? tabs[3] : tabs[4]); }
    catch (assignError) { setError(messageOf(assignError, "Unable to assign equipment.")); } finally { setSaving(false); }
  };
  const decideRequest = async (request, decision) => {
    try { setSaving(true); await API.put(`/sport/requests/${request._id}/decision`, { decision, comments: `Equipment request ${decision.toLowerCase()} by Sport Directorate.` }); await load(); }
    catch (requestError) { setError(messageOf(requestError, "Unable to update equipment request.")); } finally { setSaving(false); }
  };
  const decideMaterialRequest = async (request, decision) => {
    try { setSaving(true); await API.put(`/sport/equipment/material-requests/${request._id}`, { decision, comments: decision === "Returned" ? "Returned by Sport Directorate for correction." : "" }); await load(); }
    catch (requestError) { setError(messageOf(requestError, "Unable to update Sport material request.")); } finally { setSaving(false); }
  };
  const startMaterialRequestAssignment = (request) => {
    const employeeId = request.employeeId?._id || request.employee?._id;
    const requestedName = String(request.materialName || "").trim().toLowerCase();
    const quantity = Number(request.quantity || 1);
    const requestedEquipment = equipment.find((item) => String(item.name || "").trim().toLowerCase() === requestedName && Number(item.available || 0) >= quantity);
    if (!employeeId) { setError("The employee on this Sport request could not be identified."); return; }
    if (!requestedEquipment) { setError(`No available Sport equipment matches ${request.materialName || "this request"} in the requested quantity.`); return; }
    setError("");
    setAssignmentForm({ ...blankAssignment, employeeId: String(employeeId), equipmentId: requestedEquipment._id, quantity, requestId: request._id });
    setTab(tabs[2]);
  };
  const recordReturn = async (assignment) => {
    setError("");
    setReturnInspection({
      assignmentId: assignment._id,
      status: "Returned",
      condition: ["New", "Good","Lost", "Fair", "Damaged"].includes(assignment.condition) ? assignment.condition : "Good",
      repairReplacementCost: String(assignment.repairReplacementCost || 0),
      remarks: assignment.remarks || "",
    });
  };
  const submitReturnInspection = async (event) => {
    event.preventDefault();
    if (!returnInspection.assignmentId) return;
    const cost = Number(returnInspection.repairReplacementCost || 0);
    if (!returnInspection.remarks.trim()) {
      setError("Inspection note is required.");
      return;
    }
    if (["Damaged", "Lost"].includes(returnInspection.status) && (!Number.isFinite(cost) || cost <= 0)) {
      setError("Enter a positive repair or replacement cost for damaged or lost equipment.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      await API.put(`/sport/equipment/assignments/${returnInspection.assignmentId}/return`, {
        status: returnInspection.status,
        condition: returnInspection.condition,
        repairReplacementCost: cost,
        remarks: returnInspection.remarks.trim(),
      });
      setReturnInspection({ assignmentId: "", status: "Returned", condition: "Good", repairReplacementCost: "0", remarks: "" });
      await load();
    } catch (returnError) {
      setError(messageOf(returnError, "Unable to record equipment return."));
    } finally {
      setSaving(false);
    }
  };

  const content = () => {
    if (loading) return <p className="p-10 text-center text-sm text-slate-500"><RefreshCw className="mr-2 inline animate-spin" size={16} />Loading equipment records...</p>;
    if (tab === tabs[0]) return <EquipmentTable items={filteredEquipment} edit={(item) => { setEditing(item); setEquipmentForm(item); setTab(tabs[1]); }} remove={removeEquipment} />;
    if (tab === tabs[1]) return <EquipmentForm form={equipmentForm} setForm={setEquipmentForm} editing={editing} saving={saving} submit={saveEquipment} cancel={() => { setEditing(null); setEquipmentForm(blankEquipment); setTab(tabs[0]); }} />;
    if (tab === tabs[2]) return <AssignmentForm form={assignmentForm} setForm={setAssignmentForm} equipment={equipment.filter((item) => item.available > 0)} employees={employees} saving={saving} submit={assignEquipment} />;
    if (tab === tabs[3]) return <div className="space-y-6"><section><h3 className="mb-3 font-bold">Sport Clearance Equipment Requests</h3><RequestTable requests={requests} saving={saving} decide={decideRequest} /></section><section><h3 className="mb-3 font-bold">My Materials Requests</h3><SportMaterialRequestTable requests={materialRequests} saving={saving} decide={decideMaterialRequest} assign={startMaterialRequestAssignment} /></section></div>;
    if (tab === tabs[4]) {
      const returnRows = filteredAssignments.filter((item) => item.status === "Assigned");
      const selectedAssignment = assignments.find((item) => item._id === returnInspection.assignmentId);
      return <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21.5rem]">
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{["Equipment", "Employee", "Quantity", "Condition", "Date", "Status", "Action"].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {returnRows.length ? returnRows.map((item) => <tr key={item._id} className={returnInspection.assignmentId === item._id ? "bg-blue-50" : "hover:bg-blue-50/50"}>
                <td className="px-3 py-3 font-semibold">{item.equipment?.name || "Sport equipment"}</td>
                <td className="px-3 py-3 font-medium">{personName(item.employee)}<span className="block text-xs text-slate-500">{personId(item.employee)}</span></td>
                <td className="px-3 py-3">{item.quantity}</td>
                <td className="px-3 py-3">{item.condition || "N/A"}</td>
                <td className="px-3 py-3">{item.assignedDate ? new Date(item.assignedDate).toLocaleDateString() : "N/A"}</td>
                <td className="px-3 py-3"><Badge value={item.status} /></td>
                <td className="px-3 py-3"><button type="button" onClick={() => recordReturn(item)} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">Inspect</button></td>
              </tr>) : <tr><td colSpan="7" className="p-10 text-center text-slate-500">No active equipment return requests.</td></tr>}
            </tbody>
          </table>
        </div>
        <form onSubmit={submitReturnInspection} className="h-fit space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4"><span className="rounded-lg bg-blue-50 p-2 text-blue-600"><CheckCircle2 size={20} /></span><h2 className="text-xl font-bold">Equipment Inspection</h2></div>
          {selectedAssignment ? <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600"><strong className="block text-slate-800">{selectedAssignment.equipment?.name || "Sport equipment"} · {selectedAssignment.equipment?.category || "No category"}</strong><span>{personName(selectedAssignment.employee)} · Qty {selectedAssignment.quantity}</span></div> : <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">Select Inspect from a return request.</p>}
          <fieldset disabled={!returnInspection.assignmentId || saving} className="space-y-5 disabled:opacity-60">
            <label className="block space-y-1.5 text-sm font-medium text-slate-700"><span>Return Status *</span><select className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" value={returnInspection.status} onChange={(event) => setReturnInspection({ ...returnInspection, status: event.target.value })}><option>Returned</option><option>Damaged</option><option>Lost</option></select></label>
            <label className="block space-y-1.5 text-sm font-medium text-slate-700"><span>Condition *</span><select className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" value={returnInspection.condition} onChange={(event) => setReturnInspection({ ...returnInspection, condition: event.target.value })}><option>New</option><option>Good</option><option>Fair</option><option>Damaged</option></select></label>
            <label className="block space-y-1.5 text-sm font-medium text-slate-700"><span>Repair / Replacement Cost (ETB) *</span><input type="number" min="0" step="0.01" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" value={returnInspection.repairReplacementCost} onChange={(event) => setReturnInspection({ ...returnInspection, repairReplacementCost: event.target.value })} /></label>
            <label className="block space-y-1.5 text-sm font-medium text-slate-700"><span>Inspection Note *</span><textarea rows="3" className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" value={returnInspection.remarks} onChange={(event) => setReturnInspection({ ...returnInspection, remarks: event.target.value })} /></label>
            <button type="submit" disabled={!returnInspection.assignmentId || saving} className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{saving ? "Saving..." : "Accept Return / Save Inspection"}</button>
          </fieldset>
        </form>
      </section>;
    }
    const rows = filteredAssignments.filter((item) => tab === tabs[4] ? item.status === "Assigned" : ["Lost", "Damaged"].includes(item.status));
    return <AssignmentTable rows={rows} returnItem={tab === tabs[4] ? recordReturn : null} empty={tab === tabs[4] ? "No active equipment assignments." : "No lost or damaged equipment records."} />;
  };

  return <div className="space-y-5"><header className="flex items-center justify-between gap-3"><div><h1 className="text-3xl font-black">Sport Equipment</h1><p className="mt-1 text-sm text-slate-500">Live inventory, assignments, requests, returns, and issue records.</p></div><button type="button" onClick={load} className="inline-flex items-center gap-2 rounded border bg-white px-3 py-2 text-xs font-semibold"><RefreshCw size={14} /> Refresh</button></header>{error && <div className="rounded border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}<div className="grid gap-4 sm:grid-cols-3">{[["Total Equipment", equipment.length, PackageOpen], ["Available Units", equipment.reduce((sum, item) => sum + Number(item.available || 0), 0), PackageCheck], ["Assigned Records", assignments.filter((item) => item.status === "Assigned").length, ShieldCheck]].map(([label, value, Icon]) => <section key={label} className="rounded-xl border bg-white p-4 shadow-sm"><p className="text-xs font-semibold uppercase text-slate-500">{label}</p><div className="mt-2 flex items-center justify-between"><p className="text-3xl font-black">{value}</p><Icon className="text-blue-600" size={24} /></div></section>)}</div><section className="overflow-hidden rounded-xl border bg-white shadow-sm"><nav className="flex flex-wrap gap-2 border-b bg-slate-50 p-3">{tabs.map((item) => <button type="button" key={item} onClick={() => { setTab(item); if (item === tabs[1]) { setEditing(null); setEquipmentForm(blankEquipment); } }} className={`rounded px-3 py-2 text-xs font-semibold ${tab === item ? "bg-blue-600 text-white" : "bg-white text-slate-600"}`}>{item}</button>)}</nav><div className="p-4"><div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-xl font-bold">{tab}</h2>{[tabs[0], tabs[4], tabs[5]].includes(tab) && <label className="relative"><Search size={14} className="absolute left-3 top-3 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search equipment or employee" className="rounded border py-2 pl-8 pr-3 text-sm" /></label>}</div>{content()}</div></section></div>;
}

function EquipmentTable({ items, edit, remove }) { return <Table headers={["Equipment", "Category", "Quantity", "Available", "Status", "Condition", "Action"]}>{items.length ? items.map((item) => <tr key={item._id} className="border-b"><td className="p-3 font-semibold">{item.name}</td><td className="p-3">{item.category}</td><td className="p-3">{item.quantity}</td><td className="p-3">{item.available}</td><td className="p-3"><Badge value={item.status} /></td><td className="p-3"><Badge value={item.condition} /></td><td className="p-3"><button type="button" onClick={() => edit(item)} className="mr-2 inline-flex items-center gap-1 rounded border px-2 py-1 text-xs"><Edit3 size={12} /> Edit</button><button type="button" onClick={() => remove(item)} className="inline-flex items-center gap-1 rounded border border-rose-200 px-2 py-1 text-xs text-rose-600"><Trash2 size={12} /> Remove</button></td></tr>) : <Empty text="No equipment found." />}</Table>; }
function AssignmentTable({ rows, returnItem, empty }) { return <Table headers={["Equipment", "Employee", "Quantity", "Condition", "Date", "Status", "Action"]}>{rows.length ? rows.map((item) => <tr key={item._id} className="border-b"><td className="p-3 font-semibold">{item.equipment?.name}</td><td className="p-3">{personName(item.employee)}<span className="block text-xs text-slate-400">{personId(item.employee)}</span></td><td className="p-3">{item.quantity}</td><td className="p-3">{item.condition}</td><td className="p-3">{new Date(item.assignedDate).toLocaleDateString()}</td><td className="p-3"><Badge value={item.status} /></td><td className="p-3">{returnItem && <button type="button" onClick={() => returnItem(item)} className="rounded bg-blue-600 px-2 py-1 text-xs font-semibold text-white">Record Return</button>}</td></tr>) : <Empty text={empty} />}</Table>; }
function RequestTable({ requests, saving, decide }) { return <Table headers={["Employee", "Equipment", "Quantity", "Reason", "Status", "Action"]}>{requests.length ? requests.map((item) => <tr key={item._id} className="border-b"><td className="p-3 font-semibold">{item.employee?.name || "N/A"}</td><td className="p-3">{item.equipment?.name || "Equipment request"}</td><td className="p-3">{item.equipment?.quantity || "-"}</td><td className="p-3">{item.reason || "-"}</td><td className="p-3"><Badge value={item.status || "Pending"} /></td><td className="p-3"><button type="button" disabled={saving} onClick={() => decide(item, "Approved")} className="mr-2 rounded bg-emerald-600 px-2 py-1 text-xs font-semibold text-white">Approve</button><button type="button" disabled={saving} onClick={() => decide(item, "Returned")} className="rounded border border-rose-300 px-2 py-1 text-xs font-semibold text-rose-700">Return</button></td></tr>) : <Empty text="No equipment requests found." />}</Table>; }
function SportMaterialRequestTable({ requests, saving, decide, assign }) { return <Table headers={["Employee", "Employee ID", "Department", "Equipment", "Quantity", "Purpose", "Status", "Action"]}>{requests.length ? requests.map((item) => <tr key={item._id} className="border-b"><td className="p-3 font-semibold">{item.employee?.name || "Unknown employee"}</td><td className="p-3">{item.employee?.employeeId || "N/A"}</td><td className="p-3">{item.employee?.department || item.department}</td><td className="p-3">{item.materialName}</td><td className="p-3">{item.quantity}</td><td className="p-3">{item.purpose || "-"}</td><td className="p-3"><Badge value={item.status} /></td><td className="p-3">{item.status === "Pending" ? <div className="flex gap-2"><button type="button" disabled={saving} onClick={() => decide(item, "Approved")} className="rounded bg-emerald-600 px-2 py-1 text-xs font-semibold text-white">Approve</button><button type="button" disabled={saving} onClick={() => decide(item, "Returned")} className="rounded border border-rose-300 px-2 py-1 text-xs font-semibold text-rose-700">Return</button></div> : item.status === "Approved" ? <button type="button" disabled={saving} onClick={() => assign(item)} className="rounded bg-blue-600 px-2 py-1 text-xs font-semibold text-white">Assign</button> : <span className="text-xs text-slate-500">{item.status}</span>}</td></tr>) : <Empty text="No Sport material requests found." />}</Table>; }
function EquipmentForm({ form, setForm, editing, saving, submit, cancel }) { const names = equipmentOptions[form.category] || []; return <form onSubmit={submit} className="grid gap-4 md:grid-cols-2"><Field label="Category"><select required value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value, name: equipmentOptions[event.target.value][0] })} className="input">{equipmentCategories.map((category) => <option key={category}>{category}</option>)}</select></Field><Field label="Equipment Name"><select required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} className="input"><option value="">Select equipment name</option>{names.map((name) => <option key={name}>{name}</option>)}</select></Field><Field label="Quantity"><input required min="0" type="number" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} className="input" /></Field><Field label="Available"><input required min="0" type="number" value={form.available} onChange={(event) => setForm({ ...form, available: event.target.value })} className="input" /></Field><Field label="Status"><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="input"><option>Available</option><option>In Use</option><option>Maintenance</option><option>Damaged</option><option>Lost</option></select></Field><Field label="Condition"><select value={form.condition} onChange={(event) => setForm({ ...form, condition: event.target.value })} className="input"><option>New</option><option>Good</option><option>Fair</option><option>Damaged</option></select></Field><Field label="Notes"><textarea value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} className="input" /></Field><div className="flex items-end justify-end gap-2"><button type="button" onClick={cancel} className="rounded border px-4 py-2 text-sm">Cancel</button><button disabled={saving} className="rounded bg-blue-600 px-4 py-2 text-sm font-semibold text-white">{editing ? "Update Equipment" : "Register Equipment"}</button></div></form>; }
function AssignmentForm({ form, setForm, equipment, employees, saving, submit }) { return <form onSubmit={submit} className="grid gap-4 md:grid-cols-2"><Field label="Equipment"><select required value={form.equipmentId} onChange={(event) => setForm({ ...form, equipmentId: event.target.value })} className="input"><option value="">Select Equipment</option>{equipment.map((item) => <option key={item._id} value={item._id}>{item.name} ({item.available})</option>)}</select></Field><Field label="Employee"><select required value={form.employeeId} onChange={(event) => setForm({ ...form, employeeId: event.target.value })} className="input"><option value="">Select Employee</option>{employees.map((item) => <option key={item._id} value={item._id}>{personId(item)} - {personName(item)}</option>)}</select></Field><Field label="Quantity"><input required min="1" type="number" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} className="input" /></Field><Field label="Assigned Date"><input required type="date" value={form.assignedDate} onChange={(event) => setForm({ ...form, assignedDate: event.target.value })} className="input" /></Field><Field label="Condition"><select value={form.condition} onChange={(event) => setForm({ ...form, condition: event.target.value })} className="input"><option>New</option><option>Good</option><option>Fair</option></select></Field><Field label="Remarks"><textarea value={form.remarks} onChange={(event) => setForm({ ...form, remarks: event.target.value })} className="input" /></Field><div className="md:col-span-2 flex justify-end"><button disabled={saving} className="inline-flex items-center gap-2 rounded bg-emerald-600 px-4 py-2 text-sm font-semibold text-white"><ShieldCheck size={15} /> Assign Equipment</button></div></form>; }
function Field({ label, children }) { return <label className="block text-sm font-medium">{label}<span className="mt-1 block">{children}</span></label>; }
function Table({ headers, children }) { return <div className="overflow-x-auto rounded border"><table className="w-full min-w-[800px] text-left text-sm"><thead className="bg-slate-50"><tr>{headers.map((header) => <th key={header} className="border-b p-3 font-semibold">{header}</th>)}</tr></thead><tbody>{children}</tbody></table></div>; }
function Empty({ text }) { return <tr><td colSpan="7" className="p-10 text-center text-slate-500">{text}</td></tr>; }
