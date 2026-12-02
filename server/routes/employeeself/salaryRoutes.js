import express from 'express';
import { addSalary, getMySalary } from '../../controllers/employeeself/salaryController.js';
import verifyToken from '../../middleware/authmiddleware.js';
import { verifyRole } from '../../middleware/roleMiddleware.js';

const router = express.Router();

const employeeRoles = ['employee', 'Employee', 'staff', 'Staff', 'admin', 'Admin'];

router.post('/add', verifyToken, verifyRole(['admin', 'Admin', 'hr', 'HR']), addSalary);
router.get('/my-salary', verifyToken, verifyRole(employeeRoles), getMySalary);

export default router;
