import React, { useEffect, useMemo, useState } from "react";
import { Edit3, Package, Plus, Search, Trash2 } from "lucide-react";
import API from "../../utils/api.jsx";

const tabs = ["All Materials", "Add/Register Material", "Assign Material", "Material Requests", "Return Requests", "Lost/Damaged Materials"];
const emptyForm = { name: "", category: "Ball", quantity: 1, available: 1, status: "Available", condition: "Good" };
const badgeClass = (value) => ["Available", "Good"].includes(value) ? "bg-emerald-100 text-emerald-700" : ["In Use", "Fair"].includes(value) ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-700";

export default function SportMaterials() {
  const [materials, setMaterials] = useState([]);
  const [activeTab, setActiveTab] = useState("All Materials");
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Categories");
  const [status, setStatus] = useState("All Status");
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMaterials = async () => {
    try {
      setLoading(true);
      const response = await API.get("/sport/materials");
      setMaterials(response.data?.data || []);
      setError("");
    } catch (requestError) {
      const statusCode = requestError.response?.status;
      setError(statusCode === 401 ? "Your login session has expired. Please sign in again." : statusCode === 403 ? "Your account is not authorized for Sport Materials." : requestError.response?.data?.error || "Unable to load materials from the server.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadMaterials(); }, []);

  const categories = useMemo(() => ["All Categories", ...new Set(materials.map((item) => item.category))], [materials]);
  const filtered = useMemo(() => materials.filter((item) => {
    const text = `${item.name} ${item.category} ${item.notes || ""}`.toLowerCase();
    return text.includes(search.toLowerCase()) && (category === "All Categories" || item.category === category) && (status === "All Status" || item.status === status);
  }), [materials, search, category, status]);

  const openForm = (item) => {
    setEditing(item);
    setForm(item ? { name: item.name, category: item.category, quantity: item.quantity, available: item.available ?? item.quantity, status: item.status, condition: item.condition || "Good" } : emptyForm);
    setFormOpen(true);
  };

  const save = async (event) => {
    event.preventDefault();
    const payload = { ...form, name: form.name.trim(), quantity: Number(form.quantity), available: Number(form.available) };
    try {
      const response = editing ? await API.put(`/sport/materials/${editing._id}`, payload) : await API.post("/sport/materials", payload);
      const saved = response.data?.data;
      setMaterials((current) => editing ? current.map((item) => item._id === editing._id ? saved : item) : [saved, ...current]);
      setFormOpen(false);
      setEditing(null);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || "Unable to save this material.");
    }
  };

  const remove = async (item) => {
    if (!window.confirm("Remove this material from inventory?")) return;
    try {
      await API.delete(`/sport/materials/${item._id}`);
      setMaterials((current) => current.filter((entry) => entry._id !== item._id));
    } catch (requestError) {
      setError(requestError.response?.data?.error || "Unable to remove this material.");
    }
  };

  return <main className="space-y-5">
    <header className="flex flex-wrap items-start justify-between gap-3"><div><h1 className="text-3xl font-black text-slate-900">Sport Materials</h1><p className="mt-1 text-sm text-slate-500">Manage sport materials, assignments, returns, and damaged items.</p>{error && <p className="mt-2 text-xs font-semibold text-rose-600">{error}</p>}</div><button type="button" onClick={() => openForm()} className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white"><Plus size={16} /> Add Material</button></header>
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Total Materials", materials.length], ["Available", materials.filter((item) => item.status === "Available").length], ["Material Requests", materials.filter((item) => item.status === "In Use").length], ["Low Stock", materials.filter((item) => (item.available ?? item.quantity) <= 5).length]].map(([label, value]) => <section key={label} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-2 text-3xl font-black text-slate-900">{value}</p></div><Package className="text-blue-600" size={24} /></div></section>)}</div>
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><nav className="flex flex-wrap gap-2 border-b bg-slate-50 p-3">{tabs.map((tab) => <button type="button" key={tab} onClick={() => { setActiveTab(tab); if (tab === "Add/Register Material") openForm(); }} className={`rounded-lg px-3 py-2 text-sm font-semibold ${activeTab === tab ? "bg-blue-600 text-white" : "bg-white text-slate-600"}`}>{tab}</button>)}</nav><div className="p-4"><div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"><h2 className="text-xl font-bold">{activeTab}</h2><div className="flex flex-col gap-2 sm:flex-row"><label className="relative"><Search size={15} className="absolute left-3 top-3 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search materials..." className="rounded-lg border py-2.5 pl-9 pr-3 text-sm" /></label><select value={category} onChange={(event) => setCategory(event.target.value)} className="rounded-lg border px-3 py-2.5 text-sm">{categories.map((item) => <option key={item}>{item}</option>)}</select><select value={status} onChange={(event) => setStatus(event.target.value)} className="rounded-lg border px-3 py-2.5 text-sm"><option>All Status</option><option>Available</option><option>In Use</option><option>Maintenance</option><option>Damaged</option><option>Lost</option></select></div></div><div className="overflow-x-auto rounded-lg border"><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50"><tr>{["Material", "Code / ID", "Type", "Quantity", "Available", "Status", "Condition", "Action"].map((head) => <th className="border-b p-3 font-semibold" key={head}>{head}</th>)}</tr></thead><tbody>{loading ? <tr><td colSpan="8" className="p-10 text-center text-slate-500">Loading materials...</td></tr> : filtered.map((item) => <tr className="border-b hover:bg-blue-50/30" key={item._id}><td className="p-3 font-bold">{item.name}</td><td className="p-3">{String(item._id).slice(-8).toUpperCase()}</td><td className="p-3">{item.category}</td><td className="p-3 font-semibold">{item.quantity}</td><td className="p-3 font-semibold">{item.available ?? item.quantity}</td><td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badgeClass(item.status)}`}>{item.status}</span></td><td className="p-3"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${badgeClass(item.condition || "Good")}`}>{item.condition || "Good"}</span></td><td className="p-3"><button type="button" onClick={() => openForm(item)} className="mr-2 inline-flex items-center gap-1 rounded border px-2.5 py-1.5 text-xs"><Edit3 size={13} /> Edit</button><button type="button" onClick={() => remove(item)} className="inline-flex items-center gap-1 rounded border border-rose-200 px-2.5 py-1.5 text-xs text-rose-600"><Trash2 size={13} /> Remove</button></td></tr>)}{!loading && !filtered.length && <tr><td colSpan="8" className="p-10 text-center text-slate-500">No materials found.</td></tr>}</tbody></table></div></div></section>
    {formOpen && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"><form onSubmit={save} className="w-full max-w-lg space-y-4 rounded-xl bg-white p-6 shadow-2xl"><div className="flex justify-between"><h2 className="text-lg font-bold">{editing ? "Edit Material" : "Register Material"}</h2><button type="button" onClick={() => setFormOpen(false)}>X</button></div><input required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Material name" className="w-full rounded-lg border p-2.5" /><div className="grid gap-3 sm:grid-cols-2"><select value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} className="rounded-lg border p-2.5"><option>Ball</option><option>Clothing</option><option>Mat</option><option>Equipment</option></select><input type="number" min="0" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: event.target.value })} className="rounded-lg border p-2.5" /></div><div className="grid gap-3 sm:grid-cols-2"><input type="number" min="0" value={form.available} onChange={(event) => setForm({ ...form, available: event.target.value })} className="rounded-lg border p-2.5" /><select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} className="rounded-lg border p-2.5"><option>Available</option><option>In Use</option><option>Maintenance</option><option>Damaged</option><option>Lost</option></select></div><select value={form.condition} onChange={(event) => setForm({ ...form, condition: event.target.value })} className="w-full rounded-lg border p-2.5"><option>Good</option><option>Fair</option><option>Damaged</option></select><div className="flex justify-end gap-2"><button type="button" onClick={() => setFormOpen(false)} className="rounded-lg border px-4 py-2">Cancel</button><button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white">Save Material</button></div></form></div>}
  </main>;
}
