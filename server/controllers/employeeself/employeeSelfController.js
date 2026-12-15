import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import { fileURLToPath } from 'url';
import Employee from '../../models/Employee.js';
import User from '../../models/User.js';
import Department from '../../models/Department.js';
import Clearance from '../../models/Clearance.js';
import DepartmentApproval from '../../models/DepartmentApproval.js';
import Notification from '../../models/Notification.js';
import { findDepartmentHead } from '../../utils/departmentRouting.js';
import { isNotificationEnabled } from '../../utils/notificationPolicy.js';

const uploadsDirectory = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../public/uploads');

const storeClearanceDocuments = async (files) => {
  const uploadedDocuments = [];
  await fs.mkdir(uploadsDirectory, { recursive: true });

  try {
    for (const [fieldName, fileList] of Object.entries(files || {})) {
      for (const file of fileList) {
        const filename = `${fieldName}-${randomUUID()}${path.extname(file.originalname).toLowerCase()}`;
        await fs.writeFile(path.join(uploadsDirectory, filename), file.buffer, { flag: 'wx' });
        uploadedDocuments.push({
          path: `/uploads/${filename}`,
          originalName: file.originalname,
          mimeType: file.mimetype,
        });
      }
    }
  } catch (error) {
    await removeClearanceDocuments(uploadedDocuments);
    throw error;
  }

  return uploadedDocuments;
};

const removeClearanceDocuments = async (documents) => {
  await Promise.all(documents.map(async (document) => {
    try {
      await fs.unlink(path.join(uploadsDirectory, path.basename(document.path)));
    } catch (error) {
      if (error.code !== 'ENOENT') {
        console.error('Failed to remove an unassociated clearance document:', error.message);
      }
    }
  }));
};

const getProfileImageUrl = (profileImage) => {
  if (!profileImage || profileImage.startsWith('http') || profileImage.startsWith('data:')) {
    return profileImage || '';
  }

  const imagePath = profileImage.replace(/^\/+/, '');
  return `http://localhost:5007/${imagePath.startsWith('uploads/') ? imagePath : `uploads/${imagePath}`}`;
};

const ensureEmployeeRecord = async (userId) => {
  let employee = await Employee.findOne({ userId });
  if (employee) return employee;

  const user = await User.findById(userId);
  if (!user) return null;

  const department = user.department
    ? await Department.findById(user.department).select('_id')
    : null;
  const employeeId = String(user.employeeId || '').trim();
  if (!department || !employeeId) return null;

  employee = await Employee.create({
    userId,
    employeeId,
    department: department._id,
    designation: 'Employee',
    salary: 0,
    maritalStatus: 'N/A',
    gender: 'N/A',
    dob: null,
  });

  return employee;
};

