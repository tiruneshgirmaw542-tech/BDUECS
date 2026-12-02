import express from 'express';
import { getEmployeePersonalReport } from '../controllers/reportController.js';
import verifyToken from '../middleware/authmiddleware.js';
import { verifyRole } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.get('/my-stats', verifyToken, verifyRole(['employee']), getEmployeePersonalReport);

export default router;