import ApprovalHistory from "../models/ApprovalHistory.js";
import Clearance from "../models/Clearance.js";
import Department from "../models/Department.js";
import DirectorateActivity from "../models/DirectorateActivity.js";
import Notification from "../models/Notification.js";
import CommunityEngagement from "../models/CommunityEngagement.js";
import EquipmentAssignment from "../models/EquipmentAssignment.js";
import EquipmentMaintenance from "../models/EquipmentMaintenance.js";
import EquipmentRequest from "../models/EquipmentRequest.js";
import EquipmentReturn from "../models/EquipmentReturn.js";
import PartnershipAgreement from "../models/PartnershipAgreement.js";
import PartnershipPartner from "../models/PartnershipPartner.js";
import ResearchEquipment from "../models/ResearchEquipment.js";
import ResearchPartnership from "../models/ResearchPartnership.js";
import ResearchProject from "../models/ResearchProject.js";
import ResearchPublication from "../models/ResearchPublication.js";
import { notifyEmployeeOfClearanceDecision } from "../utils/employeeClearanceNotification.js";

const readyQuery = { "approvals.deptHead.status": "Approved" };

const formatClearance = (request) => {
  const item = request.toObject ? request.toObject() : request;
  const employee = item.employeeId;
  const employeeUser = employee?.userId;
  return {
    ...item,
    id: item._id,
    employee: {
      name: employeeUser?.name || employee?.name || "Unknown employee",
      employeeId: employee?.employeeId || "N/A",
      email: employeeUser?.email || employee?.email || "N/A",
      phone: employee?.phone || employeeUser?.phone || "N/A",
      position: employee?.position || employee?.designation || "N/A",
      campus: employee?.campus || "N/A",
    },
    department: item.departmentId?.dep_name || "N/A",
    status: item.approvals?.researchCommunityEngagement?.status || "Pending",
    requestedDate: item.requestDate || item.createdAt,
  };
};

const clearancePopulate = (query) =>
  query
    .populate({ path: "employeeId", populate: { path: "userId", select: "name email" } })
    .populate("departmentId", "dep_name dep_code")
    .sort({ createdAt: -1 });

