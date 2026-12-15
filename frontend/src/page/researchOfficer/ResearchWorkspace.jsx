import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check, CheckCircle2, ChevronLeft, ChevronRight, Clock3, Eye, FileText, FlaskConical,
  Plus, RefreshCw, RotateCcw, Search, Trash2, Trophy, Users, Wrench, X,
} from "lucide-react";
import API from "../../utils/api.jsx";
import campusImage from "../../assets/image3.png";
import ResearchManagementNav from "./ResearchManagementNav.jsx";

const commonStatuses = ["Proposed", "Approved", "Ongoing", "Completed", "Suspended", "Rejected"];
const ethiopianRegions = [
  "Addis Ababa",
  "Afar",
  "Amhara",
  "Benishangul-Gumuz",
  "Central Ethiopia",
  "Dire Dawa",
  "Gambela",
  "Harari",
  "Oromia",
  "Sidama",
  "Somali",
  "South Ethiopia",
  "Southwest Ethiopia",
  "Tigray",
];
const commonFundingSources = [
  "University Internal Funding",
  "Government Grant",
  "Research Grant",
  "International Donor",
  "NGO / Development Partner",
  "Self-Funded",
];
const otherFundingSourceOption = "__other_funding_source__";
const pageConfig = {
  projects: {
    title: "Research Projects Management",
    metricLabel: "Total Research Projects",
    category: "Research Project",
    idField: "projectId",
    titleField: "projectTitle",
    statusField: "status",
    statuses: commonStatuses,
    columns: ["projectId", "projectTitle", "principalInvestigator", "researchArea", "status", "progressPercentage"],
    fields: [
      ["Project Title", "projectTitle", "text", true],
      ["Research Area", "researchArea", "text", true],
      ["Principal Investigator", "principalInvestigator", "text", true],
      ["Department", "department", "select", true, []],
      ["Funding Source", "fundingSource", "select", true, [...commonFundingSources, otherFundingSourceOption]],
      ["Budget", "budget", "number"],
      ["Start Date", "startDate", "date", true],
      ["End Date", "endDate", "date", true],
      ["Status", "status", "select", true, commonStatuses],
      ["Progress (%)", "progressPercentage", "number"],
      ["Research Team Members (one per line)", "researchTeamMembers", "list"],
      ["Project Description", "projectDescription", "textarea", true],
    ],
    documentField: "supportingDocument",
  },
  "community-engagement": {
    title: "Community Engagement Management",
    metricLabel: "Total Community Engagement Projects",
    category: "Community Engagement",
    idField: "engagementId",
    titleField: "projectTitle",
    statusField: "status",
    statuses: commonStatuses,
    columns: ["engagementId", "projectTitle", "engagementType", "targetCommunity", "location", "responsibleCoordinator", "status", "progressPercentage"],
    fields: [
      ["Project Title", "projectTitle", "text", true],
      ["Engagement Type", "engagementType", "text"],
      ["Region", "region", "select", true, ethiopianRegions],
      ["Target Community", "targetCommunity", "text", true],
      ["Location", "location", "text", true],
      ["Responsible Coordinator", "responsibleCoordinator", "text", true],
      ["Participating Departments (one per line)", "participatingDepartments", "list"],
      ["Start Date", "startDate", "date", true],
      ["End Date", "endDate", "date", true],
      ["Budget", "budget", "number"],
      ["Progress (%)", "progressPercentage", "number"],
      ["Status", "status", "select", true, commonStatuses],
      ["Community Needs", "communityNeeds", "textarea", true],
      ["Activities (one per line)", "activities", "list"],
      ["Expected Outcomes", "expectedOutcomes", "textarea"],
      ["Actual Outcomes", "actualOutcomes", "textarea"],
      ["Description", "description", "textarea", true],
    ],
  },
  publications: {
    title: "Research Publications Management",
    metricLabel: "Total Publications",
    category: "Publication",
    idField: "publicationId",
    titleField: "publicationTitle",
    statusField: "verificationStatus",
    statuses: ["Pending Verification", "Verified", "Rejected"],
    columns: ["publicationId", "publicationTitle", "authors", "journalName", "publicationDate", "verificationStatus"],
    fields: [
      ["Publication Title", "publicationTitle", "text", true],
      ["Authors (one per line)", "authors", "list", true],
      ["Department", "department", "text", true],
      ["Journal Name", "journalName", "text", true],
      ["Publication Type", "publicationType", "select", true, ["Journal Article", "Conference Paper", "Book", "Book Chapter", "Thesis", "Other"]],
      ["DOI", "doi", "text"],
      ["ISSN", "issn", "text"],
      ["Publication Date", "publicationDate", "date", true],
      ["Research Project", "researchProject", "text"],
      ["Verification Status", "verificationStatus", "select", true, ["Pending Verification", "Verified", "Rejected"]],
      ["Verification Notes", "verificationNotes", "textarea"],
    ],
    documentField: "documentAttachment",
  },
  partnerships: {
    title: "Partnership Management",
    metricLabel: "Total Partnerships",
    category: "Partnership",
    idField: "partnershipId",
    titleField: "organizationName",
    statusField: "status",
    statuses: ["Proposed", "Active", "Expired", "Suspended", "Completed"],
    columns: ["partnershipId", "organizationName", "organizationType", "country", "partnershipType", "status"],
    fields: [
      ["Organization Name", "organizationName", "text", true],
      ["Organization Type", "organizationType", "text", true],
      ["Country", "country", "text", true],
      ["Contact Person", "contactPerson", "text", true],
      ["Email", "email", "email"],
      ["Phone", "phone", "tel"],
      ["Partnership Type", "partnershipType", "text", true],
      ["Agreement Number", "agreementNumber", "text"],
      ["Agreement Start Date", "agreementStartDate", "date"],
      ["Agreement Expiry Date", "agreementExpiryDate", "date"],
      ["Status", "status", "select", true, ["Proposed", "Active", "Expired", "Suspended", "Completed"]],
    ],
    documentField: "agreementDocument",
  },
  equipment: {
    title: "Research Equipment & Resources Management",
    metricLabel: "Total Equipment Assets",
    category: "Research Equipment",
    idField: "equipmentId",
    titleField: "equipmentName",
    statusField: "availabilityStatus",
    statuses: ["Available", "Assigned", "Under Maintenance", "Retired"],
    columns: ["equipmentId", "equipmentName", "category", "serialNumber", "condition", "availabilityStatus"],
    fields: [
      ["Equipment Name", "equipmentName", "text", true],
      ["Category", "category", "text", true],
      ["Serial Number", "serialNumber", "text"],
      ["Model", "model", "text"],
      ["Manufacturer", "manufacturer", "text"],
      ["Purchase Date", "purchaseDate", "date"],
      ["Purchase Cost", "purchaseCost", "number"],
      ["Location", "location", "text", true],
      ["Condition", "condition", "select", true, ["New", "Excellent", "Good", "Fair", "Poor", "Damaged"]],
      ["Availability Status", "availabilityStatus", "select", true, ["Available", "Assigned", "Under Maintenance", "Retired"]],
      ["Assigned Department", "assignedDepartment", "text"],
      ["Assigned Employee", "assignedEmployee", "text"],
      ["Description", "description", "textarea"],
    ],
  },
};

