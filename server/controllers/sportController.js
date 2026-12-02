import ApprovalHistory from "../models/ApprovalHistory.js";
import Clearance from "../models/Clearance.js";
import { notifyEmployeeOfClearanceDecision } from "../utils/employeeClearanceNotification.js";
import SportEquipment from "../models/SportEquipment.js";
import SportEquipmentAssignment from "../models/SportEquipmentAssignment.js";
import MaterialRequest from "../models/MaterialRequest.js";
import MaterialReturnRequest from "../models/MaterialReturnRequest.js";

const readyQuery = { "approvals.deptHead.status": "Approved" };

const formatRequest = (request) => {
  const item = request.toObject ? request.toObject() : request;
  const employee = item.employeeId;
  const employeeUser = employee?.userId;
  return {
    ...item,
    id: item._id,
    employee: {
      name: employeeUser?.name || employee?.name || "Unknown employee",
      employeeId: employee?.employeeId || "N/A",
      designation: employee?.designation || employee?.position || "Employee",
      campus: employee?.campus || "",
    },
    department: item.departmentId?.dep_name || item.department || "N/A",
    campus: employee?.campus || "",
    status: item.approvals?.sport?.status || "Pending",
    requestedDate: item.requestDate || item.createdAt,
  };
};

const requestPopulate = (query) => query
  .populate({ path: "employeeId", populate: { path: "userId", select: "name email" } })
  .populate("departmentId", "dep_name dep_code")
  .sort({ createdAt: -1 });

const ensureRequest = async (id) => {
  const request = await requestPopulate(Clearance.findOne({ _id: id, ...readyQuery }));
  if (!request) {
    const error = new Error("Sport clearance request not found or is not ready for review.");
    error.statusCode = 404;
    throw error;
  }
  return request;
};

