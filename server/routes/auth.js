import express from 'express';
import { rateLimit } from 'express-rate-limit';
import {
    login,
    requestPasswordResetOtp,
    resetPassword,
    verify,
    verifyPasswordResetOtp,
} from '../controllers/authController.js';
import authmiddleware from '../middleware/authmiddleware.js';

const router = express.Router();

export const createPasswordRecoveryRateLimit = (limit) => rateLimit({
    windowMs: 15 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => res.status(429).json({
        success: false,
        error: 'Too many recovery attempts. Please wait 15 minutes before trying again.',
        code: 'RATE_LIMITED',
    }),
});

router.post('/login', login);
router.post('/forgot-password', createPasswordRecoveryRateLimit(5), requestPasswordResetOtp);
router.post('/verify-reset-otp', createPasswordRecoveryRateLimit(10), verifyPasswordResetOtp);
router.post('/reset-password', createPasswordRecoveryRateLimit(5), resetPassword);
router.get('/verify', authmiddleware, verify);

export default router;