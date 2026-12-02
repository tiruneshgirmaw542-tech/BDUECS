import React, { useEffect, useMemo, useState } from 'react';
import API from '../../utils/api';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  PackageCheck,
  PackageOpen,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

const tabs = [
  'All Materials',
  'Add/Register Material',
  'Assign Material',
  'Material Requests',
  'Return Requests',
  'Lost/Damaged Materials',
];

const departmentOptions = ['Property', 'ICT', 'Library', 'Finance', 'Academic'];
const materialTypeOptions = ['Asset / Device', 'Equipment', 'Network Equipment', 'Furniture', 'Accessory', 'Consumable', 'Stationery', 'Book / Reference'];
const conditionOptions = ['New', 'Good', 'Fair', 'Damaged' ,'Lost'];
const materialStatusOptions = ['Available', 'Unavailable', 'Damaged', 'Lost'];

const registerDefaults = {
  materialName: '',
  department: 'Library',
  materialType: 'Book / Reference',
  code: '',
  quantity: 1,
  condition: 'New',
  status: 'Available',
  location: '',
};

const assignDefaults = {
  employeeId: '',
  materialId: '',
  quantity: 1,
  condition: 'Good',
  assignedDate: new Date().toISOString().slice(0, 10),
  requestId: '',
};

const getEmployeeName = (employee) => employee?.userId?.name || employee?.name || '';
const getEmployeeDepartment = (employee) => employee?.department?.dep_name || employee?.departmentName || employee?.department || '';
const getEmployeePosition = (employee) => employee?.position || employee?.designation || 'Employee';

export default function LibraryMaterials() {
  const [activeTab, setActiveTab] = useState('All Materials');
  const [searchTerm, setSearchTerm] = useState('');
  const [libraryAssets, setLibraryAssets] = useState([]);
  const [materialRequests, setMaterialRequests] = useState([]);
  const [returnRequests, setReturnRequests] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const libraryRequests = useMemo(
    () => materialRequests.filter((request) => {
      const department = String(request.department || request.employeeId?.department?.dep_name || '').trim().toLowerCase();
      const materialName = String(request.materialName || '').trim().toLowerCase();
      const libraryAssetMatch = libraryAssets.some((asset) => {
        const assetName = String(asset.materialName || asset.bookTitle || '').trim().toLowerCase();
        return assetName && assetName === materialName;
      });

      return department === 'library' || libraryAssetMatch;
    }),
    [materialRequests, libraryAssets],
  );
  const [registerForm, setRegisterForm] = useState(registerDefaults);
  const [assignForm, setAssignForm] = useState(assignDefaults);
  const [registerSubmitting, setRegisterSubmitting] = useState(false);
  const [assignSubmitting, setAssignSubmitting] = useState(false);
  const [requestLoading, setRequestLoading] = useState({});
  const [inspectState, setInspectState] = useState({});
  const [selectedReturnRequestId, setSelectedReturnRequestId] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      setError('');

      const [assetsResult, requestsResult, returnsResult, employeesResult] = await Promise.allSettled([
        API.get('/library/assets'),
        API.get('/library/material-requests'),
        API.get('/library/return-requests'),
        API.get('/library/employees'),
      ]);

      const assetsResponse = assetsResult.status === 'fulfilled' ? assetsResult.value : null;
      const requestsResponse = requestsResult.status === 'fulfilled' ? requestsResult.value : null;
      const returnsResponse = returnsResult.status === 'fulfilled' ? returnsResult.value : null;
      const employeesResponse = employeesResult.status === 'fulfilled' ? employeesResult.value : null;

      setLibraryAssets(assetsResponse?.data?.assets || assetsResponse?.data?.data || []);
      setMaterialRequests(requestsResponse?.data?.requests || []);
      setReturnRequests(returnsResponse?.data?.requests || []);
      setEmployees(employeesResponse?.data?.employees || []);

      const failedRequests = [assetsResult, requestsResult, returnsResult, employeesResult]
        .filter((result) => result.status === 'rejected');

      if (failedRequests.length > 0) {
        const firstError = failedRequests[0].reason;
        setError(firstError?.response?.data?.error || firstError?.response?.data?.message || 'Unable to load some library material data.');
      }
    } catch (loadError) {
      console.error(loadError);
      setError(loadError.response?.data?.error || loadError.response?.data?.message || 'Unable to load library material data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredAssets = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return libraryAssets;

    return libraryAssets.filter((asset) => {
      const searchable = [
        asset.materialName,
        asset.code,
        asset.materialType,
        asset.status,
        asset.condition,
        asset.employeeId?.userId?.name,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchable.includes(term);
    });
  }, [libraryAssets, searchTerm]);

  const filteredRequests = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const sourceRequests = libraryRequests;
    if (!term) return sourceRequests;

    return sourceRequests.filter((request) => {
      const searchable = [
        request.employeeName,
        request.department,
        request.materialName,
        request.materialType,
        request.status,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchable.includes(term);
    });
  }, [libraryRequests, searchTerm]);

  const filteredReturnRequests = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const libraryReturnRequests = returnRequests.filter((request) => String(request.department || '').trim().toLowerCase() === 'library');
    if (!term) return libraryReturnRequests;

    return libraryReturnRequests.filter((request) => {
      const searchable = [
        request.employeeName,
        request.material,
        request.assetNo,
        request.returnStatus,
        request.paymentStatus,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return searchable.includes(term);
    });
  }, [returnRequests, searchTerm]);
  const selectedReturnRequest = filteredReturnRequests.find((request) => request._id === selectedReturnRequestId);

  const selectedAssignMaterial = assignForm.materialId
    ? libraryAssets.find((item) => item._id === assignForm.materialId)
    : null;

  const selectedEmployee = useMemo(() => {
    if (!assignForm.employeeId) return null;

    return employees.find((item) => String(item._id) === String(assignForm.employeeId))
      || employees.find((item) => String(item.employeeId) === String(assignForm.employeeId));
  }, [assignForm.employeeId, employees]);

  const selectedEmployeeName = getEmployeeName(selectedEmployee);
  const selectedEmployeeDepartment = getEmployeeDepartment(selectedEmployee);
  const selectedEmployeePosition = getEmployeePosition(selectedEmployee);

  const stats = [
    { label: 'Total Materials', value: libraryAssets.length, icon: BookOpen },
    {
      label: 'Available',
      value: libraryAssets.reduce((sum, item) => sum + Number(item.availableQty || 0), 0),
      icon: PackageCheck,
    },
    { label: 'Material Requests', value: libraryRequests.filter((item) => item.status === 'Pending').length, icon: PackageOpen },
    {
      label: 'Return Requests',
      value: returnRequests.filter((item) => item.returnStatus === 'Pending' || !item.returnStatus).length,
      icon: AlertTriangle,
    },
  ];

  const handleRegisterSubmit = async (event) => {
    event.preventDefault();

    const materialName = registerForm.materialName.trim();
    const code = registerForm.code.trim();
    const quantity = Number(registerForm.quantity);

    if (!materialName) {
      setError('Material Name is required.');
      return;
    }

    if (!registerForm.department) {
      setError('Department is required.');
      return;
    }

    if (!registerForm.materialType) {
      setError('Material Type is required.');
      return;
    }

    if (!code) {
      setError('Code / Asset ID is required.');
      return;
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      setError('Quantity must be an integer greater than 0.');
      return;
    }

    if (!registerForm.condition) {
      setError('Condition is required.');
      return;
    }

    if (!materialStatusOptions.includes(registerForm.status)) {
      setError('Please select a valid material status.');
      return;
    }

    const duplicateMaterial = libraryAssets.some((item) => item.code?.trim().toLowerCase() === code.toLowerCase());

    if (duplicateMaterial) {
      setError('This Code / Asset ID already exists. Please use a unique value.');
      return;
    }

    setRegisterSubmitting(true);
    setError('');

    try {
      await API.post('/library/assets/register', {
        materialName,
        department: registerForm.department,
        materialType: registerForm.materialType,
        code,
        quantity,
        condition: registerForm.condition,
        status: registerForm.status,
        location: registerForm.location.trim(),
      });

      setRegisterForm(registerDefaults);
      await loadData();
      setActiveTab('All Materials');
    } catch (registerError) {
      setError(registerError.response?.data?.error || registerError.response?.data?.message || 'Unable to register material.');
    } finally {
      setRegisterSubmitting(false);
    }
  };

  const handleAssignSubmit = async (event) => {
    event.preventDefault();

    if (!assignForm.employeeId || !assignForm.materialId) {
      setError('Please select both employee and material before assigning.');
      return;
    }

    const material = selectedAssignMaterial;
    const employee = selectedEmployee;

    if (!material) {
      setError('Selected material could not be found.');
      return;
    }

    if (!employee) {
      setError('Employee not found.');
      return;
    }

    const quantity = Number(assignForm.quantity);

    if (!Number.isInteger(quantity) || quantity < 1) {
      setError('Quantity must be an integer greater than 0.');
      return;
    }

    if ((Number(material.availableQty || 0)) < quantity) {
      setError(`Only ${material.availableQty || 0} materials are available.`);
      return;
    }

    try {
      setAssignSubmitting(true);
      setError('');

      await API.post('/library/assets/issue', {
        employeeId: employee._id,
        materialId: material._id,
        materialName: material.materialName,
        department: 'Library',
        materialType: material.materialType,
        code: material.code,
        quantity,
        condition: assignForm.condition,
        assignedDate: assignForm.assignedDate,
        requestId: assignForm.requestId || undefined,
      });

      setAssignForm(assignDefaults);
      await loadData();
      setActiveTab('All Materials');
    } catch (assignError) {
      setError(assignError.response?.data?.error || assignError.response?.data?.message || 'Unable to assign material.');
    } finally {
      setAssignSubmitting(false);
    }
  };

  const startAssignRequest = (request) => {
    const employeeId = request.employeeId?._id || request.employeeId;
    const materialName = String(request.materialName || '').trim().toLowerCase();
    const quantity = Number(request.quantity || 1);
    const material = libraryAssets.find((item) =>
      String(item.materialName || item.bookTitle || '').trim().toLowerCase() === materialName
      && Number(item.availableQty || 0) >= quantity
    );

    if (!employeeId) {
      setError('The employee on this request could not be identified.');
      return;
    }
    if (!material) {
      setError(`No Library stock is available for ${request.materialName || 'this request'} in the requested quantity.`);
      return;
    }

    setError('');
    setAssignForm({ ...assignDefaults, employeeId: String(employeeId), materialId: material._id, quantity, requestId: request._id });
    setActiveTab('Assign Material');
  };

  const handleRequestAction = async (requestId, action) => {
    try {
      setRequestLoading((prev) => ({ ...prev, [requestId]: true }));
      setError('');

      if (action === 'approve') {
        await API.put(`/library/material-requests/${requestId}/approve`);
      } else {
        await API.put(`/library/material-requests/${requestId}/reject`, {
          remarks: 'Rejected by Library Officer',
        });
      }

      await loadData();
    } catch (requestError) {
      setError(requestError.response?.data?.error || requestError.response?.data?.message || 'Unable to update material request.');
    } finally {
      setRequestLoading((prev) => ({ ...prev, [requestId]: false }));
    }
  };

  const handleInspectionSave = async (requestId) => {
    try {
      setRequestLoading((prev) => ({ ...prev, [requestId]: true }));
      setError('');
      const payload = inspectState[requestId] || {};

      await API.put(`/library/return-requests/${requestId}/inspect`, {
        returnStatus: payload.returnStatus || 'Returned',
        condition: payload.condition || 'Good',
        repairReplacementCost: Number(payload.repairReplacementCost || 0),
        officerRemarks: payload.officerRemarks || '',
      });

      await loadData();
      setInspectState((prev) => ({ ...prev, [requestId]: {} }));
      setSelectedReturnRequestId('');
    } catch (inspectError) {
      setError(inspectError.response?.data?.error || inspectError.response?.data?.message || 'Unable to save inspection result.');
    } finally {
      setRequestLoading((prev) => ({ ...prev, [requestId]: false }));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Library Materials</h2>
          <p className="text-sm text-slate-600">Manage the library inventory, assignments, requests, returns, and damaged items.</p>
        </div>

        <button
          type="button"
          onClick={loadData}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:border-slate-300"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
              </div>
              <div className="rounded-xl bg-blue-50 p-2 text-blue-600">
                <Icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`rounded-xl px-3 py-2 text-xs font-semibold transition ${
                activeTab === tab
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h3 className="text-lg font-bold text-slate-900">{activeTab}</h3>

          <div className="relative w-full max-w-xs">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-700 outline-none focus:border-blue-500"
              placeholder="Search materials..."
            />
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-[180px] items-center justify-center text-sm text-slate-500">
            <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
            Loading library material records...
          </div>
        ) : (
          <>
            {activeTab === 'All Materials' && (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Material</th>
                      <th className="px-3 py-2">Code / ID</th>
                      <th className="px-3 py-2">Type</th>
                      <th className="px-3 py-2">Qty</th>
                      <th className="px-3 py-2">Available</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Condition</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAssets.length ? (
                      filteredAssets.map((item) => (
                        <tr key={item._id} className="border-t border-slate-200">
                          <td className="px-3 py-2 font-medium text-slate-800">{item.materialName || item.bookTitle}</td>
                          <td className="px-3 py-2 text-slate-600">{item.code || item.bookAccessionNo || 'N/A'}</td>
                          <td className="px-3 py-2 text-slate-600">{item.materialType || 'Book'}</td>
                          <td className="px-3 py-2 text-slate-600">{item.quantity || 1}</td>
                          <td className="px-3 py-2 text-slate-600">{item.availableQty ?? item.quantity ?? 1}</td>
                          <td className="px-3 py-2">
                            <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${item.status === 'Available' ? 'bg-emerald-50 text-emerald-700' : item.status === 'Damaged' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-700'}`}>
                              {item.status || 'Available'}
                            </span>
                          </td>
                          <td className="px-3 py-2 text-slate-600">{item.condition || 'Good'}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="px-3 py-8 text-center text-slate-500">
                          No library materials found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'Add/Register Material' && (
              <form onSubmit={handleRegisterSubmit} className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Material Name</span>
                  <input
                    value={registerForm.materialName}
                    onChange={(event) => setRegisterForm((prev) => ({ ...prev, materialName: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                    placeholder="Computer Science Book"
                    required
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Department</span>
                  <select
                    value={registerForm.department}
                    onChange={(event) => setRegisterForm((prev) => ({ ...prev, department: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                    required
                  >
                    {departmentOptions.map((department) => (
                      <option key={department} value={department}>{department}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Material Type</span>
                  <select
                    value={registerForm.materialType}
                    onChange={(event) => setRegisterForm((prev) => ({ ...prev, materialType: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                    required
                  >
                    {materialTypeOptions.map((type) => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Code / Asset ID</span>
                  <input
                    value={registerForm.code}
                    onChange={(event) => setRegisterForm((prev) => ({ ...prev, code: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                    placeholder="LIB-001"
                    required
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Quantity</span>
                  <input
                    type="number"
                    min="1"
                    value={registerForm.quantity}
                    onChange={(event) => setRegisterForm((prev) => ({ ...prev, quantity: Number(event.target.value) || 1 }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Status</span>
                  <select
                    value={registerForm.status}
                    onChange={(event) => setRegisterForm((prev) => ({ ...prev, status: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                    required
                  >
                    {materialStatusOptions.map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Condition</span>
                  <select
                    value={registerForm.condition}
                    onChange={(event) => setRegisterForm((prev) => ({ ...prev, condition: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                  >
                    {conditionOptions.map((condition) => (
                      <option key={condition} value={condition}>{condition}</option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Location</span>
                  <input
                    value={registerForm.location}
                    onChange={(event) => setRegisterForm((prev) => ({ ...prev, location: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                    placeholder="Shelf A"
                  />
                </label>

                <div className="md:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={registerSubmitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {registerSubmitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    Save Material
                  </button>
                </div>
              </form>
            )}

            {activeTab === 'Assign Material' && (
              <form onSubmit={handleAssignSubmit} className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Employee ID</span>
                  <select
                    value={assignForm.employeeId}
                    onChange={(event) => setAssignForm((prev) => ({ ...prev, employeeId: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                    required
                  >
                    <option value="">Select Employee ID</option>
                    {employees.map((employee) => {
                      const employeeId = employee.employeeId || employee._id;
                      const employeeName = employee.userId?.name || 'Employee';
                      const department = employee.department?.dep_name || employee.departmentName || '';

                      return (
                        <option key={employee._id} value={employee._id}>
                          {employeeId} - {employeeName}{department ? ` (${department})` : ''}
                        </option>
                      );
                    })}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Employee Name</span>
                  <input
                    value={selectedEmployeeName}
                    readOnly
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-600"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Department</span>
                  <input
                    value={selectedEmployeeDepartment}
                    readOnly
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-600"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Position</span>
                  <input
                    value={selectedEmployeePosition}
                    readOnly
                    className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3 py-2.5 text-sm text-slate-600"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Material</span>
                  <select
                    value={assignForm.materialId}
                    onChange={(event) => setAssignForm((prev) => ({ ...prev, materialId: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                    required
                  >
                    <option value="">
                      {libraryAssets.length ? 'Select Material' : 'No materials registered yet'}
                    </option>
                    {libraryAssets.map((item) => (
                      <option key={item._id} value={item._id}>
                        {item.materialName || item.bookTitle} ({item.code || item.bookAccessionNo || 'No code'})
                        {item.materialType ? ` - ${item.materialType}` : ''}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Quantity</span>
                  <input
                    type="number"
                    min="1"
                    value={assignForm.quantity}
                    onChange={(event) => setAssignForm((prev) => ({ ...prev, quantity: Number(event.target.value) || 1 }))}
                    readOnly={Boolean(assignForm.requestId)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                  />
                </label>

                <label className="block">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Condition</span>
                  <select
                    value={assignForm.condition}
                    onChange={(event) => setAssignForm((prev) => ({ ...prev, condition: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                  >
                    <option value="Good">Good</option>
                    <option value="Fair">Fair</option>
                    <option value="Damaged">Damaged</option>
                  </select>
                </label>

                <label className="block md:col-span-2">
                  <span className="mb-2 block text-sm font-medium text-slate-700">Assigned Date</span>
                  <input
                    type="date"
                    value={assignForm.assignedDate}
                    onChange={(event) => setAssignForm((prev) => ({ ...prev, assignedDate: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-blue-500"
                  />
                </label>

                <div className="md:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={assignSubmitting}
                    className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {assignSubmitting ? <RefreshCw className="h-4 w-4 animate-spin" /> : <PackageCheck className="h-4 w-4" />}
                    Assign Material
                  </button>
                </div>
              </form>
            )}

            {activeTab === 'Material Requests' && (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Employee</th>
                      <th className="px-3 py-2">Department</th>
                      <th className="px-3 py-2">Material</th>
                      <th className="px-3 py-2">Qty</th>
                      <th className="px-3 py-2">Purpose</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRequests.length ? (
                      filteredRequests.map((request) => (
                        <tr key={request._id} className="border-t border-slate-200">
                          <td className="px-3 py-2 text-slate-700">{request.employeeName}</td>
                          <td className="px-3 py-2 text-slate-600">{request.department}</td>
                          <td className="px-3 py-2 text-slate-800 font-medium">{request.materialName}</td>
                          <td className="px-3 py-2 text-slate-600">{request.quantity}</td>
                          <td className="px-3 py-2 text-slate-600">{request.purpose || '-'}</td>
                          <td className="px-3 py-2">
                            <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${request.status === 'Approved' ? 'bg-emerald-50 text-emerald-700' : request.status === 'Rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                              {request.status}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            {request.status === 'Pending' ? (
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  disabled={requestLoading[request._id]}
                                  onClick={() => handleRequestAction(request._id, 'approve')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                                >
                                  {requestLoading[request._id] ? <RefreshCw className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
                                  Approve
                                </button>
                                <button
                                  type="button"
                                  disabled={requestLoading[request._id]}
                                  onClick={() => handleRequestAction(request._id, 'reject')}
                                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                                >
                                  {requestLoading[request._id] ? <RefreshCw className="h-3 w-3 animate-spin" /> : <XCircle className="h-3 w-3" />}
                                  Return
                                </button>
                              </div>
                            ) : request.status === 'Approved' ? (
                              <button
                                type="button"
                                disabled={requestLoading[request._id]}
                                onClick={() => startAssignRequest(request)}
                                className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                              >
                                <PackageCheck className="h-3 w-3" />
                                Assign
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-500">{request.status}</span>
                            )}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="px-3 py-8 text-center text-slate-500">
                          No material requests found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {activeTab === 'Return Requests' && (
              <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_21.5rem]">
                <section className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
                  <table className="w-full min-w-[900px] text-left text-sm">
                    <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
                      <tr>{['Material', 'Employee', 'Quantity', 'Condition', 'Date', 'Return Status', 'Payment', 'Action'].map((heading) => <th key={heading} className="px-3 py-3">{heading}</th>)}</tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredReturnRequests.length ? filteredReturnRequests.map((request) => (
                        <tr key={request._id} className={selectedReturnRequestId === request._id ? 'bg-blue-50' : 'hover:bg-slate-50'}>
                          <td className="px-3 py-3 font-semibold text-slate-800">{request.material || 'N/A'}<span className="block text-xs font-normal text-slate-500">{request.assetNo || 'No asset number'}</span></td>
                          <td className="px-3 py-3 font-medium text-slate-800">{request.employeeName || 'N/A'}<span className="block text-xs text-slate-500">{request.employeeNumber || ''}</span></td>
                          <td className="px-3 py-3 text-slate-700">{request.quantity || 1}</td>
                          <td className="px-3 py-3 text-slate-700">{request.inspectionCondition || 'Pending inspection'}</td>
                          <td className="px-3 py-3 text-slate-700">{request.createdAt ? new Date(request.createdAt).toLocaleDateString() : 'N/A'}</td>
                          <td className="px-3 py-3">
                            <span className={`inline-flex rounded-full px-2 py-1 text-[10px] font-semibold ${
                              request.returnStatus === 'Returned' ? 'bg-emerald-50 text-emerald-700'
                                : request.returnStatus === 'Damaged' ? 'bg-orange-50 text-orange-700'
                                  : request.returnStatus === 'Lost' ? 'bg-rose-50 text-rose-700'
                                    : 'bg-amber-50 text-amber-700'
                            }`}>{request.returnStatus || 'Pending'}</span>
                          </td>
                          <td className="px-3 py-3 text-slate-700">{request.paymentStatus || 'Unpaid'}</td>
                          <td className="px-3 py-3">
                            {request.resolved ? <span className="text-xs font-medium text-emerald-700">Resolved</span> : (
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedReturnRequestId(request._id);
                                  setInspectState((prev) => ({
                                    ...prev,
                                    [request._id]: {
                                      returnStatus: request.returnStatus === 'Pending' ? 'Returned' : request.returnStatus,
                                      condition: request.inspectionCondition || 'Good',
                                      repairReplacementCost: request.repairReplacementCost ?? 0,
                                      officerRemarks: request.officerRemarks || '',
                                    },
                                  }));
                                }}
                                className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                              >
                                Inspect
                              </button>
                            )}
                          </td>
                        </tr>
                      )) : (
                        <tr><td colSpan="8" className="p-8 text-center text-slate-500">{loading ? 'Loading return requests...' : 'No Library return requests found.'}</td></tr>
                      )}
                    </tbody>
                  </table>
                </section>

                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    if (selectedReturnRequestId) handleInspectionSave(selectedReturnRequestId);
                  }}
                  className="h-fit space-y-5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                    <span className="rounded-lg bg-blue-50 p-2 text-blue-600"><ShieldCheck className="h-5 w-5" /></span>
                    <h3 className="text-lg font-bold text-slate-900">Asset Inspection</h3>
                  </div>
                  {selectedReturnRequest ? (
                    <div className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                      <strong className="block text-slate-800">{selectedReturnRequest.material} · {selectedReturnRequest.assetNo || 'No code'}</strong>
                      <span>{selectedReturnRequest.employeeName || 'N/A'} · Qty {selectedReturnRequest.quantity || 1}</span>
                    </div>
                  ) : (
                    <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-500">Select Inspect from a return request.</p>
                  )}
                  <fieldset disabled={!selectedReturnRequestId} className="space-y-4 disabled:opacity-60">
                    <label className="block">
                      <span className="mb-2 block text-sm font-medium text-slate-700">Return Status</span>
                      <select
                        value={inspectState[selectedReturnRequestId]?.returnStatus || 'Returned'}
                        onChange={(event) => setInspectState((prev) => ({ ...prev, [selectedReturnRequestId]: { ...(prev[selectedReturnRequestId] || {}), returnStatus: event.target.value } }))}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500"
                      >
                        <option value="Returned">Returned</option><option value="Damaged">Damaged</option><option value="Lost">Lost</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-2 block text-sm font-medium text-slate-700">Condition</span>
                      <select
                        value={inspectState[selectedReturnRequestId]?.condition || 'Good'}
                        onChange={(event) => setInspectState((prev) => ({ ...prev, [selectedReturnRequestId]: { ...(prev[selectedReturnRequestId] || {}), condition: event.target.value } }))}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500"
                      >
                        {conditionOptions.map((condition) => <option key={condition} value={condition}>{condition}</option>)}
                      </select>
                    </label>
                    <label className="block">
                      <span className="mb-2 block text-sm font-medium text-slate-700">Repair / Replacement Cost (ETB)</span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={inspectState[selectedReturnRequestId]?.repairReplacementCost ?? 0}
                        onChange={(event) => setInspectState((prev) => ({ ...prev, [selectedReturnRequestId]: { ...(prev[selectedReturnRequestId] || {}), repairReplacementCost: event.target.value } }))}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-2 block text-sm font-medium text-slate-700">Inspection Note</span>
                      <textarea
                        rows="3"
                        value={inspectState[selectedReturnRequestId]?.officerRemarks || ''}
                        onChange={(event) => setInspectState((prev) => ({ ...prev, [selectedReturnRequestId]: { ...(prev[selectedReturnRequestId] || {}), officerRemarks: event.target.value } }))}
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:border-blue-500"
                      />
                    </label>
                    <button type="submit" disabled={!selectedReturnRequestId || Boolean(requestLoading[selectedReturnRequestId])} className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                      {requestLoading[selectedReturnRequestId] ? 'Saving...' : 'Accept Return / Save Inspection'}
                    </button>
                  </fieldset>
                </form>
              </div>
            )}

            {activeTab === 'Lost/Damaged Materials' && (
              <div className="overflow-hidden rounded-xl border border-slate-200">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Material</th>
                      <th className="px-3 py-2">Code</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="px-3 py-2">Cost</th>
                      <th className="px-3 py-2">Payment</th>
                    </tr>
                  </thead>
                  <tbody>
                    {libraryAssets.filter((item) => item.status === 'Damaged' || item.status === 'Lost').length ? (
                      libraryAssets
                        .filter((item) => item.status === 'Damaged' || item.status === 'Lost')
                        .map((item) => (
                          <tr key={item._id} className="border-t border-slate-200">
                            <td className="px-3 py-2 font-medium text-slate-800">{item.materialName}</td>
                            <td className="px-3 py-2 text-slate-600">{item.code}</td>
                            <td className="px-3 py-2">
                              <span className="inline-flex rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-700">
                                {item.status}
                              </span>
                            </td>
                            <td className="px-3 py-2 text-slate-700">{item.fineAmount ? `${item.fineAmount} ETB` : '0 ETB'}</td>
                            <td className="px-3 py-2 text-slate-700">{item.isFinePaid ? 'Paid' : 'Unpaid'}</td>
                          </tr>
                        ))
                    ) : (
                      <tr>
                        <td colSpan="5" className="px-3 py-8 text-center text-slate-500">
                          No lost or damaged library materials found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