export const getDashboard = async (req, res) => {
  try {
    const [total, pending, approved, rejected, equipment, recentRequests] = await Promise.all([
      Clearance.countDocuments(readyQuery),
      Clearance.countDocuments({ ...readyQuery, $or: [{ "approvals.sport.status": "Pending" }, { "approvals.sport.status": { $exists: false } }] }),
      Clearance.countDocuments({ ...readyQuery, "approvals.sport.status": "Approved" }),
      Clearance.countDocuments({ ...readyQuery, "approvals.sport.status": { $in: ["Rejected", "Returned"] } }),
      SportEquipment.countDocuments(),
      requestPopulate(Clearance.find(readyQuery).limit(5)),
    ]);

    return res.json({
      success: true,
      stats: { totalRequests: total, pending, approved, rejected, equipment },
      recentRequests: recentRequests.map(formatRequest),
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const getRequests = async (req, res) => {
  try {
    const { status = "All", search = "" } = req.query;
    const query = { ...readyQuery };
    if (status === "Pending") {
      query.$or = [{ "approvals.sport.status": "Pending" }, { "approvals.sport.status": { $exists: false } }];
    } else if (status !== "All") {
      query["approvals.sport.status"] = status;
    }

    let requests = await requestPopulate(Clearance.find(query));
    const term = String(search).trim().toLowerCase();
    if (term) {
      requests = requests.filter((request) => {
        const formatted = formatRequest(request);
        return `${formatted.employee.name} ${formatted.employee.employeeId} ${formatted.reason} ${formatted.clearanceType}`.toLowerCase().includes(term);
      });
    }

    return res.json({ success: true, count: requests.length, data: requests.map(formatRequest) });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const getRequest = async (req, res) => {
  try {
    const request = await ensureRequest(req.params.id);
    return res.json({ success: true, data: formatRequest(request) });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, error: error.message });
  }
};

export const decideRequest = async (req, res) => {
  try {
    const { decision, comments = "" } = req.body;
    if (!["Approved", "Rejected", "Returned"].includes(decision)) {
      return res.status(400).json({ success: false, error: "Decision must be Approved, Rejected, or Returned." });
    }

    const request = await ensureRequest(req.params.id);
    request.approvals.sport.status = decision;
    request.approvals.sport.reason = String(comments).trim();
    request.approvals.sport.approvedAt = new Date();
    await request.save();

    const formatted = formatRequest(request);
    await ApprovalHistory.create({
      clearanceId: request._id,
      employeeName: formatted.employee.name,
      department: "Sport",
      approvedBy: req.user.name || req.user.username || "Sport Officer",
      action: decision === "Returned" ? "Returned" : decision,
      status: decision === "Returned" ? "Returned" : decision,
      remarks: String(comments).trim() || `Sport clearance ${decision.toLowerCase()}.`,
      clearanceType: "Sport",
    });

    await notifyEmployeeOfClearanceDecision({ clearance: request, department: 'sport', status: decision, reason: comments });

    return res.json({ success: true, message: `Sport clearance ${decision.toLowerCase()} successfully.`, data: formatted });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, error: error.message });
  }
};

export const getHistory = async (req, res) => {
  try {
    const history = await ApprovalHistory.find({ department: "Sport" }).sort({ createdAt: -1 }).limit(200).lean();
    return res.json({ success: true, count: history.length, data: history });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const getReport = async (req, res) => {
  try {
    const [total, pending, approved, rejected, returned, byType] = await Promise.all([
      Clearance.countDocuments(readyQuery),
      Clearance.countDocuments({ ...readyQuery, $or: [{ "approvals.sport.status": "Pending" }, { "approvals.sport.status": { $exists: false } }] }),
      Clearance.countDocuments({ ...readyQuery, "approvals.sport.status": "Approved" }),
      Clearance.countDocuments({ ...readyQuery, "approvals.sport.status": "Rejected" }),
      Clearance.countDocuments({ ...readyQuery, "approvals.sport.status": "Returned" }),
      Clearance.aggregate([
        { $match: readyQuery },
        { $group: { _id: "$clearanceType", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
    ]);
    return res.json({ success: true, report: { total, pending, approved, rejected, returned, byType } });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const listEquipment = async (req, res) => {
  try {
    const { search = "", category = "All Categories", status = "All Status" } = req.query;
    const query = {};
    if (category !== "All Categories") query.category = category;
    if (status !== "All Status") query.status = status;
    if (String(search).trim()) {
      const pattern = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      query.$or = [{ name: pattern }, { category: pattern }, { notes: pattern }];
    }
    const data = await SportEquipment.find(query).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, count: data.length, data });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const createEquipment = async (req, res) => {
  try {
    const { name, category, quantity, available, status = "Available", condition = "Good", notes = "" } = req.body;
    const total = Number(quantity);
    const availableCount = available === undefined ? total : Number(available);
    if (!String(name || "").trim() || !String(category || "").trim() || !Number.isFinite(total) || total < 0 || !Number.isFinite(availableCount) || availableCount < 0 || availableCount > total) {
      return res.status(400).json({ success: false, error: "Name, category, and a valid quantity are required." });
    }
    const equipment = await SportEquipment.create({ name, category, quantity: total, available: availableCount, status, condition, notes, createdBy: req.user._id, updatedBy: req.user._id });
    return res.status(201).json({ success: true, data: equipment });
  } catch (error) {
    return res.status(400).json({ success: false, error: error.message });
  }
};

export const updateEquipment = async (req, res) => {
  try {
    const allowed = ["name", "category", "quantity", "available", "status", "condition", "notes"];
    const update = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
    if (update.quantity !== undefined) update.quantity = Number(update.quantity);
    if (update.available !== undefined) update.available = Number(update.available);
    if (update.quantity !== undefined && (!Number.isFinite(update.quantity) || update.quantity < 0)) return res.status(400).json({ success: false, error: "Quantity must be a non-negative number." });
    if (update.available !== undefined && (!Number.isFinite(update.available) || update.available < 0)) return res.status(400).json({ success: false, error: "Available quantity must be a non-negative number." });
    if (update.quantity !== undefined && update.available !== undefined && update.available > update.quantity) return res.status(400).json({ success: false, error: "Available quantity cannot exceed total quantity." });
    update.updatedBy = req.user._id;
    const equipment = await SportEquipment.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });
    if (!equipment) return res.status(404).json({ success: false, error: "Material not found." });
    return res.json({ success: true, data: equipment });
  } catch (error) {
    return res.status(400).json({ success: false, error: error.message });
  }
};

export const deleteEquipment = async (req, res) => {
  try {
    const equipment = await SportEquipment.findByIdAndDelete(req.params.id);
    if (!equipment) return res.status(404).json({ success: false, error: "Material not found." });
    return res.json({ success: true, message: "Material deleted successfully." });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

const assignmentPopulate = (query) => query
  .populate("equipment", "name category quantity available status condition")
  .populate({ path: "employee", populate: { path: "userId", select: "name employeeId" } })
  .sort({ createdAt: -1 });

export const listEquipmentAssignments = async (req, res) => {
  try {
    const query = req.query.status && req.query.status !== "All Status"
      ? { status: req.query.status }
      : {};
    const assignments = await assignmentPopulate(SportEquipmentAssignment.find(query));
    return res.json({ success: true, count: assignments.length, data: assignments });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const getSportMaterialRequests = async (req, res) => {
  try {
    const requests = await MaterialRequest.find({ materialDepartment: "Sport" })
      .populate({ path: "employeeId", select: "employeeId userId department", populate: [{ path: "userId", select: "name" }, { path: "department", select: "dep_name" }] })
      .sort({ createdAt: -1 })
      .lean();
    return res.json({
      success: true,
      count: requests.length,
      data: requests.map((request) => ({
        ...request,
        employee: {
          _id: request.employeeId?._id,
          employeeId: request.employeeId?.employeeId || "N/A",
          name: request.employeeId?.userId?.name || "Unknown employee",
          department: request.employeeId?.department?.dep_name || request.department || "N/A",
        },
      })),
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const decideSportMaterialRequest = async (req, res) => {
  try {
    const decision = String(req.body?.decision || "").trim();
    if (!["Approved", "Returned"].includes(decision)) {
      return res.status(400).json({ success: false, error: "Decision must be Approved or Returned." });
    }

    const request = await MaterialRequest.findOne({ _id: req.params.id, materialDepartment: "Sport" });
    if (!request) return res.status(404).json({ success: false, error: "Sport material request not found." });
    if (request.status !== "Pending") return res.status(409).json({ success: false, error: "This material request has already been reviewed." });

    request.status = decision;
    if (decision === "Returned") request.remarks = req.body?.comments || "Returned by Sport Directorate for correction.";
    await request.save();
    return res.json({ success: true, message: `Sport material request ${decision.toLowerCase()}.`, data: request });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const assignEquipment = async (req, res) => {
  try {
    const { equipmentId, employeeId, quantity = 1, condition = "Good", assignedDate, remarks = "", requestId } = req.body;
    const amount = Number(quantity);
    if (!equipmentId || !employeeId || !Number.isInteger(amount) || amount < 1) {
      return res.status(400).json({ success: false, error: "Equipment, employee, and a valid quantity are required." });
    }

    const equipment = await SportEquipment.findById(equipmentId);
    if (!equipment) return res.status(404).json({ success: false, error: "Equipment not found." });
    if (amount > equipment.available) return res.status(409).json({ success: false, error: `Only ${equipment.available} item(s) are available.` });

    const materialRequest = requestId ? await MaterialRequest.findOne({ _id: requestId, materialDepartment: "Sport" }) : null;
    if (requestId && !materialRequest) return res.status(404).json({ success: false, error: "Sport material request not found." });
    if (materialRequest && materialRequest.status !== "Approved") return res.status(409).json({ success: false, error: "Only approved Sport material requests can be assigned." });
    if (materialRequest && String(materialRequest.employeeId) !== String(employeeId)) return res.status(403).json({ success: false, error: "This request belongs to another employee." });
    if (materialRequest && (String(materialRequest.materialName).trim().toLowerCase() !== String(equipment.name).trim().toLowerCase() || Number(materialRequest.quantity) !== amount)) {
      return res.status(400).json({ success: false, error: "Equipment and quantity must match the approved request." });
    }

    const assignment = await SportEquipmentAssignment.create({
      equipment: equipmentId,
      employee: employeeId,
      quantity: amount,
      condition,
      assignedDate: assignedDate || new Date(),
      remarks: String(remarks).trim(),
      recordedBy: req.user._id,
    });

    equipment.available -= amount;
    equipment.status = equipment.available === 0 ? "In Use" : "Available";
    await equipment.save();

    if (materialRequest) {
      materialRequest.status = "Assigned";
      await materialRequest.save();
    }

    const populated = await assignmentPopulate(SportEquipmentAssignment.findById(assignment._id));
    return res.status(201).json({ success: true, data: populated });
  } catch (error) {
    return res.status(400).json({ success: false, error: error.message });
  }
};

export const returnEquipment = async (req, res) => {
  try {
    const { status = "Returned", condition, repairReplacementCost = 0, remarks = "", issueDescription = "" } = req.body;
    if (!["Returned", "Lost", "Damaged"].includes(status)) {
      return res.status(400).json({ success: false, error: "Return status must be Returned, Lost, or Damaged." });
    }
    const inspectionCondition = condition || (status === "Damaged" ? "Damaged" : "Good");
    if (!["New", "Good", "Fair", "Damaged"].includes(inspectionCondition)) {
      return res.status(400).json({ success: false, error: "Select a valid Sport equipment condition." });
    }
    const cost = Number(repairReplacementCost);
    if (!Number.isFinite(cost) || cost < 0 || (["Damaged", "Lost"].includes(status) && cost <= 0)) {
      return res.status(400).json({ success: false, error: "A positive repair or replacement cost is required for damaged or lost equipment." });
    }

    const assignment = await SportEquipmentAssignment.findById(req.params.id);
    if (!assignment) return res.status(404).json({ success: false, error: "Assignment not found." });
    if (assignment.status !== "Assigned") return res.status(409).json({ success: false, error: "This assignment has already been closed." });

    assignment.status = status;
    assignment.returnedDate = new Date();
    assignment.condition = inspectionCondition;
    assignment.repairReplacementCost = cost;
    assignment.remarks = String(remarks).trim();
    assignment.issueDescription = String(issueDescription).trim();
    await assignment.save();

    const equipment = await SportEquipment.findById(assignment.equipment);
    if (equipment) {
      if (status === "Returned" && inspectionCondition !== "Damaged") {
        equipment.available = Math.min(equipment.quantity, equipment.available + assignment.quantity);
      }
      if (status === "Damaged" || inspectionCondition === "Damaged") {
        equipment.status = "Damaged";
        equipment.condition = "Damaged";
      } else if (status === "Lost") {
        equipment.status = equipment.available > 0 ? "Available" : "Lost";
      } else {
        equipment.status = equipment.available > 0 ? "Available" : "In Use";
        equipment.condition = inspectionCondition;
      }
      await equipment.save();
    }

    const returnRequest = await MaterialReturnRequest.findOne({
      department: "Sport",
      assignedMaterialId: assignment._id,
      resolved: false,
    });
    if (returnRequest) {
      returnRequest.returnStatus = status;
      returnRequest.status = status === "Returned" ? "Returned" : "Approved";
      returnRequest.inspectionCondition = inspectionCondition;
      returnRequest.repairReplacementCost = cost;
      returnRequest.officerRemarks = String(remarks).trim();
      returnRequest.paymentStatus = status === "Returned" ? "Paid" : "Pending";
      returnRequest.resolved = status === "Returned";
      await returnRequest.save();
    }

    const populated = await assignmentPopulate(SportEquipmentAssignment.findById(assignment._id));
    return res.json({ success: true, data: populated });
  } catch (error) {
    return res.status(400).json({ success: false, error: error.message });
  }
};
