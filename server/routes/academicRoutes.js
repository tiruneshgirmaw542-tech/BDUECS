import express from 'express';
import {
  getDashboardStats,
  getAllRequests,
  getRequestById,
  processDecision,
  getApprovalHistory,
  getAcademicReport,
} from '../controllers/academicController.js';
import verifyUser from '../middleware/authmiddleware.js';
import { verifyRole } from '../middleware/roleMiddleware.js';

const router = express.Router();

// All routes are protected for Academic Officer role
router.use(verifyUser);
router.use(verifyRole(['academic', 'academic_officer', 'academicofficer', 'admin']));

// Dashboard Stats (Screen 1)
router.get('/dashboard-stats', getDashboardStats);

// Academic Clearance Requests List (Screens 2 & 3)
router.get('/requests', getAllRequests);

// Single Clearance Request Detail (Screen 8)
router.get('/requests/:id', getRequestById);

// Submit Decision - Approve or Reject (Screen 8)
router.put('/decision/:id', processDecision);

// Approval History Logs (Screen 9)
router.get('/history', getApprovalHistory);

// Academic Clearance Report Summary (Screen 10)
router.get('/reports', getAcademicReport);

export default router;