export const getResearchDashboard = async (req, res) => {
  try {
    const models = [
      [ResearchProject, "Research Project", "projectTitle"],
      [CommunityEngagement, "Community Engagement", "projectTitle"],
      [ResearchPublication, "Publication", "publicationTitle"],
      [ResearchPartnership, "Partnership", "organizationName"],
      [ResearchEquipment, "Research Equipment", "equipmentName"],
    ];
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
    sixMonthsAgo.setHours(0, 0, 0, 0);
    const [
      [researchProjects, communityEngagement, publications, partnerships, researchEquipment],
      legacyActivityCounts,
      totalClearances,
      pendingClearances,
      approvedClearances,
      returnedClearances,
      recentClearances,
      recentByModel,
      legacyRecentActivities,
      monthlyByModel,
      legacyMonthly,
    ] = await Promise.all([
      Promise.all(models.map(([Model]) => Model.countDocuments())),
      DirectorateActivity.aggregate([{ $group: { _id: "$category", count: { $sum: 1 } } }]),
      Clearance.countDocuments(readyQuery),
      Clearance.countDocuments({ ...readyQuery, $or: [
        { "approvals.researchCommunityEngagement.status": "Pending" },
        { "approvals.researchCommunityEngagement.status": { $exists: false } },
      ] }),
      Clearance.countDocuments({ ...readyQuery, "approvals.researchCommunityEngagement.status": "Approved" }),
      Clearance.countDocuments({ ...readyQuery, "approvals.researchCommunityEngagement.status": { $in: ["Returned", "Rejected"] } }),
      clearancePopulate(Clearance.find(readyQuery).limit(5)),
      Promise.all(models.map(async ([Model, category, titleField]) => (await Model.find().sort({ updatedAt: -1 }).limit(5).lean()).map((item) => ({
        _id: item._id,
        category,
        title: item[titleField],
        status: item.status || item.verificationStatus || item.availabilityStatus,
        updatedAt: item.updatedAt,
      })))),
      DirectorateActivity.find().sort({ updatedAt: -1 }).limit(5).lean(),
      Promise.all(models.map(async ([Model, category]) => ({
        category,
        rows: await Model.aggregate([
          { $match: { updatedAt: { $gte: sixMonthsAgo } } },
          { $group: { _id: { $dateToString: { format: "%Y-%m", date: "$updatedAt" } }, count: { $sum: 1 } } },
        ]),
      }))),
      DirectorateActivity.aggregate([
        { $match: { updatedAt: { $gte: sixMonthsAgo } } },
        { $group: { _id: { month: { $dateToString: { format: "%Y-%m", date: "$updatedAt" } }, category: "$category" }, count: { $sum: 1 } } },
      ]),
    ]);

    const legacyCounts = Object.fromEntries(legacyActivityCounts.map((item) => [item._id, item.count]));
    const legacyCount = (category) => legacyCounts[category] || 0;
    const counts = {
      "Research Project": researchProjects + legacyCount("Research Project"),
      "Community Engagement": communityEngagement + legacyCount("Community Engagement"),
      Publication: publications + legacyCount("Publication"),
      Partnership: partnerships + legacyCount("Partnership"),
      "Research Equipment": researchEquipment + legacyCount("Research Equipment"),
    };
    const legacyRecent = legacyRecentActivities.map((item) => ({
      _id: item._id,
      category: item.category,
      title: item.title,
      status: item.status,
      updatedAt: item.updatedAt,
    }));
    const recentActivities = [...recentByModel.flat(), ...legacyRecent]
      .sort((left, right) => new Date(right.updatedAt) - new Date(left.updatedAt))
      .slice(0, 5);
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const now = new Date();
    const chartMonths = Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
      return { key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`, month: monthNames[date.getMonth()] };
    });
    const countForMonth = (category, key) => {
      const currentCount = monthlyByModel
        .find((item) => item.category === category)
        ?.rows.filter((row) => row._id === key)
        .reduce((sum, row) => sum + row.count, 0) || 0;
      const legacyCount = legacyMonthly
        .filter((row) => row._id.month === key && row._id.category === category)
        .reduce((sum, row) => sum + row.count, 0);
      return currentCount + legacyCount;
    };
    const monthlyChart = chartMonths.map(({ key, month }) => ({
      month,
      research: countForMonth("Research Project", key),
      community: countForMonth("Community Engagement", key),
      publication: countForMonth("Publication", key),
    }));
    return res.json({
      success: true,
      stats: {
        researchProjects: counts["Research Project"],
        communityEngagement: counts["Community Engagement"],
        publications: counts.Publication,
        partnerships: counts.Partnership,
        researchEquipment: counts["Research Equipment"],
        totalClearances,
        pendingClearances,
        approvedClearances,
        returnedClearances,
      },
      counts,
      recentActivities,
      monthlyActivities: monthlyChart,
      recentClearances: recentClearances.map(formatClearance),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const listDirectorateActivities = async (req, res) => {
  try {
    const { category = "", status = "", search = "" } = req.query;
    const query = {};
    if (category) query.category = category;
    if (status) query.status = status;
    if (search.trim()) {
      const pattern = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = [{ title: pattern }, { description: pattern }, { partner: pattern }, { leadName: pattern }];
    }
    const activities = await DirectorateActivity.find(query).populate("createdBy", "name username").sort({ updatedAt: -1 });
    return res.json({ success: true, count: activities.length, data: activities });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createDirectorateActivity = async (req, res) => {
  try {
    const { title, category, description, status, startDate, endDate, partner, leadName } = req.body;
    if (!title?.trim()) return res.status(400).json({ success: false, message: "Title is required." });
    if (!category) return res.status(400).json({ success: false, message: "Category is required." });
    const activity = await DirectorateActivity.create({
      title: title.trim(),
      category,
      description: String(description || "").trim(),
      status: status || "Active",
      startDate: startDate || null,
      endDate: endDate || null,
      partner: String(partner || "").trim(),
      leadName: String(leadName || "").trim(),
      createdBy: req.user._id,
    });
    return res.status(201).json({ success: true, message: "Activity created successfully.", data: activity });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const updateDirectorateActivity = async (req, res) => {
  try {
    const activity = await DirectorateActivity.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!activity) return res.status(404).json({ success: false, message: "Activity not found." });
    return res.json({ success: true, message: "Activity updated successfully.", data: activity });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteDirectorateActivity = async (req, res) => {
  try {
    const activity = await DirectorateActivity.findByIdAndDelete(req.params.id);
    if (!activity) return res.status(404).json({ success: false, message: "Activity not found." });
    return res.json({ success: true, message: "Activity deleted successfully." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getResearchClearances = async (req, res) => {
  try {
    const { status = "All", search = "" } = req.query;
    const query = { ...readyQuery };
    if (status === "Pending") {
      query.$or = [
        { "approvals.researchCommunityEngagement.status": "Pending" },
        { "approvals.researchCommunityEngagement.status": { $exists: false } },
      ];
    } else if (status !== "All") {
      query["approvals.researchCommunityEngagement.status"] = status;
    }
    let requests = await clearancePopulate(Clearance.find(query));
    if (search.trim()) {
      const term = search.trim().toLowerCase();
      requests = requests.filter((request) => {
        const formatted = formatClearance(request);
        return `${formatted.employee.name} ${formatted.employee.employeeId} ${formatted.reason} ${formatted.clearanceType}`.toLowerCase().includes(term);
      });
    }
    return res.json({ success: true, count: requests.length, data: requests.map(formatClearance) });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const decideResearchClearance = async (req, res) => {
  try {
    const { decision, comments = "" } = req.body;
    if (!["Approved", "Rejected", "Returned"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Decision must be Approved, Rejected, or Returned." });
    }
    const reviewRemark = String(comments ?? "").trim();
    if (decision === "Returned" && !reviewRemark) {
      return res.status(400).json({ success: false, message: "A remark is required before returning a clearance request." });
    }
    const request = await clearancePopulate(Clearance.findOne({ _id: req.params.id, ...readyQuery }));
    if (!request) return res.status(404).json({ success: false, message: "Clearance request not found or not ready for review." });
    const currentDecision = request.approvals?.researchCommunityEngagement?.status;
    if (currentDecision && currentDecision !== "Pending") {
      return res.status(409).json({ success: false, message: "This clearance request has already been processed." });
    }
    request.approvals.researchCommunityEngagement = {
      status: decision,
      approvedAt: new Date(),
      reason: reviewRemark,
    };
    await request.save();
    const formatted = formatClearance(request);
    await ApprovalHistory.create({
      clearanceId: request._id,
      employeeName: formatted.employee.name,
      department: "Research and Community Engagement",
      approvedBy: req.user.name || req.user.username || "Directorate Officer",
      action: decision,
      status: decision,
      remarks: reviewRemark || `Directorate clearance ${decision.toLowerCase()}.`,
      clearanceType: "Research and Community Engagement",
    });
    await notifyEmployeeOfClearanceDecision({
      clearance: request,
      department: "researchCommunityEngagement",
      status: decision,
      reason: reviewRemark,
    });
    return res.json({ success: true, message: `Clearance ${decision.toLowerCase()} successfully.`, data: formatted });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, message: error.message });
  }
};

export const getResearchHistory = async (req, res) => {
  const history = await ApprovalHistory.find({ department: "Research and Community Engagement" }).sort({ createdAt: -1 }).limit(200).lean();
  return res.json({ success: true, count: history.length, data: history });
};

export const getResearchReports = async (req, res) => {
  try {
    const { fromDate = "", toDate = "", department = "", category = "", status = "", search = "" } = req.query;
    const from = fromDate ? new Date(`${fromDate}T00:00:00`) : null;
    const to = toDate ? new Date(`${toDate}T23:59:59.999`) : null;
    if ((from && Number.isNaN(from.getTime())) || (to && Number.isNaN(to.getTime()))) {
      return res.status(400).json({ success: false, message: "Enter valid report dates." });
    }
    if (from && to && from > to) {
      return res.status(400).json({ success: false, message: "From Date must be on or before To Date." });
    }

    const [
      projects,
      communityProjects,
      publications,
      legacyPartnerships,
      partners,
      agreements,
      equipment,
      assignments,
      returns,
      maintenance,
      requests,
      clearanceRecords,
      departmentRecords,
    ] = await Promise.all([
      ResearchProject.find().sort({ updatedAt: -1 }).limit(1000).lean(),
      CommunityEngagement.find().sort({ updatedAt: -1 }).limit(1000).lean(),
      ResearchPublication.find().sort({ updatedAt: -1 }).limit(1000).lean(),
      ResearchPartnership.find().sort({ updatedAt: -1 }).limit(1000).lean(),
      PartnershipPartner.find().sort({ updatedAt: -1 }).limit(1000).lean(),
      PartnershipAgreement.find().populate("partner", "organizationName responsibleDepartment").sort({ updatedAt: -1 }).limit(1000).lean(),
      ResearchEquipment.find().sort({ updatedAt: -1 }).limit(1000).lean(),
      EquipmentAssignment.find().populate("equipment", "equipmentName equipmentId").sort({ assignedAt: -1 }).limit(1000).lean(),
      EquipmentReturn.find().populate("equipment", "equipmentName equipmentId").populate("assignment", "assignmentId assignedEmployee assignedDepartment").sort({ returnedAt: -1 }).limit(1000).lean(),
      EquipmentMaintenance.find().populate("equipment", "equipmentName equipmentId department assignedDepartment").sort({ date: -1 }).limit(1000).lean(),
      EquipmentRequest.find().populate("equipment", "equipmentName equipmentId").sort({ createdAt: -1 }).limit(1000).lean(),
      clearancePopulate(Clearance.find(readyQuery).limit(1000)),
      Department.find({ status: { $ne: "Inactive" } }).select("dep_name").sort({ dep_name: 1 }).lean(),
    ]);

    const rows = [
      ...projects.map((item) => ({
        _id: String(item._id), reference: item.projectId, category: "Research Project", title: item.projectTitle,
        departments: [item.department].filter(Boolean), status: item.status, date: item.startDate || item.createdAt,
        details: [item.researchArea, item.principalInvestigator].filter(Boolean).join(" · "),
      })),
      ...communityProjects.map((item) => ({
        _id: String(item._id), reference: item.engagementId, category: "Community Engagement", title: item.projectTitle,
        departments: item.participatingDepartments || [], status: item.status === "Proposed" ? "Pending" : item.status,
        date: item.startDate || item.createdAt, details: [item.engagementType, item.targetCommunity, item.responsibleCoordinator].filter(Boolean).join(" · "),
      })),
      ...publications.map((item) => ({
        _id: String(item._id), reference: item.publicationId, category: "Publication", title: item.publicationTitle,
        departments: [item.department].filter(Boolean), status: item.verificationStatus === "Pending Verification" ? "Pending" : item.verificationStatus,
        date: item.publicationDate || item.createdAt, details: [item.publicationType, item.journalName, (item.authors || []).join(", ")].filter(Boolean).join(" · "),
      })),
      ...legacyPartnerships.map((item) => ({
        _id: String(item._id), reference: item.partnershipId, category: "Partnership", title: item.organizationName,
        departments: [], status: item.status, date: item.agreementStartDate || item.createdAt,
        details: [item.organizationType, item.country, item.partnershipType].filter(Boolean).join(" · "),
      })),
      ...partners.map((item) => ({
        _id: String(item._id), reference: item.partnerId, category: "Partnership Partner", title: item.organizationName,
        departments: [item.responsibleDepartment].filter(Boolean), status: "Registered", date: item.createdAt,
        details: [item.organizationType, item.country, item.partnershipType].filter(Boolean).join(" · "),
      })),
      ...agreements.map((item) => ({
        _id: String(item._id), reference: item.agreementId, category: "Partnership Agreement", title: item.agreementTitle,
        departments: [item.partner?.responsibleDepartment].filter(Boolean), status: item.status, date: item.startDate || item.createdAt,
        details: [item.partner?.organizationName, item.agreementType, item.agreementNumber].filter(Boolean).join(" · "),
      })),
      ...equipment.map((item) => ({
        _id: String(item._id), reference: item.equipmentId, category: "Research Equipment", title: item.equipmentName,
        departments: [item.department, item.assignedDepartment].filter(Boolean), status: item.availabilityStatus,
        date: item.purchaseDate || item.createdAt, details: [item.category, item.serialNumber, item.location].filter(Boolean).join(" · "),
      })),
      ...assignments.map((item) => ({
        _id: String(item._id), reference: item.assignmentId, category: "Equipment Assignment", title: item.equipment?.equipmentName || "Equipment handover",
        departments: [item.assignedDepartment].filter(Boolean), status: item.status, date: item.assignedAt,
        details: [item.equipment?.equipmentId, item.assignedEmployee, item.assignedLaboratory].filter(Boolean).join(" · "),
      })),
      ...returns.map((item) => ({
        _id: String(item._id), reference: item.assignment?.assignmentId, category: "Equipment Return", title: item.equipment?.equipmentName || "Equipment return",
        departments: [item.assignment?.assignedDepartment].filter(Boolean), status: item.condition, date: item.returnedAt,
        details: [item.equipment?.equipmentId, item.assignment?.assignedEmployee, item.inspectionNotes].filter(Boolean).join(" · "),
      })),
      ...maintenance.map((item) => ({
        _id: String(item._id), reference: item.equipment?.equipmentId, category: "Equipment Maintenance", title: item.equipment?.equipmentName || "Maintenance",
        departments: [item.equipment?.department, item.equipment?.assignedDepartment].filter(Boolean), status: item.status, date: item.date,
        details: [item.serviceType, item.description, item.performedBy].filter(Boolean).join(" · "),
      })),
      ...requests.map((item) => ({
        _id: String(item._id), reference: item.requestId, category: "Equipment Request", title: item.equipment?.equipmentName || item.requestedCategory || "Equipment request",
        departments: [item.department].filter(Boolean), status: item.status, date: item.createdAt,
        details: item.purpose,
      })),
      ...clearanceRecords.map((item) => {
        const clearance = formatClearance(item);
        return {
          _id: String(item._id), reference: item.clearanceId || String(item._id), category: "Research Clearance",
          title: clearance.employee.name, departments: [clearance.department].filter(Boolean), status: clearance.status,
          date: clearance.requestedDate, details: [item.clearanceType, item.reason].filter(Boolean).join(" · "),
        };
      }),
    ];

    const categories = [...new Set(rows.map((item) => item.category))].sort((left, right) => left.localeCompare(right));
    const searchable = String(search).trim().toLowerCase();
    const filteredRows = rows.filter((item) => {
      const reportDate = item.date ? new Date(item.date) : null;
      const departmentMatches = !department || item.departments.includes(String(department));
      const categoryMatches = !category || item.category === category;
      const statusMatches = !status || item.status === status;
      const fromMatches = !from || (reportDate && reportDate >= from);
      const toMatches = !to || (reportDate && reportDate <= to);
      const searchMatches = !searchable || [item.reference, item.category, item.title, item.status, item.details]
        .join(" ").toLowerCase().includes(searchable);
      return departmentMatches && categoryMatches && statusMatches && fromMatches && toMatches && searchMatches;
    }).sort((left, right) => new Date(right.date || 0) - new Date(left.date || 0));

    const countsByCategory = new Map();
    const countsByStatus = new Map();
    for (const item of filteredRows) {
      countsByCategory.set(item.category, (countsByCategory.get(item.category) || 0) + 1);
      countsByStatus.set(item.status || "Unknown", (countsByStatus.get(item.status || "Unknown") || 0) + 1);
    }
    const clearanceRows = filteredRows.filter((item) => item.category === "Research Clearance");
    const departments = [...new Set([
      ...departmentRecords.map(({ dep_name }) => dep_name),
      ...rows.flatMap((item) => item.departments),
    ].filter(Boolean))].sort((left, right) => left.localeCompare(right));

    return res.json({
      success: true,
      data: filteredRows,
      filters: {
        departments,
        categories,
        statuses: [...new Set(rows.filter((item) => !category || item.category === category).map((item) => item.status).filter(Boolean))]
          .sort((left, right) => left.localeCompare(right)),
      },
      summary: {
        total: filteredRows.length,
        byCategory: [...countsByCategory].map(([_id, count]) => ({ _id, count })),
        byStatus: [...countsByStatus].map(([_id, count]) => ({ _id, count })),
      },
      report: {
        activities: [...countsByCategory].map(([_id, count]) => ({ _id, count })),
        clearances: {
          approved: clearanceRows.filter((item) => item.status === "Approved").length,
          pending: clearanceRows.filter((item) => item.status === "Pending").length,
          returned: clearanceRows.filter((item) => ["Returned", "Rejected"].includes(item.status)).length,
        },
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getResearchNotifications = async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);
  return res.json({ success: true, count: notifications.length, unreadCount, data: notifications });
};
