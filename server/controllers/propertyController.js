import mongoose from 'mongoose';
import Clearance from '../models/Clearance.js';
import Asset from '../models/Asset.js';
import ApprovalHistory from '../models/ApprovalHistory.js';
import Employee from '../models/Employee.js';
import { notifyEmployeeOfClearanceDecision } from '../utils/employeeClearanceNotification.js';

const propertyStatusList = ['Pending', 'Approved', 'Rejected', 'Returned', 'Completed'];

const normalizePropertyStatus = (clearance) => {
  const status = clearance?.approvals?.property?.status || clearance?.status || clearance?.overallStatus || 'Pending';
  if (status === 'Returned') return 'Returned';
  if (status === 'Rejected') return 'Rejected';
  return propertyStatusList.includes(status) ? status : 'Pending';
};

const mapClearanceToPropertyRequest = (clearance) => ({
  _id: clearance._id,
  employee: {
    _id: clearance.employeeId?._id,
    name: clearance.employeeId?.userId?.name || 'Unknown employee',
    employeeId: clearance.employeeId?.employeeId || 'N/A',
    position: clearance.employeeId?.designation || clearance.employeeId?.position || 'Staff',
  },
  employeeCustomId: clearance.employeeId?.employeeId || 'N/A',
  department: clearance.departmentId?.dep_name || 'N/A',
  campus: clearance.employeeId?.campus || '',
  requestDate: clearance.requestDate || clearance.createdAt,
  status: normalizePropertyStatus(clearance),
  comment: clearance.approvals?.property?.reason || clearance.remarks || '',
  outstandingItems: clearance.outstandingItems || 0,
  unreturnedAssets: clearance.unreturnedAssets || 0,
  damagedItems: clearance.damagedItems || 0,
});

/**
 * @desc    Get Property Officer Dashboard Statistics (Screen 1)
 * @route   GET /api/property/dashboard-stats
 * @access  Private (Property Officer)
 */
