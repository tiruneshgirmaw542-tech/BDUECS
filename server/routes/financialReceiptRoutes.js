import express from 'express';
import verifyToken from '../middleware/authmiddleware.js';
import { verifyRole } from '../middleware/roleMiddleware.js';
import { financialReceiptUpload } from '../middleware/financialReceiptUpload.js';
import {
  getEmployeeFinancialRecords,
  getFinancialReceiptFile,
  getPendingFinancialReceipts,
  submitFinancialReceipt,
  verifyMaterialReturnReceipt,
  verifyFinancialReceiptWorkflow,
} from '../controllers/financialReceiptController.js';

const router = express.Router();
const financeOnly = verifyRole(['finance_officer', 'admin']);

router.get('/finance/records/employee/:id', verifyToken, verifyRole(['employee']), getEmployeeFinancialRecords);
router.post('/receipts/upload', verifyToken, verifyRole(['employee']), financialReceiptUpload.single('receipt'), submitFinancialReceipt);
router.get('/finance/payment-verifications', verifyToken, financeOnly, getPendingFinancialReceipts);
router.put('/finance/material-return-receipts/:id/verify', verifyToken, financeOnly, verifyMaterialReturnReceipt);
router.put('/finance/records/:id/verify', verifyToken, financeOnly, verifyFinancialReceiptWorkflow);
router.post('/finance/verify-payment', verifyToken, financeOnly, verifyFinancialReceiptWorkflow);
router.get('/finance/payment-receipts/:id/file', verifyToken, getFinancialReceiptFile);

export default router;