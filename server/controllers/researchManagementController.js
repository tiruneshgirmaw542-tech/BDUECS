import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import CommunityEngagement from "../models/CommunityEngagement.js";
import Department from "../models/Department.js";
import ResearchEquipment from "../models/ResearchEquipment.js";
import ResearchPartnership from "../models/ResearchPartnership.js";
import ResearchProject from "../models/ResearchProject.js";
import ResearchPublication from "../models/ResearchPublication.js";

const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "uploads");

const configurations = {
  projects: {
    model: ResearchProject,
    documentField: "supportingDocument",
    idField: "projectId",
    searchFields: ["projectId", "projectTitle", "projectDescription", "researchArea", "principalInvestigator", "department", "fundingSource"],
    arrayFields: ["researchTeamMembers"],
    numberFields: ["budget", "progressPercentage"],
    dateFields: ["startDate", "endDate"],
    allowedFields: ["projectTitle", "projectDescription", "researchArea", "principalInvestigator", "researchTeamMembers", "department", "fundingSource", "budget", "startDate", "endDate", "status", "progressPercentage"],
  },
  "community-engagement": {
    model: CommunityEngagement,
    documentField: null,
    idField: "engagementId",
    searchFields: ["engagementId", "projectTitle", "engagementType", "description", "region", "targetCommunity", "location", "communityNeeds", "responsibleCoordinator"],
    arrayFields: ["participatingDepartments", "activities"],
    numberFields: ["budget", "progressPercentage"],
    dateFields: ["startDate", "endDate"],
    allowedFields: ["projectTitle", "engagementType", "description", "region", "targetCommunity", "location", "communityNeeds", "responsibleCoordinator", "participatingDepartments", "startDate", "endDate", "budget", "activities", "expectedOutcomes", "actualOutcomes", "progressPercentage", "status"],
  },
  publications: {
    model: ResearchPublication,
    documentField: "documentAttachment",
    idField: "publicationId",
    searchFields: ["publicationId", "publicationTitle", "authors", "department", "journalName", "doi", "issn", "researchProject"],
    arrayFields: ["authors"],
    numberFields: [],
    dateFields: ["publicationDate"],
    allowedFields: ["publicationTitle", "authors", "department", "journalName", "publicationType", "doi", "issn", "publicationDate", "researchProject", "verificationStatus", "verificationNotes"],
  },
  partnerships: {
    model: ResearchPartnership,
    documentField: "agreementDocument",
    idField: "partnershipId",
    searchFields: ["partnershipId", "organizationName", "organizationType", "country", "contactPerson", "email", "phone", "partnershipType", "agreementNumber"],
    arrayFields: [],
    numberFields: [],
    dateFields: ["agreementStartDate", "agreementExpiryDate"],
    allowedFields: ["organizationName", "organizationType", "country", "contactPerson", "email", "phone", "partnershipType", "agreementNumber", "agreementStartDate", "agreementExpiryDate", "status"],
  },
  equipment: {
    model: ResearchEquipment,
    documentField: null,
    idField: "equipmentId",
    searchFields: ["equipmentId", "equipmentName", "category", "description", "serialNumber", "model", "manufacturer", "location", "assignedDepartment", "assignedEmployee"],
    arrayFields: [],
    numberFields: ["purchaseCost"],
    dateFields: ["purchaseDate"],
    allowedFields: ["equipmentName", "category", "description", "serialNumber", "model", "manufacturer", "purchaseDate", "purchaseCost", "location", "assignedDepartment", "assignedEmployee", "condition", "availabilityStatus"],
  },
};

const getConfig = (resource) => configurations[resource];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const parseList = (value) => {
  if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean);
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map((item) => String(item).trim()).filter(Boolean);
  } catch {
    return value.split(/\r?\n|,/).map((item) => item.trim()).filter(Boolean);
  }
  return [];
};

const sanitizePayload = (config, body) => {
  const payload = {};
  for (const field of config.allowedFields) {
    if (!Object.prototype.hasOwnProperty.call(body, field)) continue;
    let value = body[field];
    if (config.arrayFields.includes(field)) value = parseList(value);
    if (config.numberFields.includes(field)) {
      value = value === "" || value == null ? 0 : Number(value);
      if (!Number.isFinite(value)) throw new Error(`${field} must be a valid number.`);
    }
    if (config.dateFields.includes(field)) {
      value = value ? new Date(value) : null;
      if (value && Number.isNaN(value.getTime())) throw new Error(`${field} must be a valid date.`);
    }
    payload[field] = value;
  }
  if (config.model === ResearchPartnership && payload.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email)) {
    throw new Error("email must be a valid email address.");
  }
  return payload;
};

