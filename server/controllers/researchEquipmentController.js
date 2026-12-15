import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Department from "../models/Department.js";
import EquipmentAssignment from "../models/EquipmentAssignment.js";
import EquipmentMaintenance from "../models/EquipmentMaintenance.js";
import EquipmentRequest from "../models/EquipmentRequest.js";
import EquipmentReturn from "../models/EquipmentReturn.js";
import ResearchEquipment from "../models/ResearchEquipment.js";

const uploadDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "uploads");
const assetFields = [
  "equipmentName", "category", "description", "serialNumber", "model", "manufacturer", "purchaseDate",
  "purchaseCost", "supplier", "fundingSource", "department", "laboratory", "location", "condition",
];
const conditions = ["New", "Excellent", "Good", "Fair", "Poor", "Damaged"];
const statuses = ["Available", "Assigned", "Under Maintenance", "Damaged", "Lost", "Retired"];

const pickFields = (source, fields) => Object.fromEntries(
  fields.filter((field) => Object.prototype.hasOwnProperty.call(source, field)).map((field) => [field, source[field]])
);

const uploadedDocument = (file) => file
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

const requestFiles = (req) => [
  ...(req.files?.image || []),
  ...(req.files?.document || []),
];

const cleanupRequestFiles = async (req, originalError) => {
  for (const file of requestFiles(req)) {
    try {
      await removeDocument(uploadedDocument(file));
    } catch (cleanupError) {
      originalError.message = `${originalError.message} Uploaded file cleanup failed: ${cleanupError.message}`;
    }
  }
};

const validateDate = (value, label) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error(`${label} must be a valid date.`);
  return date;
};

const sanitizeAsset = (body) => {
  const payload = pickFields(body, assetFields);
  if (Object.prototype.hasOwnProperty.call(payload, "purchaseCost")) {
    payload.purchaseCost = payload.purchaseCost === "" ? 0 : Number(payload.purchaseCost);
    if (!Number.isFinite(payload.purchaseCost) || payload.purchaseCost < 0) throw new Error("Purchase cost must be a non-negative number.");
  }
  if (Object.prototype.hasOwnProperty.call(payload, "purchaseDate")) {
    payload.purchaseDate = validateDate(payload.purchaseDate, "Purchase date");
  }
  if (payload.condition && !conditions.includes(payload.condition)) throw new Error("Choose a valid equipment condition.");
  return payload;
};

const availableAsset = async (id) => {
  const asset = await ResearchEquipment.findById(id);
  if (!asset) return { error: "Equipment record not found.", status: 404 };
  if (asset.availabilityStatus !== "Available") return { error: "Only available equipment can be assigned.", status: 409 };
  if (asset.condition === "Damaged") return { error: "Damaged equipment cannot be assigned.", status: 409 };
  return { asset };
};

const writeAssignment = async (asset, body, userId) => {
  const assignedEmployee = String(body.assignedEmployee || "").trim();
  const assignedDepartment = String(body.assignedDepartment || "").trim();
  if (!assignedEmployee || !assignedDepartment) throw new Error("Assigned researcher and department are required.");
  const assignment = await EquipmentAssignment.create({
    equipment: asset._id,
    assignedEmployee,
    assignedDepartment,
    assignedLaboratory: String(body.assignedLaboratory || "").trim(),
    assignedAt: validateDate(body.assignedAt, "Assignment date") || new Date(),
    expectedReturnDate: validateDate(body.expectedReturnDate, "Expected return date"),
    handoverCondition: String(body.handoverCondition || asset.condition),
    handoverNotes: String(body.handoverNotes || "").trim(),
    assignedBy: userId,
  });
  asset.assignedEmployee = assignedEmployee;
  asset.assignedDepartment = assignedDepartment;
  asset.laboratory = String(body.assignedLaboratory || asset.laboratory || "").trim();
  asset.availabilityStatus = "Assigned";
  try {
    await asset.save();
  } catch (error) {
    await assignment.deleteOne();
    throw error;
  }
  return assignment;
};