const emptyOperation = { assignedDepartment: "", assignedEmployee: "", date: "", description: "", cost: "", performedBy: "", notes: "" };

const displayValue = (value) => {
  if (Array.isArray(value)) return value.join(", ") || "-";
  if (value && typeof value === "object") {
    if (value.originalName) return value.originalName;
    return "-";
  }
  if (value && /^\d{4}-\d{2}-\d{2}/.test(String(value))) return new Date(value).toLocaleDateString();
  return value == null || value === "" ? "-" : String(value);
};

const projectStatusClass = (status) => {
  const classes = {
    Proposed: "border-amber-300 bg-amber-50 text-amber-800",
    Approved: "border-blue-300 bg-blue-50 text-blue-800",
    Ongoing: "border-emerald-300 bg-emerald-50 text-emerald-800",
    Completed: "border-green-300 bg-green-50 text-green-800",
    Suspended: "border-purple-300 bg-purple-50 text-purple-800",
    Rejected: "border-rose-300 bg-rose-50 text-rose-800",
  };
  return classes[status] || "border-slate-300 bg-slate-50 text-slate-700";
};

const initialForm = (config) => {
  const form = {};
  config.fields.forEach(([, key, type, , options]) => {
    form[key] = type === "select" ? key === "region" ? "" : options?.[0] || "" : "";
  });
  return form;
};

const buildFormData = (form, file) => {
  const body = new FormData();
  Object.entries(form).forEach(([key, value]) => {
    body.append(key, Array.isArray(value) ? JSON.stringify(value) : String(value ?? ""));
  });
  if (file) body.append("document", file);
  return body;
};

