import express from 'express';
import multer from 'multer';
import path from 'path';
import verifyUser from '../middleware/authmiddleware.js';
import { verifyRole } from '../middleware/roleMiddleware.js';
import AuditLog from '../models/AuditLog.js';
import { 
  getSettings, 
  getSystemInformation,
  updateUniversityInfo, 
  updateSystemSettings, 
  updateAdvancedSettings,
  backupDatabase, 
  changePassword 
  ,getSecurityOverview, sendTestEmail, sendTestSmsNotification, getEmailOverview, testEmailConnection
} from '../controllers/settingController.js';

// Multer storage for Logo Upload
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'public/uploads');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({ storage });
const router = express.Router();
const adminOnly = [verifyUser, verifyRole(['admin'])];

router.get('/', ...adminOnly, getSettings);
router.get('/system-information', ...adminOnly, getSystemInformation);
router.put('/university-info', ...adminOnly, upload.single('logo'), updateUniversityInfo);
router.put('/system-settings', ...adminOnly, updateSystemSettings);
router.put('/advanced-settings', ...adminOnly, updateAdvancedSettings);
router.post('/backup', ...adminOnly, backupDatabase);
router.put('/change-password', verifyUser, changePassword);
router.get('/security-overview', ...adminOnly, getSecurityOverview);
router.post('/email/test', ...adminOnly, sendTestEmail);
router.post('/sms/test', ...adminOnly, sendTestSmsNotification);
router.post('/email/connection-test', ...adminOnly, testEmailConnection);
router.get('/email/overview', ...adminOnly, getEmailOverview);

// 🔎 የኦዲት ሎግ መረጃዎችን ከትክክለኛው የዩዘር ስም እና ሪል ጋር አምጥቶ የሚያሳይ ሮውት
router.get('/audit-logs', ...adminOnly, async (req, res) => {
  try {
    const { search = '', user = '', role = '', action = '', module = '', status = '', from = '', to = '', page = 1, limit = 10 } = req.query;
    const query = {};
    if (search) query.$or = [{ userName: { $regex: search, $options: 'i' } }, { action: { $regex: search, $options: 'i' } }, { details: { $regex: search, $options: 'i' } }];
    if (user) query.userName = user;
    if (role) query.role = role;
    if (action) query.action = action;
    if (module) query.targetModule = module;
    if (status === 'Failed') query.action = { $regex: 'reject|fail', $options: 'i' };
    if (status === 'Warning') query.action = { $regex: 'return|warning', $options: 'i' };
    if (status === 'Success') query.$nor = [{ action: { $regex: 'reject|fail|return|warning', $options: 'i' } }];
    if (from || to) {
      query.createdAt = {};
      if (from) query.createdAt.$gte = new Date(`${from}T00:00:00.000Z`);
      if (to) query.createdAt.$lte = new Date(`${to}T23:59:59.999Z`);
    }
    const pageNumber = Math.max(Number(page) || 1, 1);
    const pageSize = Math.min(Math.max(Number(limit) || 10, 1), 100);
    const [logs, total] = await Promise.all([
      AuditLog.find(query)
      .populate('user', 'name email role')
      .sort({ createdAt: -1 })
      .skip((pageNumber - 1) * pageSize)
      .limit(pageSize),
      AuditLog.countDocuments(query)
    ]);
    const formattedLogs = logs.map((log) => ({ ...log.toObject(), status: /reject|fail/i.test(log.action) ? 'Failed' : /return|warning/i.test(log.action) ? 'Warning' : 'Success' }));
      
    return res.status(200).json({ success: true, logs: formattedLogs, total, page: pageNumber, pages: Math.ceil(total / pageSize) });
  } catch (error) {
    console.error('Error loading audit logs:', error);
    return res.status(500).json({ success: false, message: 'Failed to load audit logs' });
  }
});

export default router;