export const getDashboardStats = async (req, res) => {
  try {
    const clearances = await Clearance.find({
      $or: [
        { 'approvals.property.status': { $exists: true } },
        { status: { $exists: true } },
      ],
    })
      .populate({ path: 'employeeId', populate: { path: 'userId', select: 'name email' } })
      .populate('departmentId', 'dep_name')
      .sort({ requestDate: -1 })
      .lean();

    const counts = { total: clearances.length, pending: 0, approved: 0, rejected: 0, completed: 0 };

    clearances.forEach((clearance) => {
      const normalized = normalizePropertyStatus(clearance);
      if (normalized === 'Pending') counts.pending += 1;
      if (normalized === 'Approved') counts.approved += 1;
      if (normalized === 'Rejected') counts.rejected += 1;
      if (normalized === 'Completed') counts.completed += 1;
    });

    const recentRequests = clearances.slice(0, 5).map(mapClearanceToPropertyRequest);

    return res.status(200).json({
      success: true,
      stats: counts,
      chartData: [
        { name: 'Pending', count: counts.pending, color: '#F59E0B' },
        { name: 'Approved', count: counts.approved, color: '#10B981' },
        { name: 'Rejected', count: counts.rejected, color: '#EF4444' },
        { name: 'Completed', count: counts.completed, color: '#3B82F6' },
      ],
      recentRequests,
    });
  } catch (error) {
    console.error('Error fetching Property Dashboard Stats:', error);
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

/**
 * @desc    Get Filtered Property Clearance Requests (Screens 2 - 6)
 * @route   GET /api/property/requests
 * @access  Private (Property Officer)
 */
export const getClearanceRequests = async (req, res) => {
  try {
    const { status, search, department, page = 1, limit = 10 } = req.query;

    let requests = await Clearance.find({ 'approvals.deptHead.status': 'Approved' })
      .populate({ path: 'employeeId', populate: { path: 'userId', select: 'name email' } })
      .populate('departmentId', 'dep_name')
      .sort({ requestDate: -1 })
      .lean();

    requests = requests.map(mapClearanceToPropertyRequest);

    if (status && status !== 'All') {
      const normalizedStatus = status === 'Returned' ? 'Returned' : status;
      requests = requests.filter((reqItem) => {
        if (normalizedStatus === 'Returned') {
          return ['Returned', 'Rejected'].includes(reqItem.status);
        }
        return reqItem.status === normalizedStatus;
      });
    }

    if (department && department !== 'All Departments' && department !== '') {
      const deptFilter = department.toLowerCase();
      requests = requests.filter((reqItem) => (reqItem.department || 'n/a').toLowerCase().includes(deptFilter));
    }

    if (search && search.trim() !== '') {
      const searchLower = search.toLowerCase();
      requests = requests.filter(
        (reqItem) =>
          reqItem.employee?.name?.toLowerCase().includes(searchLower) ||
          reqItem.employeeCustomId?.toLowerCase().includes(searchLower) ||
          reqItem.department?.toLowerCase().includes(searchLower)
      );
    }

    const totalRecords = requests.length;
    const startIndex = (page - 1) * limit;
    const paginatedRequests = requests.slice(startIndex, startIndex + Number(limit));

    return res.status(200).json({
      success: true,
      count: totalRecords,
      totalPages: Math.ceil(totalRecords / limit),
      currentPage: Number(page),
      data: paginatedRequests,
    });
  } catch (error) {
    console.error('Error fetching Clearance Requests:', error);
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

/**
 * @desc    Get Single Property Clearance Details
 * @route   GET /api/property/requests/:id
 * @access  Private (Property Officer)
 */
export const getClearanceDetails = async (req, res) => {
  try {
    const clearance = await Clearance.findById(req.params.id)
      .populate({ path: 'employeeId', populate: { path: 'userId', select: 'name email' } })
      .populate('departmentId', 'dep_name')
      .lean();

    if (!clearance) {
      return res.status(404).json({ success: false, message: 'Property clearance request not found.' });
    }

    return res.status(200).json({
      success: true,
      clearance: {
        ...mapClearanceToPropertyRequest(clearance),
        employee: {
          _id: clearance.employeeId?._id,
          name: clearance.employeeId?.userId?.name || 'Unknown employee',
          employeeId: clearance.employeeId?.employeeId || 'N/A',
          designation: clearance.employeeId?.designation || 'Staff',
          department: clearance.departmentId?.dep_name || 'N/A',
          userId: clearance.employeeId?.userId || null,
          position: clearance.employeeId?.designation || 'Staff',
        },
      },
    });
  } catch (error) {
    console.error('Error fetching Property Clearance Details:', error);
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

/**
 * @desc    Process Property Clearance Decision (Approve, Return, Reject, Complete)
 * @route   POST /api/property/requests/:id/decision
 * @access  Private (Property Officer)
 */
export const processClearanceDecision = async (req, res) => {
  try {
    const { decision, comment, recordChecked } = req.body;
    if (!['Approved', 'Rejected', 'Returned', 'Completed', 'Draft'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Decision must be Approved, Returned, Rejected, Completed, or Draft.' });
    }

    const departmentHeadApproved = await Clearance.exists({
      _id: req.params.id,
      'approvals.deptHead.status': 'Approved',
    });
    if (!departmentHeadApproved) {
      return res.status(409).json({ success: false, message: 'Department Head approval is required before Property can process this request.' });
    }
    if (decision === 'Approved' && recordChecked !== true) {
      return res.status(409).json({ success: false, message: 'Check the property asset records before approving this request.' });
    }

    const update = { 'approvals.property.reason': comment || '' };
    if (decision !== 'Draft') {
      update['approvals.property.status'] = decision;
      update['approvals.property.approvedAt'] = new Date();
      update.overallStatus = decision === 'Approved' ? 'In Progress' : decision;
      update.status = decision === 'Returned' ? 'RETURNED' : decision;
    }

    const updatedClearance = await Clearance.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true });

    if (!updatedClearance) {
      return res.status(404).json({ success: false, message: 'Property clearance request not found.' });
    }

    if (decision === 'Draft') {
      return res.status(200).json({ success: true, message: 'Property clearance draft saved.', clearance: updatedClearance });
    }

    await ApprovalHistory.create({
      employeeName: updatedClearance.employeeId?.employeeId || 'N/A',
      department: updatedClearance.departmentId?.dep_name || 'N/A',
      approvedBy: req.user.name || 'Property Officer',
      action: decision,
      status: decision,
      remarks: comment || '',
    });

    await notifyEmployeeOfClearanceDecision({ clearance: updatedClearance, department: 'property', status: decision, reason: comment });

    return res.status(200).json({ success: true, message: `Request ${decision} successfully.`, clearance: updatedClearance });
  } catch (error) {
    console.error('Error processing Property Clearance Decision:', error);
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

/**
 * @desc    Get Approval History
 * @route   GET /api/property/history
 * @access  Private (Property Officer)
 */
export const getApprovalHistory = async (req, res) => {
  try {
    const history = await ApprovalHistory.find({ department: { $exists: true } }).sort({ date: -1, createdAt: -1 });
    return res.status(200).json({ success: true, history });
  } catch (error) {
    console.error('Error fetching Property Approval History:', error);
    return res.status(500).json({ success: true, history: [] });
  }
};

/**
 * @desc    Get Clearance Report
 * @route   GET /api/property/report
 * @access  Private (Property Officer)
 */
export const getClearanceReport = async (req, res) => {
  try {
    const clearances = await Clearance.find({ 'approvals.property.status': { $exists: true } }).lean();
    const stats = { total: clearances.length, pending: 0, approved: 0, rejected: 0, completed: 0 };

    clearances.forEach((clearance) => {
      const status = normalizePropertyStatus(clearance);
      if (status === 'Pending') stats.pending += 1;
      if (status === 'Approved') stats.approved += 1;
      if (status === 'Rejected') stats.rejected += 1;
      if (status === 'Completed') stats.completed += 1;
    });

    return res.status(200).json({
      success: true,
      report: stats,
    });
  } catch (error) {
    console.error('Error generating Property Clearance Report:', error);
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
};

export const getEmployeeAssetHistory = async (req, res) => {
  try {
    const requestedId = req.params.employeeId;
    let employeeId = requestedId;

    if (!mongoose.isValidObjectId(requestedId)) {
      const employee = await Employee.findOne({ employeeId: requestedId }).select('_id');
      if (!employee) {
        return res.status(404).json({ success: false, message: 'Employee not found.' });
      }
      employeeId = employee._id;
    }

    const assets = await Asset.find({ assignedTo: employeeId }).sort({ updatedAt: -1 });

    return res.status(200).json({
      success: true,
      data: assets.map((asset) => ({
        assetName: asset.assetName,
        assetType: asset.assetType,
        status: asset.status,
        assignedDate: asset.createdAt,
        returnedDate: asset.status === 'Returned' ? asset.updatedAt : null,
        serialNumber: asset.serialNumber,
        description: asset.description || '',
      })),
    });
  } catch (error) {
    console.error('Error fetching employee asset history:', error);
    return res.status(500).json({ success: false, message: 'Failed to load employee asset history.', error: error.message });
  }
};