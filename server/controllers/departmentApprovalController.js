import Clearance from "../models/Clearance.js";
import User from "../models/User.js";
import { isNotificationEnabled, notificationEventForApproval } from "../utils/notificationPolicy.js";
import { notifyEmployeeOfClearanceDecision } from "../utils/employeeClearanceNotification.js";
import Notification from "../models/Notification.js";
import DepartmentApproval from "../models/DepartmentApproval.js";

const approvalKey = (department) => (department === "it" ? "ict" : department);
const validDepartments = new Set(["deptHead", "library", "finance", "property", "ict", "academic", "hr"]);

const employeePopulate = {
  path: "employeeId",
  select: "employeeId userId department",
  populate: [
    { path: "userId", select: "name" },
    { path: "department", select: "dep_name" },
  ],
};

export const getDepartmentApprovals = async (req, res) => {
  try {
    const key = approvalKey(req.params.dept);
    if (!validDepartments.has(key)) {
      return res.status(400).json({ success: false, error: "Invalid department." });
    }

    const status = req.query.status;
    const query = {
      [`approvals.${key}.status`]: status && status !== "All" ? status : { $exists: true },
      ...(key !== "deptHead" ? { "approvals.deptHead.status": "Approved" } : {}),
    };
    const approvals = await Clearance.find(query)
      .populate(employeePopulate)
      .populate({ path: "departmentId", select: "dep_name" })
      .sort({ createdAt: -1 });

    const formattedData = approvals.map((item) => ({
      _id: item._id,
      employeeId: item.employeeId?.employeeId || "N/A",
      employeeName: item.employeeId?.userId?.name || item.employeeId?.name || "N/A",
      department: item.departmentId?.dep_name || item.employeeId?.department?.dep_name || "N/A",
      requestDate: item.requestDate || item.createdAt,
      status: item.approvals?.[key]?.status || "Pending",
      comment: item.approvals?.[key]?.reason || "-",
    }));

    return res.status(200).json({ success: true, approvals: formattedData });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const updateDepartmentApproval = async (req, res) => {
  try {
    const key = approvalKey(req.params.dept);
    const { status, comment } = req.body;

    if (!validDepartments.has(key)) {
      return res.status(400).json({ success: false, error: "Invalid department." });
    }
    if (!["Pending", "Approved", "Rejected", "Completed"].includes(status)) {
      return res.status(400).json({ success: false, error: "Invalid approval status." });
    }

    const clearance = await Clearance.findById(req.params.id);
    if (!clearance) {
      return res.status(404).json({ success: false, error: "Clearance request not found." });
    }

    if (key !== "deptHead" && clearance.approvals?.deptHead?.status !== "Approved") {
      return res.status(409).json({
        success: false,
        error: "Department Head approval is required before this department can process the clearance.",
      });
    }

    clearance.approvals[key] = {
      ...(clearance.approvals?.[key]?.toObject?.() || clearance.approvals?.[key] || {}),
      status,
      approvedAt: new Date(),
      reason: comment || "",
    };

    if (status === "Rejected") {
      clearance.status = "Rejected";
      clearance.overallStatus = "Rejected";
    } else if (status === "Approved" && key === "deptHead") {
      clearance.status = "DEPARTMENT_HEAD_APPROVED";
      clearance.overallStatus = "In Progress";
    }

    await clearance.save();
    if (status !== "Pending") {
      await notifyEmployeeOfClearanceDecision({ clearance, department: key, status, reason: comment });
    }

    if (key === "deptHead" || status !== "Pending") {
      await DepartmentApproval.findOneAndUpdate(
        { clearanceId: clearance._id, departmentId: clearance.departmentId },
        {
          employeeId: clearance.employeeId,
          status: status === "Approved" ? "APPROVED" : status === "Rejected" ? "REJECTED" : "PENDING",
          approvedBy: status === "Pending" ? null : (req.user?._id || req.user?.id),
          approvedAt: status === "Pending" ? null : new Date(),
          remarks: comment || "",
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    const hrOfficers = await User.find({ role: { $in: ["hr_officer", "hr", "hrofficer"] } }).select("_id");
    if (hrOfficers.length && key !== "hr" && await isNotificationEnabled("hr", notificationEventForApproval(status))) {
      await Notification.insertMany(hrOfficers.map((user) => ({
        recipient: user._id,
        title: `${key === "deptHead" ? "Department Head" : key} verification ${status.toLowerCase()}`,
        message: `The ${key === "deptHead" ? "Department Head" : key} approval for clearance ${clearance._id} is now ${status.toLowerCase()}.`,
        relatedClearance: clearance._id,
        link: `/hr-dashboard/clearance-verification?request=${clearance._id}`,
      })));
    }
    return res.status(200).json({ success: true, clearance });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const getDepartmentApprovalById = async (req, res) => {
  try {
    const clearance = await Clearance.findById(req.params.id)
      .populate(employeePopulate)
      .populate("departmentId", "dep_name");

    if (!clearance) {
      return res.status(404).json({ success: false, error: "Clearance request not found." });
    }

    return res.status(200).json({ success: true, clearance });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};
