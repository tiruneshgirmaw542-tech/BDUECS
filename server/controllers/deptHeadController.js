import Clearance from '../models/Clearance.js';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import DepartmentApproval from '../models/DepartmentApproval.js';
import mongoose from 'mongoose';
import { notifyEmployeeOfClearanceDecision } from '../utils/employeeClearanceNotification.js';

const buildApprovalState = (existing = {}) => ({
  deptHead: { status: 'Pending', approvedAt: null, reason: '', ...existing.deptHead },
  library: { status: 'Pending', approvedAt: null, reason: '', ...existing.library },
  finance: { status: 'Pending', approvedAt: null, reason: '', ...existing.finance },
  property: { status: 'Pending', approvedAt: null, reason: '', ...existing.property },
  ict: { status: 'Pending', approvedAt: null, reason: '', ...existing.ict },
  academic: { status: 'Pending', approvedAt: null, reason: '', isRequired: false, ...existing.academic },
  hr: { status: 'Pending', approvedAt: null, reason: '', ...existing.hr },
});

const resolveDepartmentId = async (user) => {
  if (user?.department) return user.department;
  const employee = await Employee.findOne({ userId: user?._id }).select('department').lean();
  return employee?.department || null;
};

const getHeadClearanceFilter = async (user) => {
  const departmentId = await resolveDepartmentId(user);
  return departmentId
    ? { $or: [{ departmentHeadId: user._id }, { departmentHeadId: null, departmentId }] }
    : { departmentHeadId: user._id };
};

