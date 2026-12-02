import ICTAsset from '../models/ICTAsset.js';
import Clearance from '../models/Clearance.js';
import { notifyEmployeeOfClearanceDecision } from '../utils/employeeClearanceNotification.js';

// @desc    Get all ICT clearance requests (Filtered by status/search)
// @route   GET /api/ict/clearance
// @access  Private (ICT Officer, Admin)
export const getAllClearanceRequests = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    let clearanceRequests = await Clearance.find({
      'approvals.deptHead.status': 'Approved',
      ...(status && status !== 'All' ? { 'approvals.ict.status': status } : {}),
    })
      .populate({
        path: 'employeeId',
        populate: { path: 'userId', select: 'name email' },
      })
      .populate('departmentId', 'dep_name')
      .sort({ createdAt: -1 });

    const employeeIds = clearanceRequests.map((request) => request.employeeId?._id).filter(Boolean);
    const assignedAssets = await ICTAsset.find({ assignedTo: { $in: employeeIds } }).lean();
    const assetsByEmployee = assignedAssets.reduce((result, asset) => {
      const employeeKey = String(asset.assignedTo);
      result[employeeKey] = result[employeeKey] || [];
      result[employeeKey].push(asset);
      return result;
    }, {});

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      clearanceRequests = clearanceRequests.filter(
        (reqItem) =>
          reqItem.employeeId &&
          (searchRegex.test(reqItem.employeeId.userId?.name || '') ||
            searchRegex.test(reqItem.employeeId.employeeId || '') ||
            searchRegex.test(reqItem.departmentId?.dep_name || ''))
      );
    }

    res.status(200).json({
      success: true,
      count: clearanceRequests.length,
      data: clearanceRequests.map((request) => ({
        ...request.toObject(),
        employee: {
          name: request.employeeId?.userId?.name || 'N/A',
          employeeId: request.employeeId?.employeeId || 'N/A',
          email: request.employeeId?.userId?.email || 'N/A',
          phone: request.employeeId?.phone || request.employeeId?.userId?.phone || '',
          position: request.employeeId?.position || request.employeeId?.designation || '',
          designation: request.employeeId?.designation || request.employeeId?.position || '',
          campus: request.employeeId?.campus || 'N/A',
        },
        department: request.departmentId?.dep_name || 'N/A',
        campus: request.employeeId?.campus || 'N/A',
        status: request.approvals?.ict?.status || 'Pending',
        assets: assetsByEmployee[String(request.employeeId?._id)] || [],
        assetStatus: (assetsByEmployee[String(request.employeeId?._id)] || []).map((asset) => ({
          name: asset.assetName,
          type: asset.deviceType,
          status: asset.status,
          serialNumber: asset.serialNumber,
        })),
      })),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error retrieving clearance requests',
      error: error.message,
    });
  }
};

// @desc    Get clearance request by ID
// @route   GET /api/ict/clearance/:id
// @access  Private (ICT Officer, Admin)
export const getClearanceById = async (req, res) => {
  try {
    const clearance = await Clearance.findById(req.params.id)
      .populate({ path: 'employeeId', populate: { path: 'userId', select: 'name email' } })
      .populate('departmentId', 'dep_name');

    if (!clearance) {
      return res.status(404).json({ success: false, message: 'Clearance record not found' });
    }
    if (clearance.approvals?.deptHead?.status !== 'Approved') {
      return res.status(409).json({ success: false, message: 'Department Head approval is required before ICT can process this request.' });
    }

    clearance.approvals = clearance.approvals || {};
    clearance.approvals.ict = clearance.approvals.ict || { status: 'Pending', reason: '' };

    const assignedAssets = await ICTAsset.find({ assignedTo: clearance.employeeId._id });

    res.status(200).json({
      success: true,
      data: {
        clearance,
        assignedAssets,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching clearance request', error: error.message });
  }
};

// @desc    Initiate new ICT Clearance request
// @route   POST /api/ict/clearance
// @access  Private (Employee, Admin, ICT Officer)
export const createClearanceRequest = async (req, res) => {
  try {
    const { employeeId } = req.body;

    const existingPending = await Clearance.findOne({
      employeeId,
      'approvals.ict.status': { $in: ['Pending', 'In Progress'] },
    });

    if (existingPending) {
      return res.status(400).json({
        success: false,
        message: 'Active clearance request already exists for this employee',
      });
    }

    const newClearance = existingPending || await Clearance.findOne({ employeeId }).sort({ createdAt: -1 });

    if (!newClearance) {
      return res.status(404).json({ success: false, message: 'Shared clearance request not found' });
    }

    res.status(201).json({
      success: true,
      message: 'ICT clearance request initiated',
      data: newClearance,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Failed to initiate clearance', error: error.message });
  }
};

// @desc    Verify Hardware Assets for Clearance
// @route   PATCH /api/ict/clearance/:id/hardware-verify
// @access  Private (ICT Officer, Admin)
export const verifyHardware = async (req, res) => {
  try {
    const { isVerified, notes, recordChecked, noOutstandingObligation } = req.body;

    const clearance = await Clearance.findById(req.params.id);
    if (!clearance) {
      return res.status(404).json({ success: false, message: 'Clearance record not found' });
    }

    clearance.approvals = clearance.approvals || {};
    clearance.approvals.ict = clearance.approvals.ict || { status: 'Pending', reason: '' };

    clearance.approvals.ict.reason = notes || '';
    clearance.approvals.ict.approvedAt = isVerified ? new Date() : null;
    clearance.approvals.ict.status = 'Pending';
    clearance.approvals.ict.hardwareVerified = Boolean(isVerified);
    if (recordChecked !== undefined) clearance.approvals.ict.recordChecked = Boolean(recordChecked);
    if (noOutstandingObligation !== undefined) clearance.approvals.ict.noOutstandingObligation = Boolean(noOutstandingObligation);

    await clearance.save();

    res.status(200).json({
      success: true,
      message: 'Hardware verification status updated',
      data: clearance,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Verification failed', error: error.message });
  }
};

// @desc    Verify/Revoke Account Access for Clearance
// @route   PATCH /api/ict/clearance/:id/account-verify
// @access  Private (ICT Officer, Admin)
export const verifyAccountAccess = async (req, res) => {
  try {
    const { isRevoked, notes } = req.body;

    const clearance = await Clearance.findById(req.params.id);
    if (!clearance) {
      return res.status(404).json({ success: false, message: 'Clearance record not found' });
    }

    clearance.approvals = clearance.approvals || {};
    clearance.approvals.ict = clearance.approvals.ict || { status: 'Pending', reason: '' };

    clearance.approvals.ict.reason = notes || '';
    clearance.approvals.ict.approvedAt = isRevoked ? new Date() : null;
    clearance.approvals.ict.status = 'Pending';
    clearance.approvals.ict.accountAccessRevoked = Boolean(isRevoked);

    await clearance.save();

    res.status(200).json({
      success: true,
      message: 'Account access clearance status updated',
      data: clearance,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Account verification failed', error: error.message });
  }
};

// @desc    Final Approval / Rejection of ICT Clearance
// @route   PATCH /api/ict/clearance/:id/status
// @access  Private (ICT Officer, Admin)
export const updateClearanceStatus = async (req, res) => {
  try {
    const { status, comments, recordChecked, noOutstandingObligation } = req.body;

    if (!['Approved', 'Rejected', 'Returned'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid clearance status provided' });
    }

    const clearance = await Clearance.findById(req.params.id);
    if (!clearance) {
      return res.status(404).json({ success: false, message: 'Clearance record not found' });
    }

    if (status === 'Approved' && (!recordChecked || !noOutstandingObligation)) {
      return res.status(400).json({ success: false, message: 'Confirm the record check and no outstanding obligation before approval.' });
    }

    clearance.approvals.ict.status = status;
    clearance.approvals.ict.reason = comments || '';
    clearance.approvals.ict.approvedAt = new Date();
    clearance.approvals.ict.recordChecked = Boolean(recordChecked);
    clearance.approvals.ict.noOutstandingObligation = Boolean(noOutstandingObligation);
    if (status === 'Rejected' || status === 'Returned') {
      clearance.status = status === 'Returned' ? 'RETURNED' : 'Rejected';
      clearance.overallStatus = status === 'Returned' ? 'Returned' : 'Rejected';
    } else if (status === 'Approved') {
      clearance.status = 'In Progress';
      clearance.overallStatus = 'In Progress';
    }

    await clearance.save();
    await notifyEmployeeOfClearanceDecision({ clearance, department: 'ict', status, reason: comments });

    res.status(200).json({
      success: true,
      message: `ICT Clearance status successfully updated to ${status}`,
      data: clearance,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: 'Status update failed', error: error.message });
  }
};