import express from 'express';
import { getMyProfile, getMyClearanceStatus, startClearance, resubmitClearance } from '../../controllers/employeeself/employeeSelfController.js';
import verifyToken from '../../middleware/authmiddleware.js';
import { verifyRole } from '../../middleware/roleMiddleware.js';
import { clearanceDocumentUpload } from '../../middleware/multerMiddleware.js';

const router = express.Router();

// የሚፈቀዱ የ Role አይነቶች (Capitalized እና Lowercase በሙሉ)
const allowedRoles = ['employee', 'Employee', 'staff', 'Staff', 'academic', 'academic_officer', 'academicofficer', 'admin', 'Admin'];

router.get('/profile', verifyToken, verifyRole(allowedRoles), getMyProfile);
router.get('/clearance-status', verifyToken, verifyRole(allowedRoles), getMyClearanceStatus);
router.post('/start-clearance', verifyToken, verifyRole(allowedRoles), clearanceDocumentUpload, startClearance);
router.post('/clearance/:id/resubmit', verifyToken, verifyRole(allowedRoles), resubmitClearance);

export default router;