export const getSummary = async (req, res) => {
  try {
    const userId = req.user?._id;
    const clearanceFilter = await getHeadClearanceFilter(req.user);
    
    // Filter clearances for this department head only
    const totalRequests = await Clearance.countDocuments(clearanceFilter);
    const pendingRequests = await Clearance.countDocuments({
      $and: [
        clearanceFilter,
        {
          $or: [
            { status: 'Pending Dept Head Approval' },
            { status: 'Pending' },
            { overallStatus: 'Pending Dept Head Approval' },
          ],
        },
      ],
    });
    const approvedRequests = await Clearance.countDocuments({ ...clearanceFilter, status: 'Completed' });
    const rejectedRequests = await Clearance.countDocuments({ ...clearanceFilter, status: 'Rejected' });

    const recentRequests = await Clearance.find(clearanceFilter)
      .populate({
        path: 'employeeId',
        populate: [
          { path: 'userId', select: 'name' },
          { path: 'department', select: 'dep_name' },
        ],
      })
      .sort({ createdAt: -1 })
      .limit(5);

    return res.status(200).json({
      success: true,
      stats: {
        totalRequests,
        pendingRequests,
        approvedRequests,
        rejectedRequests,
      },
      recentRequests: recentRequests.map((item) => ({
        _id: item._id,
        employeeName: item.employeeId?.userId?.name || 'N/A',
        department: item.employeeId?.department?.dep_name || item.departmentId?.dep_name || 'N/A',
        status: item.overallStatus || item.status,
        timeAgo: new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      })),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getClearanceRequests = async (req, res) => {
  try {
    const clearanceFilter = await getHeadClearanceFilter(req.user);
    
    // Filter clearances for this department head only
    const requests = await Clearance.find(clearanceFilter)
      .populate({
        path: 'employeeId',
        populate: [
          { path: 'userId', select: 'name email phone profileImage' },
          { path: 'department', select: '_id dep_name' },
        ],
      })
      .populate('departmentId', 'dep_name')
      .sort({ createdAt: -1, _id: -1 });

    return res.status(200).json({ success: true, data: requests });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getDeptHeadRequests = async (req, res) => {
  try {
    const clearanceFilter = await getHeadClearanceFilter(req.user);
    
    // Filter clearances for this department head only
    const requests = await Clearance.find(clearanceFilter)
      .populate({
        path: 'employeeId',
        populate: [
          { path: 'userId', select: 'name email phone profileImage' },
          { path: 'department', select: '_id dep_name' },
        ],
      })
      .populate('departmentId', 'dep_name')
      .sort({ createdAt: -1 });

    const formattedRequests = requests.map((item) => {
      const doc = item.toObject();
      const employee = doc.employeeId || {};
      const department = employee.department || doc.departmentId || {};

      return {
        ...doc,
        employeeCode: employee.employeeId || 'N/A',
        employeeName: employee.userId?.name || 'N/A',
        email: employee.userId?.email || 'N/A',
        department: department.dep_name || 'N/A',
        designation: employee.designation || 'N/A',
        requestDate: doc.requestDate || doc.createdAt,
        status: doc.approvals?.deptHead?.status || doc.status || 'Pending',
      };
    });

    return res.status(200).json({
      success: true,
      data: formattedRequests,
      requests: formattedRequests,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const processApproval = async (req, res) => {
  try {
    const { requestId, status, comment } = req.body;
    const userId = req.user?._id;

    if (!requestId || !status) {
      return res.status(400).json({ success: false, message: 'Request ID and status are required' });
    }

    const clearance = await Clearance.findById(requestId).populate({
      path: 'employeeId',
      populate: { path: 'department', select: '_id dep_name' },
    });

    if (!clearance) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }

    // Verify that the logged-in user is the department head for this clearance
    if (clearance.departmentHeadId && String(clearance.departmentHeadId) !== String(userId)) {
      return res.status(403).json({ success: false, message: 'You are not authorized to approve this clearance request.' });
    }

    const approvalState = buildApprovalState(clearance.approvals || {});
    approvalState.deptHead.status = status;
    approvalState.deptHead.approvedAt = new Date();
    approvalState.deptHead.reason = comment || '';

    clearance.approvals = approvalState;
    clearance.overallStatus = status === 'Approved' ? 'In Progress' : 'Rejected';
    clearance.status = status === 'Approved' ? 'DEPARTMENT_HEAD_APPROVED' : 'REJECTED';
    await clearance.save();
    await notifyEmployeeOfClearanceDecision({ clearance, department: 'deptHead', status, reason: comment });

    await DepartmentApproval.findOneAndUpdate(
      { clearanceId: clearance._id, departmentId: clearance.departmentId },
      {
        employeeId: clearance.employeeId,
        status: status === 'Approved' ? 'APPROVED' : 'REJECTED',
        approvedBy: userId,
        approvedAt: new Date(),
        remarks: comment || '',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({ success: true, message: `Request ${status.toLowerCase()} successfully.`, clearance });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const rejectDeptHeadRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { reason } = req.body;
    const userId = req.user?._id;

    const clearance = await Clearance.findById(requestId);
    if (!clearance) return res.status(404).json({ success: false, message: 'Clearance request not found' });

    // Verify that the logged-in user is the department head for this clearance
    if (clearance.departmentHeadId && String(clearance.departmentHeadId) !== String(userId)) {
      return res.status(403).json({ success: false, message: 'You are not authorized to reject this clearance request.' });
    }

    const approvalState = buildApprovalState(clearance.approvals || {});
    approvalState.deptHead.status = 'Returned';
    approvalState.deptHead.approvedAt = new Date();
    approvalState.deptHead.reason = reason || 'Rejected by Department Head';

    clearance.approvals = approvalState;
    clearance.overallStatus = 'Returned';
    clearance.status = 'RETURNED';
    await clearance.save();
    await notifyEmployeeOfClearanceDecision({ clearance, department: 'deptHead', status: 'Returned', reason: reason || 'Rejected by Department Head' });

    await DepartmentApproval.findOneAndUpdate(
      { clearanceId: clearance._id, departmentId: clearance.departmentId },
      {
        employeeId: clearance.employeeId,
        status: 'RETURNED',
        approvedBy: userId,
        approvedAt: new Date(),
        remarks: reason || 'Rejected by Department Head',
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    return res.status(200).json({ success: true, message: 'Request returned successfully', clearance });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getDeptEmployees = async (req, res) => {
  try {
    const userId = req.user?._id;
    const departmentId = await resolveDepartmentId(req.user);

    if (!departmentId) {
      return res.status(400).json({
        success: false,
        message: 'Department not assigned to this Department Head',
      });
    }

    const employees = await Employee.find({ department: departmentId })
      .sort({ createdAt: -1 })
      .populate('userId', 'name email profileImage status')
      .populate('department', 'dep_name dep_code');

    const employeeIds = employees.map((employee) => employee._id);
    const clearances = await Clearance.find({ employeeId: { $in: employeeIds } })
      .sort({ requestDate: -1, createdAt: -1 })
      .select('employeeId status overallStatus updatedAt requestDate approvals');
    
    const latestClearanceByEmployee = new Map();
    clearances.forEach((clearance) => {
      const employeeId = String(clearance.employeeId);
      if (!latestClearanceByEmployee.has(employeeId)) {
        latestClearanceByEmployee.set(employeeId, clearance);
      }
    });

    const employeesWithClearance = employees.map((employee) => ({
      ...employee.toObject(),
      latestClearance: latestClearanceByEmployee.get(String(employee._id)) || null,
    }));

    return res.status(200).json({
      success: true,
      departmentId,
      employees: employeesWithClearance,
    });
  } catch (error) {
    console.error('Department employee list error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const approveDeptHeadRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { comment } = req.body;
    const userId = req.user?._id;

    const clearance = await Clearance.findById(requestId);
    if (!clearance) return res.status(404).json({ success: false, message: 'Clearance request not found' });

    // Verify that the logged-in user is the department head for this clearance
    if (clearance.departmentHeadId && String(clearance.departmentHeadId) !== String(userId)) {
      return res.status(403).json({ success: false, message: 'You are not authorized to approve this clearance request.' });
    }

    const approvalState = buildApprovalState(clearance.approvals || {});
    approvalState.deptHead.status = 'Approved';
    approvalState.deptHead.approvedAt = new Date();
    approvalState.deptHead.reason = comment || 'Approved by Department Head';

    clearance.approvals = approvalState;
    clearance.overallStatus = 'In Progress';
    clearance.status = 'DEPARTMENT_HEAD_APPROVED';
    await clearance.save();
    await notifyEmployeeOfClearanceDecision({ clearance, department: 'deptHead', status: 'Approved', reason: comment });

    const departments = await Department.find({ _id: { $ne: clearance.departmentId } }).select('_id');
    await DepartmentApproval.bulkWrite(departments.map((department) => ({
      updateOne: {
        filter: { clearanceId: clearance._id, departmentId: department._id },
        update: {
          $setOnInsert: {
            employeeId: clearance.employeeId,
            status: 'PENDING',
            approvedBy: null,
            remarks: 'Forwarded after Department Head approval.',
          },
        },
        upsert: true,
      },
    })));

    return res.status(200).json({ success: true, message: 'Request approved successfully', clearance });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const approveByDepartment = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { deptName, comment } = req.body;

    const clearance = await Clearance.findById(requestId);
    if (!clearance) return res.status(404).json({ success: false, message: 'Clearance request not found' });

    if (deptName !== 'deptHead' && clearance.approvals?.deptHead?.status !== 'Approved') {
      return res.status(409).json({ success: false, message: 'Department Head approval is required before this department can process the clearance.' });
    }

    if (!clearance.approvals[deptName]) {
      return res.status(400).json({ success: false, message: 'Invalid department name' });
    }

    clearance.approvals[deptName].status = 'Approved';
    clearance.approvals[deptName].approvedAt = new Date();
    clearance.approvals[deptName].reason = comment || 'Approved';

    await clearance.save();
    await notifyEmployeeOfClearanceDecision({ clearance, department: deptName, status: 'Approved', reason: comment });
    return res.status(200).json({ success: true, message: `${deptName} approved successfully`, clearance });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const approveByHR = async (req, res) => {
  try {
    const { requestId } = req.params;
    const clearance = await Clearance.findById(requestId);
    if (!clearance) return res.status(404).json({ success: false, message: 'Clearance request not found' });

    const requiredDepts = ['deptHead', 'library', 'finance', 'property', 'ict', 'sport', 'academic'];
    const allApproved = requiredDepts.every((dept) => clearance.approvals[dept]?.status === 'Approved');

    if (!allApproved) {
      return res.status(400).json({
        success: false,
        message: 'Cannot perform final approval. All preceding department clearances must be Approved first.',
      });
    }

    clearance.approvals.hr.status = 'Approved';
    clearance.approvals.hr.approvedAt = new Date();
    clearance.overallStatus = 'Completed';
    clearance.status = 'Completed';

    await clearance.save();
    await notifyEmployeeOfClearanceDecision({ clearance, department: 'hr', status: 'Completed' });
    return res.status(200).json({ success: true, message: 'Clearance Completed Successfully', clearance });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const finalApproveClearance = async (req, res) => {
  try {
    if (req.user?.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Only an administrator can complete a clearance.' });
    }

    const clearance = await Clearance.findById(req.params.requestId);
    if (!clearance) {
      return res.status(404).json({ success: false, message: 'Clearance request not found' });
    }

    const requiredDepartments = ['deptHead', 'library', 'finance', 'property', 'ict', 'sport', 'academic', 'hr'];
    const allApproved = requiredDepartments.every(
      (department) => clearance.approvals?.[department]?.status === 'Approved'
    );

    if (!allApproved) {
      return res.status(400).json({
        success: false,
        message: 'All department approvals, including HR, are required before final completion.',
      });
    }

    clearance.status = 'Completed';
    clearance.overallStatus = 'Completed';
    clearance.remarks = 'Final approval completed by Administrator.';
    await clearance.save();
    await notifyEmployeeOfClearanceDecision({ clearance, department: 'admin', status: 'Completed', reason: clearance.remarks });

    return res.status(200).json({
      success: true,
      message: 'Clearance completed successfully.',
      clearance,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getDeptReport = async (req, res) => {
  try {
    const departmentId = req.user?.department;

    if (!departmentId) {
      return res.status(400).json({ success: false, message: 'Department not assigned to this Department Head.' });
    }

    if (!mongoose.isValidObjectId(departmentId)) {
      return res.status(400).json({ success: false, message: 'Invalid department ID.' });
    }

    const { from, to, status = 'Pending', clearanceType = 'All', employeeId, designation = 'All', campus = 'All' } = req.query;
    const resolvedDepartment = await Department.findById(departmentId).select('dep_name dep_code').lean();
    const departmentIds = [departmentId];
    if (resolvedDepartment?.dep_code) {
      const departmentFamily = await Department.find({ dep_code: new RegExp(`^${String(resolvedDepartment.dep_code).slice(0, 3)}`, 'i') }).select('_id').lean();
      departmentFamily.forEach((department) => departmentIds.push(department._id));
    }
    const employees = await Employee.find({ 
      department: { $in: departmentIds },
    })
      .select('employeeId designation department userId campus')
      .populate('userId', 'name email profileImage status')
      .populate('department', 'dep_name dep_code email phone location')
      .lean();
    
    const employeeIds = employees.map((employee) => employee._id);
    const query = { employeeId: { $in: employeeIds } };
    if (status !== 'All') {
      const statuses = status === 'Pending' ? ['Pending', 'Pending Dept Head Approval'] : status === 'Approved' ? ['Approved', 'Completed', 'In Progress'] : [status];
      query.$or = [{ status: { $in: statuses } }, { overallStatus: { $in: statuses } }];
    }
    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
      if (to) query.createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
    }
    if (employeeId !== undefined && employeeId !== 'All') query.employeeId = employeeId;
    if (designation !== 'All' || campus !== 'All') {
      const matchingIds = employees
        .filter((employee) => (designation === 'All' || employee.designation === designation) && (campus === 'All' || employee.campus === campus))
        .map((employee) => employee._id);
      query.employeeId = { $in: matchingIds };
    }
    const requests = await Clearance.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .populate({ path: 'employeeId', populate: [{ path: 'userId', select: 'name email profileImage' }, { path: 'department', select: 'dep_name dep_code' }] })
      .lean();
    const department = resolvedDepartment || await Department.findById(departmentId).select('dep_name dep_code email phone location').lean();
    const formattedRequests = requests.map((request, index) => ({
      _id: request._id,
      employeeRecordId: request.employeeId?._id,
      clearanceId: `CLR-${String(request._id).slice(-8).toUpperCase()}`,
      employeeName: request.employeeId?.userId?.name || 'Unknown employee',
      employeeId: request.employeeId?.employeeId || 'N/A',
      email: request.employeeId?.userId?.email || '',
      department: request.employeeId?.department?.dep_name || department?.dep_name || 'Not assigned',
      designation: request.employeeId?.designation || 'Not assigned',
      campus: request.employeeId?.campus || 'Not assigned',
      clearanceType: request.clearanceType || request.reason || 'Regular Clearance',
      requestDate: request.requestDate || request.createdAt,
      status: request.overallStatus || request.status || 'Pending',
      daysPending: Math.max(0, Math.floor((Date.now() - new Date(request.requestDate || request.createdAt).getTime()) / 86400000)),
      index: index + 1,
    }));
    const allDepartmentClearances = await Clearance.find({ employeeId: { $in: employeeIds } }).select('status overallStatus').lean();
    const statusValue = (request) => request.overallStatus || request.status || 'Pending';
    return res.json({ success: true, department, employees, requests: formattedRequests, stats: {
      total: employees.length,
      totalRequests: allDepartmentClearances.length,
      pending: allDepartmentClearances.filter((request) => ['Pending', 'Pending Dept Head Approval'].includes(statusValue(request))).length,
      approved: allDepartmentClearances.filter((request) => ['Approved', 'In Progress'].includes(statusValue(request))).length,
      rejected: allDepartmentClearances.filter((request) => statusValue(request) === 'Rejected').length,
      completed: allDepartmentClearances.filter((request) => statusValue(request) === 'Completed').length,
    } });
  } catch (error) {
    console.error('Department report error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};