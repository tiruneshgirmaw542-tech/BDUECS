import React, { useEffect, useMemo, useState } from 'react';
import { Check, ClipboardCheck, Edit3, Eye, Hammer, Package, Plus, RefreshCw, Search, Send, Trash2, Wrench, X } from 'lucide-react';
import api from '../../utils/api';

const tabs = ['All Assets', 'Add/Register Asset', 'Asset Requests', 'Assign Asset', 'Return Requests', 'Maintenance', 'Disposal'];
const categories = ['Computer', 'Furniture', 'Equipment', 'Office Equipment', 'Other'];
const assetNameOptions = ['Desk', 'Chair', 'Table', 'Cabinet', 'Office Equipment'];
const conditions = ['New', 'Good', 'Fair', 'Damaged', 'Beyond Repair'];
const locations = ['Property Store', 'Office', 'Computer Lab', 'Department Office', 'Other'];
const today = new Date().toISOString().slice(0, 10);
const emptyForm = { _id: '', assetName: '', assetType: 'Computer', serialNumber: '', quantity: 1, registrationDate: today, condition: 'Good', location: 'Property Store', campus: 'Property Store', description: '' };

const badge = (value) => {
  const color = { Available: 'bg-cyan-50 text-cyan-700', Assigned: 'bg-emerald-50 text-emerald-700', 'Partially Assigned': 'bg-teal-50 text-teal-700', Pending: 'bg-amber-50 text-amber-700', Approved: 'bg-blue-50 text-blue-700', Rejected: 'bg-rose-50 text-rose-700', Returned: 'bg-sky-50 text-sky-700', Damaged: 'bg-orange-50 text-orange-700', Lost: 'bg-rose-50 text-rose-700', Maintenance: 'bg-violet-50 text-violet-700', 'Under Maintenance': 'bg-violet-50 text-violet-700', Retired: 'bg-slate-200 text-slate-700', Disposed: 'bg-slate-300 text-slate-800' }[value] || 'bg-slate-100 text-slate-700';
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>{value || 'N/A'}</span>;
};

const Field = ({ label, children }) => <label className="block space-y-1 text-sm font-medium text-slate-700"><span>{label}</span>{children}</label>;
const inputClass = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100';
const formatRequestDate = (value) => {
  if (!value) return 'N/A';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'N/A' : date.toLocaleDateString('en-US');
};

