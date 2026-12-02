import Clearance from '../models/Clearance.js';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';

const ensureDeptHeadEmployee = async (userId) => {
  let employee = await Employee.findOne({ userId }).populate('department', '_id dep_name');
  if (employee) return employee;

  let department = await Department.findOne();
  if (!department) {
    department = await Department.create({
      dep_name: 'General Department',
      description: 'Automatically created default department for department head records.',
    });
  }

  return Employee.create({
    userId,
    employeeId: `DH-${Date.now().toString().slice(-6)}`,
    department: department._id,
    designation: 'Department Head',
    salary: 0,
    maritalStatus: 'single',
    gender: 'female',
    dob: null,
  });
};

const buildApprovalState = (existing = {}) => ({
  deptHead: {
    status: 'Pending',
    approvedAt: null,
    reason: '',
    ...existing.deptHead,
  },
  library: {
    status: 'Pending',
    approvedAt: null,
    reason: '',
    ...existing.library,
  },
  finance: {
    status: 'Pending',
    approvedAt: null,
    reason: '',
    ...existing.finance,
  },
  property: {
    status: 'Pending',
    approvedAt: null,
    reason: '',
    ...existing.property,
  },
  ict: {
    status: 'Pending',
    approvedAt: null,
    reason: '',
    ...existing.ict,
  },
  academic: {
    status: 'Pending',
    approvedAt: null,
    reason: '',
    isRequired: false,
    ...existing.academic,
  },
  hr: {
    status: 'Pending',
    approvedAt: null,
    reason: '',
    ...existing.hr,
  },
});

const getDeptHeadDepartment = async (req) => {
  const userId = req.user?._id || req.user?.id;
  if (!userId) return null;

  const employee = await Employee.findOne({ userId }).populate('department', '_id dep_name');
  if (employee?.department) return employee.department;

  const createdEmployee = await ensureDeptHeadEmployee(userId);
  return createdEmployee.department || null;
};

export const getSummary = async (req, res) => {
  try {
    const totalRequests = await Clearance.countDocuments();
    const pendingRequests = await Clearance.countDocuments({ status: 'Pending' });
    const approvedRequests = await Clearance.countDocuments({ status: 'Approved' });
    const rejectedRequests = await Clearance.countDocuments({ status: 'Rejected' });
    const resubmittedRequests = await Clearance.countDocuments({ status: 'Resubmitted' });

    // በቅርብ የመጡትን 5 Request-ዎች በአዲሱ ቀን መሰረት አምጣ
    const recentRequests = await Clearance.find()
      .populate({ path: 'employeeId', populate: { path: 'userId', select: 'name' } })
      .sort({ createdAt: -1, _id: -1 })
      .limit(5);

    const formattedRecent = recentRequests.map((item) => ({
      _id: item._id,
      employeeName: item.employeeId?.userId?.name || 'N/A',
      department: item.department || 'Computer Science',
      status: item.overallStatus || item.status,
      timeAgo: new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }));

    return res.status(200).json({
      success: true,
      stats: {
        totalRequests,
        pendingRequests,
        approvedRequests,
        rejectedRequests,
        resubmittedRequests,
      },
      recentRequests: formattedRecent,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getClearanceRequests = async (req, res) => {
  try {
    // በቅርብ ሰአት የተላኩት በሙሉ ከላይ እንዲመጡ በ 'createdAt: -1, _id: -1' ደርድር
    const requests = await Clearance.find({})
      .populate({
        path: 'employeeId',
        populate: [
          { path: 'userId', select: 'name email' },
          { path: 'department', select: '_id dep_name' },
        ],
      })
      .sort({ createdAt: -1, _id: -1 });

    const finalList = requests.map((item) => {
      // Status 'Pending', 'In Progress', 'Approved' ወዘተ መሆኑን በትክክል ማዘጋጀት
      const currentStatus = item.approvals?.deptHead?.status || item.overallStatus || item.status || 'Pending';

      return {
        _id: item._id,
        employeeCode: item.employeeId?.employeeId || 'EMP-000',
        employeeName: item.employeeId?.userId?.name || 'N/A',
        email: item.employeeId?.userId?.email || 'N/A',
        department: item.employeeId?.department?.dep_name || 'Computer Science',
        designation: item.employeeId?.designation || 'Lecturer',
        status: currentStatus,
        overallStatus: item.overallStatus || 'Pending',
        createdAt: item.createdAt,
        reason: item.reason || '',
        clearanceType: 'Regular Clearance',
        approvals: item.approvals || buildApprovalState(),
      };
    });

    return res.status(200).json({ success: true, data: finalList, requests: finalList });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getDeptHeadRequests = async (req, res) => {
  return getClearanceRequests(req, res);
};

export const processApproval = async (req, res) => {
  try {
    const { requestId, status, comment } = req.body;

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

    const approvalState = buildApprovalState(clearance.approvals || {});
    approvalState.deptHead.status = status;
    approvalState.deptHead.approvedAt = new Date();
    approvalState.deptHead.reason = comment || '';

    clearance.approvals = approvalState;
    clearance.overallStatus = status === 'Approved' ? 'In Progress' : 'Rejected';
    clearance.status = status;
    await clearance.save();

    return res.status(200).json({ success: true, message: `Request ${status.toLowerCase()} successfully.`, clearance });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const approveDeptHeadRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { comment } = req.body;

    const clearance = await Clearance.findById(requestId);

    if (!clearance) {
      return res.status(404).json({ success: false, message: 'Clearance request not found' });
    }

    const approvalState = buildApprovalState(clearance.approvals || {});
    approvalState.deptHead.status = 'Approved';
    approvalState.deptHead.approvedAt = new Date();
    approvalState.deptHead.reason = comment || 'Approved by Department Head';

    clearance.approvals = approvalState;
    clearance.overallStatus = 'In Progress';
    clearance.status = 'Approved';
    await clearance.save();

    return res.status(200).json({ success: true, message: 'Request approved successfully', clearance });
  } catch (error) {
    console.error('Error approving request:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const rejectDeptHeadRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { reason } = req.body;

    const clearance = await Clearance.findById(requestId);

    if (!clearance) {
      return res.status(404).json({ success: false, message: 'Clearance request not found' });
    }

    const approvalState = buildApprovalState(clearance.approvals || {});
    approvalState.deptHead.status = 'Rejected';
    approvalState.deptHead.approvedAt = new Date();
    approvalState.deptHead.reason = reason || 'Rejected by Department Head';

    clearance.approvals = approvalState;
    clearance.overallStatus = 'Rejected';
    clearance.status = 'Rejected';
    await clearance.save();

    return res.status(200).json({ success: true, message: 'Request rejected successfully', clearance });
  } catch (error) {
    console.error('Error rejecting request:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getDeptEmployees = async (req, res) => {
  try {
    const employees = await Employee.find({})
      .sort({ createdAt: -1 })
      .populate('userId', 'name email')
      .populate('department', 'dep_name');

    const formattedEmployees = employees.map((emp) => ({
      _id: emp._id,
      employeeId: emp.employeeId,
      name: emp.userId?.name || 'N/A',
      email: emp.userId?.email || 'N/A',
      department: emp.department?.dep_name || 'N/A',
      designation: emp.designation,
      status: 'Active',
    }));

    return res.status(200).json({ success: true, employees: formattedEmployees });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};