export const getResearchEquipmentWorkspace = async (_req, res) => {
  try {
    const [
      equipment,
      assignments,
      returns,
      maintenance,
      requests,
      totalEquipment,
      availableEquipment,
      assignedEquipment,
      underMaintenance,
      damagedEquipment,
      valueResult,
      departments,
    ] = await Promise.all([
      ResearchEquipment.find().sort({ updatedAt: -1 }).limit(500).lean(),
      EquipmentAssignment.find().populate("equipment", "equipmentId equipmentName category").sort({ assignedAt: -1 }).limit(500).lean(),
      EquipmentReturn.find().populate("equipment", "equipmentId equipmentName").populate("assignment", "assignmentId assignedEmployee").sort({ returnedAt: -1 }).limit(500).lean(),
      EquipmentMaintenance.find().populate("equipment", "equipmentId equipmentName category").sort({ date: -1 }).limit(500).lean(),
      EquipmentRequest.find().populate("equipment", "equipmentId equipmentName category").populate("requestedBy", "name username email").populate("decidedBy", "name username").sort({ createdAt: -1 }).limit(500).lean(),
      ResearchEquipment.countDocuments(),
      ResearchEquipment.countDocuments({ availabilityStatus: "Available" }),
      ResearchEquipment.countDocuments({ availabilityStatus: "Assigned" }),
      ResearchEquipment.countDocuments({ availabilityStatus: "Under Maintenance" }),
      ResearchEquipment.countDocuments({ $or: [{ availabilityStatus: "Damaged" }, { condition: "Damaged" }] }),
      ResearchEquipment.aggregate([{ $group: { _id: null, total: { $sum: "$purchaseCost" } } }]),
      Department.find({ status: { $ne: "Inactive" } }).select("dep_name").sort({ dep_name: 1 }).lean(),
    ]);
    return res.json({
      success: true,
      stats: {
        totalEquipment,
        availableEquipment,
        assignedEquipment,
        underMaintenance,
        damagedEquipment,
        totalValue: valueResult[0]?.total || 0,
      },
      filters: { departments: departments.map(({ dep_name }) => dep_name).filter(Boolean) },
      data: { equipment, assignments, returns, maintenance, requests },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createResearchEquipment = async (req, res) => {
  try {
    const payload = sanitizeAsset(req.body);
    if (req.files?.image?.[0]) payload.equipmentImage = uploadedDocument(req.files.image[0]);
    if (req.files?.document?.[0]) payload.supportingDocument = uploadedDocument(req.files.document[0]);
    const equipment = await ResearchEquipment.create({ ...payload, availabilityStatus: payload.condition === "Damaged" ? "Damaged" : "Available", createdBy: req.user._id });
    return res.status(201).json({ success: true, message: "Research equipment registered.", data: equipment });
  } catch (error) {
    await cleanupRequestFiles(req, error);
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const updateResearchEquipment = async (req, res) => {
  try {
    const equipment = await ResearchEquipment.findById(req.params.id);
    if (!equipment) return res.status(404).json({ success: false, message: "Equipment record not found." });
    if (equipment.availabilityStatus === "Retired") {
      return res.status(409).json({ success: false, message: "Retired equipment records cannot be changed." });
    }
    const payload = sanitizeAsset(req.body);
    const previousImage = equipment.equipmentImage;
    const previousDocument = equipment.supportingDocument;
    Object.assign(equipment, payload);
    if (req.files?.image?.[0]) equipment.equipmentImage = uploadedDocument(req.files.image[0]);
    if (req.files?.document?.[0]) equipment.supportingDocument = uploadedDocument(req.files.document[0]);
    if (equipment.condition === "Damaged" && equipment.availabilityStatus === "Available") equipment.availabilityStatus = "Damaged";
    await equipment.save();
    const warnings = [];
    if (req.files?.image?.[0] && previousImage?.path) {
      try { await removeDocument(previousImage); } catch (error) { warnings.push(`Previous image could not be removed: ${error.message}`); }
    }
    if (req.files?.document?.[0] && previousDocument?.path) {
      try { await removeDocument(previousDocument); } catch (error) { warnings.push(`Previous document could not be removed: ${error.message}`); }
    }
    return res.json({ success: true, message: warnings.length ? `Equipment updated. ${warnings.join(" ")}` : "Equipment updated.", data: equipment });
  } catch (error) {
    await cleanupRequestFiles(req, error);
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const updateResearchEquipmentStatus = async (req, res) => {
  try {
    const status = String(req.body.availabilityStatus || "");
    if (!statuses.includes(status)) return res.status(400).json({ success: false, message: "Choose a valid equipment status." });
    const equipment = await ResearchEquipment.findById(req.params.id);
    if (!equipment) return res.status(404).json({ success: false, message: "Equipment record not found." });
    if (equipment.availabilityStatus === "Retired") return res.status(409).json({ success: false, message: "Equipment is already retired." });
    if (status === "Assigned" || status === "Under Maintenance") {
      return res.status(400).json({ success: false, message: "Use the assignment or maintenance action to change equipment to this status." });
    }
    if (equipment.availabilityStatus === "Assigned" && ["Available", "Damaged", "Lost", "Retired"].includes(status)) {
      return res.status(409).json({ success: false, message: "Record the equipment return before changing the status." });
    }
    if (status === "Available" && await EquipmentMaintenance.exists({ equipment: equipment._id, status: { $in: ["Open", "In Progress"] } })) {
      return res.status(409).json({ success: false, message: "Complete active maintenance before marking equipment available." });
    }
    equipment.availabilityStatus = status;
    if (status === "Damaged") equipment.condition = "Damaged";
    if (status === "Retired") {
      equipment.assignedDepartment = "";
      equipment.assignedEmployee = "";
    }
    await equipment.save();
    return res.json({ success: true, message: status === "Retired" ? "Equipment retired; its history has been preserved." : "Equipment status updated.", data: equipment });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const assignResearchEquipment = async (req, res) => {
  try {
    const result = await availableAsset(req.params.id);
    if (result.error) return res.status(result.status).json({ success: false, message: result.error });
    const assignment = await writeAssignment(result.asset, req.body, req.user._id);
    return res.status(201).json({ success: true, message: "Equipment assigned and handover recorded.", data: assignment });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const handoverApprovedEquipmentRequest = async (req, res) => {
  try {
    const request = await EquipmentRequest.findById(req.params.requestId).populate("requestedBy", "name username email");
    if (!request) return res.status(404).json({ success: false, message: "Equipment request not found." });
    if (request.status !== "Approved") return res.status(409).json({ success: false, message: "Approve the equipment request before handover." });
    if (!request.department) return res.status(400).json({ success: false, message: "The request must include a department before handover." });
    if (!request.equipment && !req.body.equipmentId) return res.status(400).json({ success: false, message: "Select an available equipment item for handover." });
    const equipmentId = req.body.equipmentId || request.equipment;
    if (request.equipment && String(request.equipment._id || request.equipment) !== String(equipmentId)) {
      return res.status(409).json({ success: false, message: "Handover must use the equipment specified in the request." });
    }
    const result = await availableAsset(equipmentId);
    if (result.error) return res.status(result.status).json({ success: false, message: result.error });
    if (request.requestedCategory && result.asset.category !== request.requestedCategory) {
      return res.status(409).json({ success: false, message: "Selected equipment does not match the approved request category." });
    }
    const assignedEmployee = request.requestedBy?.name || request.requestedBy?.username || request.requestedBy?.email || "Requester";
    const assignment = await writeAssignment(result.asset, {
      ...req.body,
      assignedEmployee: req.body.assignedEmployee || assignedEmployee,
      assignedDepartment: request.department,
      expectedReturnDate: req.body.expectedReturnDate || request.expectedReturnDate,
    }, req.user._id);
    request.equipment = result.asset._id;
    request.assignment = assignment._id;
    request.status = "Fulfilled";
    await request.save();
    return res.status(201).json({ success: true, message: "Approved request handed over and recorded.", data: assignment });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const returnResearchEquipment = async (req, res) => {
  try {
    const assignment = await EquipmentAssignment.findOne({ _id: req.params.assignmentId, status: "Active" });
    if (!assignment) return res.status(404).json({ success: false, message: "Active assignment not found." });
    const equipment = await ResearchEquipment.findById(assignment.equipment);
    if (!equipment) return res.status(404).json({ success: false, message: "Equipment record not found." });
    const condition = String(req.body.condition || "");
    if (!conditions.includes(condition) && condition !== "Lost") {
      return res.status(400).json({ success: false, message: "Choose the inspected return condition." });
    }
    const record = await EquipmentReturn.create({
      equipment: equipment._id,
      assignment: assignment._id,
      returnedAt: validateDate(req.body.returnedAt, "Return date") || new Date(),
      condition,
      inspectionNotes: String(req.body.inspectionNotes || "").trim(),
      receivedBy: req.user._id,
    });
    assignment.status = "Returned";
    assignment.returnedAt = record.returnedAt;
    await assignment.save();
    equipment.assignedDepartment = "";
    equipment.assignedEmployee = "";
    equipment.availabilityStatus = condition === "Lost" ? "Lost" : condition === "Damaged" ? "Damaged" : "Available";
    if (condition !== "Lost") equipment.condition = condition;
    await equipment.save();
    return res.status(201).json({ success: true, message: "Return inspection recorded.", data: record });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const createEquipmentMaintenance = async (req, res) => {
  try {
    const equipment = await ResearchEquipment.findById(req.params.id);
    if (!equipment) return res.status(404).json({ success: false, message: "Equipment record not found." });
    if (["Assigned", "Retired", "Lost"].includes(equipment.availabilityStatus)) {
      return res.status(409).json({ success: false, message: "Return assigned equipment before recording maintenance." });
    }
    const cost = Number(req.body.cost || 0);
    if (!Number.isFinite(cost) || cost < 0) return res.status(400).json({ success: false, message: "Maintenance cost must be a non-negative number." });
    const maintenance = await EquipmentMaintenance.create({
      equipment: equipment._id,
      serviceType: req.body.serviceType,
      date: validateDate(req.body.date, "Maintenance date") || new Date(),
      description: String(req.body.description || "").trim(),
      cost,
      performedBy: String(req.body.performedBy || "").trim(),
      notes: String(req.body.notes || "").trim(),
      recordedBy: req.user._id,
    });
    equipment.availabilityStatus = "Under Maintenance";
    await equipment.save();
    return res.status(201).json({ success: true, message: "Maintenance record added; equipment marked under maintenance.", data: maintenance });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const updateEquipmentMaintenance = async (req, res) => {
  try {
    const maintenance = await EquipmentMaintenance.findById(req.params.maintenanceId);
    if (!maintenance) return res.status(404).json({ success: false, message: "Maintenance record not found." });
    if (!["Open", "In Progress", "Completed"].includes(req.body.status)) {
      return res.status(400).json({ success: false, message: "Choose a valid maintenance status." });
    }
    maintenance.status = req.body.status;
    if (req.body.notes !== undefined) maintenance.notes = String(req.body.notes).trim();
    maintenance.completedAt = req.body.status === "Completed" ? new Date() : null;
    await maintenance.save();
    if (req.body.status === "Completed") {
      const equipment = await ResearchEquipment.findById(maintenance.equipment);
      const activeMaintenance = await EquipmentMaintenance.exists({
        _id: { $ne: maintenance._id },
        equipment: maintenance.equipment,
        status: { $in: ["Open", "In Progress"] },
      });
      if (equipment?.availabilityStatus === "Under Maintenance" && !activeMaintenance) {
        equipment.availabilityStatus = equipment.condition === "Damaged" ? "Damaged" : "Available";
        await equipment.save();
      }
    }
    return res.json({ success: true, message: "Maintenance status updated.", data: maintenance });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const retireResearchEquipment = async (req, res) => {
  try {
    const equipment = await ResearchEquipment.findById(req.params.id);
    if (!equipment) return res.status(404).json({ success: false, message: "Equipment record not found." });
    if (equipment.availabilityStatus === "Assigned") {
      return res.status(409).json({ success: false, message: "Return assigned equipment before retiring it." });
    }
    equipment.availabilityStatus = "Retired";
    await equipment.save();
    return res.json({ success: true, message: "Equipment retired; its history has been preserved.", data: equipment });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const listMyEquipmentRequests = async (req, res) => {
  try {
    const requests = await EquipmentRequest.find({ requestedBy: req.user._id })
      .populate("equipment", "equipmentId equipmentName category")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();
    return res.json({ success: true, data: requests });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const createEquipmentRequest = async (req, res) => {
  try {
    const department = String(req.body.department || "").trim();
    const purpose = String(req.body.purpose || "").trim();
    if (!department || !purpose) return res.status(400).json({ success: false, message: "Department and request purpose are required." });
    const equipmentId = req.body.equipment ? String(req.body.equipment) : "";
    const requestedCategory = String(req.body.requestedCategory || "").trim();
    if (!equipmentId && !requestedCategory) {
      return res.status(400).json({ success: false, message: "Select equipment or specify a requested category." });
    }
    let equipment = null;
    if (equipmentId) {
      const result = await availableAsset(equipmentId);
      if (result.error) return res.status(result.status).json({ success: false, message: result.error });
      equipment = result.asset;
      if (requestedCategory && requestedCategory !== equipment.category) {
        return res.status(400).json({ success: false, message: "The selected equipment does not match the requested category." });
      }
    }
    const request = await EquipmentRequest.create({
      equipment: equipment?._id || null,
      requestedCategory: requestedCategory || equipment?.category || "",
      requestedBy: req.user._id,
      department,
      purpose,
      expectedReturnDate: validateDate(req.body.expectedReturnDate, "Expected return date"),
    });
    return res.status(201).json({ success: true, message: "Equipment request submitted for approval.", data: request });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};

export const decideEquipmentRequest = async (req, res) => {
  try {
    if (!["Approved", "Rejected"].includes(req.body.status)) {
      return res.status(400).json({ success: false, message: "Choose Approved or Rejected." });
    }
    const request = await EquipmentRequest.findById(req.params.requestId);
    if (!request) return res.status(404).json({ success: false, message: "Equipment request not found." });
    if (request.status !== "Pending") return res.status(409).json({ success: false, message: "This request has already been processed." });
    if (req.body.status === "Approved" && request.equipment) {
      const result = await availableAsset(request.equipment);
      if (result.error) return res.status(result.status).json({ success: false, message: result.error });
    }
    request.status = req.body.status;
    request.decisionNotes = String(req.body.decisionNotes || "").trim();
    request.decidedBy = req.user._id;
    request.decidedAt = new Date();
    await request.save();
    return res.json({ success: true, message: `Equipment request ${req.body.status.toLowerCase()}.`, data: request });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message });
  }
};
