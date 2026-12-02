import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Eye, Laptop, Loader2, Plus, RefreshCw, Search, Send, Trash2, Wrench, X } from 'lucide-react';
import API from '../../utils/api.jsx';

const tabs = ['All ICT Assets', 'Asset Requests', 'Return Requests', 'Register Asset', 'Assign Asset', 'Maintenance', 'Lost / Damaged'];
const deviceTypes = ['Laptop', 'Desktop', 'Printer', 'Monitor', 'Networking Equipment', 'Other'];
const conditions = ['Good', 'Fair', 'Poor'];
const statuses = ['Available', 'Assigned', 'Returned', 'Under Maintenance', 'Repaired', 'Not Repairable', 'Lost', 'Damaged'];
const today = new Date().toISOString().slice(0, 10);
const emptyForm = { assetName: '', assetNumber: '', serialNumber: '', deviceType: '', quantity: '1', condition: '', location: '', status: 'Available', remarks: '' };
const emptyAssignment = { assetId: '', employeeId: '', department: '', assignmentDate: today, quantity: '1' };
const emptyMaintenance = { assetId: '', maintenanceReason: '', maintenanceDescription: '', maintenanceDate: today };
const emptyIncident = { assetId: '', issueType: '', issueDescription: '', reportedBy: '', reportDate: today };
const inputClass = 'w-full rounded-lg border bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100';
const statusClass = { Available: 'bg-emerald-50 text-emerald-700', Assigned: 'bg-blue-50 text-blue-700', Returned: 'bg-cyan-50 text-cyan-700', 'Under Maintenance': 'bg-amber-50 text-amber-700', Repaired: 'bg-violet-50 text-violet-700', 'Not Repairable': 'bg-slate-100 text-slate-700', Lost: 'bg-rose-50 text-rose-700', Damaged: 'bg-orange-50 text-orange-700' };
const employeeName = (employee) => employee?.userId?.name || employee?.name || employee?.employeeId || 'Not assigned';
const showStatus = (value) => <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass[value] || 'bg-slate-100 text-slate-700'}`}>{value || 'N/A'}</span>;
const Field = ({ title, error, children }) => <label className="block space-y-1.5 text-sm font-medium text-slate-700"><span>{title} *</span>{children}{error && <span className="block text-xs font-medium text-rose-600">{error}</span>}</label>;

export default function ICTAssets() {
  const [tab, setTab] = useState('All ICT Assets');
  const [assets, setAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [requests, setRequests] = useState([]);
  const [returnRequests, setReturnRequests] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [assignment, setAssignment] = useState(emptyAssignment);
  const [maintenance, setMaintenance] = useState(emptyMaintenance);
  const [incident, setIncident] = useState(emptyIncident);
  const [inspection, setInspection] = useState({ requestId: '', returnStatus: 'Returned', condition: 'Good', repairReplacementCost: '0', officerRemarks: '' });
  const [inspectionError, setInspectionError] = useState('');
  const [errors, setErrors] = useState({});
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true); setError('');
    try {
      const [assetResult, employeeResult, requestResult, returnResult] = await Promise.all([API.get('/ict/assets'), API.get('/employee'), API.get('/ict/assets/requests'), API.get('/ict/assets/return-requests')]);
      setAssets(assetResult.data?.data || []); setEmployees(employeeResult.data?.employees || []);
      setRequests(requestResult.data?.data || []);
      setReturnRequests(returnResult.data?.data || []);
      setSearch(''); setStatusFilter('All');
    } catch (requestError) { setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to load ICT asset data.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const notify = (text) => { setMessage(text); window.setTimeout(() => setMessage(''), 3500); };
  const departments = useMemo(() => [...new Set(employees.map((item) => typeof item.department === 'object' ? item.department?.dep_name : item.department).filter(Boolean))], [employees]);
  const filteredAssets = useMemo(() => assets.filter((asset) => {
    const assignee = `${asset.assignedTo?.employeeId || ''} ${asset.assignedTo?.name || ''} ${asset.assignedTo?.userId?.name || ''}`;
    const haystack = `${asset.assetName || ''} ${asset.assetNumber || ''} ${asset.serialNumber || ''} ${asset.deviceType || ''} ${asset.location || ''} ${assignee}`.toLowerCase();
    return haystack.includes(search.trim().toLowerCase()) && (statusFilter === 'All' || asset.status === statusFilter);
  }), [assets, search, statusFilter]);
  const availableAssets = assets.filter((asset) => asset.status === 'Available');
  const counts = { total: assets.length, available: assets.filter((a) => ['Available', 'Returned', 'Repaired'].includes(a.status)).length, assigned: assets.filter((a) => a.status === 'Assigned').length, maintenance: assets.filter((a) => a.status === 'Under Maintenance').length, incidents: assets.filter((a) => ['Lost', 'Damaged', 'Not Repairable'].includes(a.status)).length };

  const validateRegister = () => {
    const next = {};
    if (!['Available', 'Assigned'].includes(form.status)) next.status = 'Select Available or Assigned.';
    if (form.status === 'Assigned') next.status = 'Use Assign Asset after registration to assign this asset to an employee.';
    if (form.assetName.trim().length < 2) next.assetName = 'Asset name must contain at least 2 characters.';
    if (!form.assetNumber.trim()) next.assetNumber = 'Asset number is required.';
    else if (!/^[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*$/.test(form.assetNumber.trim())) next.assetNumber = 'Use letters, numbers, hyphens, or underscores only.';
    if (!form.serialNumber.trim()) next.serialNumber = 'Serial number is required.';
    if (!form.deviceType) next.deviceType = 'Asset type is required.';
    if (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) <= 0) next.quantity = 'Quantity must be an integer greater than 0.';
    if (!conditions.includes(form.condition)) next.condition = 'Select Good, Fair, or Poor.';
    if (!form.location.trim()) next.location = 'Location is required.';
    const duplicateNumber = assets.find((asset) => asset.assetNumber?.toUpperCase() === form.assetNumber.trim().toUpperCase() && asset._id !== form._id);
    const duplicateSerial = assets.find((asset) => asset.serialNumber?.toUpperCase() === form.serialNumber.trim().toUpperCase() && asset._id !== form._id);
    if (duplicateNumber) next.assetNumber = 'Asset number already exists.';
    if (duplicateSerial) next.serialNumber = 'Serial number already exists.';
    setErrors(next); return Object.keys(next).length === 0;
  };
  const saveAsset = async (event) => {
    event.preventDefault(); setError('');
    if (!validateRegister()) return;
    setSaving(true);
    try {
      const payload = { ...form, assetName: form.assetName.trim(), assetNumber: form.assetNumber.trim().toUpperCase(), serialNumber: form.serialNumber.trim().toUpperCase(), quantity: Number(form.quantity), status: 'Available' };
      if (form._id) await API.put(`/ict/assets/${form._id}`, payload); else await API.post('/ict/assets', payload);
      setForm(emptyForm); setErrors({}); setTab('All ICT Assets'); notify(form._id ? 'Asset updated successfully.' : 'Asset registered successfully.'); await load();
    } catch (requestError) { setError(requestError.response?.data?.message || requestError.response?.data?.error || 'Unable to save asset.'); }
    finally { setSaving(false); }
  };

  const validateAssignment = () => {
    const next = {};
    const asset = assets.find((item) => item._id === assignment.assetId);
    if (!assignment.assetId) next.assetId = 'Asset is required.';
    else if (!asset || asset.status !== 'Available') next.assetId = 'Only an Available asset can be assigned.';
    if (!assignment.employeeId) next.employeeId = 'Employee is required.';
    if (!assignment.department) next.department = 'Department is required.';
    if (!assignment.assignmentDate) next.assignmentDate = 'Assignment date is required.';
    if (!Number.isInteger(Number(assignment.quantity)) || Number(assignment.quantity) <= 0 || (asset && Number(assignment.quantity) > asset.quantity)) next.quantity = `Quantity must be between 1 and ${asset?.quantity || 0}.`;
    setErrors(next); return Object.keys(next).length === 0;
  };
  const assignAsset = async (event) => {
    if (!validateAssignment()) return;
    setSaving(true);
    try { await API.patch(`/ict/assets/${assignment.assetId}/assign`, assignment); setAssignment(emptyAssignment); setErrors({}); notify('Asset assigned successfully.'); await load(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Unable to assign asset.'); }
    finally { setSaving(false); }
  };

  const submitStatus = async (payload, successMessage) => {
    setSaving(true); setError('');
    try { await API.patch(`/ict/assets/${payload.assetId}/status`, payload); notify(successMessage); setErrors({}); await load(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Unable to update asset status.'); }
    finally { setSaving(false); }
  };
  const submitMaintenance = async (event) => {
    event.preventDefault(); const next = {};
    if (!maintenance.assetId) next.assetId = 'Asset is required.';
    if (!maintenance.maintenanceReason.trim()) next.maintenanceReason = 'Maintenance reason is required.';
    if (!maintenance.maintenanceDescription.trim()) next.maintenanceDescription = 'Description is required.';
    if (!maintenance.maintenanceDate) next.maintenanceDate = 'Maintenance date is required.';
    setErrors(next); if (Object.keys(next).length) return;
    await submitStatus({ ...maintenance, status: 'Under Maintenance' }, 'Asset placed under maintenance.'); setMaintenance(emptyMaintenance);
  };
  const submitIncident = async (event) => {
    event.preventDefault(); const next = {};
    if (!incident.assetId) next.assetId = 'Asset is required.';
    if (!incident.issueType) next.issueType = 'Select Lost or Damaged.';
    if (!incident.issueDescription.trim()) next.issueDescription = 'Description is required.';
    if (!incident.reportedBy.trim()) next.reportedBy = 'Reported by is required.';
    if (!incident.reportDate) next.reportDate = 'Report date is required.';
    setErrors(next); if (Object.keys(next).length) return;
    const asset = assets.find((item) => item._id === incident.assetId);
    if (!window.confirm(`Are you sure you want to mark ${asset?.assetNumber || asset?.serialNumber} as ${incident.issueType}?`)) return;
    await submitStatus({ ...incident, status: incident.issueType, condition: incident.issueType === 'Damaged' ? 'Poor' : undefined }, `Asset marked ${incident.issueType.toLowerCase()}.`); setIncident(emptyIncident);
  };
  const deleteAsset = async (asset) => {
    if (!window.confirm(`Delete ${asset.assetName} (${asset.assetNumber || asset.serialNumber})?`)) return;
    setDeletingId(asset._id); setError('');
    try { await API.delete(`/ict/assets/${asset._id}`); setAssets((current) => current.filter((item) => item._id !== asset._id)); notify('Asset deleted successfully.'); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Unable to delete asset.'); }
    finally { setDeletingId(''); }
  };
  const makeAvailable = async (asset) => {
    if (!window.confirm(`Make ${asset.assetNumber || asset.serialNumber} available for assignment?`)) return;
    setSaving(true); setError('');
    try { await API.patch(`/ict/assets/${asset._id}/status`, { status: 'Available', condition: asset.condition, remarks: asset.remarks }); notify('Asset is now available for assignment.'); await load(); }
    catch (requestError) { setError(requestError.response?.data?.message || 'Unable to make asset available.'); }
    finally { setSaving(false); }
  };
  const updateRequest = async (request, status) => {
    if (status === 'Returned' && !window.confirm(`Return the request for ${request.materialName}?`)) return;
    setSaving(true); setError('');
    try {
      const response = await API.patch(`/ict/assets/requests/${request._id}/status`, { status });
      setRequests((current) => current.map((item) => item._id === request._id ? response.data.data : item));
      notify(`Request ${status.toLowerCase()} successfully.`);
    } catch (requestError) { setError(requestError.response?.data?.message || 'Unable to update asset request.'); }
    finally { setSaving(false); }
  };
  const startInspection = (request) => {
    setInspectionError('');
    const existingCondition = request.inspectionCondition || request.assetCondition;
    setInspection({
      requestId: request._id,
      returnStatus: request.returnStatus === 'Pending' ? 'Returned' : request.returnStatus,
      condition: ['Good', 'Fair', 'Poor', 'Damaged', 'Non-Functional'].includes(existingCondition)
        ? existingCondition
        : request.returnStatus === 'Damaged' ? 'Poor' : 'Good',
      repairReplacementCost: String(request.repairReplacementCost || 0),
      officerRemarks: request.officerRemarks || '',
    });
  };
  const submitInspection = async (event) => {
    event.preventDefault();
    const cost = Number(inspection.repairReplacementCost || 0);
    if (!inspection.requestId) return;
    if (!inspection.officerRemarks.trim()) {
      setInspectionError('Inspection remarks are required.');
      return;
    }
    if (['Damaged', 'Lost'].includes(inspection.returnStatus) && (!Number.isFinite(cost) || cost <= 0)) {
      setInspectionError('Enter a positive repair or replacement cost for damaged or lost assets.');
      return;
    }

    setSaving(true); setError(''); setInspectionError('');
    try {
      await API.put(`/ict/assets/return-requests/${inspection.requestId}/inspect`, {
        returnStatus: inspection.returnStatus,
        condition: inspection.condition,
        repairReplacementCost: cost,
        officerRemarks: inspection.officerRemarks.trim(),
      });
      setInspection({ requestId: '', returnStatus: 'Returned', condition: 'Good', repairReplacementCost: '0', officerRemarks: '' });
      notify('ICT return inspection saved.');
      await load();
    } catch (requestError) {
      setInspectionError(requestError.response?.data?.message || 'Unable to save ICT return inspection.');
    } finally {
      setSaving(false);
    }
  };
  const updateForm = (key, value) => { setForm((current) => ({ ...current, [key]: value })); setErrors((current) => ({ ...current, [key]: '' })); };
  const updateRegisterField = (key, value) => {
    updateForm(key, value);
    if (key === 'assetNumber' && assets.some((asset) => asset.assetNumber?.toUpperCase() === value.trim().toUpperCase() && asset._id !== form._id)) setErrors((current) => ({ ...current, assetNumber: 'Asset number already exists.' }));
    if (key === 'serialNumber' && assets.some((asset) => asset.serialNumber?.toUpperCase() === value.trim().toUpperCase() && asset._id !== form._id)) setErrors((current) => ({ ...current, serialNumber: 'Serial number already exists.' }));
  };
  const changeMaintenanceStatus = async (asset, nextStatus) => {
    if (!window.confirm(`Mark ${asset.assetNumber || asset.serialNumber} as ${nextStatus}?`)) return;
    const status = nextStatus === 'Repaired' && asset.previousStatus === 'Assigned' ? 'Assigned' : nextStatus;
    await submitStatus({ assetId: asset._id, status, condition: nextStatus === 'Not Repairable' ? 'Poor' : 'Good', remarks: asset.remarks }, `Asset marked ${nextStatus.toLowerCase()}.`);
  };
  const selectedAssignmentAsset = assets.find((asset) => asset._id === assignment.assetId);
  const selectedReturnRequest = returnRequests.find((request) => request._id === inspection.requestId);

  return <div className="min-h-full bg-slate-50 p-4 text-slate-900 sm:p-6"><div className="mx-auto max-w-[1500px] space-y-5">
    <header className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:flex-row md:items-center"><div><p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-600">ICT Assets & Materials</p><h1 className="mt-1 text-2xl font-black">ICT Asset Management</h1><p className="mt-1 text-sm text-slate-500">Register, assign, maintain and track every ICT asset.</p></div><button type="button" onClick={load} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50"><RefreshCw size={16} /> Refresh</button></header>
    {error && <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span className="flex items-center gap-2"><AlertCircle size={17} />{error}</span><button type="button" onClick={() => setError('')}><X size={16} /></button></div>}{message && <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"><CheckCircle2 size={17} />{message}</div>}
    <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm">{tabs.map((item) => <button key={item} type="button" onClick={() => { setTab(item); setErrors({}); }} className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold ${tab === item ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>{item}</button>)}</nav>
    {tab === 'All ICT Assets' && <section className="space-y-4"><div className="grid grid-cols-2 gap-3 md:grid-cols-5">{[['Total Assets', counts.total, Laptop], ['Available', counts.available, CheckCircle2], ['Assigned', counts.assigned, Send], ['Under Maintenance', counts.maintenance, Wrench], ['Lost / Damaged', counts.incidents, AlertCircle]].map(([title, value, Icon]) => <div key={title} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><Icon size={19} className="text-blue-600" /><p className="mt-3 text-xs text-slate-500">{title}</p><p className="text-2xl font-black">{loading ? <Loader2 className="animate-spin" size={23} /> : value}</p></div>)}</div><div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row"><div className="flex flex-1 items-center gap-2 rounded-lg border border-slate-200 px-3"><Search size={17} className="text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search asset name, asset number, serial number, or employee..." className="w-full py-2 text-sm outline-none" /></div><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className={`${inputClass} md:max-w-52`}><option>All</option>{statuses.map((status) => <option key={status}>{status}</option>)}</select><button type="button" onClick={() => { setForm(emptyForm); setErrors({}); setTab('Register Asset'); }} className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"><Plus size={16} /> Register Asset</button></div><AssetTable assets={filteredAssets} loading={loading} deletingId={deletingId} onEdit={(asset) => { setForm({ ...emptyForm, ...asset, quantity: String(asset.quantity || 1), condition: conditions.includes(asset.condition) ? asset.condition : 'Good', _id: asset._id }); setTab('Register Asset'); }} onDelete={deleteAsset} /></section>}
    {tab === 'Asset Requests' && <RequestTable requests={requests} loading={loading} saving={saving} onUpdate={updateRequest} />}
    {tab === 'Return Requests' && <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21.5rem]">
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full min-w-[700px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Equipment', 'Employee', 'Quantity', 'Condition', 'Date', 'Status', 'Action'].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">
            {returnRequests.length ? returnRequests.map((request) => <tr key={request._id} className={inspection.requestId === request._id ? 'bg-blue-50' : 'hover:bg-blue-50/50'}>
              <td className="px-3 py-3 font-semibold">{request.material}<span className="block text-xs text-slate-500">{request.assetNo || 'No asset number'}</span></td>
              <td className="px-3 py-3 font-medium">{request.employeeName}<span className="block text-xs text-slate-500">{request.employeeNumber}</span></td>
              <td className="px-3 py-3">{request.quantity}</td>
              <td className="px-3 py-3">{request.inspectionCondition || request.assetCondition || 'N/A'}</td>
              <td className="px-3 py-3">{request.createdAt ? new Date(request.createdAt).toLocaleDateString() : 'N/A'}</td>
              <td className="px-3 py-3">{showStatus(request.returnStatus || 'Pending')}</td>
              <td className="px-3 py-3">{request.resolved ? <span className="text-xs text-emerald-700">Resolved</span> : <button type="button" onClick={() => startInspection(request)} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white">Inspect</button>}</td>
            </tr>) : <tr><td colSpan="7" className="p-10 text-center text-slate-500">{loading ? 'Loading return requests...' : 'No ICT return requests found.'}</td></tr>}
          </tbody>
        </table>
      </div>
      <form onSubmit={submitInspection} className="h-fit space-y-5 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <span className="rounded-lg bg-blue-50 p-2 text-blue-600"><CheckCircle2 size={20} /></span>
          <h2 className="text-xl font-bold">Asset Inspection</h2>
        </div>
        {selectedReturnRequest ? (
          <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
            <strong className="block text-slate-800">{selectedReturnRequest.material} · {selectedReturnRequest.assetNo || 'No asset number'}</strong>
            <span>{selectedReturnRequest.employeeName} · Qty {selectedReturnRequest.quantity}</span>
            {selectedReturnRequest.returnRemark && <span className="mt-1 block">Request note: {selectedReturnRequest.returnRemark}</span>}
          </div>
        ) : <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">Select Inspect from a return request.</p>}
        {inspectionError && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{inspectionError}</p>}
        <fieldset disabled={!inspection.requestId || saving} className="space-y-5 disabled:opacity-60">
          <Field title="Return Status"><select className={`${inputClass} border-slate-200`} value={inspection.returnStatus} onChange={(event) => setInspection({ ...inspection, returnStatus: event.target.value })}><option>Returned</option><option>Damaged</option><option>Lost</option></select></Field>
          <Field title="Condition"><select className={`${inputClass} border-slate-200`} value={inspection.condition} onChange={(event) => setInspection({ ...inspection, condition: event.target.value })}><option>Good</option><option>Fair</option><option>Poor</option><option>Damaged</option><option>Non-Functional</option></select></Field>
          <Field title="Repair / Replacement Cost (ETB)"><input type="number" min="0" step="0.01" className={`${inputClass} border-slate-200`} value={inspection.repairReplacementCost} onChange={(event) => setInspection({ ...inspection, repairReplacementCost: event.target.value })} /></Field>
          <Field title="Inspection Note"><textarea rows="3" className={`${inputClass} border-slate-200`} value={inspection.officerRemarks} onChange={(event) => setInspection({ ...inspection, officerRemarks: event.target.value })} /></Field>
          <button type="submit" disabled={!inspection.requestId || saving} className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{saving ? 'Saving...' : 'Accept Return / Save Inspection'}</button>
        </fieldset>
      </form>
    </section>}
    {tab === 'Assign Asset' && !availableAssets.length && <div className="mx-auto max-w-4xl space-y-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"><p>No available ICT assets can be assigned. Register an asset first or return an assigned asset.</p>{assets.filter((asset) => asset.status === 'Assigned').map((asset) => <div key={asset._id} className="flex items-center justify-between gap-3 rounded-lg border border-amber-200 bg-white px-3 py-2"><span>{asset.assetName} - {asset.assetNumber || asset.serialNumber} ({employeeName(asset.assignedTo)})</span><button type="button" onClick={() => makeAvailable(asset)} disabled={saving} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Make Available</button></div>)}</div>}
    {tab === 'Assign Asset' && selectedAssignmentAsset && <div className="mx-auto max-w-4xl rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-slate-700"><div className="font-bold text-blue-800">Selected asset information</div><div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-3"><span><b>Type:</b> {selectedAssignmentAsset.deviceType}</span><span><b>Asset No:</b> {selectedAssignmentAsset.assetNumber || '-'}</span><span><b>Serial:</b> {selectedAssignmentAsset.serialNumber}</span><span><b>Location:</b> {selectedAssignmentAsset.location || '-'}</span><span><b>Condition:</b> {selectedAssignmentAsset.condition || '-'}</span><span><b>Available:</b> {selectedAssignmentAsset.quantity || 0}</span></div></div>}
    {tab === 'Register Asset' && <FormCard title={form._id ? 'Edit ICT Asset' : 'Register New ICT Asset'} icon={<Plus size={20} />} onSubmit={saveAsset} saving={saving}><div className="grid gap-4 md:grid-cols-2"><Field title="Asset Name" error={errors.assetName}><input className={`${inputClass} ${errors.assetName ? 'border-rose-400' : 'border-slate-200'}`} value={form.assetName} onChange={(e) => updateRegisterField('assetName', e.target.value)} placeholder="Laptop" /></Field><Field title="Asset Number" error={errors.assetNumber}><input className={`${inputClass} ${errors.assetNumber ? 'border-rose-400' : 'border-slate-200'}`} value={form.assetNumber} onChange={(e) => updateRegisterField('assetNumber', e.target.value.toUpperCase())} placeholder="AST-001" /></Field><Field title="Serial Number" error={errors.serialNumber}><input className={`${inputClass} ${errors.serialNumber ? 'border-rose-400' : 'border-slate-200'}`} value={form.serialNumber} onChange={(e) => updateRegisterField('serialNumber', e.target.value.toUpperCase())} placeholder="SN-LAP-001" /></Field><Field title="Asset Type / Category" error={errors.deviceType}><select className={`${inputClass} ${errors.deviceType ? 'border-rose-400' : 'border-slate-200'}`} value={form.deviceType} onChange={(e) => updateRegisterField('deviceType', e.target.value)}><option value="">Select type</option>{deviceTypes.map((type) => <option key={type}>{type}</option>)}</select></Field><Field title="Quantity" error={errors.quantity}><input type="number" min="1" step="1" className={`${inputClass} ${errors.quantity ? 'border-rose-400' : 'border-slate-200'}`} value={form.quantity} onChange={(e) => updateRegisterField('quantity', e.target.value)} /></Field><Field title="Condition" error={errors.condition}><select className={`${inputClass} ${errors.condition ? 'border-rose-400' : 'border-slate-200'}`} value={form.condition} onChange={(e) => updateRegisterField('condition', e.target.value)}><option value="">Select condition</option>{conditions.map((item) => <option key={item}>{item}</option>)}</select></Field><Field title="Location" error={errors.location}><input className={`${inputClass} ${errors.location ? 'border-rose-400' : 'border-slate-200'}`} value={form.location} onChange={(e) => updateRegisterField('location', e.target.value)} placeholder="ICT Office" /></Field><Field title="Status" error={errors.status}><select className={`${inputClass} ${errors.status ? 'border-rose-400' : 'border-slate-200'}`} value={form.status} onChange={(e) => updateRegisterField('status', e.target.value)}><option value="Available">Available</option><option value="Assigned">Assigned</option></select></Field></div><Field title="Remarks"><textarea rows="3" className={`${inputClass} border-slate-200`} value={form.remarks} onChange={(e) => updateRegisterField('remarks', e.target.value)} placeholder="Supporting information" /></Field><FormButtons saving={saving} submitText={form._id ? 'Update Asset' : 'Register Asset'} onCancel={() => { setForm(emptyForm); setTab('All ICT Assets'); }} /></FormCard>}
    {tab === 'Assign Asset' && <FormCard title="Assign Asset to Employee" icon={<Send size={20} />} onSubmit={assignAsset} saving={saving}><Field title="Asset" error={errors.assetId}><select className={`${inputClass} ${errors.assetId ? 'border-rose-400' : 'border-slate-200'}`} value={assignment.assetId} onChange={(e) => setAssignment({ ...assignment, assetId: e.target.value })}><option value="">Select Available asset</option>{availableAssets.map((asset) => <option key={asset._id} value={asset._id}>{asset.assetName} - {asset.assetNumber || asset.serialNumber}</option>)}</select></Field><div className="grid gap-4 md:grid-cols-2"><Field title="Employee" error={errors.employeeId}><select className={`${inputClass} ${errors.employeeId ? 'border-rose-400' : 'border-slate-200'}`} value={assignment.employeeId} onChange={(e) => setAssignment({ ...assignment, employeeId: e.target.value })}><option value="">Select employee</option>{employees.map((employee) => <option key={employee._id} value={employee._id}>{employeeName(employee)} ({employee.employeeId})</option>)}</select></Field><Field title="Department" error={errors.department}><select className={`${inputClass} ${errors.department ? 'border-rose-400' : 'border-slate-200'}`} value={assignment.department} onChange={(e) => setAssignment({ ...assignment, department: e.target.value })}><option value="">Select department</option>{departments.map((department) => <option key={department}>{department}</option>)}</select></Field><Field title="Assignment Date" error={errors.assignmentDate}><input type="date" max={today} className={`${inputClass} ${errors.assignmentDate ? 'border-rose-400' : 'border-slate-200'}`} value={assignment.assignmentDate} onChange={(e) => setAssignment({ ...assignment, assignmentDate: e.target.value })} /></Field><Field title="Quantity" error={errors.quantity}><input type="number" min="1" step="1" className={`${inputClass} ${errors.quantity ? 'border-rose-400' : 'border-slate-200'}`} value={assignment.quantity} onChange={(e) => setAssignment({ ...assignment, quantity: e.target.value })} /></Field></div><FormButtons saving={saving} submitText="Assign Asset" onCancel={() => { setAssignment(emptyAssignment); setTab('All ICT Assets'); }} /></FormCard>}
    {tab === 'Maintenance' && <div className="space-y-5"><FormCard title="Maintenance Request" icon={<Wrench size={20} />} onSubmit={submitMaintenance} saving={saving}><Field title="Asset" error={errors.assetId}><select className={`${inputClass} ${errors.assetId ? 'border-rose-400' : 'border-slate-200'}`} value={maintenance.assetId} onChange={(e) => setMaintenance({ ...maintenance, assetId: e.target.value })}><option value="">Select asset</option>{assets.filter((asset) => !['Lost', 'Damaged'].includes(asset.status)).map((asset) => <option key={asset._id} value={asset._id}>{asset.assetName} - {asset.assetNumber || asset.serialNumber}</option>)}</select></Field><Field title="Maintenance Reason" error={errors.maintenanceReason}><input className={`${inputClass} ${errors.maintenanceReason ? 'border-rose-400' : 'border-slate-200'}`} value={maintenance.maintenanceReason} onChange={(e) => setMaintenance({ ...maintenance, maintenanceReason: e.target.value })} placeholder="Screen damaged" /></Field><Field title="Description" error={errors.maintenanceDescription}><textarea rows="4" className={`${inputClass} ${errors.maintenanceDescription ? 'border-rose-400' : 'border-slate-200'}`} value={maintenance.maintenanceDescription} onChange={(e) => setMaintenance({ ...maintenance, maintenanceDescription: e.target.value })} placeholder="Describe the issue" /></Field><Field title="Maintenance Date" error={errors.maintenanceDate}><input type="date" max={today} className={`${inputClass} ${errors.maintenanceDate ? 'border-rose-400' : 'border-slate-200'}`} value={maintenance.maintenanceDate} onChange={(e) => setMaintenance({ ...maintenance, maintenanceDate: e.target.value })} /></Field><FormButtons saving={saving} submitText="Submit Maintenance" onCancel={() => { setMaintenance(emptyMaintenance); setTab('All ICT Assets'); }} /></FormCard><MaintenanceTable assets={assets.filter((asset) => ['Under Maintenance', 'Repaired', 'Not Repairable'].includes(asset.status))} onAction={changeMaintenanceStatus} /></div>}
    {tab === 'Lost / Damaged' && <FormCard title="Report Lost / Damaged Asset" icon={<AlertCircle size={20} />} onSubmit={submitIncident} saving={saving}><Field title="Asset" error={errors.assetId}><select className={`${inputClass} ${errors.assetId ? 'border-rose-400' : 'border-slate-200'}`} value={incident.assetId} onChange={(e) => setIncident({ ...incident, assetId: e.target.value })}><option value="">Select asset</option>{assets.map((asset) => <option key={asset._id} value={asset._id}>{asset.assetName} - {asset.assetNumber || asset.serialNumber}</option>)}</select></Field><Field title="Problem Type" error={errors.issueType}><select className={`${inputClass} ${errors.issueType ? 'border-rose-400' : 'border-slate-200'}`} value={incident.issueType} onChange={(e) => setIncident({ ...incident, issueType: e.target.value })}><option value="">Select type</option><option>Lost</option><option>Damaged</option></select></Field><Field title="Date Reported" error={errors.reportDate}><input type="date" max={today} className={`${inputClass} ${errors.reportDate ? 'border-rose-400' : 'border-slate-200'}`} value={incident.reportDate} onChange={(e) => setIncident({ ...incident, reportDate: e.target.value })} /></Field><Field title="Description / Reason" error={errors.issueDescription}><textarea rows="4" className={`${inputClass} ${errors.issueDescription ? 'border-rose-400' : 'border-slate-200'}`} value={incident.issueDescription} onChange={(e) => setIncident({ ...incident, issueDescription: e.target.value })} placeholder="Describe what happened" /></Field><Field title="Reported By" error={errors.reportedBy}><input className={`${inputClass} ${errors.reportedBy ? 'border-rose-400' : 'border-slate-200'}`} value={incident.reportedBy} onChange={(e) => setIncident({ ...incident, reportedBy: e.target.value })} placeholder="Officer name" /></Field><FormButtons saving={saving} submitText="Report Incident" onCancel={() => { setIncident(emptyIncident); setTab('All ICT Assets'); }} /></FormCard>}
  </div></div>;
}

function FormCard({ title, icon, onSubmit, saving, children }) { return <section className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white p-6 shadow-sm"><div className="mb-6 flex items-center gap-3 border-b border-slate-100 pb-4"><span className="rounded-lg bg-blue-50 p-2 text-blue-600">{icon}</span><h2 className="text-xl font-bold">{title}</h2></div><form onSubmit={onSubmit} className="space-y-5">{children}</form></section>; }
function FormButtons({ saving, submitText, onCancel }) { return <div className="flex gap-2"><button disabled={saving} className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60">{saving ? 'Saving...' : submitText}</button><button type="button" onClick={onCancel} className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold">Cancel</button></div>; }
function AssetTable({ assets, loading, deletingId, onEdit, onDelete }) { return <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"><table className="w-full min-w-[1050px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Asset', 'Asset No.', 'Type', 'Serial Number', 'Location', 'Assigned To', 'Status', 'Actions'].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{loading ? <tr><td colSpan="8" className="p-10 text-center text-slate-500">Loading ICT assets...</td></tr> : assets.map((asset) => <tr key={asset._id} className="hover:bg-blue-50/50"><td className="px-4 py-3 font-semibold">{asset.assetName}</td><td className="px-4 py-3 font-mono text-xs">{asset.assetNumber || '-'}</td><td className="px-4 py-3">{asset.deviceType}</td><td className="px-4 py-3 font-mono text-xs">{asset.serialNumber}</td><td className="px-4 py-3">{asset.location || '-'}</td><td className="px-4 py-3">{employeeName(asset.assignedTo)}</td><td className="px-4 py-3">{showStatus(asset.status)}</td><td className="px-4 py-3"><div className="flex gap-2"><button type="button" title="Edit asset" onClick={() => onEdit(asset)} disabled={Boolean(deletingId)} className="rounded-lg border border-slate-200 p-2 text-blue-600 disabled:opacity-50"><Eye size={15} /></button><button type="button" title="Delete asset" onClick={() => onDelete(asset)} disabled={deletingId === asset._id} className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs font-semibold text-rose-600 disabled:opacity-50">{deletingId === asset._id ? 'Deleting...' : <Trash2 size={15} />}</button></div></td></tr>)}{!loading && !assets.length && <tr><td colSpan="8" className="p-10 text-center text-slate-500">No ICT assets match the current filters.</td></tr>}</tbody></table></section>; }
function RequestTable({ requests, loading, saving, onUpdate }) { return <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 p-5"><h2 className="text-lg font-bold">ICT Asset Requests</h2><p className="mt-1 text-sm text-slate-500">Review requests submitted by employees for ICT assets.</p></div><table className="w-full min-w-[900px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Employee', 'Department', 'Asset', 'Quantity', 'Purpose', 'Date', 'Status', 'Action'].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{loading ? <tr><td colSpan="8" className="p-10 text-center text-slate-500">Loading asset requests...</td></tr> : requests.map((request) => { const employee = request.employeeId || {}; const status = request.status === 'Assigned' ? 'Approved' : request.status; return <tr key={request._id}><td className="px-4 py-3 font-semibold">{employeeName(employee)}<span className="block text-xs font-normal text-slate-500">{employee.employeeId || '-'}</span></td><td className="px-4 py-3">{request.department || employee.department?.dep_name || '-'}</td><td className="px-4 py-3">{request.materialName}<span className="block font-mono text-xs text-slate-500">{request.assetNo || '-'}</span></td><td className="px-4 py-3">{request.quantity}</td><td className="max-w-52 px-4 py-3">{request.purpose || '-'}</td><td className="px-4 py-3 whitespace-nowrap">{request.createdAt ? new Date(request.createdAt).toLocaleDateString() : '-'}</td><td className="px-4 py-3">{showStatus(status)}</td><td className="px-4 py-3"><div className="flex gap-2">{request.status === 'Pending' && <><button type="button" disabled={saving} onClick={() => onUpdate(request, 'Approved')} className="rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Approve</button><button type="button" disabled={saving} onClick={() => onUpdate(request, 'Returned')} className="rounded-lg bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Return</button></>}</div></td></tr>; })}{!loading && !requests.length && <tr><td colSpan="8" className="p-10 text-center text-slate-500">No ICT asset requests found.</td></tr>}</tbody></table></section>; }
function MaintenanceTable({ assets, onAction }) { return <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm"><div className="border-b border-slate-100 p-5"><h2 className="text-lg font-bold">Maintenance Records</h2></div><table className="w-full min-w-[700px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr>{['Asset', 'Reason', 'Status', 'Action'].map((heading) => <th key={heading} className="px-4 py-3">{heading}</th>)}</tr></thead><tbody className="divide-y divide-slate-100">{assets.map((asset) => <tr key={asset._id}><td className="px-4 py-3 font-semibold">{asset.assetName} - {asset.assetNumber || asset.serialNumber}</td><td className="px-4 py-3">{asset.maintenanceReason || '-'}</td><td className="px-4 py-3">{showStatus(asset.status)}</td><td className="px-4 py-3"><select defaultValue="" onChange={(event) => event.target.value && onAction(asset, event.target.value)} className="rounded-lg border border-slate-200 px-2 py-1.5 text-xs"><option value="">Change status</option><option>Repaired</option><option>Not Repairable</option></select></td></tr>)}{!assets.length && <tr><td colSpan="4" className="p-8 text-center text-slate-500">No maintenance records yet.</td></tr>}</tbody></table></section>; }