const documentInfo = (file) => file
  ? { path: `/uploads/${file.filename}`, originalName: file.originalname, mimeType: file.mimetype }
  : null;

const removeDocument = async (document) => {
  if (!document?.path || !document.path.startsWith("/uploads/")) return;
  const filePath = path.resolve(uploadDirectory, path.basename(document.path));
  if (!filePath.startsWith(`${uploadDirectory}${path.sep}`)) return;
  try {
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
};

const validateDateRange = (payload) => {
  if (payload.startDate && payload.endDate && payload.endDate < payload.startDate) {
    throw new Error("End date must be on or after start date.");
  }
  if (payload.agreementStartDate && payload.agreementExpiryDate && payload.agreementExpiryDate < payload.agreementStartDate) {
    throw new Error("Agreement expiry date must be on or after its start date.");
  }
};

export const listResearchResources = async (req, res) => {
  try {
    const config = getConfig(req.params.resource);
    if (!config) return res.status(404).json({ success: false, message: "Research resource not found." });
    const { search = "", status = "", department = "", fundingSource = "", region = "", targetCommunity = "", publicationType = "" } = req.query;
    const isProjects = req.params.resource === "projects";
    const isCommunity = req.params.resource === "community-engagement";
    const isPublications = req.params.resource === "publications";
    const isPagedResource = isProjects || isCommunity || isPublications;
    const query = {};
    if (status) {
      query[req.params.resource === "publications" ? "verificationStatus" : req.params.resource === "equipment" ? "availabilityStatus" : "status"] = status;
    }
    if (isProjects && department) query.department = department;
    if (isProjects && fundingSource) query.fundingSource = fundingSource;
    if (isPublications && department) query.department = department;
    if (isPublications && publicationType) query.publicationType = publicationType;
    if (isCommunity && region) query.region = region;
    if (isCommunity && targetCommunity) query.targetCommunity = targetCommunity;
    const term = String(search).trim();
    if (term) {
      const regex = new RegExp(escapeRegex(term), "i");
      query.$or = config.searchFields.map((field) => ({ [field]: regex }));
    }
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 5));
    const itemsQuery = config.model.find(query).sort({ updatedAt: -1 });
    if (isPagedResource && req.query.page) {
      itemsQuery.skip((page - 1) * pageSize).limit(pageSize);
    } else {
      itemsQuery.limit(500);
    }
    const yearStart = new Date(new Date().getFullYear(), 0, 1);
    const nextYearStart = new Date(new Date().getFullYear() + 1, 0, 1);
    const [
      items,
      matchingCount,
      totalCount,
      projectStatuses,
      departmentRecords,
      projectDepartments,
      fundingSources,
      communityStatuses,
      communities,
      publicationStatuses,
      publicationDepartments,
      publicationTypes,
      publicationAuthors,
      publicationsThisYear,
      recentPublications,
    ] = await Promise.all([
      itemsQuery.populate("createdBy", "name username").lean(),
      config.model.countDocuments(query),
      config.model.countDocuments(),
      isProjects ? ResearchProject.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]) : [],
      (isProjects || isPublications) ? Department.find({ status: { $ne: "Inactive" } }).select("dep_name").sort({ dep_name: 1 }).lean() : [],
      isProjects ? ResearchProject.distinct("department", { department: { $nin: ["", null] } }) : [],
      isProjects ? ResearchProject.distinct("fundingSource", { fundingSource: { $nin: ["", null] } }) : [],
      isCommunity ? CommunityEngagement.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]) : [],
      isCommunity ? CommunityEngagement.distinct("targetCommunity", { targetCommunity: { $nin: ["", null] } }) : [],
      isPublications ? ResearchPublication.aggregate([{ $group: { _id: "$verificationStatus", count: { $sum: 1 } } }]) : [],
      isPublications ? ResearchPublication.distinct("department", { department: { $nin: ["", null] } }) : [],
      isPublications ? ResearchPublication.distinct("publicationType", { publicationType: { $nin: ["", null] } }) : [],
      isPublications ? ResearchPublication.distinct("authors") : [],
      isPublications ? ResearchPublication.countDocuments({ publicationDate: { $gte: yearStart, $lt: nextYearStart } }) : 0,
      isPublications ? ResearchPublication.find().select("publicationTitle authors verificationStatus createdAt updatedAt").sort({ updatedAt: -1 }).limit(5).lean() : [],
    ]);
    const statusCounts = Object.fromEntries(projectStatuses.map(({ _id, count }) => [_id, count]));
    const departments = [...new Set([
      ...departmentRecords.map(({ dep_name }) => dep_name),
      ...projectDepartments,
    ].filter(Boolean))].sort((left, right) => left.localeCompare(right));
    const communityStatusCounts = Object.fromEntries(communityStatuses.map(({ _id, count }) => [_id, count]));
    const publicationStatusCounts = Object.fromEntries(publicationStatuses.map(({ _id, count }) => [_id, count]));
    return res.json({
      success: true,
      count: items.length,
      matchingCount,
      totalCount,
      ...(isProjects && {
        stats: {
          total: totalCount,
          ongoing: statusCounts.Ongoing || 0,
          completed: statusCounts.Completed || 0,
          pendingReview: statusCounts.Proposed || 0,
        },
        filters: {
          departments,
          fundingSources: fundingSources.sort((left, right) => left.localeCompare(right)),
        },
        pagination: {
          page,
          pageSize,
          pageCount: Math.max(1, Math.ceil(matchingCount / pageSize)),
        },
      }),
      ...(isCommunity && {
        stats: {
          total: totalCount,
          ongoing: communityStatusCounts.Ongoing || 0,
          completed: communityStatusCounts.Completed || 0,
          pendingApproval: communityStatusCounts.Proposed || 0,
        },
        filters: {
          communities: communities.sort((left, right) => left.localeCompare(right)),
        },
        pagination: {
          page,
          pageSize,
          pageCount: Math.max(1, Math.ceil(matchingCount / pageSize)),
        },
      }),
      ...(isPublications && {
        stats: {
          total: totalCount,
          matching: matchingCount,
          verified: publicationStatusCounts.Verified || 0,
          pending: publicationStatusCounts["Pending Verification"] || 0,
          returned: (publicationStatusCounts.Returned || 0) + (publicationStatusCounts.Rejected || 0),
          totalAuthors: publicationAuthors.filter((author) => typeof author === "string" && author.trim()).length,
          thisYear: publicationsThisYear,
        },
        filters: {
          departments: [...new Set([
            ...departmentRecords.map(({ dep_name }) => dep_name),
            ...publicationDepartments,
          ].filter(Boolean))].sort((left, right) => left.localeCompare(right)),
          publicationTypes: publicationTypes.filter(Boolean).sort((left, right) => left.localeCompare(right)),
        },
        pagination: {
          page,
          pageSize,
          pageCount: Math.max(1, Math.ceil(matchingCount / pageSize)),
        },
        recentActivity: recentPublications.map((publication) => ({
          _id: publication._id,
          title: publication.publicationTitle,
          authors: publication.authors,
          verificationStatus: publication.verificationStatus,
          createdAt: publication.createdAt,
          updatedAt: publication.updatedAt,
        })),
      }),
      data: items,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getResearchResource = async (req, res) => {
  try {
    const config = getConfig(req.params.resource);
    if (!config) return res.status(404).json({ success: false, message: "Research resource not found." });
    const item = await config.model.findById(req.params.id).populate("createdBy", "name username").lean();
    if (!item) return res.status(404).json({ success: false, message: "Record not found." });
    return res.json({ success: true, data: item });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const createResearchResource = async (req, res) => {
  try {
    const config = getConfig(req.params.resource);
    if (!config) return res.status(404).json({ success: false, message: "Research resource not found." });
    if (req.file && !config.documentField) throw new Error("This resource does not accept a document attachment.");
    const payload = sanitizePayload(config, req.body);
    validateDateRange(payload);
    if (config.documentField && req.file) payload[config.documentField] = documentInfo(req.file);
    const item = await config.model.create({ ...payload, createdBy: req.user._id });
    return res.status(201).json({ success: true, message: "Record created successfully.", data: item });
  } catch (error) {
    if (req.file) {
      try {
        await removeDocument(documentInfo(req.file));
      } catch (cleanupError) {
        error.message = `${error.message} Uploaded file cleanup failed: ${cleanupError.message}`;
      }
    }
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const updateResearchResource = async (req, res) => {
  try {
    const config = getConfig(req.params.resource);
    if (!config) return res.status(404).json({ success: false, message: "Research resource not found." });
    if (req.file && !config.documentField) throw new Error("This resource does not accept a document attachment.");
    const item = await config.model.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Record not found." });
    const payload = sanitizePayload(config, req.body);
    validateDateRange({ ...item.toObject(), ...payload });
    const oldDocument = config.documentField ? item[config.documentField] : null;
    Object.assign(item, payload);
    if (config.documentField && req.file) item[config.documentField] = documentInfo(req.file);
    await item.save();
    let message = "Record updated successfully.";
    if (config.documentField && req.file && oldDocument?.path) {
      try {
        await removeDocument(oldDocument);
      } catch (cleanupError) {
        message = `Record updated successfully, but the previous attachment could not be removed: ${cleanupError.message}`;
      }
    }
    return res.json({ success: true, message, data: item });
  } catch (error) {
    if (req.file) {
      try {
        await removeDocument(documentInfo(req.file));
      } catch (cleanupError) {
        error.message = `${error.message} Uploaded file cleanup failed: ${cleanupError.message}`;
      }
    }
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const deleteResearchResource = async (req, res) => {
  try {
    const config = getConfig(req.params.resource);
    if (!config) return res.status(404).json({ success: false, message: "Research resource not found." });
    const item = await config.model.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: "Record not found." });
    if (config.model === ResearchEquipment) {
      if (item.availabilityStatus === "Assigned") {
        return res.status(409).json({ success: false, message: "Return assigned equipment before retiring it." });
      }
      item.availabilityStatus = "Retired";
      await item.save();
      return res.json({ success: true, message: "Equipment retired; its history has been preserved." });
    }
    const attachment = config.documentField ? item[config.documentField] : null;
    await item.deleteOne();
    if (attachment?.path) await removeDocument(attachment);
    return res.json({ success: true, message: "Record deleted successfully." });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const verifyResearchPublication = async (req, res) => {
  try {
    const allowedStatuses = ["Pending Verification", "Verified", "Returned", "Rejected"];
    if (!allowedStatuses.includes(req.body.verificationStatus)) {
      return res.status(400).json({ success: false, message: "Choose a valid verification status." });
    }
    const publication = await ResearchPublication.findById(req.params.id);
    if (!publication) return res.status(404).json({ success: false, message: "Publication not found." });
    publication.verificationStatus = req.body.verificationStatus;
    publication.verificationNotes = String(req.body.verificationNotes || "").trim();
    publication.verifiedBy = req.body.verificationStatus === "Pending Verification" ? null : req.user._id;
    publication.verifiedAt = req.body.verificationStatus === "Pending Verification" ? null : new Date();
    await publication.save();
    return res.json({ success: true, message: "Publication verification updated.", data: publication });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const assignResearchEquipment = async (req, res) => {
  try {
    const assignedDepartment = String(req.body.assignedDepartment || "").trim();
    const assignedEmployee = String(req.body.assignedEmployee || "").trim();
    if (!assignedDepartment || !assignedEmployee) {
      return res.status(400).json({ success: false, message: "Assigned department and employee are required." });
    }
    const equipment = await ResearchEquipment.findById(req.params.id);
    if (!equipment) return res.status(404).json({ success: false, message: "Equipment not found." });
    if (equipment.availabilityStatus !== "Available") {
      return res.status(409).json({ success: false, message: "Only available equipment can be assigned." });
    }
    equipment.assignedDepartment = assignedDepartment;
    equipment.assignedEmployee = assignedEmployee;
    equipment.availabilityStatus = "Assigned";
    await equipment.save();
    return res.json({ success: true, message: "Equipment assigned successfully.", data: equipment });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const returnResearchEquipment = async (req, res) => {
  try {
    const equipment = await ResearchEquipment.findById(req.params.id);
    if (!equipment) return res.status(404).json({ success: false, message: "Equipment not found." });
    if (equipment.availabilityStatus !== "Assigned") {
      return res.status(409).json({ success: false, message: "Only assigned equipment can be returned." });
    }
    equipment.assignedDepartment = "";
    equipment.assignedEmployee = "";
    equipment.availabilityStatus = "Available";
    if (req.body.condition) equipment.condition = req.body.condition;
    await equipment.save();
    return res.json({ success: true, message: "Equipment returned successfully.", data: equipment });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const addResearchEquipmentMaintenance = async (req, res) => {
  try {
    const description = String(req.body.description || "").trim();
    if (!description) return res.status(400).json({ success: false, message: "Maintenance description is required." });
    const equipment = await ResearchEquipment.findById(req.params.id);
    if (!equipment) return res.status(404).json({ success: false, message: "Equipment not found." });
    equipment.maintenanceHistory.push({
      date: req.body.date || new Date(),
      description,
      cost: req.body.cost || 0,
      performedBy: String(req.body.performedBy || "").trim(),
      notes: String(req.body.notes || "").trim(),
    });
    equipment.availabilityStatus = "Under Maintenance";
    await equipment.save();
    return res.json({ success: true, message: "Maintenance record added.", data: equipment });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};
