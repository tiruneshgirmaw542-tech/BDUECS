import React, { useCallback, useEffect, useMemo, useState } from 'react';
import API from '../../utils/api';
import { useAuth } from '../../context/authContext.jsx';
import { AlertTriangle, ArrowRight, Lock, PackageCheck, PackageOpen, RefreshCw, Search, Send, Warehouse } from 'lucide-react';
import { departments, getDepartmentName, getSafeDepartmentSelection, matchesDepartmentFilter } from './materialFilters.mjs';

const financeDepartmentOptions = departments;

const formatDate = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString('en-ET', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
};

const statusStyles = {
  Pending: 'bg-amber-50 text-amber-700 border border-amber-200',
  Approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Rejected: 'bg-rose-50 text-rose-700 border border-rose-200',
  Assigned: 'bg-blue-50 text-blue-700 border border-blue-200',
  Returned: 'bg-slate-100 text-slate-700 border border-slate-200',
  Damaged: 'bg-orange-50 text-orange-700 border border-orange-200',
  Lost: 'bg-rose-50 text-rose-700 border border-rose-200',
};

const statusLabel = (status) => status || 'Pending';
const normalizeReturnStatus = (value) => {
  const status = String(value || '').trim().toLowerCase();
  return ['pending', 'returned', 'damaged', 'lost'].find((knownStatus) => knownStatus === status)
    ?.replace(/^./, (letter) => letter.toUpperCase()) || '';
};
const getReturnStatus = (item) => {
  const returnStatus = normalizeReturnStatus(item.returnStatus);
  if (returnStatus && returnStatus !== 'Pending') return returnStatus;
  return normalizeReturnStatus(item.status) === 'Returned' ? 'Returned' : returnStatus || 'Pending';
};
const needsPaymentReceipt = (item) => !item.paymentReceiptUrl;
const materialRequestStatus = (status) => {
  const normalizedStatus = String(status || 'Pending').trim().toLowerCase();
  const knownStatuses = ['Pending', 'Approved', 'Assigned', 'Returned'];
  return knownStatuses.find((knownStatus) => knownStatus.toLowerCase() === normalizedStatus)
    || (normalizedStatus === 'return' ? 'Returned' : statusLabel(status));
};

const DepartmentSelect = ({ value, onChange, options = departments }) => (
  <label className="block">
    <span className="mb-2 block text-sm font-medium text-slate-700">Department</span>
    <select
      value={getSafeDepartmentSelection(value, options)}
      onChange={(event) => onChange(event.target.value)}
      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
    >
      {options.map((department) => (
        <option key={department} value={department}>
          {department === 'All' ? 'All Departments' : department}
        </option>
      ))}
    </select>
  </label>
);

