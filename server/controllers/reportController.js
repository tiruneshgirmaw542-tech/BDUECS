import Report from "../models/Report.js";
import Employee from "../models/Employee.js";
import Clearance from "../models/Clearance.js";
import Department from "../models/Department.js";
import Asset from "../models/Asset.js";
import AuditLog from "../models/AuditLog.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";

const defaultCampuses = [
  "Main Campus (Peda)",
  "Polytechnic Campus (BiT)",
  "Business and Economics Campus",
  "Agriculture and Environmental Sciences Campus",
  "Medicine and Health Sciences Campus",
  "Zenzelma Campus",
  "Textile Campus (EiTEX)",
  "Maritime Academy Campus",
  "Wisdom Tower Campus",
];

export const getSystemActivityReport = async (req, res) => {
  try {
    const [auditLogs, clearances, assets] = await Promise.all([
      AuditLog.find().sort({ createdAt: -1 }).limit(500).lean(),
      Clearance.find()
        .populate({ path: "employeeId", populate: { path: "userId", select: "name" } })
        .populate("departmentId", "dep_name")
        .sort({ updatedAt: -1 })
        .limit(500)
        .lean(),
      Asset.find().populate("department", "dep_name").sort({ updatedAt: -1 }).limit(500).lean(),
    ]);

    const activities = [
      ...auditLogs.map((log) => ({
        _id: `audit-${log._id}`,
        type: "Audit Activity",
        module: log.targetModule || "System",
        actor: log.userName || "System",
        status: log.action || "Activity",
        details: log.details || "",
        date: log.createdAt,
      })),
      ...clearances.map((clearance) => ({
        _id: `clearance-${clearance._id}`,
        type: "Clearance Request",
        module: "Clearance",
        actor: clearance.employeeId?.userId?.name || clearance.employeeId?.employeeId || "Unknown employee",
        status: clearance.approvals?.property?.status || clearance.status || clearance.overallStatus || "Pending",
        details: `${clearance.employeeId?.employeeId || ""} - ${clearance.departmentId?.dep_name || ""}`.trim(),
        date: clearance.updatedAt || clearance.createdAt,
      })),
      ...assets.map((asset) => ({
        _id: `asset-${asset._id}`,
        type: "Asset Activity",
        module: "Asset",
        actor: asset.assignedTo?.employeeId || "Property Officer",
        status: asset.status || "Available",
        details: `${asset.assetName || "Asset"} (${asset.serialNumber || "No serial"})`,
        date: asset.updatedAt || asset.createdAt,
      })),
    ].sort((left, right) => new Date(right.date || 0) - new Date(left.date || 0));

    return res.status(200).json({ success: true, count: activities.length, activities });
  } catch (error) {
    console.error("System activity report error:", error);
    return res.status(500).json({ success: false, message: "Unable to load system activity report." });
  }
};
const clearanceDepartments = [
  ["HR", "hr"],
  ["ICT", "ict"],
  ["Finance", "finance"],
  ["Library", "library"],
  ["Property", "property"],
  ["Academic Affairs", "academic"],
  ["Department Head", "deptHead"],
];

