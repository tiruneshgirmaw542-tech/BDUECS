import express from 'express';
import {
  getAssets,
  getAssetById,
  createAsset,
  updateAsset,
  assignAsset,
  updateAssetStatus,
  deleteAsset,
  getAssetRequests,
  updateAssetRequest,
  getReturnRequests,
  inspectReturnRequest,
} from '../controllers/ictAssetController.js';
import verifyToken from '../middleware/authmiddleware.js';
import { verifyRole } from '../middleware/roleMiddleware.js';
import { upload } from '../middleware/multerMiddleware.js';

const router = express.Router();

router.use(verifyToken);
router.use(verifyRole(['ict_officer', 'admin']));

router.route('/')
  .get(getAssets)
  .post(upload.single('image'), createAsset);

router.get('/requests', getAssetRequests);
router.patch('/requests/:id/status', updateAssetRequest);
router.get('/return-requests', getReturnRequests);
router.put('/return-requests/:id/inspect', inspectReturnRequest);

router.route('/:id')
  .get(getAssetById)
  .put(updateAsset)
  .delete(deleteAsset);

router.patch('/:id/status', updateAssetStatus);
router.patch('/:id/assign', assignAsset);

export default router;