export default function ResearchWorkspace({ resource = "projects" }) {
  const config = pageConfig[resource];
  const isProjectPage = resource === "projects";
  const isCommunityPage = resource === "community-engagement";
  const isPagedPage = isProjectPage || isCommunityPage;
  const [records, setRecords] = useState([]);
  const [totalRecords, setTotalRecords] = useState(null);
  const [matchingRecords, setMatchingRecords] = useState(0);
  const [projectStats, setProjectStats] = useState(null);
  const [communityStats, setCommunityStats] = useState(null);
  const [projectDepartments, setProjectDepartments] = useState([]);
  const [projectFundingSources, setProjectFundingSources] = useState([]);
  const [targetCommunities, setTargetCommunities] = useState([]);
  const [customFundingSource, setCustomFundingSource] = useState("");
  const [search, setSearch] = useState("");
  const [projectSearchDraft, setProjectSearchDraft] = useState("");
  const [communitySearchDraft, setCommunitySearchDraft] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [fundingSourceFilter, setFundingSourceFilter] = useState("");
  const [regionFilter, setRegionFilter] = useState("");
  const [communityFilter, setCommunityFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageCount, setPageCount] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState("");
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(() => initialForm(config));
  const [file, setFile] = useState(null);
  const [operation, setOperation] = useState(emptyOperation);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (statusFilter) params.set("status", statusFilter);
      if (isCommunityPage) {
        params.set("page", String(currentPage));
        params.set("limit", "5");
        if (regionFilter) params.set("region", regionFilter);
        if (communityFilter) params.set("targetCommunity", communityFilter);
      }
      if (isProjectPage) {
        params.set("page", String(currentPage));
        params.set("limit", "5");
        if (departmentFilter) params.set("department", departmentFilter);
        if (fundingSourceFilter) params.set("fundingSource", fundingSourceFilter);
      }
      const response = await API.get(`/research/${resource}?${params.toString()}`);
      setRecords(response.data?.data || []);
      setTotalRecords(Number(response.data?.totalCount ?? response.data?.count ?? 0));
      setMatchingRecords(Number(response.data?.matchingCount ?? response.data?.count ?? 0));
      if (isProjectPage) {
        setProjectStats(response.data?.stats || null);
        setProjectDepartments(response.data?.filters?.departments || []);
        setProjectFundingSources(response.data?.filters?.fundingSources || []);
      }
      if (isCommunityPage) {
        setCommunityStats(response.data?.stats || null);
        setTargetCommunities(response.data?.filters?.communities || []);
      }
      if (isPagedPage) {
        const nextPageCount = response.data?.pagination?.pageCount || 1;
        setPageCount(nextPageCount);
        if (currentPage > nextPageCount) {
          setCurrentPage(nextPageCount);
          return;
        }
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || `Unable to load ${config.title.toLowerCase()}.`);
    } finally {
      setLoading(false);
    }
  }, [communityFilter, config.title, currentPage, departmentFilter, fundingSourceFilter, isCommunityPage, isPagedPage, isProjectPage, regionFilter, resource, search, statusFilter]);

  useEffect(() => { load(); }, [load]);

  const searchProjects = (event) => {
    event.preventDefault();
    const nextSearch = projectSearchDraft.trim();
    if (nextSearch === search && currentPage === 1) {
      load();
      return;
    }
    setCurrentPage(1);
    setSearch(nextSearch);
  };

  const searchCommunityProjects = (event) => {
    event.preventDefault();
    const nextSearch = communitySearchDraft.trim();
    if (nextSearch === search && currentPage === 1) {
      load();
      return;
    }
    setCurrentPage(1);
    setSearch(nextSearch);
  };

  const resetProjectFilters = () => {
    const alreadyReset = !projectSearchDraft && !search && !statusFilter && !departmentFilter && !fundingSourceFilter && currentPage === 1;
    setProjectSearchDraft("");
    setSearch("");
    setStatusFilter("");
    setDepartmentFilter("");
    setFundingSourceFilter("");
    setCurrentPage(1);
    if (alreadyReset) load();
  };

  const resetCommunityFilters = () => {
    const alreadyReset = !communitySearchDraft && !search && !statusFilter && !regionFilter && !communityFilter && currentPage === 1;
    setCommunitySearchDraft("");
    setSearch("");
    setStatusFilter("");
    setRegionFilter("");
    setCommunityFilter("");
    setCurrentPage(1);
    if (alreadyReset) load();
  };

  const openCreate = () => {
    setSelected(null);
    setEditing(null);
    setForm(initialForm(config));
    setFile(null);
    setCustomFundingSource("");
    setError("");
    setDialog("edit");
  };

  const openEdit = (record) => {
    setEditing(record);
    const nextForm = initialForm(config);
    config.fields.forEach(([, key, type]) => {
      const value = record[key];
      nextForm[key] = type === "list" && Array.isArray(value) ? value.join("\n")
        : type === "date" && value ? new Date(value).toISOString().slice(0, 10)
          : value == null ? "" : String(value);
    });
    setForm(nextForm);
    setFile(null);
    setCustomFundingSource("");
    setError("");
    setDialog("edit");
  };

  const openDetails = (record) => {
    setSelected(record);
    setDialog("details");
  };

  const save = async (event) => {
    event.preventDefault();
    if (file && file.size > 10 * 1024 * 1024) {
      setError("The attachment must be 10 MB or smaller.");
      return;
    }
    if (file && !/\.(pdf|jpe?g|png)$/i.test(file.name)) {
      setError("Choose a PDF, JPG, or PNG attachment.");
      return;
    }
    if (isProjectPage && form.fundingSource === otherFundingSourceOption && !customFundingSource.trim()) {
      setError("Enter the funding source.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      const submittedForm = isProjectPage && form.fundingSource === otherFundingSourceOption
        ? { ...form, fundingSource: customFundingSource.trim() }
        : form;
      const body = buildFormData(submittedForm, file);
      if (editing) await API.put(`/research/${resource}/${editing._id}`, body);
      else await API.post(`/research/${resource}`, body);
      setDialog("");
      setMessage(editing ? "Record updated successfully." : "Record created successfully.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.response?.data?.error || "Unable to save record.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (record) => {
    if (!window.confirm(`Delete "${record[config.titleField]}"? This action cannot be undone.`)) return;
    try {
      setError("");
      const response = await API.delete(`/research/${resource}/${record._id}`);
      setMessage(response.data?.message || "Record deleted successfully.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to delete record.");
    }
  };

  const verifyPublication = async (record, verificationStatus) => {
    try {
      setError("");
      const response = await API.patch(`/research/publications/${record._id}/verification`, {
        verificationStatus,
        verificationNotes: record.verificationNotes || "",
      });
      setMessage(response.data?.message || "Publication verification updated.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to update publication verification.");
    }
  };

  const openOperation = (kind, record) => {
    setSelected(record);
    setOperation({ ...emptyOperation, date: new Date().toISOString().slice(0, 10) });
    setError("");
    setDialog(kind);
  };

  const submitOperation = async (event) => {
    event.preventDefault();
    if (!selected) return;
    try {
      setSaving(true);
      setError("");
      let response;
      if (dialog === "assign") {
        response = await API.post(`/research/equipment/${selected._id}/assign`, operation);
      } else if (dialog === "return") {
        response = await API.post(`/research/equipment/${selected._id}/return`, { condition: operation.condition });
      } else {
        response = await API.post(`/research/equipment/${selected._id}/maintenance`, operation);
      }
      setDialog("");
      setMessage(response.data?.message || "Equipment updated successfully.");
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to complete equipment operation.");
    } finally {
      setSaving(false);
    }
  };

  const summaryLine = useMemo(() => `${records.length} ${records.length === 1 ? "record" : "records"}`, [records.length]);
  const projectPageNumbers = useMemo(() => {
    const firstPage = Math.min(Math.max(1, currentPage - 2), Math.max(1, pageCount - 4));
    return Array.from({ length: Math.min(pageCount, 5) }, (_, index) => firstPage + index);
  }, [currentPage, pageCount]);
  const projectMetricCards = [
    ["Total Projects", projectStats?.total, FlaskConical, "bg-blue-50 text-blue-700"],
    ["Ongoing Projects", projectStats?.ongoing, CheckCircle2, "bg-emerald-50 text-emerald-700"],
    ["Completed Projects", projectStats?.completed, Trophy, "bg-purple-50 text-purple-700"],
    ["Pending Review", projectStats?.pendingReview, Clock3, "bg-orange-50 text-orange-700"],
  ];
  const communityMetricCards = [
    ["Total Projects", communityStats?.total, Users, "bg-blue-50 text-blue-700"],
    ["Ongoing Projects", communityStats?.ongoing, CheckCircle2, "bg-emerald-50 text-emerald-700"],
    ["Completed Projects", communityStats?.completed, Trophy, "bg-purple-50 text-purple-700"],
    ["Pending Approval", communityStats?.pendingApproval, Clock3, "bg-orange-50 text-orange-700"],
  ];
  const fundingSourceChoices = [...new Set([...commonFundingSources, ...projectFundingSources])].sort((left, right) => left.localeCompare(right));
  if (!config) return <div role="alert" className="rounded border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">Unknown research management page.</div>;

  return (
    <div className="space-y-4">
      {isPagedPage ? (
        <>
          <section className="relative flex min-h-[130px] overflow-hidden rounded-xl bg-gradient-to-r from-[#073b78] via-[#0b4d91] to-[#0b4d91] text-white shadow-sm">
            <div className="relative z-10 flex items-center gap-4 px-5 py-5 sm:px-8">
              {isProjectPage ? <FlaskConical size={42} className="shrink-0" /> : <Users size={42} className="shrink-0" />}
              <div>
                <p className="text-xl font-black sm:text-2xl">{isProjectPage ? "Research Projects" : "Community Engagement Management"}</p>
                <p className="mt-1 text-xs text-blue-100 sm:text-sm">{isProjectPage ? "Manage research projects conducted at Bahir Dar University" : "Manage community engagement projects, activities and beneficiaries"}</p>
              </div>
            </div>
            <img src={campusImage} alt="" className="absolute inset-y-0 right-0 h-full w-[42%] object-cover" />
            <div className="absolute inset-0 bg-gradient-to-r from-[#073b78] via-[#073b78]/95 to-transparent" />
          </section>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {(isProjectPage ? projectMetricCards : communityMetricCards).map(([label, value, Icon, color]) => (
              <section key={label} className="flex min-h-[88px] items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${color}`}><Icon size={22} /></span>
                <div><p className="text-2xl font-black leading-none text-slate-900">{value == null ? "—" : value}</p><p className="mt-1 text-xs font-semibold text-slate-600">{label}</p></div>
              </section>
            ))}
          </div>
        </>
      ) : (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <div><p className="text-xs font-semibold text-teal-700">Research and Community Engagement Directorate</p><h1 className="mt-1 text-xl font-bold text-slate-900">{config.title}</h1></div>
          <div className="flex gap-2"><button type="button" onClick={load} disabled={loading} className="rounded border bg-white p-2 text-slate-600 disabled:opacity-50" aria-label="Refresh records"><RefreshCw size={15} className={loading ? "animate-spin" : ""} /></button><button type="button" onClick={openCreate} className="flex items-center gap-2 rounded bg-teal-700 px-3 py-2 text-xs font-bold text-white"><Plus size={15} />Add New</button></div>
        </header>
      )}
      <ResearchManagementNav />
      {!isPagedPage && <section className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-50 text-teal-700"><FileText size={19} /></span>
        <div><p className="text-xs font-semibold text-slate-600">{config.metricLabel}</p><p className="mt-1 text-2xl font-black leading-none text-slate-900">{totalRecords === null ? "—" : totalRecords}</p></div>
        <span className="ml-auto text-[10px] font-semibold text-emerald-700">Live database count</span>
      </section>}
      {error && <div role="alert" className="rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
      {message && <div role="status" className="rounded border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">{message}</div>}

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        {isProjectPage ? (
          <form onSubmit={searchProjects} className="flex flex-wrap items-center gap-2 border-b p-3">
            <label className="relative min-w-56 flex-1">
              <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
              <input value={projectSearchDraft} onChange={(event) => setProjectSearchDraft(event.target.value)} placeholder="Search title, PI, or research area..." className="w-full rounded border border-slate-300 py-2 pl-9 pr-3 text-xs outline-none focus:border-blue-600" />
            </label>
            <select aria-label="Filter projects by status" value={statusFilter} onChange={(event) => { setCurrentPage(1); setStatusFilter(event.target.value); }} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Statuses</option>{config.statuses.map((status) => <option key={status}>{status}</option>)}</select>
            <select aria-label="Filter projects by department" value={departmentFilter} onChange={(event) => { setCurrentPage(1); setDepartmentFilter(event.target.value); }} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Departments</option>{projectDepartments.map((department) => <option key={department}>{department}</option>)}</select>
            <select aria-label="Filter projects by funding source" value={fundingSourceFilter} onChange={(event) => { setCurrentPage(1); setFundingSourceFilter(event.target.value); }} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Funding Sources</option>{fundingSourceChoices.map((source) => <option key={source}>{source}</option>)}</select>
            <button type="submit" className="flex items-center gap-1.5 rounded bg-blue-700 px-3 py-2 text-xs font-bold text-white"><Search size={14} />Search</button>
            <button type="button" onClick={resetProjectFilters} className="flex items-center gap-1.5 rounded border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"><RotateCcw size={14} />Reset</button>
            <button type="button" onClick={openCreate} className="ml-auto flex items-center gap-1.5 rounded bg-emerald-700 px-3 py-2 text-xs font-bold text-white"><Plus size={15} />Add New Project</button>
          </form>
        ) : isCommunityPage ? (
          <form onSubmit={searchCommunityProjects} className="flex flex-wrap items-center gap-2 border-b p-3">
            <label className="relative min-w-56 flex-1">
              <Search size={15} className="absolute left-3 top-2.5 text-slate-400" />
              <input value={communitySearchDraft} onChange={(event) => setCommunitySearchDraft(event.target.value)} placeholder="Search title, community, or location..." className="w-full rounded border border-slate-300 py-2 pl-9 pr-3 text-xs outline-none focus:border-blue-600" />
            </label>
            <select aria-label="Filter engagement by status" value={statusFilter} onChange={(event) => { setCurrentPage(1); setStatusFilter(event.target.value); }} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Statuses</option>{config.statuses.map((status) => <option key={status} value={status}>{status === "Proposed" ? "Pending" : status}</option>)}</select>
            <select aria-label="Filter engagement by region" value={regionFilter} onChange={(event) => { setCurrentPage(1); setRegionFilter(event.target.value); }} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Regions</option>{ethiopianRegions.map((region) => <option key={region}>{region}</option>)}</select>
            <select aria-label="Filter engagement by community" value={communityFilter} onChange={(event) => { setCurrentPage(1); setCommunityFilter(event.target.value); }} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Communities</option>{targetCommunities.map((community) => <option key={community}>{community}</option>)}</select>
            <button type="submit" className="flex items-center gap-1.5 rounded bg-blue-700 px-3 py-2 text-xs font-bold text-white"><Search size={14} />Search</button>
            <button type="button" onClick={resetCommunityFilters} className="flex items-center gap-1.5 rounded border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"><RotateCcw size={14} />Reset</button>
            <button type="button" onClick={openCreate} className="ml-auto flex items-center gap-1.5 rounded bg-emerald-700 px-3 py-2 text-xs font-bold text-white"><Plus size={15} />Add New Project</button>
          </form>
        ) : <div className="flex flex-wrap items-center gap-3 border-b p-4">
          <label className="relative min-w-56 flex-1"><Search size={15} className="absolute left-3 top-2.5 text-slate-400" /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={`Search ${config.title.toLowerCase()}...`} className="w-full rounded border border-slate-300 py-2 pl-9 pr-3 text-xs outline-none focus:border-teal-600" /></label>
          <select aria-label="Filter by status" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="rounded border border-slate-300 bg-white px-3 py-2 text-xs"><option value="">All Statuses</option>{config.statuses.map((status) => <option key={status}>{status}</option>)}</select>
          <span className="text-xs text-slate-500">{summaryLine}</span>
        </div>}
        {loading ? <div className="p-10 text-center text-sm text-slate-500"><RefreshCw size={18} className="mx-auto mb-2 animate-spin" />Loading records...</div> : records.length === 0 ? <div className="p-10 text-center text-sm text-slate-500"><FileText size={24} className="mx-auto mb-2 text-slate-300" />No records found. Add your first record to get started.</div> : isCommunityPage ? (
          <>
            <div className="overflow-x-auto p-2">
              <table className="w-full min-w-[1180px] text-left text-xs">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>{["No.", "Project ID", "Project Title", "Engagement Type", "Target Community", "Location", "Coordinator", "Start Date", "End Date", "Status", "Progress", "Actions"].map((heading) => <th key={heading} className="whitespace-nowrap px-3 py-3">{heading}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((record, index) => {
                    const progress = Math.min(100, Math.max(0, Number(record.progressPercentage || 0)));
                    const statusLabel = record.status === "Proposed" ? "Pending" : record.status;
                    return (
                      <tr key={record._id} className="hover:bg-slate-50">
                        <td className="px-3 py-3 text-slate-500">{(currentPage - 1) * 5 + index + 1}</td>
                        <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-700">{record.engagementId || "-"}</td>
                        <td className="max-w-[180px] px-3 py-3 font-semibold text-slate-900">{record.projectTitle || "-"}</td>
                        <td className="px-3 py-3"><span className="rounded-full bg-sky-50 px-2 py-1 text-[10px] font-semibold text-sky-800">{record.engagementType || "General"}</span></td>
                        <td className="px-3 py-3 text-slate-600">{record.targetCommunity || "-"}</td>
                        <td className="px-3 py-3 text-slate-600">{record.location || "-"}</td>
                        <td className="px-3 py-3 text-slate-600">{record.responsibleCoordinator || "-"}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">{displayValue(record.startDate)}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">{displayValue(record.endDate)}</td>
                        <td className="px-3 py-3"><span className={`rounded-full border px-2 py-1 text-[10px] font-semibold ${projectStatusClass(record.status)}`}>{statusLabel}</span></td>
                        <td className="px-3 py-3">
                          <div className="flex min-w-[105px] items-center gap-2">
                            <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${progress}%` }} /></div>
                            <span className="font-semibold text-slate-600">{progress}%</span>
                          </div>
                        </td>
                        <td className="px-3 py-3"><div className="flex items-center gap-1">
                          <button type="button" onClick={() => openDetails(record)} title="View engagement details" aria-label="View engagement details" className="rounded bg-blue-600 p-1.5 text-white hover:bg-blue-700"><Eye size={14} /></button>
                          <button type="button" onClick={() => openEdit(record)} title="Edit engagement" aria-label="Edit engagement" className="rounded bg-blue-600 p-1.5 text-white hover:bg-blue-700"><FileText size={14} /></button>
                          <button type="button" onClick={() => remove(record)} title="Delete engagement" aria-label="Delete engagement" className="rounded bg-rose-600 p-1.5 text-white hover:bg-rose-700"><Trash2 size={14} /></button>
                        </div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
              <p className="text-xs text-slate-600">Showing {(currentPage - 1) * 5 + 1} to {Math.min(currentPage * 5, matchingRecords)} of {matchingRecords} projects</p>
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Previous page" disabled={currentPage === 1 || loading} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} className="rounded border border-slate-300 p-2 text-slate-600 disabled:opacity-40"><ChevronLeft size={14} /></button>
                {projectPageNumbers.map((page) => <button type="button" key={page} aria-current={page === currentPage ? "page" : undefined} onClick={() => setCurrentPage(page)} className={`h-8 min-w-8 rounded border px-2 text-xs ${page === currentPage ? "border-blue-700 bg-blue-700 font-bold text-white" : "border-slate-300 text-slate-700 hover:bg-slate-100"}`}>{page}</button>)}
                <button type="button" aria-label="Next page" disabled={currentPage >= pageCount || loading} onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))} className="rounded border border-slate-300 p-2 text-slate-600 disabled:opacity-40"><ChevronRight size={14} /></button>
              </div>
            </footer>
          </>
        ) : isProjectPage ? (
          <>
            <div className="overflow-x-auto p-2">
              <table className="w-full min-w-[1120px] text-left text-xs">
                <thead className="bg-slate-100 text-slate-700">
                  <tr>{["No.", "Project ID", "Project Title", "Research Area", "Principal Investigator", "Department", "Start Date", "End Date", "Status", "Progress", "Actions"].map((heading) => <th key={heading} className="whitespace-nowrap px-3 py-3">{heading}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.map((record, index) => {
                    const progress = Math.min(100, Math.max(0, Number(record.progressPercentage || 0)));
                    return (
                      <tr key={record._id} className="hover:bg-slate-50">
                        <td className="px-3 py-3 text-slate-500">{(currentPage - 1) * 5 + index + 1}</td>
                        <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-700">{record.projectId || "-"}</td>
                        <td className="max-w-[200px] px-3 py-3 font-semibold text-slate-900">{record.projectTitle || "-"}</td>
                        <td className="px-3 py-3 text-slate-600">{record.researchArea || "-"}</td>
                        <td className="px-3 py-3 text-slate-600">{record.principalInvestigator || "-"}</td>
                        <td className="px-3 py-3 text-slate-600">{record.department || "-"}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">{displayValue(record.startDate)}</td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-600">{displayValue(record.endDate)}</td>
                        <td className="px-3 py-3"><span className={`rounded-full border px-2 py-1 text-[10px] font-semibold ${projectStatusClass(record.status)}`}>{record.status}</span></td>
                        <td className="px-3 py-3">
                          <div className="flex min-w-[105px] items-center gap-2">
                            <div className="h-2 w-16 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${progress}%` }} /></div>
                            <span className="font-semibold text-slate-600">{progress}%</span>
                          </div>
                        </td>
                        <td className="px-3 py-3"><div className="flex items-center gap-1">
                          <button type="button" onClick={() => openDetails(record)} title="View project details" aria-label="View project details" className="rounded bg-blue-600 p-1.5 text-white hover:bg-blue-700"><Eye size={14} /></button>
                          <button type="button" onClick={() => openEdit(record)} title="Edit project" aria-label="Edit project" className="rounded bg-blue-600 p-1.5 text-white hover:bg-blue-700"><FileText size={14} /></button>
                          <button type="button" onClick={() => remove(record)} title="Delete project" aria-label="Delete project" className="rounded bg-rose-600 p-1.5 text-white hover:bg-rose-700"><Trash2 size={14} /></button>
                        </div></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-4 py-3">
              <p className="text-xs text-slate-600">Showing {(currentPage - 1) * 5 + 1} to {Math.min(currentPage * 5, matchingRecords)} of {matchingRecords} projects</p>
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Previous page" disabled={currentPage === 1 || loading} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} className="rounded border border-slate-300 p-2 text-slate-600 disabled:opacity-40"><ChevronLeft size={14} /></button>
                {projectPageNumbers.map((page) => <button type="button" key={page} aria-current={page === currentPage ? "page" : undefined} onClick={() => setCurrentPage(page)} className={`h-8 min-w-8 rounded border px-2 text-xs ${page === currentPage ? "border-blue-700 bg-blue-700 font-bold text-white" : "border-slate-300 text-slate-700 hover:bg-slate-100"}`}>{page}</button>)}
                <button type="button" aria-label="Next page" disabled={currentPage >= pageCount || loading} onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))} className="rounded border border-slate-300 p-2 text-slate-600 disabled:opacity-40"><ChevronRight size={14} /></button>
              </div>
            </footer>
          </>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-500"><tr>{config.columns.map((key) => <th key={key} className="p-3">{columnLabel(key)}</th>)}<th className="p-3">Actions</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{records.map((record) => <tr key={record._id} className="hover:bg-slate-50">
                {config.columns.map((key) => <td key={key} className="max-w-[260px] p-3"><span className={key === config.titleField ? "font-bold text-slate-800" : "text-slate-600"}>{displayValue(record[key])}</span>{key === "progressPercentage" && <div className="mt-1 h-1.5 w-28 rounded bg-slate-100"><div className="h-full rounded bg-teal-600" style={{ width: `${Math.min(100, Math.max(0, Number(record[key] || 0)))}%` }} /></div>}</td>)}
                <td className="p-3"><div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" onClick={() => openDetails(record)} title="View details" className="rounded border p-1.5 text-slate-600 hover:bg-slate-100"><Eye size={14} /></button>
                  <button type="button" onClick={() => openEdit(record)} title="Edit record" className="rounded border p-1.5 text-blue-600 hover:bg-blue-50"><FileText size={14} /></button>
                  {resource === "publications" && record.verificationStatus === "Pending Verification" && <><button type="button" onClick={() => verifyPublication(record, "Verified")} title="Verify publication" className="rounded border p-1.5 text-emerald-700 hover:bg-emerald-50"><Check size={14} /></button><button type="button" onClick={() => verifyPublication(record, "Rejected")} title="Reject publication" className="rounded border p-1.5 text-rose-600 hover:bg-rose-50"><X size={14} /></button></>}
                  {resource === "equipment" && record.availabilityStatus === "Available" && <button type="button" onClick={() => openOperation("assign", record)} className="rounded border px-2 py-1 text-[10px] font-semibold text-blue-700">Assign</button>}
                  {resource === "equipment" && record.availabilityStatus === "Assigned" && <button type="button" onClick={() => openOperation("return", record)} className="rounded border px-2 py-1 text-[10px] font-semibold text-emerald-700">Return</button>}
                  {resource === "equipment" && <button type="button" onClick={() => openOperation("maintenance", record)} title="Add maintenance" className="rounded border p-1.5 text-amber-700 hover:bg-amber-50"><Wrench size={14} /></button>}
                  <button type="button" onClick={() => remove(record)} title="Delete record" className="rounded border p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>
                </div></td>
              </tr>)}</tbody>
            </table>
          </div>
        )}
      </section>

      {dialog === "edit" && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-5"><form onSubmit={save} className="max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b bg-white p-4"><div><p className="text-xs text-teal-700">{editing ? "Update existing record" : "Create a database record"}</p><h2 className="font-bold">{editing ? "Edit" : "Add"} {config.category}</h2></div><button type="button" onClick={() => setDialog("")} aria-label="Close form" className="rounded p-1 text-slate-500 hover:bg-slate-100"><X size={19} /></button></div>
        {error && <div role="alert" className="mx-5 mt-4 rounded border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
        <div className="grid gap-4 p-5 sm:grid-cols-2">{config.fields.map(([label, key, type, required, options]) => {
          const fieldOptions = isProjectPage && key === "department" ? projectDepartments
            : isProjectPage && key === "fundingSource" ? [...fundingSourceChoices, otherFundingSourceOption]
              : options || [];
          return (
            <label key={key} className={`text-xs font-semibold text-slate-600 ${type === "textarea" || type === "list" ? "sm:col-span-2" : ""}`}>{label}{required && <span className="ml-1 text-rose-500">*</span>}
              {type === "select" ? <select required={required} value={form[key] || ""} onChange={(event) => { setForm((current) => ({ ...current, [key]: event.target.value })); if (key === "fundingSource") setCustomFundingSource(""); }} className="mt-1 w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm font-normal"><option value="">Select...</option>{fieldOptions.map((option) => <option key={option} value={option}>{option === otherFundingSourceOption ? "Other (enter funding source)" : option}</option>)}</select>
                : type === "textarea" || type === "list" ? <textarea required={required} rows={type === "list" ? 3 : 4} value={Array.isArray(form[key]) ? form[key].join("\n") : form[key] || ""} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className="mt-1 w-full rounded border border-slate-300 p-3 text-sm font-normal" />
                  : <input required={required} type={type} min={type === "number" ? "0" : undefined} max={key === "progressPercentage" ? "100" : undefined} value={form[key] || ""} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm font-normal" />}
            </label>
          );
        })}
        {isProjectPage && form.fundingSource === otherFundingSourceOption && <label className="text-xs font-semibold text-slate-600">Specify Funding Source<span className="ml-1 text-rose-500">*</span><input required value={customFundingSource} onChange={(event) => setCustomFundingSource(event.target.value)} className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-sm font-normal" /></label>}
        {config.documentField && <label className="text-xs font-semibold text-slate-600 sm:col-span-2">Supporting Document<input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(event) => setFile(event.target.files?.[0] || null)} className="mt-1 block w-full rounded border border-slate-300 p-2 text-sm font-normal" />{editing?.[config.documentField]?.originalName && <span className="mt-1 block text-slate-500">Current: {editing[config.documentField].originalName}</span>}<span className="mt-1 block font-normal text-slate-400">PDF, JPG, or PNG, up to 10 MB.</span></label>}
        </div>
        <div className="sticky bottom-0 flex justify-end gap-2 border-t bg-white p-4"><button type="button" onClick={() => setDialog("")} className="rounded border px-4 py-2 text-xs">Cancel</button><button type="submit" disabled={saving} className="rounded bg-teal-700 px-4 py-2 text-xs font-bold text-white disabled:opacity-50">{saving ? "Saving..." : editing ? "Save Changes" : "Create Record"}</button></div>
      </form></div>}

      {dialog === "details" && selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3 sm:p-5"><section className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b p-5"><div><p className="text-xs text-teal-700">{selected[config.idField]}</p><h2 className="mt-1 text-lg font-bold">{selected[config.titleField]}</h2></div><button type="button" onClick={() => setDialog("")} aria-label="Close details"><X size={19} /></button></div><dl className="grid gap-4 p-5 sm:grid-cols-2">{config.fields.map(([label, key]) => <div key={key} className="min-w-0"><dt className="text-[11px] font-semibold text-slate-500">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800">{displayValue(selected[key])}</dd></div>)}{config.documentField && selected[config.documentField]?.path && <div className="sm:col-span-2"><dt className="text-[11px] font-semibold text-slate-500">Document</dt><dd className="mt-1"><a href={selected[config.documentField].path} target="_blank" rel="noreferrer" className="text-sm font-semibold text-blue-700 underline">{selected[config.documentField].originalName || "Open document"}</a></dd></div>}{resource === "equipment" && <div className="sm:col-span-2"><dt className="text-[11px] font-semibold text-slate-500">Maintenance History</dt>{(selected.maintenanceHistory || []).map((entry) => <dd key={entry._id} className="mt-2 rounded border bg-slate-50 p-3 text-sm">{new Date(entry.date).toLocaleDateString()} — {entry.description} {entry.cost ? `(Cost: ${entry.cost})` : ""}</dd>)}{!selected.maintenanceHistory?.length && <dd className="mt-1 text-sm text-slate-500">No maintenance records.</dd>}</div>}</dl><div className="flex justify-end border-t p-4"><button type="button" onClick={() => setDialog("")} className="rounded border px-4 py-2 text-xs">Close</button></div></section></div>}

      {["assign", "return", "maintenance"].includes(dialog) && selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-3"><form onSubmit={submitOperation} className="w-full max-w-lg rounded-xl bg-white shadow-2xl"><div className="flex items-center justify-between border-b p-5"><h2 className="font-bold">{dialog === "assign" ? "Assign Equipment" : dialog === "return" ? "Return Equipment" : "Record Maintenance"}</h2><button type="button" onClick={() => setDialog("")}><X size={18} /></button></div>{error && <p role="alert" className="mx-5 mt-4 rounded bg-rose-50 p-2 text-xs text-rose-700">{error}</p>}
        <div className="grid gap-3 p-5">{dialog === "assign" && <><label className="text-xs font-semibold">Assigned Department<input required value={operation.assignedDepartment} onChange={(event) => setOperation({ ...operation, assignedDepartment: event.target.value })} className="mt-1 w-full rounded border px-3 py-2 text-sm" /></label><label className="text-xs font-semibold">Assigned Employee<input required value={operation.assignedEmployee} onChange={(event) => setOperation({ ...operation, assignedEmployee: event.target.value })} className="mt-1 w-full rounded border px-3 py-2 text-sm" /></label></>}
          {dialog === "return" && <label className="text-xs font-semibold">Returned Condition<select value={operation.condition || selected.condition} onChange={(event) => setOperation({ ...operation, condition: event.target.value })} className="mt-1 w-full rounded border px-3 py-2 text-sm">{["New", "Excellent", "Good", "Fair", "Poor", "Damaged"].map((item) => <option key={item}>{item}</option>)}</select></label>}
          {dialog === "maintenance" && <><label className="text-xs font-semibold">Date<input required type="date" value={operation.date} onChange={(event) => setOperation({ ...operation, date: event.target.value })} className="mt-1 w-full rounded border px-3 py-2 text-sm" /></label><label className="text-xs font-semibold">Description<input required value={operation.description} onChange={(event) => setOperation({ ...operation, description: event.target.value })} className="mt-1 w-full rounded border px-3 py-2 text-sm" /></label><label className="text-xs font-semibold">Cost<input type="number" min="0" value={operation.cost} onChange={(event) => setOperation({ ...operation, cost: event.target.value })} className="mt-1 w-full rounded border px-3 py-2 text-sm" /></label><label className="text-xs font-semibold">Performed By<input value={operation.performedBy} onChange={(event) => setOperation({ ...operation, performedBy: event.target.value })} className="mt-1 w-full rounded border px-3 py-2 text-sm" /></label><label className="text-xs font-semibold">Notes<textarea value={operation.notes} onChange={(event) => setOperation({ ...operation, notes: event.target.value })} className="mt-1 w-full rounded border px-3 py-2 text-sm" /></label></>}
        </div>
        <div className="flex justify-end gap-2 border-t p-4"><button type="button" onClick={() => setDialog("")} className="rounded border px-4 py-2 text-xs">Cancel</button><button type="submit" disabled={saving} className="rounded bg-teal-700 px-4 py-2 text-xs font-bold text-white">{saving ? "Saving..." : "Confirm"}</button></div>
      </form></div>}
    </div>
  );
}

function columnLabel(field) {
  return field.replace(/([A-Z])/g, " $1").replace(/^./, (letter) => letter.toUpperCase()).replace("Id", "ID").replace("Percentage", "(%)");
}
