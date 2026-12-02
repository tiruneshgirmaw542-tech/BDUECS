import express from 'express';
import verifyUser from '../middleware/authmiddleware.js';
import { upload } from '../middleware/multerMiddleware.js';
import { verifyRole } from '../middleware/roleMiddleware.js';
import {
  getEmployeeMaterialData,
  createMaterialRequest,
  createReturnRequest,
  getAssignedMaterialsForEmployee,
  addAssignedMaterial,
  submitPaymentReceipt,
  verifyReturnRequest,
} from '../controllers/employeeMaterialController.js';

const router = express.Router();

const uploadPaymentReceipt = (req, res, next) => {
  upload.single('receipt')(req, res, (error) => {
    if (!error) return next();
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ success: false, error: 'Receipt file must be 10 MB or smaller.' });
    }
    if (error.name === 'MulterError' || error.message?.startsWith('Unsupported file type')) {
      return res.status(400).json({ success: false, error: error.message });
    }
    console.error('Error receiving payment receipt:', error);
    return res.status(500).json({ success: false, error: 'Unable to receive payment receipt.' });
  });
};

router.use(verifyUser);

router.get('/my-materials', getEmployeeMaterialData);
router.get('/my-materials/assigned', getAssignedMaterialsForEmployee);
router.post('/my-materials/requests', createMaterialRequest);
router.post('/my-materials/return-requests', createReturnRequest);
router.post('/my-materials/return-requests/:id/payment-receipt', uploadPaymentReceipt, submitPaymentReceipt);
router.put('/my-materials/return-requests/:id/verify', verifyRole(['property_officer', 'finance_officer', 'admin']), verifyReturnRequest);
router.post('/my-materials/assign', addAssignedMaterial);

export default router;
