import express from 'express';
import {
  getSummary,
  getClearanceRequests,
  getDeptHeadRequests,
  processApproval,
  approveDeptHeadRequest,
  rejectDeptHeadRequest,
  finalApproveClearance,
  getDeptEmployees,
  getDeptReport,
} from '../controllers/deptHeadController.js';
import verifyToken from '../middleware/authmiddleware.js';
import { verifyRole } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Endpoint: /api/dept-head/
// All endpoints require authentication and Department Head role
const deptHeadAuth = [verifyToken, verifyRole(['Department Head', 'admin'])];

router.get('/summary', deptHeadAuth, getSummary);
router.get('/clearances', deptHeadAuth, getClearanceRequests);
router.get('/requests', deptHeadAuth, getDeptHeadRequests);
router.post('/approval', deptHeadAuth, processApproval);
router.put('/approve/:requestId', deptHeadAuth, approveDeptHeadRequest);
router.put('/reject/:requestId', deptHeadAuth, rejectDeptHeadRequest);
router.put('/final-approve/:requestId', deptHeadAuth, finalApproveClearance);
router.get('/employees', deptHeadAuth, getDeptEmployees);
router.get('/reports/data', deptHeadAuth, getDeptReport);

export default router;