export default function PropertyAssetManagement() {
  const [tab, setTab] = useState('All Assets');
  const [assets, setAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [requests, setRequests] = useState([]);
  const [returns, setReturns] = useState([]);
  const [returnRequest, setReturnRequest] = useState(null);
  const [returnRemark, setReturnRemark] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [assignment, setAssignment] = useState({ employeeId: '', assetId: '', quantity: 1, condition: 'Good', assignedDate: new Date().toISOString().slice(0, 10), requestId: '' });
  const [inspection, setInspection] = useState({ id: '', returnStatus: 'Returned', condition: 'Good', repairReplacementCost: 0, officerRemarks: '' });
  const [maintenance, setMaintenance] = useState({ id: '', problem: '', cost: 0, status: 'Under Maintenance' });
  const [disposal, setDisposal] = useState({ id: '', condition: 'Beyond Repair', reason: '', status: 'Pending Approval' });
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [assetResult, employeeResult, requestResult, returnResult] = await Promise.allSettled([
        api.get('/property/asset-register').catch(() => api.get('/property/assets')), api.get('/employee'), api.get('/property/asset-requests'), api.get('/property/return-requests'),
      ]);
      setAssets(assetResult.status === 'fulfilled' ? assetResult.value.data?.assets || [] : []);
      setEmployees(employeeResult.status === 'fulfilled' ? employeeResult.value.data?.employees || [] : []);
      setRequests(requestResult.status === 'fulfilled' ? requestResult.value.data?.requests || [] : []);
      setReturns(returnResult.status === 'fulfilled' ? returnResult.value.data?.requests || [] : []);
      const failedResult = [assetResult, employeeResult, requestResult, returnResult].find((result) => result.status === 'rejected');
      if (failedResult) {
        const requestError = failedResult.reason;
        const endpoint = requestError.config?.url || 'property data';
        setError(`${endpoint}: ${requestError.response?.data?.message || requestError.response?.data?.error || requestError.message || 'request failed'}`);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to load property data.');
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);
  const visibleAssets = useMemo(() => assets.filter((asset) => `${asset.assetName} ${asset.serialNumber} ${asset.assetType} ${asset.status}`.toLowerCase().includes(search.toLowerCase())), [assets, search]);
  const availableAssets = assets.filter((asset) => Number(asset.availableQty ?? asset.quantity ?? 1) > 0 && !['Retired', 'Disposed', 'Lost', 'Damaged', 'Under Maintenance'].includes(asset.status));
  const notify = (text) => { setMessage(text); setError(''); window.setTimeout(() => setMessage(''), 3500); };
  const updateForm = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const saveAsset = async (event) => {
    event.preventDefault(); setSaving(true); setError('');
    try {
      if (form.assetName.trim().length < 2) throw new Error('Asset name must contain at least 2 characters.');
      if (!/^[A-Z0-9]+(?:[-_][A-Z0-9]+)*$/i.test(form.serialNumber.trim())) throw new Error('Asset number can contain letters, numbers, hyphens, and underscores only.');
      if (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 1) throw new Error('Quantity must be a positive integer.');
      const location = String(form.campus || form.location || '').trim();
      if (!location) throw new Error('Location is required.');
      const payload = { ...form, location, campus: location, quantity: Number(form.quantity), availableQty: Number(form.quantity) };
      if (form._id) await api.put(`/asset/${form._id}`, payload); else await api.post('/asset/add', payload);
      setForm(emptyForm); setTab('All Assets'); notify(form._id ? 'Asset updated successfully.' : 'Asset registered successfully.'); await load();
    } catch (requestError) { setError(requestError.response?.data?.message || requestError.response?.data?.error || requestError.message || 'Unable to save asset.'); } finally { setSaving(false); }
  };

  const decideRequest = async (request, status, remarks = '') => {
    setSaving(true);
    try { await api.put(`/property/asset-requests/${request._id}`, { status, remarks }); notify(`Request ${status.toLowerCase()} successfully.`); setReturnRequest(null); setReturnRemark(''); await load(); }
    catch (requestError) { setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to update request.'); }
    finally { setSaving(false); }
  };

  const submitReturnRequest = async () => {
    if (!returnRequest || !returnRemark.trim()) {
      setError('Return remark is required.');
      return;
    }
    await decideRequest(returnRequest, 'Returned', returnRemark.trim());
  };

  const startRequestAssignment = (request) => {
    const employeeId = request.employeeId?._id || request.employeeId || '';
    if (!employeeId) {
      setError('Unable to identify the employee for this request.');
      return;
    }
    setAssignment((current) => ({ ...current, employeeId, requestId: request._id }));
    setError('');
    setTab('Assign Asset');
  };

  const assignAsset = async (event) => {
    event.preventDefault(); setSaving(true);
    try { await api.post('/property/asset-assignments', { ...assignment, quantity: Number(assignment.quantity) }); setAssignment({ employeeId: '', assetId: '', quantity: 1, condition: 'Good', assignedDate: new Date().toISOString().slice(0, 10), requestId: '' }); notify('Asset assigned successfully.'); await load(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Unable to assign asset.'); } finally { setSaving(false); }
  };

  const inspectReturn = async (event) => {
    event.preventDefault(); setSaving(true);
    try { await api.put(`/property/return-requests/${inspection.id}/inspect`, inspection); notify('Return inspection saved.'); setInspection({ id: '', returnStatus: 'Returned', condition: 'Good', repairReplacementCost: 0, officerRemarks: '' }); await load(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Unable to inspect return.'); } finally { setSaving(false); }
  };

  const saveMaintenance = async (event) => {
    event.preventDefault(); setSaving(true);
    try { await api.put(`/property/assets/${maintenance.id}/maintenance`, maintenance); notify('Maintenance status updated.'); setMaintenance({ id: '', problem: '', cost: 0, status: 'Under Maintenance' }); await load(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Unable to update maintenance.'); } finally { setSaving(false); }
  };

  const submitDisposal = async (event) => {
    event.preventDefault(); setSaving(true);
    try { await api.post(`/property/assets/${disposal.id}/disposal`, disposal); notify('Disposal submitted for approval.'); setDisposal({ id: '', condition: 'Beyond Repair', reason: '', status: 'Pending Approval' }); await load(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Unable to submit disposal.'); } finally { setSaving(false); }
  };

  const approveDisposal = async (assetId, status = 'Disposed') => {
    try { await api.put(`/property/assets/${assetId}/disposal`, { status }); notify(`Asset marked ${status.toLowerCase()}.`); await load(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Unable to approve disposal.'); }
  };

  const deleteAsset = async (asset) => {
    if (!window.confirm(`Delete ${asset.assetName} (${asset.serialNumber})?`)) return;
    try { await api.delete(`/asset/${asset._id}`); notify('Asset deleted successfully.'); await load(); }
    catch (requestError) { setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to delete asset.'); }
  };

  const editAsset = (asset) => { const location = asset.location || asset.campus || 'Property Store'; setForm({ ...emptyForm, ...asset, _id: asset._id, location, campus: location, quantity: asset.quantity || 1, registrationDate: new Date(asset.registrationDate || asset.createdAt || today).toISOString().slice(0, 10) }); setTab('Add/Register Asset'); };
  const chosenReturn = returns.find((item) => item._id === inspection.id);
  const chosenMaintenance = assets.find((item) => item._id === maintenance.id);
  const chosenDisposal = assets.find((item) => item._id === disposal.id);

  return <div className="min-h-full bg-slate-50 p-4 text-slate-900 sm:p-6">
    <div className="mx-auto max-w-[1500px] space-y-5">
      <header className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center"><div><h1 className="text-2xl font-black">Property Assets</h1></div><button type="button" onClick={load} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50"><RefreshCw size={16} /> Refresh</button></header>
      {error && <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>{error}</span><button type="button" onClick={() => setError('')}><X size={16} /></button></div>}
      {message && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</div>}
      <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm">{tabs.map((item) => <button key={item} type="button" onClick={() => setTab(item)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ${tab === item ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{item}</button>)}</nav>

      {tab === 'All Assets' && <section className="space-y-4"><div className="grid grid-cols-2 gap-3 md:grid-cols-5">{[['Total Assets', assets.length, Package], ['Assigned', assets.filter((a) => a.status === 'Assigned').length, ClipboardCheck], ['Available', assets.filter((a) => ['Available', 'Partially Assigned'].includes(a.status)).length, Check], ['Maintenance', assets.filter((a) => ['Maintenance', 'Under Maintenance'].includes(a.status)).length, Wrench], ['Disposed', assets.filter((a) => ['Retired', 'Disposed'].includes(a.status)).length, Trash2]].map(([label, value, Icon]) => <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><Icon size={19} className="text-blue-600" /><p className="mt-3 text-xs text-slate-500">{label}</p><p className="text-2xl font-black">{value}</p></div>)}</div><div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><Search size={18} className="text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search asset name, asset number, category..." className="w-full text-sm outline-none" /><button type="button" onClick={() => { setForm(emptyForm); setTab('Add/Register Asset'); }} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"><Plus size={16} /> Add Asset</button></div><div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"><table className="w-full min-w-[1000px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Asset', 'Asset No', 'Category', 'Qty', 'Condition', 'Location', 'Status', 'Action'].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{loading ? <tr><td colSpan="8" className="p-10 text-center text-slate-500">Loading assets...</td></tr> : visibleAssets.map((asset) => <tr key={asset._id} className="hover:bg-slate-50"><td className="px-4 py-3 font-semibold">{asset.assetName}</td><td className="px-4 py-3 font-mono text-xs">{asset.serialNumber}</td><td className="px-4 py-3">{asset.assetType}</td><td className="px-4 py-3">{asset.quantity || 1}</td><td className="px-4 py-3">{badge(asset.condition)}</td><td className="px-4 py-3">{asset.location || asset.campus || 'Property Store'}</td><td className="px-4 py-3">{badge(asset.status)}</td><td className="px-4 py-3"><div className="flex gap-2"><button type="button" onClick={() => editAsset(asset)} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold hover:bg-slate-100"><Edit3 size={13} /> Edit</button><button type="button" onClick={() => setSelectedAssetId(asset._id)} className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs font-semibold hover:bg-slate-100"><Eye size={13} /> View</button><button type="button" onClick={() => deleteAsset(asset)} className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50"><Trash2 size={13} /> Delete</button></div></td></tr>)}</tbody></table></div></section>}

      {tab === 'Add/Register Asset' && <FormCard title={form._id ? 'Edit Asset' : 'Add New Asset'} icon={<Plus size={20} />} onSubmit={saveAsset} saving={saving}>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Asset Name"><select required className={inputClass} value={form.assetName} onChange={(e) => updateForm('assetName', e.target.value)}><option value="">Select asset name</option>{assetNameOptions.map((item) => <option key={item} value={item}>{item}</option>)}{form.assetName && !assetNameOptions.includes(form.assetName) && <option value={form.assetName}>{form.assetName}</option>}</select></Field>
          <Field label="Asset Number"><input required pattern="[A-Za-z0-9]+([_-][A-Za-z0-9]+)*" title="Use letters, numbers, hyphens, or underscores" className={inputClass} value={form.serialNumber} onChange={(e) => updateForm('serialNumber', e.target.value.toUpperCase())} placeholder="AST-001 or LAPTOP01" /></Field>
          <Field label="Category"><select required className={inputClass} value={form.assetType} onChange={(e) => updateForm('assetType', e.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Quantity"><input required min="1" step="1" type="number" className={inputClass} value={form.quantity} onChange={(e) => updateForm('quantity', e.target.value)} /></Field>
          <Field label="Register Date"><input required max={today} type="date" className={inputClass} value={form.registrationDate} onChange={(e) => updateForm('registrationDate', e.target.value)} /></Field>
          <Field label="Condition"><select required className={inputClass} value={form.condition} onChange={(e) => updateForm('condition', e.target.value)}>{conditions.map((item) => <option key={item}>{item}</option>)}</select></Field>
          <Field label="Location"><select required className={inputClass} value={form.campus} onChange={(e) => updateForm('campus', e.target.value)}>{locations.map((item) => <option key={item}>{item}</option>)}</select></Field>
        </div>
        <Field label="Description"><textarea className={inputClass} rows="3" value={form.description} onChange={(e) => updateForm('description', e.target.value)} /></Field>
        <div className="flex justify-end gap-2"><button type="button" onClick={() => setForm(emptyForm)} className="rounded-lg border px-4 py-2 text-sm font-semibold">Cancel</button><button disabled={saving} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-bold text-white">{saving ? 'Saving...' : 'Save Asset'}</button></div>
      </FormCard>}

      {tab === 'Asset Requests' && <><RequestTable requests={requests} loading={loading} saving={saving} onDecision={decideRequest} onReturn={(request) => { setReturnRequest(request); setReturnRemark(''); setError(''); }} onAssign={startRequestAssignment} />{returnRequest && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"><div className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl"><h2 className="text-lg font-bold text-slate-900">Return Asset Request</h2><p className="mt-1 text-sm text-slate-500">{returnRequest.employeeId?.userId?.name || 'Employee'} - {returnRequest.materialName}</p><label className="mt-4 block text-sm font-medium text-slate-700">Return Remark<textarea autoFocus required rows="4" value={returnRemark} onChange={(event) => setReturnRemark(event.target.value)} placeholder="Explain what needs to be corrected." className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500" /></label><div className="mt-4 flex justify-end gap-2"><button type="button" disabled={saving} onClick={() => setReturnRequest(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:cursor-not-allowed disabled:opacity-50">Cancel</button><button type="button" disabled={saving || !returnRemark.trim()} onClick={submitReturnRequest} className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Returning...' : 'Return Request'}</button></div></div></div>}</>}
      {tab === 'Assign Asset' && <FormCard title="Assign Property Asset" icon={<Send size={20} />} onSubmit={assignAsset} saving={saving}><div className="grid gap-4 md:grid-cols-2"><Field label="Employee"><select required disabled={Boolean(assignment.requestId)} className={inputClass} value={assignment.employeeId} onChange={(e) => setAssignment({ ...assignment, employeeId: e.target.value })}><option value="">Select employee</option>{employees.filter((employee) => !assignment.requestId || employee._id === assignment.employeeId).map((employee) => <option key={employee._id} value={employee._id}>{employee.userId?.name || employee.employeeId} ({employee.employeeId})</option>)}</select></Field><Field label="Asset"><select required className={inputClass} value={assignment.assetId} onChange={(e) => setAssignment({ ...assignment, assetId: e.target.value })}><option value="">Select available asset</option>{availableAssets.map((asset) => <option key={asset._id} value={asset._id}>{asset.assetName} - {asset.serialNumber} ({asset.availableQty ?? asset.quantity ?? 1} available)</option>)}</select></Field><Field label="Quantity"><input required type="number" min="1" step="1" className={inputClass} value={assignment.quantity} onChange={(e) => setAssignment({ ...assignment, quantity: e.target.value })} /></Field><Field label="Condition"><select required className={inputClass} value={assignment.condition} onChange={(e) => setAssignment({ ...assignment, condition: e.target.value })}>{conditions.slice(0, 3).map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Assigned Date"><input required max={today} type="date" className={inputClass} value={assignment.assignedDate} onChange={(e) => setAssignment({ ...assignment, assignedDate: e.target.value })} /></Field></div><button disabled={saving} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-bold text-white">{saving ? 'Assigning...' : 'Assign Asset'}</button></FormCard>}

      {tab === 'Return Requests' && <ReturnTable returns={returns} inspection={inspection} setInspection={setInspection} onSubmit={inspectReturn} saving={saving} />}
      {tab === 'Maintenance' && <FormCard title="Maintenance" icon={<Hammer size={20} />} onSubmit={saveMaintenance} saving={saving}><Field label="Asset"><select required className={inputClass} value={maintenance.id} onChange={(e) => setMaintenance({ ...maintenance, id: e.target.value })}><option value="">Select asset</option>{assets.map((asset) => <option key={asset._id} value={asset._id}>{asset.assetName} - {asset.serialNumber}</option>)}</select></Field><Field label="Problem"><textarea required minLength="2" className={inputClass} rows="3" value={maintenance.problem} onChange={(e) => setMaintenance({ ...maintenance, problem: e.target.value })} placeholder="Paper feed problem" /></Field><div className="grid gap-4 md:grid-cols-2"><Field label="Maintenance Cost (ETB)"><input required min="0" step="0.01" type="number" className={inputClass} value={maintenance.cost} onChange={(e) => setMaintenance({ ...maintenance, cost: e.target.value })} /></Field><Field label="Status"><select required className={inputClass} value={maintenance.status} onChange={(e) => setMaintenance({ ...maintenance, status: e.target.value })}>{['Pending', 'Under Maintenance', 'Repaired', 'Not Repairable'].map((item) => <option key={item}>{item}</option>)}</select></Field></div>{chosenMaintenance?.maintenance?.status && <p className="text-sm text-slate-500">Current: {chosenMaintenance.maintenance.status}</p>}<button disabled={saving} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-bold text-white">Update Status</button></FormCard>}
      {tab === 'Disposal' && <div className="space-y-5"><FormCard title="Asset Disposal / Retired Asset" icon={<Trash2 size={20} />} onSubmit={submitDisposal} saving={saving}><Field label="Asset"><select required className={inputClass} value={disposal.id} onChange={(e) => setDisposal({ ...disposal, id: e.target.value })}><option value="">Select asset</option>{assets.filter((asset) => !['Retired', 'Disposed'].includes(asset.status)).map((asset) => <option key={asset._id} value={asset._id}>{asset.assetName} - {asset.serialNumber}</option>)}</select></Field><Field label="Condition"><select required className={inputClass} value={disposal.condition} onChange={(e) => setDisposal({ ...disposal, condition: e.target.value })}><option>Damaged</option><option>Beyond Repair</option></select></Field><Field label="Reason"><textarea required minLength="2" className={inputClass} rows="3" value={disposal.reason} onChange={(e) => setDisposal({ ...disposal, reason: e.target.value })} placeholder="Old / Not Functional" /></Field><p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">Status will be submitted as Pending Approval. The asset becomes Retired/Disposed after approval.</p><button disabled={saving} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-bold text-white">Submit Disposal</button></FormCard><section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Asset</th><th className="px-4 py-3">Reason</th><th className="px-4 py-3">Disposal Status</th><th className="px-4 py-3">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{assets.filter((asset) => asset.disposal?.status === 'Pending Approval').map((asset) => <tr key={asset._id}><td className="px-4 py-3 font-semibold">{asset.assetName} - {asset.serialNumber}</td><td className="px-4 py-3">{asset.disposal.reason || '-'}</td><td className="px-4 py-3">{badge(asset.disposal.status)}</td><td className="px-4 py-3"><div className="flex gap-2"><button type="button" onClick={() => approveDisposal(asset._id, 'Retired')} className="rounded bg-slate-700 px-3 py-1.5 text-xs font-semibold text-white">Retire</button><button type="button" onClick={() => approveDisposal(asset._id, 'Disposed')} className="rounded bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white">Dispose</button></div></td></tr>)}</tbody></table></section></div>}
    </div>
  </div>;
}

function FormCard({ title, icon, onSubmit, saving, children }) { return <section className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4"><span className="rounded-lg bg-blue-50 p-2 text-blue-600">{icon}</span><h2 className="text-xl font-bold">{title}</h2></div><form onSubmit={onSubmit} className="space-y-5">{children}</form></section>; }
function RequestTable({ requests, loading, saving, onDecision, onReturn, onAssign }) {
  return <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><header className="border-b border-slate-100 px-4 py-3"><h2 className="font-bold text-slate-900">Request Status</h2></header><div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Employee', 'Date', 'Department', 'Material', 'Qty', 'Purpose', 'Status', 'Action'].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{loading ? <tr><td colSpan="8" className="p-10 text-center text-slate-500">Loading requests...</td></tr> : requests.map((request) => {
    const canDecide = request.status === 'Pending';
    return <tr key={request._id}><td className="px-4 py-3 font-semibold">{request.employeeId?.userId?.name || request.employeeId?.employeeId || 'N/A'}</td><td className="px-4 py-3">{formatRequestDate(request.createdAt)}</td><td className="px-4 py-3">{request.department}</td><td className="px-4 py-3">{request.materialName}</td><td className="px-4 py-3">{request.quantity}</td><td className="px-4 py-3">{request.purpose || '-'}</td><td className="px-4 py-3">{badge(request.status)}</td><td className="px-4 py-3"><div className="flex gap-2">{canDecide && <><button type="button" disabled={saving} onClick={() => onDecision(request, 'Approved')} className="rounded bg-emerald-600 px-2 py-1 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Saving...' : 'Approve'}</button><button type="button" disabled={saving} onClick={() => onReturn(request)} className="rounded bg-amber-600 px-2 py-1 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">Return</button></>}{request.status === 'Approved' && <button type="button" disabled={saving} onClick={() => onAssign(request)} className="rounded bg-blue-600 px-2 py-1 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">Assign</button>}</div></td></tr>;
  })}{!loading && !requests.length && <tr><td colSpan="8" className="p-10 text-center text-sm text-slate-500">No Property asset requests.</td></tr>}</tbody></table></div></section>;
}
function ReturnTable({ returns, inspection, setInspection, onSubmit, saving }) { const selectReturn = (item) => setInspection({ id: item._id, returnStatus: 'Returned', condition: 'Good', repairReplacementCost: 0, officerRemarks: '' }); return <div className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]"><section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Employee', 'Asset', 'Asset No', 'Qty', 'Remark', 'Status', 'Action'].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{returns.map((item) => <tr key={item._id} onClick={() => selectReturn(item)} className={`cursor-pointer ${inspection.id === item._id ? 'bg-blue-50' : 'hover:bg-slate-50'}`}><td className="px-3 py-3 font-semibold">{item.employeeId?.userId?.name || 'N/A'}</td><td className="px-3 py-3">{item.material}</td><td className="px-3 py-3 font-mono text-xs">{item.assetNo}</td><td className="px-3 py-3">{item.quantity || 1}</td><td className="px-3 py-3">{item.returnRemark || '-'}</td><td className="px-3 py-3">{badge(item.returnStatus)}</td><td className="px-3 py-3"><button type="button" onClick={(event) => { event.stopPropagation(); selectReturn(item); }} className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">Inspect</button></td></tr>)}</tbody></table>{!returns.length && <p className="p-10 text-center text-sm text-slate-500">No Property return requests.</p>}</section><FormCard title="Asset Inspection" icon={<ClipboardCheck size={20} />} onSubmit={onSubmit} saving={saving}><p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">{inspection.id ? 'Inspection selected. Complete the fields below.' : 'Select Inspect from a return request.'}</p><Field label="Return Status"><select required disabled={!inspection.id} className={inputClass} value={inspection.returnStatus} onChange={(e) => setInspection({ ...inspection, returnStatus: e.target.value })}>{['Returned', 'Damaged', 'Lost'].map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Condition"><select required disabled={!inspection.id} className={inputClass} value={inspection.condition} onChange={(e) => setInspection({ ...inspection, condition: e.target.value })}>{conditions.map((item) => <option key={item}>{item}</option>)}</select></Field><Field label="Repair / Replacement Cost (ETB)"><input required min="0" step="0.01" disabled={!inspection.id} type="number" className={inputClass} value={inspection.repairReplacementCost} onChange={(e) => setInspection({ ...inspection, repairReplacementCost: e.target.value })} /></Field><Field label="Inspection Note"><textarea required minLength="2" disabled={!inspection.id} className={inputClass} rows="3" value={inspection.officerRemarks} onChange={(e) => setInspection({ ...inspection, officerRemarks: e.target.value })} /></Field><button disabled={!inspection.id || saving} className="w-full rounded-lg bg-blue-600 px-5 py-2 text-sm font-bold text-white">Accept Return / Save Inspection</button></FormCard></div>; }
