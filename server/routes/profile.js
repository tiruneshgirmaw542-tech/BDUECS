import express from 'express';
import verifyUser from '../middleware/authmiddleware.js';
import { getProfile, updateProfile, updateProfilePhoto, updateSecuritySettings, getProfileOverview, updateNotificationPreferences } from '../controllers/profileController.js';
import { upload } from '../middleware/multerMiddleware.js';

const router = express.Router();

router.get('/', verifyUser, getProfile);
router.put('/update', verifyUser, updateProfile);
router.put('/photo', verifyUser, upload.single('profilePhoto'), updateProfilePhoto);
router.patch('/security', verifyUser, updateSecuritySettings);
router.get('/overview', verifyUser, getProfileOverview);
router.patch('/notification-preferences', verifyUser, updateNotificationPreferences);

export default router;