import express from 'express';
import {
  getAllClearanceRequests,
  getClearanceById,
  createClearanceRequest,
  verifyHardware,
  verifyAccountAccess,
  updateClearanceStatus,
} from '../controllers/ictClearanceController.js';
import verifyToken from '../middleware/authmiddleware.js';
import { verifyRole } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(verifyToken);
router.use(verifyRole(['ict_officer', 'admin']));

router.route('/')
  .get(getAllClearanceRequests)
  .post(createClearanceRequest);

router.route('/:id')
  .get(getClearanceById);

router.patch('/:id/hardware-verify', verifyHardware);
router.patch('/:id/account-verify', verifyAccountAccess);
router.patch('/:id/status', updateClearanceStatus);

export default router;