export default function MyMaterials() {
  const { user } = useAuth();
  const [assignedMaterials, setAssignedMaterials] = useState([]);
  const [requests, setRequests] = useState([]);
  const [returnRequests, setReturnRequests] = useState([]);
  const [availableMaterials, setAvailableMaterials] = useState([]);
  const [clearanceAllApproved, setClearanceAllApproved] = useState(false);
  const [clearanceBlockReason, setClearanceBlockReason] = useState('');
  const [employeeInfo, setEmployeeInfo] = useState({
    _id: user?._id || '',
    employeeId: user?.employeeId || '',
    name: user?.name || '',
    department: user?.departmentName || getDepartmentName(user?.department),
  });
  const [selectedDepartment, setSelectedDepartment] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [requestForm, setRequestForm] = useState({
    materialId: '',
    materialName: '',
    materialType: '',
    quantity: 1,
    purpose: '',
  });
  const [requestSubmitting, setRequestSubmitting] = useState(false);
  const [returnForm, setReturnForm] = useState({
    material: '',
    assetNo: '',
    returnRemark: '',
    assignedMaterialIds: [],
  });
  const [returnSubmitting, setReturnSubmitting] = useState(false);
  const [requestSearch, setRequestSearch] = useState('');
  const [activeSection, setActiveSection] = useState('Employee Details');
  const [selectedAssigned, setSelectedAssigned] = useState([]);
  const [receiptFiles, setReceiptFiles] = useState({});
  const [receiptUploading, setReceiptUploading] = useState({});
  const [receiptErrors, setReceiptErrors] = useState({});

  const loadMaterials = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const response = await API.get('/employee/materials/my-materials');
      const data = response.data || {};
      setAssignedMaterials(data.assignedMaterials || []);
      setRequests(data.requests || []);
      setReturnRequests(data.returnRequests || []);
      setAvailableMaterials(data.availableMaterials || []);
      setClearanceAllApproved(Boolean(data.clearanceAllApproved));
      setClearanceBlockReason(data.clearanceBlockReason || '');

      const employeeDepartment = data.employee?.department || user?.departmentName || getDepartmentName(user?.department);
      setEmployeeInfo({
        _id: data.employee?._id || user?._id || '',
        employeeId: data.employee?.employeeId || user?.employeeId || '',
        name: data.employee?.name || user?.name || '',
        department: employeeDepartment,
      });
      const nextDepartment = getSafeDepartmentSelection(employeeDepartment, financeDepartmentOptions);
      setSelectedDepartment((current) => current === 'Finance' ? nextDepartment : current || nextDepartment || 'All');
    } catch (loadError) {
      console.error(loadError);
      const fallbackDepartment = getSafeDepartmentSelection(user?.departmentName || getDepartmentName(user?.department), financeDepartmentOptions);
      setEmployeeInfo((current) => ({
        ...current,
        _id: current._id || user?._id || '',
        employeeId: current.employeeId || user?.employeeId || '',
        name: current.name || user?.name || '',
        department: current.department || user?.departmentName || getDepartmentName(user?.department),
      }));
      setSelectedDepartment((current) => current || fallbackDepartment || 'All');
      setError(loadError.response?.data?.message || loadError.response?.data?.error || 'Unable to load your materials right now.');
    } finally {
      setLoading(false);
    }
  }, [user?._id, user?.employeeId, user?.name, user?.departmentName, user?.department]);

  useEffect(() => {
    loadMaterials();
  }, [loadMaterials]);

  const departmentMatches = useCallback((item) => matchesDepartmentFilter({
    ...item,
    department: item.department,
  }, selectedDepartment), [selectedDepartment]);

  const filteredAssignedMaterials = useMemo(
    () => assignedMaterials.filter(departmentMatches),
    [assignedMaterials, departmentMatches]
  );

  const pendingReturnAssignmentIds = new Set(
    returnRequests
      .filter((item) => item.status === 'Pending' && !item.resolved)
      .map((item) => String(item.assignedMaterialId || ''))
      .filter(Boolean)
  );
  const returnableAssignedMaterials = filteredAssignedMaterials.filter((item) => (
    !(item.assignedMaterialIds || [item.sportAssignmentId || item._id])
      .some((id) => pendingReturnAssignmentIds.has(String(id)))
  ));

  const filteredAvailableMaterials = useMemo(
    () => availableMaterials.filter(departmentMatches),
    [availableMaterials, departmentMatches]
  );

  const materialTypeOptions = useMemo(
    () => [...new Set(
      filteredAvailableMaterials
        .map((item) => item.materialType)
        .filter(Boolean)
    )].sort(),
    [filteredAvailableMaterials]
  );

  const materialsForSelectedType = useMemo(
    () => filteredAvailableMaterials.filter((item) => !requestForm.materialType || item.materialType === requestForm.materialType),
    [filteredAvailableMaterials, requestForm.materialType]
  );

  const filteredRequests = useMemo(() => {
    const next = requests.filter((item) => {
      const matchesSearch = !requestSearch || `${item.materialName} ${item.department} ${item.status}`.toLowerCase().includes(requestSearch.toLowerCase());
      return matchesSearch && departmentMatches(item);
    });
    return next;
  }, [departmentMatches, requestSearch, requests]);

  const filteredReturnRequests = useMemo(
    () => returnRequests.filter(departmentMatches),
    [departmentMatches, returnRequests]
  );

  const handleRequestSubmit = async (event) => {
    event.preventDefault();

    if (clearanceAllApproved) {
      setError(clearanceBlockReason || 'Cannot submit material request: Your clearance request has already been approved by all departments.');
      return;
    }

    if (!employeeInfo.employeeId) {
      setError('Employee ID is required.');
      return;
    }

    if (!employeeInfo.name?.trim()) {
      setError('Employee Name is required.');
      return;
    }

    if (!employeeInfo.department?.trim()) {
      setError('Department is required.');
      return;
    }

    if (!requestForm.materialId || !requestForm.materialName) {
      setError('Please select a material.');
      return;
    }

    if (!requestForm.materialType?.trim()) {
      setError('Material Type is required.');
      return;
    }

    if (!requestForm.purpose?.trim()) {
      setError('Please enter the purpose of the request.');
      return;
    }

    const quantity = Number(requestForm.quantity || 1);
    const selectedMaterial = availableMaterials.find((item) => item._id === requestForm.materialId);

    if (!Number.isInteger(quantity) || quantity <= 0) {
      setError('Quantity must be greater than 0.');
      return;
    }

    if (selectedMaterial && quantity > Number(selectedMaterial.availableQty || 0)) {
      setError(`Only ${selectedMaterial.availableQty || 0} units are available for this material.`);
      return;
    }

    setRequestSubmitting(true);
    try {
      await API.post('/employee/materials/my-materials/requests', {
        materialId: requestForm.materialId,
        materialName: requestForm.materialName,
        materialType: requestForm.materialType,
        quantity,
        purpose: requestForm.purpose.trim(),
      });
      setRequestForm({
        materialId: '',
        materialName: '',
        materialType: '',
        quantity: 1,
        purpose: '',
      });
      await loadMaterials();
    } catch (submitError) {
      setError(submitError.response?.data?.message || submitError.response?.data?.error || 'Unable to submit material request.');
    } finally {
      setRequestSubmitting(false);
    }
  };

  const handleReturnSubmit = async (event) => {
    event.preventDefault();

    if (!returnForm.assignedMaterialIds.length) {
      setError('Please select at least one assigned material.');
      return;
    }

    if (!returnForm.returnRemark?.trim()) {
      setError('Please enter the return remark.');
      return;
    }

    setReturnSubmitting(true);
    try {
      await API.post('/employee/materials/my-materials/return-requests', {
        material: returnForm.material,
        assetNo: returnForm.assetNo,
        returnRemark: returnForm.returnRemark,
        assignedMaterialIds: returnForm.assignedMaterialIds,
      });
      setReturnForm({
        material: '',
        assetNo: '',
        returnRemark: '',
        assignedMaterialIds: [],
      });
      setSelectedAssigned([]);
      await loadMaterials();
    } catch (submitError) {
      setError(submitError.response?.data?.message || submitError.response?.data?.error || 'Unable to submit return request.');
    } finally {
      setReturnSubmitting(false);
    }
  };

  const handleAssignedToggle = (item) => {
    const exists = selectedAssigned.some((current) => current._id === item._id);
    setActiveSection('Material Return');

    if (exists) {
      setSelectedAssigned([]);
      setReturnForm((prev) => ({
        ...prev,
        material: '',
        assetNo: '',
        assignedMaterialIds: [],
      }));
      return;
    }

    setSelectedAssigned([item]);
    setReturnForm((prev) => ({
      ...prev,
      material: item.material,
      assetNo: item.assetNo || '',
      assignedMaterialIds: item.assignedMaterialIds || [item._id],
    }));
  };

  const handleReceiptUpload = async (request) => {
    const file = receiptFiles[request._id];

    if (!file) {
      setReceiptErrors((prev) => ({ ...prev, [request._id]: 'Please choose a receipt file before sending.' }));
      return;
    }
    if (!/\.(pdf|png|jpe?g)$/i.test(file.name)) {
      setReceiptErrors((prev) => ({ ...prev, [request._id]: 'Receipt must be a PDF, PNG, JPG, or JPEG file.' }));
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setReceiptErrors((prev) => ({ ...prev, [request._id]: 'Receipt file must be 10 MB or smaller.' }));
      return;
    }
    try {
      setReceiptUploading((prev) => ({ ...prev, [request._id]: true }));
      setReceiptErrors((prev) => ({ ...prev, [request._id]: '' }));
      setMessage('');
      const formData = new FormData();
      formData.append('receipt', file);

      const response = await API.post(
        `/employee/materials/my-materials/return-requests/${request._id}/payment-receipt`,
        formData
      );

      setReceiptFiles((prev) => ({ ...prev, [request._id]: null }));
      setMessage(response.data?.message || 'Receipt uploaded successfully.');
      if (response.data?.returnRequest) {
        setReturnRequests((prev) => prev.map((item) => (
          item._id === request._id ? { ...item, ...response.data.returnRequest } : item
        )));
      }
      setReceiptErrors((prev) => ({ ...prev, [request._id]: '' }));
    } catch (uploadError) {
      setReceiptErrors((prev) => ({
        ...prev,
        [request._id]: uploadError.response?.data?.message
          || uploadError.response?.data?.error
          || uploadError.message
          || 'Unable to upload receipt.',
      }));
    } finally {
      setReceiptUploading((prev) => ({ ...prev, [request._id]: false }));
    }
  };

  useEffect(() => {
    if (returnableAssignedMaterials.length && !returnForm.assignedMaterialIds.length && !returnForm.material) {
      const firstMaterial = returnableAssignedMaterials[0];
      setReturnForm((prev) => ({
        ...prev,
        material: firstMaterial.material,
        assetNo: firstMaterial.assetNo || '',
        assignedMaterialIds: firstMaterial.assignedMaterialIds || [firstMaterial._id],
      }));
    }
  }, [returnableAssignedMaterials, returnForm.assignedMaterialIds.length, returnForm.material]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-slate-600">
        <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
        Loading your materials...
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Materials</h1>
          <p className="text-sm text-slate-600">Manage your assigned materials, requests, and returns.</p>
        </div>
        <button
          type="button"
          onClick={loadMaterials}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:border-slate-300"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {message}
        </div>
      )}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {['Employee Details', 'My Assigned Materials', 'My Material Requests', 'Material Return'].map((section) => (
            <button
              key={section}
              type="button"
              onClick={() => {
                setActiveSection(section);
              }}
              className={`rounded-xl px-3 py-2 text-xs font-semibold transition flex items-center gap-1.5 ${
                activeSection === section
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
              }`}
            >
              {section}
              {section === 'My Material Requests' && clearanceAllApproved && (
                <Lock className="h-3 w-3 text-amber-500" />
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        <section className={`${activeSection === 'Employee Details' ? 'block' : 'hidden'} rounded-2xl border border-slate-200 bg-white p-5 shadow-sm`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">1. Employee Details</h2>
          </div>
          <div className="grid gap-4">
            <DepartmentSelect value={selectedDepartment} onChange={setSelectedDepartment} options={financeDepartmentOptions} />
            <p className="text-xs text-slate-500">Employee department: {employeeInfo.department || 'N/A'}</p>

            {clearanceAllApproved && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-amber-900">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                <div className="text-xs">
                  <p className="font-semibold text-sm text-amber-900">Clearance Approved by All Departments</p>
                  <p className="text-amber-700 mt-0.5">
                    All departmental approvals have been completed for your clearance. New material requests are locked.
                  </p>
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { label: 'My Assigned Materials', value: filteredAssignedMaterials.length, icon: <PackageCheck className="h-5 w-5" /> },
                { label: 'My Material Requests', value: filteredRequests.length, icon: <PackageOpen className="h-5 w-5" /> },
                { label: 'Material Return', value: filteredReturnRequests.length, icon: <Warehouse className="h-5 w-5" /> },
              ].map((card) => (
                <div key={card.label} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                  <div className="mb-2 flex items-center justify-between text-blue-600">{card.icon}</div>
                  <div className="text-2xl font-bold text-slate-900">{card.value}</div>
                  <div className="text-xs text-slate-600">{card.label}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className={`${activeSection === 'My Assigned Materials' ? 'block' : 'hidden'} rounded-2xl border border-slate-200 bg-white p-5 shadow-sm`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">2. My Assigned Materials</h2>
          </div>
          <div className="mb-4 max-w-sm"><DepartmentSelect value={selectedDepartment} onChange={setSelectedDepartment} options={financeDepartmentOptions} /></div>

          {filteredAssignedMaterials.length ? (
            <div className="overflow-hidden rounded-xl border border-slate-200">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Material</th>
                    <th className="px-3 py-2">Asset No</th>
                    <th className="px-3 py-2">Qty</th>
                    <th className="px-3 py-2">Condition</th>
                    <th className="px-3 py-2">Assigned Date</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredAssignedMaterials.map((item) => (
                    <tr key={item._id} className="border-t border-slate-200 bg-white">
                      <td className="px-3 py-2 font-medium text-slate-800">{item.material}</td>
                      <td className="px-3 py-2 text-slate-600">{item.assetNo}</td>
                      <td className="px-3 py-2 text-slate-600">{item.quantity}</td>
                      <td className="px-3 py-2 text-slate-600">{item.condition}</td>
                      <td className="px-3 py-2 text-slate-600">{formatDate(item.assignedDate)}</td>
                      <td className="px-3 py-2">
                        <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${statusStyles[item.status] || statusStyles.Pending}`}>
                          {statusLabel(item.status)}
                        </span>
                      </td>
                      <td className="px-3 py-2">
                        {(item.assignedMaterialIds || [item.sportAssignmentId || item._id])
                          .some((id) => pendingReturnAssignmentIds.has(String(id))) ? (
                          <span className="text-xs text-amber-700">Return Requested</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAssignedToggle(item)}
                            className={`rounded-md border px-2 py-1 text-xs font-semibold ${selectedAssigned.some((current) => current._id === item._id) ? 'border-blue-200 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700'}`}
                          >
                            {selectedAssigned.some((current) => current._id === item._id) ? 'Selected' : 'Return'}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-500">
              {selectedDepartment === 'All' ? 'No assigned materials yet.' : `No ${selectedDepartment} materials are assigned to this account yet.`}
            </div>
          )}
        </section>

        <section className={`${activeSection === 'My Material Requests' ? 'block' : 'hidden'} rounded-2xl border border-slate-200 bg-white p-5 shadow-sm`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">3. My Material Requests</h2>
          </div>
          <div className="mb-4 max-w-sm"><DepartmentSelect value={selectedDepartment} onChange={setSelectedDepartment} options={financeDepartmentOptions} /></div>

          {clearanceAllApproved && (
            <div className="mb-5 flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800 shadow-sm">
              <Lock className="h-5 w-5 shrink-0 text-rose-600 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-rose-900">Material Requests Locked</h4>
                <p className="mt-1 text-xs text-rose-700">
                  Your clearance request has been approved by all departments. Employees who have received full departmental clearance approvals cannot request new university materials.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleRequestSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="block md:col-span-1">
                <span className="mb-2 block text-sm font-medium text-slate-700">Employee ID</span>
                <input
                  value={employeeInfo.employeeId || ''}
                  readOnly
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-700"
                />
              </label>

              <label className="block md:col-span-1">
                <span className="mb-2 block text-sm font-medium text-slate-700">Employee Name</span>
                <input
                  value={employeeInfo.name || ''}
                  readOnly
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-700"
                />
              </label>

              <label className="block md:col-span-1">
                <span className="mb-2 block text-sm font-medium text-slate-700">Department</span>
                <input
                  value={employeeInfo.department || 'N/A'}
                  readOnly
                  className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-700"
                />
              </label>

              <label className="block md:col-span-1">
                <span className="mb-2 block text-sm font-medium text-slate-700">Material</span>
                <select
                  value={requestForm.materialId}
                  disabled={clearanceAllApproved}
                  onChange={(event) => {
                    const selectedMaterial = filteredAvailableMaterials.find((item) => item._id === event.target.value);
                    setRequestForm((prev) => ({
                      ...prev,
                      materialId: event.target.value,
                      materialName: selectedMaterial?.materialName || '',
                      materialType: selectedMaterial?.materialType || '',
                    }));
                  }}
                  className={`w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm ${
                    clearanceAllApproved
                      ? 'bg-slate-100 cursor-not-allowed text-slate-400'
                      : 'bg-slate-50 text-slate-800 focus:border-blue-500'
                  }`}
                  required
                >
                  <option value="">Select material</option>
                  {materialsForSelectedType.map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.materialName} ({item.code || 'No code'})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block md:col-span-1">
                <span className="mb-2 block text-sm font-medium text-slate-700">Material Type</span>
                <select
                  value={requestForm.materialType || ''}
                  disabled={clearanceAllApproved}
                  onChange={(event) => {
                    const materialType = event.target.value;
                    const selectedMaterial = filteredAvailableMaterials.find((item) => item.materialType === materialType);
                    setRequestForm((prev) => ({
                      ...prev,
                      materialType,
                      materialId: selectedMaterial?._id || '',
                      materialName: selectedMaterial?.materialName || '',
                    }));
                  }}
                  className={`w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm ${
                    clearanceAllApproved
                      ? 'bg-slate-100 cursor-not-allowed text-slate-400'
                      : 'bg-slate-50 text-slate-800 focus:border-blue-500'
                  }`}
                  required
                >
                  <option value="">Select material type</option>
                  {materialTypeOptions.map((materialType) => <option key={materialType} value={materialType}>{materialType}</option>)}
                </select>
              </label>

              <label className="block md:col-span-1">
                <span className="mb-2 block text-sm font-medium text-slate-700">Quantity</span>
                <input
                  type="number"
                  min="1"
                  disabled={clearanceAllApproved}
                  value={requestForm.quantity}
                  onChange={(event) => setRequestForm((prev) => ({ ...prev, quantity: Number(event.target.value) || 1 }))}
                  className={`w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm ${
                    clearanceAllApproved
                      ? 'bg-slate-100 cursor-not-allowed text-slate-400'
                      : 'bg-slate-50 text-slate-800 focus:border-blue-500'
                  }`}
                />
              </label>

              <label className="block md:col-span-2">
                <span className="mb-2 block text-sm font-medium text-slate-700">Purpose</span>
                <textarea
                  rows="3"
                  disabled={clearanceAllApproved}
                  value={requestForm.purpose}
                  onChange={(event) => setRequestForm((prev) => ({ ...prev, purpose: event.target.value }))}
                  placeholder={clearanceAllApproved ? 'Material requests are locked due to approved clearance.' : 'For office work'}
                  className={`w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm ${
                    clearanceAllApproved
                      ? 'bg-slate-100 cursor-not-allowed text-slate-400'
                      : 'bg-slate-50 text-slate-800 focus:border-blue-500'
                  }`}
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={requestSubmitting || clearanceAllApproved}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition ${
                clearanceAllApproved
                  ? 'bg-slate-400 cursor-not-allowed opacity-60'
                  : 'bg-blue-600 hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60'
              }`}
            >
              {requestSubmitting ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : clearanceAllApproved ? (
                <Lock className="h-4 w-4" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {clearanceAllApproved ? 'Requests Locked (Clearance Approved)' : 'Submit Request'}
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-800">Request Status</h3>
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  value={requestSearch}
                  onChange={(event) => setRequestSearch(event.target.value)}
                  placeholder="Search"
                  className="w-36 rounded-lg border border-slate-200 bg-white py-1.5 pl-8 pr-2 text-xs outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Department</th>
                    <th className="px-3 py-2">Material</th>
                    <th className="px-3 py-2">Qty</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRequests.length ? (
                    filteredRequests.map((item) => (
                      <tr key={item._id} className="border-t border-slate-200">
                        {(() => {
                          const status = materialRequestStatus(item.status);
                          return (
                            <>
                        <td className="px-3 py-2 text-slate-600">{formatDate(item.createdAt)}</td>
                        <td className="px-3 py-2 text-slate-600">{item.department}</td>
                        <td className="px-3 py-2 text-slate-800 font-medium">{item.materialName}</td>
                        <td className="px-3 py-2 text-slate-600">{item.quantity}</td>
                        <td className="px-3 py-2">
                          <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${statusStyles[status] || statusStyles.Pending}`}>
                            {status}
                          </span>
                        </td>
                            </>
                          );
                        })()}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="px-3 py-6 text-center text-slate-500">
                        {selectedDepartment === 'All' ? 'No material requests yet.' : `No ${selectedDepartment} material requests yet.`}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className={`${activeSection === 'Material Return' ? 'block' : 'hidden'} rounded-2xl border border-slate-200 bg-white p-5 shadow-sm`}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">4. Material Return</h2>
          </div>
          <div className="mb-4 max-w-sm"><DepartmentSelect value={selectedDepartment} onChange={setSelectedDepartment} options={financeDepartmentOptions} /></div>

          <form onSubmit={handleReturnSubmit} className="space-y-4">
            <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-800">
              <p className="font-semibold">Assigned Materials</p>
              <div className="mt-3 space-y-2">
                {returnableAssignedMaterials.length ? (
                  returnableAssignedMaterials.map((item) => (
                    <label key={item._id} className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2">
                      <input
                        type="checkbox"
                        checked={selectedAssigned.some((current) => current._id === item._id)}
                        onChange={() => handleAssignedToggle(item)}
                        className="h-4 w-4 accent-blue-600"
                      />
                      <span>
                        {item.material} - {item.assetNo || 'No asset number'}
                      </span>
                    </label>
                  ))
                ) : (
                  <p className="text-slate-500">No assigned materials are available for this department.</p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <p className="font-semibold">Note</p>
              <p className="mt-1">
                Lost/Damaged status is determined by the officer after inspection. Employees cannot select it manually.
              </p>
            </div>

            <label className="block">
              <span className="mb-2 block text-sm font-medium text-slate-700">Return Remark</span>
              <textarea
                rows="3"
                value={returnForm.returnRemark}
                onChange={(event) => setReturnForm((prev) => ({ ...prev, returnRemark: event.target.value }))}
                placeholder="Returning the material as requested."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 focus:border-blue-500"
              />
            </label>

            <button
              type="submit"
              disabled={returnSubmitting || !selectedAssigned.length}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {returnSubmitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
              Submit Return Request
            </button>
          </form>

          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <h3 className="mb-3 text-sm font-semibold text-slate-800">Return Requests</h3>
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Department</th>
                    <th className="px-3 py-2">Material</th>
                    <th className="px-3 py-2">Return Status</th>
                    <th className="px-3 py-2">Repair/Cost</th>
                    <th className="px-3 py-2">Payment</th>
                    <th className="px-3 py-2">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReturnRequests.length ? (
                    filteredReturnRequests.map((item) => (
                      <tr key={item._id} className="border-t border-slate-200 align-top">
                        <td className="px-3 py-2 text-slate-600">{formatDate(item.createdAt)}</td>
                        <td className="px-3 py-2 text-slate-600">{item.department}</td>
                        <td className="px-3 py-2 text-slate-800 font-medium">
                          <div>{item.material}</div>
                          <div className="text-[11px] text-slate-500">Asset No: {item.assetNo || '-'}</div>
                        </td>
                        <td className="px-3 py-2">
                          <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${statusStyles[getReturnStatus(item)] || statusStyles.Pending}`}>
                            {getReturnStatus(item)}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          {item.repairReplacementCost ? `${item.repairReplacementCost} ETB` : '-'}
                        </td>
                        <td className="px-3 py-2 text-slate-700">
                          <div className="font-medium">
                            {item.financeVerified ? 'Paid' : item.paymentReceiptUrl ? 'Pending Verification' : item.paymentStatus || 'Unpaid'}
                          </div>
                          {item.financeVerified && <div className="text-[11px] text-emerald-600">Receipt Verified by Finance</div>}
                          {item.paymentReceiptUrl && (
                            <a
                              href={item.paymentReceiptUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="mt-1 block max-w-40 truncate text-[11px] text-blue-700 underline"
                              title={item.paymentReceiptName || 'View uploaded receipt'}
                            >
                              {item.paymentReceiptName || 'View uploaded receipt'}
                            </a>
                          )}
                        </td>
                        <td className="px-3 py-2">
                          {needsPaymentReceipt(item) ? (
                            <div className="space-y-2">
                              <div className="text-[11px] font-semibold text-amber-700">Upload Payment Receipt</div>
                              <input
                                id={`receipt-upload-${item._id}`}
                                type="file"
                                accept="application/pdf,image/png,image/jpeg,.pdf,.png,.jpg,.jpeg"
                                aria-label={`Upload payment receipt for ${item.material}`}
                                className="block w-full cursor-pointer text-[11px] text-slate-600 file:mr-2 file:cursor-pointer file:rounded-md file:border-0 file:bg-blue-600 file:px-2.5 file:py-1.5 file:text-[11px] file:font-semibold file:text-white hover:file:bg-blue-700"
                                onChange={(event) => {
                                  const file = event.target.files?.[0] || null;
                                  setReceiptFiles((prev) => ({ ...prev, [item._id]: file }));
                                  setReceiptErrors((prev) => ({ ...prev, [item._id]: '' }));
                                  setError('');
                                }}
                              />
                              {receiptFiles[item._id] && (
                                <div className="max-w-48 truncate text-[11px] text-slate-600" title={receiptFiles[item._id].name}>
                                  Selected: {receiptFiles[item._id].name}
                                </div>
                              )}
                              {receiptErrors[item._id] && (
                                <div role="alert" className="text-[11px] text-rose-700">
                                  {receiptErrors[item._id]}
                                </div>
                              )}
                              <button
                                type="button"
                                disabled={receiptUploading[item._id]}
                                onClick={() => handleReceiptUpload(item)}
                                className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                              >
                                {receiptUploading[item._id] ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                                {receiptUploading[item._id] ? 'Sending...' : 'Send Receipt'}
                              </button>
                            </div>
                          ) : (
                            <span className={`text-[11px] ${item.receiptVerified ? 'text-emerald-700' : 'text-amber-700'}`}>
                              {item.financeVerified ? 'Payment Completed' : 'Awaiting Finance Verification'}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="px-3 py-6 text-center text-slate-500">
                        No material return requests yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
