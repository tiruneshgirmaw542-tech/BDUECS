import ApprovalHistory from '../models/ApprovalHistory.js';
import Clearance from '../models/Clearance.js';
import { notifyEmployeeOfClearanceDecision } from '../utils/employeeClearanceNotification.js';

const formatAcademicRequest = (request) => {
  const reqObj = request.toObject();
  const emp = reqObj.employeeId;
  
  // Handle different data structure scenarios
  const employeeName = emp?.userId?.name || emp?.name || (typeof emp === 'string' ? emp : 'N/A');
  const employeeId = emp?.employeeId || emp?.empId || (typeof emp === 'string' ? emp : 'N/A');
  const dept = reqObj.departmentId?.dep_name || reqObj.department || 'N/A';
  
  return {
    ...reqObj,
    employee: {
      name: employeeName,
      employeeId: employeeId,
      designation: emp?.designation || emp?.position || 'Employee',
      position: emp?.position || emp?.designation || 'Employee',
    },
    department: dept,
    status: reqObj.approvals?.academic?.status || reqObj.status || 'Pending',
  };
};

// @desc    Get Academic Dashboard Stats & Recent Requests (Screen 1)
// @route   GET /api/academic/dashboard-stats
// @access  Private (Academic Officer)
export const getDashboardStats = async (req, res) => {
  try {
    const forwardedQuery = { 'approvals.deptHead.status': 'Approved' };
    const totalRequests = await Clearance.countDocuments(forwardedQuery);
    const pending = await Clearance.countDocuments({ ...forwardedQuery, 'approvals.academic.status': 'Pending' });
    const approved = await Clearance.countDocuments({ ...forwardedQuery, 'approvals.academic.status': 'Approved' });
    const rejected = await Clearance.countDocuments({ ...forwardedQuery, 'approvals.academic.status': 'Rejected' });
    const completed = await Clearance.countDocuments({ ...forwardedQuery, 'approvals.academic.status': 'Completed' });

    const recentRequests = await Clearance.find(forwardedQuery)
      .populate({ path: 'employeeId', populate: { path: 'userId', select: 'name email' } })
      .populate('departmentId', 'dep_name')
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      stats: {
        totalRequests,
        pending,
        approved,
        rejected,
        completed,
      },
      recentRequests: recentRequests.map(formatAcademicRequest),
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get All Academic Clearance Requests with Filtering & Search (Screens 2, 3)
// @route   GET /api/academic/requests
// @access  Private (Academic Officer)
export const getAllRequests = async (req, res) => {
  try {
    const { status, search, department } = req.query;

    let query = { 'approvals.deptHead.status': 'Approved' };

    if (status && status !== 'All') {
      query['approvals.academic.status'] = status;
    }

    if (department && department !== 'All Departments') {
      query.departmentId = department;
    }

    let requests = await Clearance.find(query)
      .populate({ path: 'employeeId', populate: { path: 'userId', select: 'name email' } })
      .populate('departmentId', 'dep_name')
      .sort({ createdAt: -1 });

    if (search) {
      const searchTerm = search.toLowerCase();
      requests = requests.filter(
        (reqItem) =>
          reqItem.employeeId?.userId?.name?.toLowerCase().includes(searchTerm) ||
          reqItem.employeeId?.employeeId?.toLowerCase().includes(searchTerm)
      );
    }

    res.status(200).json({
      success: true,
      count: requests.length,
      data: requests.map(formatAcademicRequest),
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get Single Clearance Details by ID (Screen 8)
// @route   GET /api/academic/requests/:id
// @access  Private (Academic Officer)
export const getRequestById = async (req, res) => {
  try {
    const request = await Clearance.findById(req.params.id)
      .populate({ path: 'employeeId', populate: { path: 'userId', select: 'name email' } })
      .populate('departmentId', 'dep_name');

    if (!request) {
      return res.status(404).json({ success: false, error: 'Clearance request not found.' });
    }

    if (request.approvals?.deptHead?.status !== 'Approved') {
      return res.status(409).json({ success: false, error: 'Department Head approval is required before Academic can view this request.' });
    }

    res.status(200).json({
      success: true,
      data: formatAcademicRequest(request),
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Process Clearance Decision (Approve / Return / Reject) (Screen 8)
// @route   PUT /api/academic/decision/:id
// @access  Private (Academic Officer)
export const processDecision = async (req, res) => {
  try {
    const { decision, comments } = req.body;

    if (!['Approved', 'Rejected', 'Returned'].includes(decision)) {
      return res.status(400).json({ success: false, error: 'Invalid decision option.' });
    }

    const request = await Clearance.findById(req.params.id).populate('employeeId');

    if (!request) {
      return res.status(404).json({ success: false, error: 'Clearance request not found.' });
    }

    if (request.approvals?.deptHead?.status !== 'Approved') {
      return res.status(409).json({ success: false, error: 'Department Head approval is required before Academic can process this request.' });
    }

    request.approvals.academic.status = decision;
    request.approvals.academic.reason = comments || '';
    request.approvals.academic.approvedAt = new Date();
    if (decision === 'Returned') {
      request.status = 'RETURNED';
      request.overallStatus = 'Returned';
    }

    await request.save();

    await ApprovalHistory.create({
      clearanceId: request._id,
      employeeName: request.employeeId?.toString() || 'N/A',
      department: 'Academic',
      approvedBy: 'Academic Officer',
      action: decision,
      status: decision,
      remarks: comments || (decision === 'Approved' ? 'All clear' : 'Requirements incomplete'),
    });

    await notifyEmployeeOfClearanceDecision({ clearance: request, department: 'academic', status: decision, reason: comments });

    res.status(200).json({
      success: true,
      message: `Academic clearance ${decision.toLowerCase()} successfully.`,
      data: request,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get Approval History Audit Logs (Screen 9)
// @route   GET /api/academic/history
// @access  Private (Academic Officer)
export const getApprovalHistory = async (req, res) => {
  try {
    const history = await ApprovalHistory.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: history.length,
      data: history,
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// @desc    Get Summary Reports for PDF/Excel Export (Screen 10)
// @route   GET /api/academic/reports
// @access  Private (Academic Officer)
export const getAcademicReport = async (req, res) => {
  try {
    const total = await Clearance.countDocuments();
    const pending = await Clearance.countDocuments({ 'approvals.academic.status': 'Pending' });
    const approved = await Clearance.countDocuments({ 'approvals.academic.status': 'Approved' });
    const rejected = await Clearance.countDocuments({ 'approvals.academic.status': 'Rejected' });
    const completed = await Clearance.countDocuments({ 'approvals.academic.status': 'Completed' });

    res.status(200).json({
      success: true,
      report: [
        {
          clearanceType: 'Academic Clearance',
          total,
          pending,
          approved,
          rejected,
          completed,
        },
      ],
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};