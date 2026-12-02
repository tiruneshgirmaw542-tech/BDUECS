import mongoose from "mongoose";
import Clearance from "../models/Clearance.js";
import Employee from "../models/Employee.js";
import Certificate from "../models/Certificate.js";
import EmployeeSelfClearance from "../models/employeeself/Clearance.js";
import Department from "../models/Department.js";
import User from "../models/User.js";
import { findDepartmentHead } from '../utils/departmentRouting.js';

// Default Approval Structure
const buildDefaultApprovals = () => ({
  deptHead: { status: 'Pending', approvedAt: null, reason: '' },
  library: { status: 'Pending', approvedAt: null, reason: '' },
  finance: { status: 'Pending', approvedAt: null, reason: '' },
  property: { status: 'Pending', approvedAt: null, reason: '' },
  ict: { status: 'Pending', approvedAt: null, reason: '' },
  academic: { status: 'Pending', approvedAt: null, reason: '', isRequired: false },
  hr: { status: 'Pending', approvedAt: null, reason: '' },
});

// 1. Create Clearance Request
export const addClearance = async (req, res) => {
  try {
    const { employeeId: requestedEmployeeId, reason } = req.body;
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Unauthorized. Please login again.",
      });
    }

    const isAdmin = ['admin', 'Admin'].includes(req.user?.role);
    let employee;

    if (isAdmin && requestedEmployeeId) {
      if (!mongoose.isValidObjectId(requestedEmployeeId)) {
        return res.status(400).json({
          success: false,
          message: 'The selected employee is invalid.',
        });
      }

      employee = await Employee.findById(requestedEmployeeId)
        .populate('department', '_id dep_name dep_head');
    } else {
      employee = await Employee.findOne({
        $or: [{ userId }, { _id: userId }],
      }).populate('department', '_id dep_name dep_head');
    }

    if (!employee) {
      return res.status(404).json({ 
        success: false, 
        message: 'Employee record not found for this user.' 
      });
    }

    if (!reason) {
      return res.status(400).json({
        success: false,
        message: "Please provide a reason for clearance.",
      });
    }

    // Find the Department Head for this employee's department
    const departmentId = employee.department?._id || employee.department;
    const departmentHeadId = await findDepartmentHead(departmentId);
    if (!departmentId) {
      return res.status(409).json({ success: false, message: 'Your employee record is not assigned to a department.' });
    }
    if (!departmentHeadId) {
      const department = await Department.findById(departmentId).select('dep_name').lean();
      return res.status(409).json({
        success: false,
        message: `No active Department Head is assigned to ${department?.dep_name || 'your department'}. Ask an administrator to assign one under Admin > Departments.`,
      });
    }

    const newClearance = new Clearance({
      employeeId: employee._id,
      departmentId,
      departmentHeadId,
      reason,
      status: 'PENDING_DEPARTMENT_HEAD',
      overallStatus: 'Pending Dept Head Approval',
      approvals: buildDefaultApprovals(),
    });

    await newClearance.save();

    return res.status(201).json({
      success: true,
      message: "Clearance request created successfully",
      clearance: newClearance,
    });
  } catch (error) {
    console.error("Add Clearance Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server Error: Could not create clearance request",
      error: error.message,
    });
  }
};

