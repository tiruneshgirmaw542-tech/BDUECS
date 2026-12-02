import React, { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Box, CheckCheck, Download, Layers, MapPin, PencilLine, Search, ShieldCheck, Trash2, TriangleAlert, Wrench, XCircle } from "lucide-react";
import api from "../../utils/api";

const getStatusClass = (status = "") => {
  const value = String(status).toLowerCase();

  if (["assigned"].includes(value)) return "border border-emerald-200 bg-emerald-100 text-emerald-700";
  if (["returned"].includes(value)) return "border border-sky-200 bg-sky-100 text-sky-700";
  if (["available"].includes(value)) return "border border-cyan-200 bg-cyan-100 text-cyan-700";
  if (["maintenance", "damaged"].includes(value)) return "border border-amber-200 bg-amber-100 text-amber-700";
  if (["retired", "lost"].includes(value)) return "border border-rose-200 bg-rose-100 text-rose-700";
  return "border border-slate-200 bg-slate-100 text-slate-700";
};

const getConditionClass = (condition = "") => {
  const value = String(condition).toLowerCase();

  if (["good", "excellent", "new"].includes(value)) return "border border-emerald-200 bg-emerald-100 text-emerald-700";
  if (["fair"].includes(value)) return "border border-amber-200 bg-amber-100 text-amber-700";
  if (["poor", "damaged"].includes(value)) return "border border-rose-200 bg-rose-100 text-rose-700";
  return "border border-slate-200 bg-slate-100 text-slate-700";
};

const toTitleCase = (value) => String(value || "")
  .replace(/[_-]+/g, " ")
  .replace(/\s+/g, " ")
  .replace(/\b\w/g, (char) => char.toUpperCase());

const formatDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
};

const getDepartmentName = (asset) => asset?.department?.dep_name || asset?.departmentName || asset?.department || "-";

const getCampusName = (asset) => asset?.campus || asset?.location || "Main Campus";

const getEmployeeName = (asset) => {
  if (!asset?.assignedTo) return "Unassigned";
  if (typeof asset.assignedTo === "string") return asset.assignedTo;
  return asset.assignedTo?.userId?.name || asset.assignedTo?.name || asset.assignedTo?.employeeId || "Unassigned";
};

const getEmployeeId = (asset) => typeof asset?.assignedTo === "object" ? asset.assignedTo?.employeeId || asset.assignedTo?.userId?.employeeId || "" : String(asset?.assignedTo || "");

const normalizeClearanceRequest = (request, index) => ({
  ...request,
  _id: request._id || `clearance-${index}`,
  source: "clearance",
  serialNumber: "-",
  assetName: "-",
  assetType: "-",
  campus: request.campus || "N/A",
  assignedTo: {
    name: request.employee?.name || "Unknown employee",
    employeeId: request.employee?.employeeId || request.employeeCustomId || "N/A",
  },
  department: request.department || "N/A",
  purchaseDate: null,
  status: request.status || "Pending",
  condition: request.outstandingItems > 0 ? "Outstanding Items" : "Under Review",
  description: request.comment || "Property clearance request",
});

const defaultForm = {
  _id: "",
  assetName: "",
  assetType: "",
  serialNumber: "",
  department: "",
  campus: "Main Campus",
  assignedTo: "",
  status: "Available",
  condition: "Good",
  purchaseDate: "",
  purchasePrice: "",
  description: "",
};

const STATIC_CAMPUSES = [
  "Main Campus",
  "BiT Campus (Bahr Dar Institute of Technology)",
  "Selam Campus",
  "College of Medicine and Health Sciences",
  "Poly Campus",
  "Agriculture and Environmental Sciences Campus",
  "Yelle Campus",
  "Zenzelma Campus",
  "Piazza Campus"
];

const STATIC_CATEGORIES = [
  "Office Equipment and Furniture",
  "Electronics and Computer Equipment",
  "Communication and Printing Equipment",
  "Cafeteria and Kitchen Items",
  "Books and Laboratory Materials"
];

const STATIC_DEPARTMENTS = [
  "Library",
  "Finance",
  "Human Resource",
  "Property and Asset Management Directorate",
  "Computer Science",
  "Software Engineering",
  "Information Technology",
  "Information Systems",
  "Electrical and Computer Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Chemical Engineering",
  "Accounting and Finance",
  "Management",
  "Economics",
  "Marketing Management",
  "Law (School of Law)",
  "Medicine (School of Medicine)",
  "Public Health",
  "Nursing",
  "Pharmacy",
  "Biology",
  "Chemistry",
  "Physics",
  "Mathematics",
  "Statistics",
  "Agriculture (College of Agriculture)",
  "Natural Resource Management",
  "Horticulture",
  "Animal Science",
  "ICT Directorate"
];

