import Employee from "../models/Employee.js";
import ApprovalHistory from "../models/ApprovalHistory.js";
import Clearance from "../models/Clearance.js";
import DepartmentApproval from "../models/DepartmentApproval.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { isNotificationEnabled } from "../utils/notificationPolicy.js";
import { notifyEmployeeOfClearanceDecision } from "../utils/employeeClearanceNotification.js";
import { findDepartmentHead } from "../utils/departmentRouting.js";

const notifyHROfficers = async (title, message, event = "newClearanceRequest") => {
  if (!await isNotificationEnabled("hr", event)) return;
  const hrOfficers = await User.find({ role: { $in: ["hr_officer", "hr", "hrofficer"] } }).select("_id");
  if (hrOfficers.length) {
    await Notification.insertMany(hrOfficers.map((user) => ({ recipient: user._id, title, message })));
  }
};

export const createHRClearance = async (req, res) => {
  try {
    const { employeeId, clearanceType, hrRemarks, requestDate, effectiveSeparationDate, additionalNotes } = req.body;
    const hrClearanceReasons = {
      "Deceased Employee Clearance": "The employee has passed away.",
      "Employee Missing / Unreachable Clearance": "The employee is absent and cannot be contacted.",
      "Medical Incapacity Clearance": "The employee is medically unable to continue working.",
      "Mandatory Retirement Clearance": "The employee has reached the official retirement age.",
      "Contract Expiration Clearance": "The employee's employment contract has expired.",
      "Employment Termination Clearance": "The employee's employment has been terminated according to institutional rules.",
      "Disciplinary Dismissal Clearance": "The employee has been dismissed following a formal disciplinary decision.",
      "Long-Term Absence Clearance": "The employee has been absent from work for an extended period without authorization.",
      "Organizational Restructuring Clearance": "The employee's position has been eliminated due to organizational restructuring.",
      "End of Temporary Employment Clearance": "The employee's temporary employment period has ended.",
      "Compulsory Separation Clearance": "The employee must leave employment due to an applicable institutional or legal decision.",
      "Other Administrative Clearance": "The employee must leave employment for another officially approved administrative reason.",
    };

    if (!hrClearanceReasons[clearanceType]) {
      return res.status(400).json({ success: false, message: "Choose a valid HR-initiated clearance type." });
    }
    const clearanceReason = String(hrRemarks || "").trim();
    if (!clearanceReason) {
      return res.status(400).json({ success: false, message: "A clearance reason is required." });
    }
    if (!effectiveSeparationDate) {
      return res.status(400).json({ success: false, message: "The effective date is required." });
    }
    const authenticatedUserId = req.user?._id || req.user?.id;
    const employeeQuery = employeeId
      ? { _id: employeeId }
      : { userId: authenticatedUserId };

    const employee = await Employee.findOne(employeeQuery);
    if (!employee) {
      return res.status(404).json({ success: false, message: "Employee record not found." });
    }

    if (!employee.department) {
      return res.status(409).json({ success: false, message: "The employee is not assigned to a department." });
    }

    const departmentHeadId = await findDepartmentHead(employee.department);
    if (!departmentHeadId) {
      return res.status(409).json({ success: false, message: "No active Department Head is assigned to the employee's department." });
    }

    const clearance = await Clearance.create({
      employeeId: employee._id,
      departmentId: employee.department,
      departmentHeadId,
      reason: clearanceReason,
      requestSource: "hr",
      clearanceType: clearanceType || "Employee Clearance",
      requestDate: requestDate || undefined,
      effectiveSeparationDate: effectiveSeparationDate || null,
      additionalInfo: String(additionalNotes || "").trim(),
      status: "PENDING_DEPARTMENT_HEAD",
      overallStatus: "Pending Dept Head Approval",
      approvals: {
        deptHead: { status: "Pending", approvedAt: null, reason: "" },
        library: { status: "Pending", approvedAt: null, reason: "" },
        finance: { status: "Pending", approvedAt: null, reason: "" },
        property: { status: "Pending", approvedAt: null, reason: "" },
        ict: { status: "Pending", approvedAt: null, reason: "" },
        sport: { status: "Pending", approvedAt: null, reason: "" },
        academic: { status: "Pending", approvedAt: null, reason: "", isRequired: true },
        hr: { status: "Pending", approvedAt: null, reason: "" },
      },
      supportingDocument: req.file ? {
        path: `/uploads/${req.file.filename}`,
        originalName: req.file.originalname,
        mimeType: req.file.mimetype,
      } : undefined,
    });
    await DepartmentApproval.findOneAndUpdate(
      { clearanceId: clearance._id, departmentId: employee.department },
      {
        employeeId: employee._id,
        status: "PENDING",
        remarks: "Waiting for Department Head approval.",
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    await notifyHROfficers(
      "New HR clearance request",
      `A new ${clearanceType || "employee"} clearance request was created and routed to the Department Head.`
    );

    return res.status(201).json({
      success: true,
      message: "HR clearance submitted successfully.",
      data: clearance,
    });
  } catch (error) {
    console.error("Create HR clearance error:", error);
    return res.status(400).json({ success: false, message: "Failed to create HR clearance.", error: error.message });
  }
};

// Get HR Dashboard Overview / Summary Stats
export const getHRDashboardStats = async (req, res) => {
  try {
    const totalEmployees = await Employee.countDocuments();
    const forwardedQuery = { "approvals.deptHead.status": "Approved" };
    const totalRequests = await Clearance.countDocuments(forwardedQuery);
    const pendingRequests = await Clearance.countDocuments({ ...forwardedQuery, "approvals.hr.status": "Pending" });
    const approvedRequests = await Clearance.countDocuments({ ...forwardedQuery, "approvals.hr.status": "Approved" });
    const rejectedRequests = await Clearance.countDocuments({ ...forwardedQuery, "approvals.hr.status": "Rejected" });
    const completedRequests = await Clearance.countDocuments({ overallStatus: "Completed" });

    const recentRequests = await Clearance.find(forwardedQuery)
      .populate({
        path: "employeeId",
        populate: [
          { path: "userId", select: "name email" },
          { path: "department", select: "dep_name" },
        ],
      })
      .populate("departmentId", "dep_name")
      .sort({ requestDate: -1 })
      .limit(5);

    return res.status(200).json({
      success: true,
      stats: {
        totalEmployees,
        totalRequests,
        pendingRequests,
        approvedRequests,
        rejectedRequests,
        completedRequests,
      },
      recentRequests: recentRequests.map((request) => ({
        ...request.toObject(),
        employeeName: request.employeeId?.userId?.name || "N/A",
        employeeCode: request.employeeId?.employeeId || "N/A",
        department: request.departmentId?.dep_name || "N/A",
        status: request.approvals?.hr?.status || "Pending",
      })),
    });
  } catch (error) {
    console.error("Error getting HR dashboard stats:", error);
    return res.status(500).json({ success: false, error: "Server error fetching HR dashboard stats" });
  }
};

// Get All HR Clearance Requests with Optional Filtering
export const getAllHRClearances = async (req, res) => {
  try {
    const { status, source } = req.query;
    const requestSourceFilter = source === "all"
      ? {}
      : source === "hr"
        ? {
        $or: [
          { requestSource: "hr" },
          {
            requestSource: { $exists: false },
            clearanceType: {
              $in: ["Exit / Separation", "Resignation", "Retirement", "Transfer", "End of Contract"],
            },
          },
        ],
      }
        : { "approvals.deptHead.status": "Approved" };
    const filters = [requestSourceFilter];

    if (status === "Completed") {
      filters.push({
        $or: [
          { overallStatus: "Completed" },
          { "approvals.hr.status": "Completed" },
        ],
      });
    } else if (status === "Returned" || status === "Rejected") {
      filters.push({ "approvals.hr.status": { $in: ["Returned", "Rejected"] } });
    } else if (status && status !== "All") {
      filters.push({ "approvals.hr.status": status });
    }

    const query = filters.length === 1 ? filters[0] : { $and: filters };
    const clearances = await Clearance.find(query)
      .populate({
        path: "employeeId",
        populate: { path: "userId", select: "name email" },
      })
      .populate("departmentId", "dep_name")
      .sort({ requestDate: -1 });

    return res.status(200).json({
      success: true,
      clearances: clearances.map((request) => ({
        ...request.toObject(),
        ...(source === "hr" ? { requestSource: "hr" } : {}),
        employeeName: request.employeeId?.userId?.name || "N/A",
        employeeCode: request.employeeId?.employeeId || "N/A",
        department: request.departmentId?.dep_name || "N/A",
        status: request.overallStatus === "Completed"
          ? "Completed"
          : request.approvals?.hr?.status || "Pending",
      })),
    });
  } catch (error) {
    console.error("Error fetching HR clearances:", error);
    return res.status(500).json({ success: false, error: "Server error fetching HR clearances" });
  }
};

// Process Clearance Decision (Approve or Reject)
export const processHRDecision = async (req, res) => {
  try {
    const { clearanceId, decision, comments } = req.body;

    if (!clearanceId || !decision) {
      return res.status(400).json({ success: false, error: "Clearance ID and Decision are required." });
    }

    const clearance = await Clearance.findById(clearanceId).populate("employeeId");
    if (!clearance) {
      return res.status(404).json({ success: false, error: "HR Clearance request not found." });
    }

    if (clearance.approvals?.deptHead?.status !== "Approved") {
      return res.status(409).json({ success: false, error: "Department Head approval is required before HR can process this request." });
    }

    const newStatus = decision === "Approve" || decision === "Approved" ? "Approved" : "Rejected";

    if (newStatus === "Approved") {
      const requiredApprovals = ["deptHead", "ict", "finance", "library", "property", "sport", "academic"];

      const incompleteApproval = requiredApprovals.find(
        (department) => !["Approved", "Cleared"].includes(clearance.approvals?.[department]?.status)
      );
      if (incompleteApproval) {
        return res.status(400).json({
          success: false,
          error: `Cannot approve clearance until ${incompleteApproval} approval is completed.`,
        });
      }
    }

    clearance.approvals.hr.status = newStatus;
    clearance.approvals.hr.reason = comments || "";
    clearance.approvals.hr.approvedAt = new Date();
    if (newStatus === "Approved") {
      clearance.overallStatus = "Completed";
      clearance.status = "COMPLETED";
    } else {
      clearance.overallStatus = "Rejected";
      clearance.status = "Rejected";
    }

    await clearance.save();

    // Log decision in Approval History
    await ApprovalHistory.create({
      clearanceId: clearance._id,
      employeeName: clearance.employeeId?.employeeId || "N/A",
      department: "HR Department",
      approvedBy: req.user?.name || "HR Officer",
      action: newStatus,
      status: newStatus,
      remarks: comments || (decision === "Approve" ? "All HR requirements fulfilled." : "Pending requirements."),
    });

    await notifyEmployeeOfClearanceDecision({ clearance, department: 'hr', status: clearance.overallStatus === 'Completed' ? 'Completed' : newStatus, reason: comments });

    await notifyHROfficers(
      `HR clearance ${newStatus.toLowerCase()}`,
      `The HR clearance for ${clearance.employeeId?.employeeId || "an employee"} was ${newStatus.toLowerCase()}.`,
      newStatus === "Rejected" ? "clearanceRejected" : "clearanceApproved"
    );

    return res.status(200).json({
      success: true,
      message: `HR Clearance has been ${newStatus.toLowerCase()} successfully.`,
      clearance,
    });
  } catch (error) {
    console.error("Error processing HR decision:", error);
    return res.status(500).json({ success: false, error: "Server error processing clearance decision" });
  }
};

// Get HR Clearance Approval History Logs
export const getHRApprovalHistory = async (req, res) => {
  try {
    const history = await ApprovalHistory.find()
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, history });
  } catch (error) {
    console.error("Error fetching approval history:", error);
    return res.status(500).json({ success: false, error: "Server error fetching history" });
  }
};