// 2. Get All Clearance Requests (ማስተካከያ የተደረገበት ክፍል)
export const getClearances = async (req, res) => {
  try {
    const clearances = await Clearance.find()
      .populate({
        path: "employeeId",
        populate: [
          {
            path: "userId",
            select: "name email",
          },
          {
            path: "department",
            select: "dep_name",
          }
        ],
      })
      .populate("departmentId", "dep_name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      clearances,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 3. Get Single Clearance Request by ID
export const getClearanceById = async (req, res) => {
  try {
    const { id } = req.params;

    const clearance = await Clearance.findById(id)
      .populate({
        path: "employeeId",
        populate: [
          {
            path: "userId",
            select: "name email",
          },
          {
            path: "department",
            select: "dep_name",
          }
        ],
      })
      .populate("departmentId", "dep_name");

    if (!clearance) {
      return res.status(404).json({ success: false, message: "Clearance request not found" });
    }

    return res.status(200).json({ success: true, clearance });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 4. Update Status
export const updateClearanceStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const clearance = await Clearance.findById(id);

    if (!clearance) {
      return res.status(404).json({ success: false, message: "Clearance request not found" });
    }

    const isDownstreamStatus = ['IN_PROGRESS', 'COMPLETED', 'Approved', 'In Progress', 'Completed'].includes(status);
    if (isDownstreamStatus && clearance.approvals?.deptHead?.status !== 'Approved') {
      return res.status(409).json({ success: false, message: 'Department Head approval is required before changing the clearance status.' });
    }

    clearance.status = status;
    await clearance.save();

    return res.status(200).json({ success: true, clearance });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 5. Delete Request
export const deleteClearance = async (req, res) => {
  try {
    const { id } = req.params;
    await Clearance.findByIdAndDelete(id);
    return res.status(200).json({ success: true, message: "Deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 6. Certificate Status
export const getClearanceCertificate = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    const employee = await Employee.findOne({
      $or: [{ userId }, { _id: userId }],
    })
      .populate('userId', 'name email')
      .populate('department', 'dep_name');

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee record not found.' });
    }

    const requests = await Clearance.find({ employeeId: employee._id }).sort({ createdAt: -1 });

    if (!requests || requests.length === 0) {
      return res.status(200).json({
        success: true,
        isEligible: false,
        message: 'No clearance requests initiated yet.',
      });
    }

    const lastRequest = requests[0];
    const selfRequest = await EmployeeSelfClearance.findOne({ employeeId: employee._id }).sort({ createdAt: -1 }).lean();
    const approvalDepartments = [
      ['Department Head', 'deptHead'],
      ['Library', 'library'],
      ['Finance', 'finance'],
      ['Property', 'property'],
      ['ICT', 'ict'],
      ['Academic / Department', 'academic'],
      ['HR', 'hr'],
    ];
    const approvalSummary = approvalDepartments.map(([department, key]) => {
      const approval = lastRequest.approvals?.[key] || {};
      const legacyApproval = selfRequest?.departmentStatus?.find((item) => {
        const name = String(item.departmentName || '').toLowerCase();
        return name.includes(key === 'deptHead' ? 'department head' : key === 'academic' ? 'academic' : key);
      });
      return {
        department,
        status: approval.status || legacyApproval?.status || 'Pending',
        approvedAt: approval.approvedAt || legacyApproval?.updatedAt || null,
        approvedBy: legacyApproval?.reviewedBy || 'Not recorded',
        comment: approval.reason || legacyApproval?.comment || '',
      };
    });
    const allApprovalsCompleted = lastRequest?.approvals
      ? Object.values(lastRequest.approvals).every((approval) => approval?.status === 'Approved' || approval?.status === 'Completed')
      : false;

    const isEligible = allApprovalsCompleted;

    let certificate = await Certificate.findOne({ employeeId: employee._id })
      .populate('generatedBy', 'name email role')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      isEligible: isEligible && Boolean(certificate),
      certificateGenerated: Boolean(certificate),
      employee: {
        fullName: employee.userId?.name || 'Employee',
        employeeId: employee.employeeId || 'N/A',
        email: employee.userId?.email || 'N/A',
        department: employee.department?.dep_name || 'N/A',
        position: employee.designation || 'N/A',
      },
      certificate: certificate ? {
        _id: certificate._id,
        certificateNo: certificate.certificateNo,
        issueDate: certificate.issueDate,
        createdAt: certificate.createdAt,
        reason: certificate.reason,
        generatedBy: certificate.generatedBy || null,
      } : null,
      requestDate: lastRequest.requestDate || lastRequest.createdAt || selfRequest?.createdAt || certificate?.createdAt || null,
      clearanceId: lastRequest._id,
      lastWorkingDate: lastRequest.effectiveSeparationDate || null,
      completionDate: certificate?.issueDate || (lastRequest.overallStatus === 'Completed' ? lastRequest.updatedAt : null),
      approvalSummary,
      approvedDepartments: approvalSummary.filter((approval) => ['Approved', 'Completed'].includes(approval.status)).length,
      totalDepartments: approvalSummary.length,
      issueDate: certificate?.issueDate || new Date(),
      certificateId: certificate?.certificateNo || null,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Error checking certificate status.' });
  }
};