const AssetRecord = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [assets, setAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [selectedAssetId, setSelectedAssetId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [departmentFilter, setDepartmentFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [campusFilter, setCampusFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [formMode, setFormMode] = useState("add");
  const [formData, setFormData] = useState(defaultForm);
  const [submitting, setSubmitting] = useState(false);

  const fetchAssets = async () => {
    setLoading(true);
    setError("");

    try {
      const employeeId = searchParams.get("employeeId");
      const [assetResponse, requestResponse] = await Promise.all([
        api.get("/property/assets", employeeId ? { params: { employeeId } } : undefined),
        api.get("/property/requests?status=All&limit=100"),
      ]);
      const assetList = Array.isArray(assetResponse?.data?.assets) ? assetResponse.data.assets : (Array.isArray(assetResponse?.data) ? assetResponse.data : []);
      const requestList = Array.isArray(requestResponse?.data?.data) ? requestResponse.data.data : [];
      setAssets([...requestList.map(normalizeClearanceRequest), ...assetList]);
    } catch (fetchError) {
      console.error("Failed to fetch assets:", fetchError);
      setAssets([]);
      setError(fetchError?.response?.data?.message || fetchError?.response?.data?.error || "Failed to load asset records.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const employeeId = searchParams.get("employeeId");
    if (employeeId) setSearch(employeeId);
    fetchAssets();
    api.get("/employee").then((response) => setEmployees(response.data?.employees || [])).catch((employeeError) => {
      console.error("Failed to fetch employees:", employeeError);
      setEmployees([]);
    });
  }, [searchParams]);

  const departmentOptions = useMemo(() => STATIC_DEPARTMENTS, []);
  const categoryOptions = useMemo(() => STATIC_CATEGORIES, []);
  const campusOptions = useMemo(() => STATIC_CAMPUSES, []);

  const filteredAssets = useMemo(() => {
    return assets.filter((asset) => {
      const employeeName = getEmployeeName(asset).toLowerCase();
      const department = getDepartmentName(asset).toLowerCase();
      const campus = getCampusName(asset).toLowerCase();
      const category = String(asset?.assetType || asset?.category || "").toLowerCase();
      const status = String(asset?.status || "").toLowerCase();

      const searchText = `${asset?.assetName || ""} ${category} ${asset?.serialNumber || ""} ${employeeName} ${getEmployeeId(asset)} ${department} ${campus}`.toLowerCase();
      const matchesSearch = !search || searchText.includes(search.toLowerCase());
      const matchesStatus = statusFilter === "All" || status === statusFilter.toLowerCase();
      const matchesDepartment = departmentFilter === "All" || department === departmentFilter.toLowerCase();
      const matchesCategory = categoryFilter === "All" || category === categoryFilter.toLowerCase();
      const matchesCampus = campusFilter === "All" || campus === campusFilter.toLowerCase();

      return matchesSearch && matchesStatus && matchesDepartment && matchesCategory && matchesCampus;
    });
  }, [assets, search, statusFilter, departmentFilter, categoryFilter, campusFilter]);

  useEffect(() => {
    if (filteredAssets.length === 0) {
      setSelectedAssetId("");
      return;
    }

    const firstAsset = filteredAssets[0];
    if (!selectedAssetId || !filteredAssets.some((asset) => asset._id === selectedAssetId)) {
      setSelectedAssetId(firstAsset._id);
    }
  }, [filteredAssets, selectedAssetId]);

  const selectedAsset = filteredAssets.find((asset) => asset._id === selectedAssetId) || null;

  const openEditModal = (asset) => {
    setFormMode("edit");
    setFormData({
      _id: asset?._id || "",
      assetName: asset?.assetName || "",
      assetType: asset?.assetType || asset?.category || "",
      serialNumber: asset?.serialNumber || "",
      department: asset?.department?._id || asset?.department || "",
      campus: asset?.campus || asset?.location || "Main Campus",
      assignedTo: asset?.assignedTo?._id || asset?.assignedTo || "",
      status: asset?.status || "Available",
      condition: asset?.condition || "Good",
      purchaseDate: asset?.purchaseDate ? new Date(asset.purchaseDate).toISOString().slice(0, 10) : "",
      purchasePrice: asset?.purchasePrice ?? "",
      description: asset?.description || "",
    });
    setShowModal(true);
  };

  const resetFilters = () => {
    setSearch("");
    setStatusFilter("All");
    setDepartmentFilter("All");
    setCategoryFilter("All");
    setCampusFilter("All");
  };

  const handleDeleteAsset = async (assetId) => {
    if (!assetId || !window.confirm("Are you sure you want to delete this property asset?")) return;

    try {
      await api.delete(`/asset/${assetId}`);
      setAssets((current) => current.filter((asset) => asset._id !== assetId));
    } catch (deleteError) {
      console.error("Delete error:", deleteError);
      setError(deleteError?.response?.data?.message || deleteError?.response?.data?.error || "Unable to delete asset.");
    }
  };

  const handleSubmitAsset = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const payload = {
        assetName: formData.assetName,
        assetType: formData.assetType,
        serialNumber: formData.serialNumber,
        department: formData.department || null,
        campus: formData.campus || "Main Campus",
        assignedTo: formData.assignedTo || null,
        status: formData.status || "Available",
        condition: formData.condition || "Good",
        purchaseDate: formData.purchaseDate || null,
        purchasePrice: Number(formData.purchasePrice) || 0,
        description: formData.description || "",
      };

      if (formMode === "edit") {
        await api.put(`/asset/${formData._id}`, payload);
      } else {
        await api.post("/asset/add", payload);
      }

      setShowModal(false);
      setFormData(defaultForm);
      await fetchAssets();
    } catch (submitError) {
      console.error("Asset save error:", submitError);
      setError(submitError?.response?.data?.message || submitError?.response?.data?.error || "Unable to save asset.");
    } finally {
      setSubmitting(false);
    }
  };

  const exportCsv = () => {
    const rows = filteredAssets.map((asset, index) => ({
      No: index + 1,
      "Asset ID": asset.serialNumber || asset._id || "-",
      "Asset Name": asset.assetName || "-",
      "Category": asset.assetType || asset.category || "-",
      "Campus": getCampusName(asset),
      "Assigned To": getEmployeeName(asset),
      Department: getDepartmentName(asset),
      "Assigned Date": formatDate(asset.assignedDate || asset.createdAt),
      Status: asset.status || "Available",
      Condition: asset.condition || "Good",
    }));

    const headers = ["No", "Asset ID", "Asset Name", "Category", "Campus", "Assigned To", "Department", "Assigned Date", "Status", "Condition"];
    const csv = [headers.join(","), ...rows.map((row) => headers.map((header) => `"${String(row[header] ?? "").replace(/"/g, '""')}"`).join(","))].join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "property_asset_report.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-100 p-6 text-slate-900">
      <div className="mx-auto max-w-[1500px] space-y-6">
        
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">Property & Asset Records</h1>
            <p className="text-sm text-slate-500 mt-1">Manage institutional assets, tracking, conditions, and department allocations.</p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 shadow-sm transition-all hover:bg-slate-50 active:scale-95"
            >
              <Download size={18} /> Export CSV
            </button>
          </div>
        </div>

        {/* Filters Section */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search asset name, serial, employee..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white transition"
              />
            </label>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white transition"
            >
              <option value="All">All Status</option>
              <option value="Assigned">Assigned</option>
              <option value="Returned">Returned</option>
              <option value="Available">Available</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Lost">Lost</option>
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white transition"
            >
              <option value="All">All Categories</option>
              {categoryOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>

            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white transition"
            >
              <option value="All">All Departments</option>
              {departmentOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>

            <select
              value={campusFilter}
              onChange={(e) => setCampusFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white transition"
            >
              <option value="All">All Campuses</option>
              {campusOptions.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
            >
              Clear Filters
            </button>
          </div>
        </section>

        {/* Asset Table Section */}
        <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1300px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5 font-semibold">#</th>
                  <th className="px-4 py-3.5 font-semibold">Serial / ID</th>
                  <th className="px-4 py-3.5 font-semibold">Asset Name</th>
                  <th className="px-4 py-3.5 font-semibold">Category</th>
                  <th className="px-4 py-3.5 font-semibold">Campus</th>
                  <th className="px-4 py-3.5 font-semibold">Assigned To</th>
                  <th className="px-4 py-3.5 font-semibold">Department</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-4 py-3.5 font-semibold">Condition</th>
                  <th className="px-4 py-3.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan="10" className="px-4 py-12 text-center text-slate-500">Loading asset records...</td>
                  </tr>
                ) : filteredAssets.length === 0 ? (
                  <tr>
                    <td colSpan="10" className="px-4 py-12 text-center text-slate-500">
                      <p>No asset records found matching your filters.</p>
                    </td>
                  </tr>
                ) : (
                  filteredAssets.map((asset, index) => (
                    <tr key={asset._id || index} className={`hover:bg-slate-50/80 transition ${selectedAssetId === asset._id ? "bg-blue-50/60" : ""}`}>
                      <td className="px-4 py-3.5 text-slate-700">{index + 1}</td>
                      <td className="px-4 py-3.5 font-mono text-xs text-slate-700">{asset.serialNumber || "-"}</td>
                      <td className="px-4 py-3.5 font-medium text-slate-900">{asset.assetName || "-"}</td>
                      <td className="px-4 py-3.5 text-slate-700">{asset.assetType || asset.category || "-"}</td>
                      <td className="px-4 py-3.5 text-slate-700">{getCampusName(asset)}</td>
                      <td className="px-4 py-3.5 text-slate-700">{getEmployeeName(asset)}</td>
                      <td className="px-4 py-3.5 text-slate-700">{getDepartmentName(asset)}</td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClass(asset.status || "Available")}`}>
                          {toTitleCase(asset.status || "Available")}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getConditionClass(asset.condition || "Good")}`}>
                          {toTitleCase(asset.condition || "Good")}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <button type="button" onClick={() => setSelectedAssetId(asset._id)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">View</button>
                          {asset.source === "clearance" ? (
                            <button type="button" onClick={() => navigate(`/property/clearance-decision/${asset._id}`)} className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700">Check Clearance</button>
                          ) : (
                            <>
                              <button type="button" onClick={() => openEditModal(asset)} className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100"><PencilLine size={14} /></button>
                              <button type="button" onClick={() => handleDeleteAsset(asset._id)} className="rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 transition hover:bg-rose-100"><Trash2 size={14} /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
            <span>Showing {filteredAssets.length} total entries</span>
          </div>
        </section>

        {/* Selected Asset Details Panel */}
        {selectedAsset && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-2xl font-bold text-slate-900">Asset Detail — {selectedAsset.assetName || "N/A"}</h2>
              <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusClass(selectedAsset.status || "Available")}`}>
                {toTitleCase(selectedAsset.status || "Available")}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-[0.95fr_1.55fr_1.1fr]">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex h-52 items-center justify-center rounded-lg border border-slate-200 bg-gradient-to-br from-slate-200 via-slate-100 to-slate-50">
                  <div className="text-center">
                    <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-white text-blue-600 shadow-sm">
                      <Box size={28} />
                    </div>
                    <div className="text-sm font-semibold text-slate-700">{selectedAsset.assetType || selectedAsset.category || "Property Asset"}</div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm text-slate-700">
                <div><span className="font-semibold text-slate-500">Serial Number:</span> <div className="mt-1 font-medium">{selectedAsset.serialNumber || "-"}</div></div>
                <div><span className="font-semibold text-slate-500">Status:</span> <div className="mt-1"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getStatusClass(selectedAsset.status || "Available")}`}>{toTitleCase(selectedAsset.status || "Available")}</span></div></div>
                <div><span className="font-semibold text-slate-500">Asset Name:</span> <div className="mt-1 font-medium">{selectedAsset.assetName || "-"}</div></div>
                <div><span className="font-semibold text-slate-500">Category:</span> <div className="mt-1 font-medium">{selectedAsset.assetType || selectedAsset.category || "-"}</div></div>
                <div><span className="font-semibold text-slate-500">Campus:</span> <div className="mt-1 font-medium">{getCampusName(selectedAsset)}</div></div>
                <div><span className="font-semibold text-slate-500">Condition:</span> <div className="mt-1"><span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${getConditionClass(selectedAsset.condition || "Good")}`}>{toTitleCase(selectedAsset.condition || "Good")}</span></div></div>
                <div><span className="font-semibold text-slate-500">Assigned To:</span> <div className="mt-1 font-medium">{getEmployeeName(selectedAsset)}</div></div>
                <div><span className="font-semibold text-slate-500">Department:</span> <div className="mt-1 font-medium">{getDepartmentName(selectedAsset)}</div></div>
                <div><span className="font-semibold text-slate-500">Purchase Cost:</span> <div className="mt-1 font-medium">{selectedAsset.purchasePrice ? `$${Number(selectedAsset.purchasePrice).toFixed(2)}` : "-"}</div></div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col justify-between">
                <div className="space-y-3 text-sm text-slate-700">
                  <div><span className="font-semibold text-slate-500">Return Date:</span> <div className="mt-1 font-medium">{selectedAsset.returnDate ? formatDate(selectedAsset.returnDate) : "-"}</div></div>
                  <div><span className="font-semibold text-slate-500">Remarks / Description:</span> <div className="mt-1 font-medium">{selectedAsset.description || "-"}</div></div>
                </div>

                <div className="mt-6 flex flex-wrap gap-2">
                  {selectedAsset.source === "clearance" ? (
                    <button type="button" onClick={() => navigate(`/property/clearance-decision/${selectedAsset._id}`)} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700">Check Clearance Request</button>
                  ) : (
                    <>
                      <button type="button" onClick={() => openEditModal(selectedAsset)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><PencilLine size={14} /> Edit</button>
                      <button type="button" onClick={() => handleDeleteAsset(selectedAsset._id)} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-100"><Trash2 size={14} /> Delete</button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </div>

      {/* Asset create/edit modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="mb-5 flex items-center justify-between gap-3">
              <h3 className="text-2xl font-bold text-slate-900">{formMode === "edit" ? "Edit Asset Record" : "New Asset Record"}</h3>
              <button type="button" onClick={() => setShowModal(false)} className="rounded-full border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100">✕</button>
            </div>

            <form onSubmit={handleSubmitAsset} className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="space-y-1 text-sm font-medium text-slate-700">
                Asset Name
                <input required value={formData.assetName} onChange={(e) => setFormData((current) => ({ ...current, assetName: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white" placeholder="e.g., Dell Latitude 5420 / Executive Desk" />
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Category
                <select required value={formData.assetType} onChange={(e) => setFormData((current) => ({ ...current, assetType: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white">
                  <option value="">Select Category</option>
                  {STATIC_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Serial Number / ID
                <input required value={formData.serialNumber} onChange={(e) => setFormData((current) => ({ ...current, serialNumber: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white" placeholder="SN-DELL-9821" />
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Campus / Location
                <select value={formData.campus} onChange={(e) => setFormData((current) => ({ ...current, campus: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white">
                  {STATIC_CAMPUSES.map((camp) => (
                    <option key={camp} value={camp}>{camp}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Department
                <select value={formData.department} onChange={(e) => setFormData((current) => ({ ...current, department: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white">
                  <option value="">Select Department</option>
                  {STATIC_DEPARTMENTS.map((dept) => (
                    <option key={dept} value={dept}>{dept}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Assigned To
                <select value={formData.assignedTo} onChange={(e) => setFormData((current) => ({ ...current, assignedTo: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white">
                  <option value="">Unassigned</option>
                  {employees.map((employee) => <option key={employee._id} value={employee._id}>{employee.userId?.name || employee.employeeId} ({employee.employeeId || "No ID"})</option>)}
                </select>
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Status
                <select value={formData.status} onChange={(e) => setFormData((current) => ({ ...current, status: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white">
                  <option value="Available">Available</option>
                  <option value="Assigned">Assigned</option>
                  <option value="Returned">Returned</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Retired">Retired</option>
                  <option value="Lost">Lost</option>
                </select>
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Condition
                <select value={formData.condition} onChange={(e) => setFormData((current) => ({ ...current, condition: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white">
                  <option value="Good">Good</option>
                  <option value="New">New</option>
                  <option value="Fair">Fair</option>
                  <option value="Damaged">Damaged</option>
                </select>
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Purchase Price ($)
                <input type="number" value={formData.purchasePrice} onChange={(e) => setFormData((current) => ({ ...current, purchasePrice: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white" placeholder="0.00" />
              </label>

              <label className="md:col-span-2 space-y-1 text-sm font-medium text-slate-700">
                Description / Remarks
                <textarea rows="2" value={formData.description} onChange={(e) => setFormData((current) => ({ ...current, description: e.target.value }))} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500 focus:bg-white" placeholder="Additional details about the asset..." />
              </label>

              <div className="md:col-span-2 flex items-center justify-end gap-3 mt-4">
                <button type="button" onClick={() => setShowModal(false)} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50">Cancel</button>
                <button type="submit" disabled={submitting} className="rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md shadow-blue-500/20 transition hover:bg-blue-700 disabled:opacity-50">{submitting ? "Saving..." : formMode === "edit" ? "Update Asset" : "Add Asset"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssetRecord;