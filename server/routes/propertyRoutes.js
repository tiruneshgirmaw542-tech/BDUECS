import express from 'express';
import {
  getDashboardStats,
  getClearanceRequests,
  getEmployeeAssetHistory,
  getClearanceDetails,
  processClearanceDecision,
  getApprovalHistory,
  getClearanceReport,
} from '../controllers/propertyController.js';
import { getProfile } from '../controllers/profileController.js';
import { getUserNotifications } from '../controllers/notificationController.js';
import {
  getPropertyAssets,
  getPropertyAssetRequests,
  updatePropertyAssetRequest,
  assignPropertyAsset,
  getPropertyReturnRequests,
  inspectPropertyReturn,
  updatePropertyMaintenance,
  submitPropertyDisposal,
  approvePropertyDisposal,
} from '../controllers/propertyAssetController.js';
import verifyToken from '../middleware/authmiddleware.js';
import { verifyRole } from '../middleware/roleMiddleware.js';
import Asset from '../models/Asset.js';
import Employee from '../models/Employee.js';

const router = express.Router();

// Apply Authentication & Property Officer Role Guard to all routes
router.use(verifyToken);
router.use(verifyRole(['property_officer', 'admin']));

// Screen: My Profile
router.get('/profile', getProfile);

// Screen 1: Dashboard Home KPI Stats
router.get('/dashboard-stats', getDashboardStats);

// Screens 10-12: Asset Management (All, Assigned, Lost Assets)
router.get('/assets', async (req, res) => {
  try {
    const { status, search, employeeId } = req.query;
    let query = {};

    if (status && status !== 'All') {
      query.status = status;
    }

    if (search && search.trim() !== '') {
      query.$or = [
        { assetName: { $regex: search, $options: 'i' } },
        { name: { $regex: search, $options: 'i' } },
        { serialNumber: { $regex: search, $options: 'i' } }
      ];
    }

    if (employeeId && employeeId.trim() !== '') {
      const employee = await Employee.findOne({ employeeId: employeeId.trim() }).select('_id');
      query.assignedTo = employee?._id || null;
    }

    const assets = await Asset.find(query)
      .populate({
        path: 'assignedTo',
        select: 'employeeId userId department',
        populate: [
          { path: 'userId', select: 'name email' },
          { path: 'department', select: 'dep_name' },
        ],
      })
      .populate('department', 'dep_name');

    return res.status(200).json({
      success: true,
      count: assets.length,
      assets: assets
    });
  } catch (error) {
    console.error('Error fetching assets:', error);
    return res.status(500).json({ success: false, message: 'Server Error', error: error.message });
  }
});

router.get('/asset-register', getPropertyAssets);
router.get('/asset-requests', getPropertyAssetRequests);
router.put('/asset-requests/:id', updatePropertyAssetRequest);
router.post('/asset-assignments', assignPropertyAsset);
router.get('/return-requests', getPropertyReturnRequests);
router.put('/return-requests/:id/inspect', inspectPropertyReturn);
router.put('/assets/:id/maintenance', updatePropertyMaintenance);
router.post('/assets/:id/disposal', submitPropertyDisposal);
router.put('/assets/:id/disposal', approvePropertyDisposal);

// Screen: Notifications - **አዲስ የተጨመረ ራውት**
router.get('/notifications', getUserNotifications);

// Screens 2 - 6: Clearance Requests List (All, Pending, Approved, Rejected, Completed)
router.get('/requests', getClearanceRequests);
router.get('/employee-assets/:employeeId', getEmployeeAssetHistory);

// Screen 13: Single Clearance Request Details
router.get('/requests/:id', getClearanceDetails);

// Screen 13: Submit Approval / Rejection Decision
router.post('/requests/:id/decision', processClearanceDecision);

// Screen 15: Approval History Logs
router.get('/history', getApprovalHistory);

// Screen 17: Property Clearance Report Summary
router.get('/reports', getClearanceReport);

export default router;