export const getMyProfile = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    let employee = await Employee.findOne({ userId })
      .populate('userId', '-password')
      .populate('department', 'dep_name');

    if (!employee) {
      employee = await ensureEmployeeRecord(userId);
      if (employee) {
        employee = await Employee.findById(employee._id)
          .populate('userId', '-password')
          .populate('department', 'dep_name');
      }
    }

    if (!employee) {
      const user = await User.findById(userId).select('-password').populate('department', 'dep_name');
      return res.status(200).json({
        success: true,
        employee: {
          _id: null,
          employeeId: user?.employeeId || 'N/A',
          department: user?.department || null,
          designation: 'N/A',
          gender: 'N/A',
          maritalStatus: 'N/A',
          dob: null,
          phone: 'Not provided',
          userId: user
            ? { _id: user._id, name: user.name, email: user.email, role: user.role }
            : { _id: userId, name: 'Employee Name', email: 'No email available' },
        },
      });
    }

    if (employee?.userId) {
      const employeeData = employee.toObject();
      employeeData.userId.profileImage = getProfileImageUrl(employeeData.userId.profileImage);
      return res.status(200).json({ success: true, employee: employeeData });
    }

    return res.status(200).json({ success: true, employee });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getMyClearanceStatus = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const employee = await Employee.findOne({ userId });

    if (!employee) {
      return res.status(200).json({ success: true, clearance: [] });
    }

    let clearance = await Clearance.find({ employeeId: employee._id }).sort({ createdAt: -1 });
    
    // If no clearance exists, return empty array
    if (!clearance || clearance.length === 0) {
      return res.status(200).json({ success: true, clearance: [] });
    }

    const approvalDepartments = [
      ['Department Head', 'deptHead'],
      ['Library', 'library'],
      ['Finance', 'finance'],
      ['Property', 'property'],
      ['ICT', 'ict'],
      ['Sport', 'sport'],
      ['HR', 'hr'],
      ['Academic/Department', 'academic'],
    ];
    clearance = clearance.map((record) => {
      const data = record.toObject();
      const departmentStatus = approvalDepartments.map(([departmentName, key]) => ({
        departmentName,
        status: record.approvals?.[key]?.status || 'Pending',
        approvedAt: record.approvals?.[key]?.approvedAt || null,
        reason: record.approvals?.[key]?.reason || '',
      }));
      const approvedCount = departmentStatus.filter((item) => ['Approved', 'Completed'].includes(item.status)).length;
      const rejectedCount = departmentStatus.filter((item) => ['Rejected', 'Returned'].includes(item.status)).length;
      return {
        ...data,
        departmentStatus,
        progress: Math.round((approvedCount / departmentStatus.length) * 100),
        approvedDepartments: approvedCount,
        rejectedDepartments: rejectedCount,
        pendingDepartments: departmentStatus.length - approvedCount - rejectedCount,
      };
    });

    return res.status(200).json({ success: true, clearance });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const resubmitClearance = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const { departmentKey } = req.body || {};
    const employee = await Employee.findOne({ userId });
    if (!employee) return res.status(404).json({ success: false, message: 'Employee record not found.' });

    const clearance = await Clearance.findOne({ _id: req.params.id, employeeId: employee._id });
    if (!clearance) return res.status(404).json({ success: false, message: 'Clearance request not found.' });

    const allowedDepartmentKeys = ['deptHead', 'library', 'finance', 'property', 'ict', 'sport', 'academic', 'hr'];
    if (!allowedDepartmentKeys.includes(departmentKey)) {
      return res.status(400).json({ success: false, message: 'Choose a returned department to resubmit.' });
    }

    const returnedKeys = ['deptHead', 'library', 'finance', 'property', 'ict', 'sport', 'academic', 'hr']
      .filter((key) => ['Returned', 'Rejected'].includes(clearance.approvals?.[key]?.status));
    if (!returnedKeys.includes(departmentKey)) {
      return res.status(409).json({ success: false, message: 'This department has not returned the clearance.' });
    }

    clearance.approvals[departmentKey].status = 'Pending';
    clearance.approvals[departmentKey].approvedAt = null;
    clearance.approvals[departmentKey].reason = '';

    const remainingReturnedKeys = returnedKeys.filter((key) => key !== departmentKey);
    if (remainingReturnedKeys.length) {
      clearance.status = 'RETURNED';
      clearance.overallStatus = 'Returned';
    } else if (departmentKey === 'deptHead') {
      clearance.status = 'PENDING_DEPARTMENT_HEAD';
      clearance.overallStatus = 'Pending Dept Head Approval';
    } else {
      clearance.status = 'IN_PROGRESS';
      clearance.overallStatus = 'In Progress';
    }
    if (!remainingReturnedKeys.length) clearance.remarks = '';
    await clearance.save();

    return res.status(200).json({ success: true, message: 'Clearance resubmitted to the selected department.', departmentKey, returnedDepartments: remainingReturnedKeys, clearance });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const startClearance = async (req, res) => {
  let storedDocuments = [];
  let clearanceSaved = false;

  try {
    const {
      requestType,
      specifyClearanceType,
      reason,
      expectedDate,
      lastWorkingDate,
      additionalInfo,
    } = req.body;
    const allowedRequestTypes = ['Employee Clearance', 'Regular Clearance', 'End of Contract', 'Special Clearance', 'Study Leave', 'Other'];
    const selectedType = String(requestType || '').trim();
    const customType = String(specifyClearanceType || '').trim();
    const notes = String(additionalInfo || '').trim();
    const userId = req.user?._id || req.user?.id;

    if (!allowedRequestTypes.includes(selectedType)) {
      return res.status(400).json({ success: false, message: 'Choose a valid clearance type.' });
    }
    if (selectedType === 'Other' && !customType) {
      return res.status(400).json({ success: false, message: 'Specify the clearance type.' });
    }
    if (selectedType === 'Other' && customType.length > 120) {
      return res.status(400).json({ success: false, message: 'The specified clearance type must be 120 characters or fewer.' });
    }
    if (!notes) {
      return res.status(400).json({ success: false, message: 'Additional Notes / Remarks are required.' });
    }

    if (!userId) {
      return res.status(401).json({ success: false, message: 'User authentication failed' });
    }

    let employee = await Employee.findOne({ userId });
    if (!employee) {
      employee = await ensureEmployeeRecord(userId);
    }

    if (!employee) {
      return res.status(409).json({
        success: false,
        message: 'Your employee profile is incomplete. Ask an administrator to assign your employee ID and department.',
      });
    }

    const activeClearanceStatuses = ['Pending Dept Head Approval', 'PENDING_DEPARTMENT_HEAD', 'DEPARTMENT_HEAD_APPROVED', 'IN_PROGRESS', 'In Progress', 'Pending'];

    const activeClearance = await Clearance.findOne({
      employeeId: employee._id,
      $or: [
        { status: { $in: activeClearanceStatuses } },
        { overallStatus: { $in: activeClearanceStatuses } },
      ],
    }).sort({ createdAt: -1 });

    if (activeClearance) {
      return res.status(409).json({
        success: false,
        message: 'An active clearance request already exists for this employee.',
        clearance: activeClearance,
      });
    }

    const department = await Department.findById(employee.department).select('_id dep_name');
    if (!department) {
      return res.status(409).json({ success: false, message: 'Your employee record is not assigned to a department.' });
    }
    const departmentHeadId = await findDepartmentHead(department._id);
    if (!departmentHeadId) {
      return res.status(409).json({
        success: false,
        message: `No active Department Head is assigned to ${department.dep_name}. Ask an administrator to assign one under Admin > Departments.`,
      });
    }

    const defaultApprovals = {
      deptHead: { status: 'Pending', approvedAt: null, reason: '' },
      library: { status: 'Pending', approvedAt: null, reason: '' },
      finance: { status: 'Pending', approvedAt: null, reason: '' },
      property: { status: 'Pending', approvedAt: null, reason: '' },
      ict: { status: 'Pending', approvedAt: null, reason: '' },
      sport: { status: 'Pending', approvedAt: null, reason: '' },
      academic: { status: 'Pending', approvedAt: null, reason: '', isRequired: true },
      hr: { status: 'Pending', approvedAt: null, reason: '' },
    };

    const newClearance = new Clearance({
      employeeId: employee._id,
      departmentId: department._id,
      departmentHeadId,
      clearanceType: selectedType === 'Other' ? customType : selectedType,
      reason: reason || 'Resignation due to new opportunity',
      expectedDate: expectedDate || null,
      effectiveSeparationDate: lastWorkingDate || null,
      additionalInfo: notes,
      status: 'PENDING_DEPARTMENT_HEAD',
      overallStatus: 'Pending Dept Head Approval',
      approvals: defaultApprovals,
    });

    storedDocuments = await storeClearanceDocuments(req.files);
    newClearance.supportingDocuments = storedDocuments;
    await newClearance.save();
    clearanceSaved = true;

    await DepartmentApproval.create({
      employeeId: employee._id,
      clearanceId: newClearance._id,
      departmentId: department._id,
      status: 'PENDING',
      remarks: 'Waiting for Department Head approval.',
    });

    if (await isNotificationEnabled('deptHead', 'newClearanceRequest')) {
      const account = await User.findById(employee.userId).select('name').lean();
      await Notification.create({
        recipient: departmentHeadId,
        title: 'New clearance request',
        message: `${account?.name || 'An employee'} has submitted a new clearance request.`,
        relatedClearance: newClearance._id,
        link: `/dept-head/requests?id=${newClearance._id}`,
        kind: 'warning',
        targetRole: 'Department Head',
      });

      const io = req.app?.get?.('io');
      io?.to(String(departmentHeadId)).emit('notification', {
        title: 'New clearance request',
        message: `${account?.name || 'An employee'} has submitted a new clearance request.`,
        relatedClearance: newClearance._id,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Your clearance request was submitted successfully',
      clearance: newClearance,
    });
  } catch (error) {
    console.error('Backend Error in startClearance:', error);
    if (!clearanceSaved) await removeClearanceDocuments(storedDocuments);
    const msg = error.message || 'Failed to submit request';
      return res.status(400).json({
        success: false,
        message: msg,
        error: msg,
      });
  }
};