// 1. ሁሉንም Reports ማውጣት
export const getReports = async (req, res) => {
  try {
    const reports = await Report.find()
      .populate("generatedBy", "name email")
      .sort({ createdAt: -1 });

    const formattedReports = reports.map((report) => ({
      _id: report._id,
      reportName: report.reportName,
      reportType: report.reportType,
      generatedDate: report.generatedDate,
      generatedBy: report.generatedBy?.name || "System Admin",
      details: report.details,
      details: report.details,
    }));

    return res.status(200).json({ success: true, reports: formattedReports });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// 2. አዲስ Report ማመንጨት (Generate)
export const generateReport = async (req, res) => {
  try {
    const { reportType } = req.body;
    let detailsData = [];
    let namePrefix = reportType;

    if (reportType === "Employee Report") {
      detailsData = await Employee.find().populate("department", "dep_name").populate("userId", "name email");
    } else if (reportType === "Clearance Report") {
      detailsData = Array.isArray(req.body.reportData?.records)
        ? req.body.reportData.records
        : await Clearance.find().populate({ path: "employeeId", populate: { path: "userId", select: "name" } });
    } else if (reportType === "Department Report") {
      detailsData = await Department.find();
    } else if (reportType === "Asset Report") {
      detailsData = Array.isArray(req.body.reportData?.assets) ? req.body.reportData.assets : await Asset.find();
    } else if (reportType === "System Activity Report") {
      detailsData = Array.isArray(req.body.reportData?.records) ? req.body.reportData.records : [];
    } else {
      detailsData = { message: "Monthly summary report generated successfully." };
    }

    const newReport = new Report({
      reportName: `${namePrefix} - ${new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`,
      reportType,
      generatedBy: req.user._id,
      details: detailsData,
    });

    await newReport.save();

    return res.status(201).json({
      success: true,
      message: "Report generated successfully",
      report: newReport,
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// 3. አንድ Report በ ID ማውጣት (ለ View/Download)
export const getReportById = async (req, res) => {
  try {
    const { id } = req.params;
    if (String(req.user.role).toLowerCase() === "employee" && !await Notification.exists({ recipient: req.user._id, relatedReport: id })) {
      return res.status(403).json({ success: false, message: "You do not have access to this report." });
    }
    const report = await Report.findById(id).populate("generatedBy", "name email");

    if (!report) {
      return res.status(404).json({ success: false, message: "Report not found" });
    }

    return res.status(200).json({ success: true, report });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const sendReportToEmployee = async (req, res) => {
  try {
    const { employeeId, reportType, fromDate, toDate, message, reportData } = req.body;
    if (!employeeId) return res.status(400).json({ success: false, message: "An employee is required." });

    const employee = await Employee.findById(employeeId).populate("userId", "name");
    if (!employee?.userId?._id) return res.status(404).json({ success: false, message: "Employee not found." });

    const report = await Report.create({
      reportName: `${reportType || "HR"} report for ${employee.userId.name || "employee"}`,
      reportType: ["Employee Report", "Clearance Report", "Department Report", "Asset Report", "System Activity Report", "Monthly Report"].includes(reportType) ? reportType : "Monthly Report",
      generatedBy: req.user._id,
      details: { fromDate, toDate, reportType: reportType || "All Reports", ...reportData },
    });

    const notification = await Notification.create({
      recipient: employee.userId._id,
      title: `${reportType || "HR"} report available`,
      message: message || `Your ${reportType || "HR"} report for ${fromDate} to ${toDate} is ready to review.`,
      kind: "info",
      relatedReport: report._id,
      link: `/reports?reportId=${report._id}`,
    });

    return res.status(201).json({ success: true, message: `Report sent to ${employee.userId.name || "employee"}.`, notification });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const getDepartmentOverview = async (req, res) => {
  try {
    const { from, to } = req.query;
    const clearanceQuery = {};
    if (from || to) {
      clearanceQuery.createdAt = {};
      if (from) clearanceQuery.createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
      if (to) clearanceQuery.createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
    }
    const [departments, employees, clearances, activities] = await Promise.all([
      Department.find().populate({ path: 'dep_head', select: 'name email' }).sort({ dep_name: 1 }).lean(),
      Employee.find().select('department status campus employmentType').lean(),
      Clearance.find(clearanceQuery).select('departmentId employeeId status overallStatus').lean(),
      AuditLog.find().sort({ createdAt: -1 }).limit(8).select('action details userName role createdAt').lean(),
    ]);
    const rows = departments.map((department) => {
      const departmentEmployees = employees.filter((employee) => String(employee.department) === String(department._id));
      const departmentClearances = clearances.filter((clearance) => {
        if (clearance.departmentId) return String(clearance.departmentId) === String(department._id);
        const employee = employees.find((item) => String(item._id) === String(clearance.employeeId));
        return employee && String(employee.department) === String(department._id);
      });
      const completed = departmentClearances.filter((clearance) => (clearance.status || clearance.overallStatus) === 'Completed').length;
      const statusFor = (clearance) => clearance.status || clearance.overallStatus;
      return {
        _id: department._id,
        name: department.dep_name,
        code: department.dep_code,
        head: department.dep_head?.name || 'Not assigned',
        headEmail: department.dep_head?.email || '',
        status: department.status,
        employees: departmentEmployees.length,
        activeEmployees: departmentEmployees.filter((employee) => employee.status === 'Active').length,
        totalRequests: departmentClearances.length,
        pending: departmentClearances.filter((clearance) => ['Pending', 'Pending Dept Head Approval', 'In Progress'].includes(clearance.status || clearance.overallStatus)).length,
        rejected: departmentClearances.filter((clearance) => (clearance.status || clearance.overallStatus) === 'Rejected').length,
        approved: departmentClearances.filter((clearance) => statusFor(clearance) === 'Approved').length,
        returned: departmentClearances.filter((clearance) => statusFor(clearance) === 'Rejected').length,
        completed: departmentClearances.filter((clearance) => statusFor(clearance) === 'Completed').length,
        completionRate: departmentClearances.length ? Math.round((completed / departmentClearances.length) * 100) : 0,
      };
    });
    const campusNames = [...new Set([...defaultCampuses, ...employees.map((employee) => employee.campus).filter(Boolean)])];
    const campuses = campusNames.map((name) => {
      const campusEmployees = employees.filter((employee) => employee.campus === name);
      const campusClearances = clearances.filter((clearance) => {
        const employee = employees.find((item) => String(item._id) === String(clearance.employeeId));
        return employee?.campus === name;
      });
      const statusFor = (clearance) => clearance.status || clearance.overallStatus;
      return {
        name,
        employees: campusEmployees.length,
        totalRequests: campusClearances.length,
        completed: campusClearances.filter((clearance) => statusFor(clearance) === 'Completed').length,
        pending: campusClearances.filter((clearance) => ['Pending', 'Pending Dept Head Approval', 'In Progress'].includes(statusFor(clearance))).length,
        rejected: campusClearances.filter((clearance) => statusFor(clearance) === 'Rejected').length,
      };
    });
    const overallStatus = (clearance) => clearance.status || clearance.overallStatus;
    const summary = {
      totalEmployees: employees.length,
      totalRequests: clearances.length,
      completed: clearances.filter((clearance) => ["Completed", "Approved"].includes(overallStatus(clearance))).length,
      pending: clearances.filter((clearance) => ["Pending", "Pending Dept Head Approval", "In Progress"].includes(overallStatus(clearance))).length,
      rejected: clearances.filter((clearance) => overallStatus(clearance) === "Rejected").length,
    };
    const departmentSummary = clearanceDepartments.map(([name, key]) => {
      const approvals = clearances.map((clearance) => clearance.approvals?.[key]).filter(Boolean);
      return {
        name,
        pending: approvals.filter((approval) => approval.status === "Pending").length,
        approved: approvals.filter((approval) => approval.status === "Approved").length,
        returned: approvals.filter((approval) => approval.status === "Rejected").length,
        completed: approvals.filter((approval) => approval.status === "Completed").length,
        totalRequests: approvals.length,
      };
    });
    return res.status(200).json({ success: true, departments: rows, departmentSummary, campuses, activities, summary });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const sendAcademicReportToHr = async (req, res) => {
  try {
    const { reportData, fromDate, toDate, message, reportType = 'Clearance Report' } = req.body;
    const reportTitle = String(reportType);
    const hrUsers = await User.find({ role: { $regex: /^hr(?:[_ -]?officer)?$/i }, status: { $regex: /^active$/i } }).select('_id name');

    if (!hrUsers.length) {
      return res.status(404).json({ success: false, message: 'No active HR officer account was found.' });
    }

    const reportTypeForStorage = [
      'Employee Report',
      'Clearance Report',
      'Department Report',
      'Asset Report',
      'Monthly Report',
      'Research Report',
      'System Activity Report',
    ].includes(reportTitle) ? reportTitle : 'Clearance Report';

    const report = await Report.create({
      reportName: `${reportTitle} - ${new Date().toLocaleDateString('en-US')}`,
      reportType: reportTypeForStorage,
      generatedBy: req.user._id,
      details: { fromDate, toDate, reportData: reportData || {} },
    });

    await Notification.insertMany(hrUsers.map((hrUser) => ({
      recipient: hrUser._id,
      title: `${reportTitle} received`,
      message: message || `A new ${reportTitle.toLowerCase()} is available for HR review.`,
      kind: 'info',
      relatedReport: report._id,
      link: `/reports/${report._id}`,
    })));

    return res.status(201).json({ success: true, message: `Report sent to ${hrUsers.length} HR officer${hrUsers.length === 1 ? '' : 's'}.`, report });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};