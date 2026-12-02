import express from 'express';
import verifyToken from '../middleware/authmiddleware.js';
import { verifyRole } from '../middleware/roleMiddleware.js';
import { upload } from '../middleware/multerMiddleware.js';
import { 
  getDashboardStats, 
  getAllSalaries, 
  addSalary, 
  getSalaryDetails, 
  getSalaryHistory,
  getFinanceRequests, 
  getFinanceRequestDetails,
  sendFinanceReportToHR,
  saveFinanceDraft,
  processFinanceDecision, 
  getOutstandingPayments, 
  getFinancialLoans, 
  getFinanceEmployees,
  getFinancialRecords,
  createFinancialRecord,
  updateFinancialRecord,
  uploadFinancialReceipt,
  verifyFinancialReceipt,
  getApprovalHistory, 
  getSalaryReport 
} from '../controllers/financeController.js';
import { createFinanceRequest } from '../controllers/financeController.js';

const router = express.Router();
const financeOnly = verifyRole(['finance_officer', 'admin']);

// Dashboard & Stats (ሁለቱንም ስሞች ማካተት ፍሮንትኤንድ ኤረር እንዳይፈጥር ይጠቅማል)
router.get('/dashboard', getDashboardStats);
router.get('/dashboard-stats', getDashboardStats); // 🔴 ይህቺን መጨመር ግዴታ ነው

// Salary Management
router.get('/salaries', getAllSalaries);
router.post('/salaries', addSalary);
router.get('/salaries/:id/history', getSalaryHistory);
router.get('/salaries/:id', getSalaryDetails);

// Finance Requests & Decisions
router.post('/requests', verifyToken, upload.single('attachment'), createFinanceRequest);
router.get('/requests', getFinanceRequests);
router.get('/requests/:requestId', verifyToken, getFinanceRequestDetails);
router.patch('/requests/:requestId/decision', processFinanceDecision);
router.post('/reports/send-to-hr', verifyToken, sendFinanceReportToHR);
router.patch('/requests/:requestId/draft', verifyToken, saveFinanceDraft);

// Outstanding Payments & Loans
router.get('/outstanding-payments', verifyToken, financeOnly, getOutstandingPayments);
router.get('/loans', verifyToken, financeOnly, getFinancialLoans);
router.get('/employees', verifyToken, financeOnly, getFinanceEmployees);
router.get('/records', verifyToken, financeOnly, getFinancialRecords);
router.post('/records', verifyToken, financeOnly, createFinancialRecord);
router.put('/records/:id', verifyToken, financeOnly, updateFinancialRecord);
router.post('/records/:id/receipt', verifyToken, financeOnly, upload.single('receipt'), uploadFinancialReceipt);
router.patch('/records/:id/verify', verifyToken, financeOnly, verifyFinancialReceipt);

// Approval History & Reports
router.get('/approval-history', getApprovalHistory);
router.get('/reports/salary', getSalaryReport);

export default router;