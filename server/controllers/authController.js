import { createHash, randomBytes, randomInt } from 'node:crypto';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import bcrypt from 'bcrypt';
import AuditLog from '../models/AuditLog.js';
import Setting from '../models/Setting.js';
import RolePermission from '../models/RolePermission.js';
import { isSmsConfigured, sendPasswordResetOtpSms } from '../utils/notificationDelivery.js';

const PASSWORD_RESET_OTP_TTL_MS = 5 * 60 * 1000;
const PASSWORD_RESET_GRANT_TTL_MS = 10 * 60 * 1000;
const PASSWORD_RESET_OTP_COOLDOWN_MS = 60 * 1000;
const PASSWORD_RESET_MAX_OTP_ATTEMPTS = 5;

export const hashPasswordResetGrant = (token) => createHash('sha256').update(token).digest('hex');

export const getPasswordResetOtpExpiresAt = (now = Date.now()) => new Date(now + PASSWORD_RESET_OTP_TTL_MS);

export const getPasswordResetGrantExpiresAt = (now = Date.now()) => new Date(now + PASSWORD_RESET_GRANT_TTL_MS);

export const createPasswordResetOtp = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

export const createPasswordResetGrant = () => {
    const token = randomBytes(32).toString('hex');
    return { token, tokenHash: hashPasswordResetGrant(token) };
};

export const isValidPasswordResetOtp = (otp) => typeof otp === 'string' && /^\d{6}$/.test(otp);

export const isValidPasswordResetGrant = (token) => typeof token === 'string' && /^[a-f\d]{64}$/i.test(token);

export const passwordMeetsRequirements = (password, securitySettings = {}) => {
    const configuredMinimum = Number(securitySettings.minPasswordLength ?? 8);
    const minimumLength = Number.isFinite(configuredMinimum) && configuredMinimum > 0
        ? configuredMinimum
        : 8;
    if (typeof password !== 'string' || password.length < minimumLength) return false;
    return (securitySettings.requireUppercase === false || /[A-Z]/.test(password))
        && (securitySettings.requireLowercase === false || /[a-z]/.test(password))
        && (securitySettings.requireNumber === false || /\d/.test(password))
        && (securitySettings.requireSpecialCharacter === false || /[^A-Za-z0-9]/.test(password));
};

const findActivePasswordResetAccount = async (identifier) => {
    const escapedIdentifier = identifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const identifierPattern = new RegExp(`^${escapedIdentifier}$`, 'i');
    const activeAccount = {
        status: { $in: ['ACTIVE', 'Active'] },
        loginEnabled: { $ne: false },
    };

    let user = await User.findOne({
        ...activeAccount,
        $or: [
            { username: identifierPattern },
            { email: identifierPattern },
            { employeeId: identifierPattern },
        ],
    }).select('_id phone');
    let employee;

    if (!user) {
        employee = await Employee.findOne({ employeeId: identifierPattern })
            .select('userId phone')
            .lean();
        if (employee?.userId) {
            user = await User.findOne({ _id: employee.userId, ...activeAccount }).select('_id phone');
        }
    }

    if (user && !employee && !user.phone) {
        employee = await Employee.findOne({ userId: user._id }).select('phone').lean();
    }

    return {
        user,
        phone: user?.phone || employee?.phone || '',
    };
};

const normalizeRoleKey = (role) => String(role || '').trim().toLowerCase().replace(/[\s_-]+/g, '');

const canonicalRoleKey = (role) => {
    const roleKey = normalizeRoleKey(role);
    return roleKey === 'departmenthead' ? 'depthead' : roleKey;
};

const hasEnabledPermissions = (role) => {
    const permissions = role?.permissions instanceof Map
        ? Object.fromEntries(role.permissions)
        : role?.permissions || {};
    return Object.values(permissions).some((modulePermissions) =>
        Object.values(modulePermissions || {}).some(Boolean)
    );
};

const findRolePermission = async (role) => {
    const roleKey = canonicalRoleKey(role);
    if (!roleKey) return null;

    const exactRole = await RolePermission.findOne({ roleName: role }).lean();
    if (exactRole && hasEnabledPermissions(exactRole)) return exactRole;

    const roleRecords = await RolePermission.find().lean();
    const matchingRoles = roleRecords.filter((record) => canonicalRoleKey(record.roleName) === roleKey);
    return matchingRoles.find(hasEnabledPermissions) || exactRole || matchingRoles[0] || null;
};

const getProfileImageUrl = (profileImage) => {
    if (!profileImage || profileImage.startsWith('http') || profileImage.startsWith('data:')) {
        return profileImage || '';
    }

    const imagePath = profileImage.replace(/^\/+/, '');
    const port = process.env.PORT || 5008;
    return `http://localhost:${port}/${imagePath.startsWith('uploads/') ? imagePath : `uploads/${imagePath}`}`;
};

const getEffectivePermissions = async (user) => {
    if (Array.isArray(user.permissions) && user.permissions.length > 0) return user.permissions;
    const rolePermission = await findRolePermission(user.role);
    return Object.entries(rolePermission?.permissions || {}).flatMap(([module, actions]) =>
        Object.entries(actions || {}).filter(([, enabled]) => enabled).map(([action]) => `${module}:${action}`)
    );
};

const buildAuthUser = async (user) => {
    const employee = await Employee.findOne({ userId: user._id })
        .select('employeeId department phone dob gender')
        .populate('department', 'dep_name');
    const userDepartment = user.department
        ? await Department.findById(user.department).select('dep_name').lean()
        : null;
    const departmentName = employee?.department?.dep_name || userDepartment?.dep_name || '';
    return {
        _id: user._id,
        name: user.name,
        username: user.username,
        email: user.email,
        role: user.role,
        status: user.status,
        loginEnabled: user.loginEnabled,
        mustChangePassword: user.mustChangePassword,
        permissions: await getEffectivePermissions(user),
        employeeId: employee?.employeeId || null,
        phone: user.phone || employee?.phone || '',
        address: user.address,
        dateOfBirth: user.dateOfBirth || employee?.dob || null,
        gender: user.gender || employee?.gender || '',
        profileImage: getProfileImageUrl(user.profileImage),
        department: departmentName,
        departmentName,
    };
};

const hasConfiguredPermissions = async (user) => {
    if (Array.isArray(user.permissions) && user.permissions.length > 0) return true;
    if (user.role === 'admin') return true;
    if (user.role === 'employee') return true;
    if (!user.role) return false;

    const rolePermission = await findRolePermission(user.role);
    return hasEnabledPermissions(rolePermission);
};

const login = async (req, res) => {
    try {
        const identifier = String(req.body.email || req.body.username || '').replace(/\s+/g, '');
        const { password } = req.body;

        const user = await User.findOne({
            $or: [{ email: identifier }, { username: identifier }],
        }).select('+authTokenVersion');
        if (!user) {
            return res.status(404).json({ success: false, error: 'user not found' });
        }

        if (user.status !== 'ACTIVE' && user.status !== 'Active') {
            return res.status(403).json({ success: false, error: 'Your account is not active.' });
        }

        if (user.loginEnabled === false) {
            return res.status(403).json({ success: false, error: 'Login access is disabled for this account.' });
        }

        if (!user.role) {
            return res.status(403).json({ success: false, error: 'No role assigned to your account.' });
        }

        if (!(await hasConfiguredPermissions(user))) {
            return res.status(403).json({ success: false, error: 'Your permissions are not configured.' });
        }

        if (user.lockedUntil && user.lockedUntil > new Date()) {
            return res.status(423).json({ success: false, error: 'Account is temporarily locked' });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            const settings = await Setting.findOne();
            const maxAttempts = settings?.securitySettings?.maxLoginAttempts || 5;
            const failedAttempts = (user.failedLoginAttempts || 0) + 1;
            const shouldLock = failedAttempts >= maxAttempts;
            const lockedUntil = shouldLock
                ? new Date(Date.now() + (settings?.securitySettings?.accountLockDuration || 15) * 60 * 1000)
                : null;
            await User.updateOne({ _id: user._id }, { $set: { failedLoginAttempts: shouldLock ? 0 : failedAttempts, lockedUntil } });
            await AuditLog.create({ user: user._id, userName: user.name, role: user.role, action: shouldLock ? 'ACCOUNT_LOCKED' : 'LOGIN_FAILED', targetModule: 'Security', details: shouldLock ? 'Account locked after too many failed login attempts' : 'Invalid password', ipAddress: req.ip });
            return res.status(401).json({ success: false, error: 'wrong password' });
        }

        // Update only the login timestamp so legacy records are not revalidated.
        await User.updateOne({ _id: user._id }, { $set: { lastLogin: new Date(), failedLoginAttempts: 0, lockedUntil: null } });
        await AuditLog.create({ user: user._id, userName: user.name, role: user.role, action: 'LOGIN_SUCCESS', targetModule: 'Security', details: 'Successful login', ipAddress: req.ip });

        const token = jwt.sign({
            _id: user._id,
            role: user.role,
            tokenVersion: user.authTokenVersion || 0,
        }, process.env.JWT_KEY, {
            expiresIn: '10d',
        });

        return res.status(200).json({
            success: true,
            token,
            user: await buildAuthUser(user),
        });
    } catch (error) {
        return res.status(500).json({ success: false, error: error.message });
    }
};

const requestPasswordResetOtp = async (req, res) => {
    const identifier = String(req.body?.identifier || '').trim();
    const language = req.body?.language === 'am' ? 'am' : 'en';
    if (!identifier || identifier.length > 100) {
        return res.status(400).json({
            success: false,
            error: 'Enter a valid Employee ID or username.',
            code: 'INVALID_IDENTIFIER',
        });
    }

    if (!isSmsConfigured()) {
        return res.status(503).json({
            success: false,
            error: 'SMS password recovery is not configured. Contact the ICT Directorate.',
            code: 'SMS_NOT_CONFIGURED',
        });
    }

    try {
        const { user, phone } = await findActivePasswordResetAccount(identifier);
        if (user && phone) {
            const otp = createPasswordResetOtp();
            const otpHash = await bcrypt.hash(otp, 10);
            const now = new Date();
            const resetRequest = await User.findOneAndUpdate(
                {
                    _id: user._id,
                    status: { $in: ['ACTIVE', 'Active'] },
                    loginEnabled: { $ne: false },
                    $or: [
                        { passwordResetOtpRequestedAt: null },
                        { passwordResetOtpRequestedAt: { $lt: new Date(now.getTime() - PASSWORD_RESET_OTP_COOLDOWN_MS) } },
                    ],
                },
                {
                    $set: {
                        passwordResetOtpHash: otpHash,
                        passwordResetOtpExpires: getPasswordResetOtpExpiresAt(now.getTime()),
                        passwordResetOtpAttempts: 0,
                        passwordResetOtpRequestedAt: now,
                    },
                    $unset: {
                        passwordResetGrantHash: 1,
                        passwordResetGrantExpires: 1,
                        passwordResetTokenHash: 1,
                        passwordResetExpires: 1,
                    },
                },
                { new: false },
            );

            if (resetRequest) {
                try {
                    await sendPasswordResetOtpSms(phone, otp, language);
                } catch (error) {
                    try {
                        await User.updateOne(
                            { _id: user._id, passwordResetOtpHash: otpHash },
                            {
                                $unset: {
                                    passwordResetOtpHash: 1,
                                    passwordResetOtpExpires: 1,
                                    passwordResetOtpAttempts: 1,
                                },
                            },
                        );
                    } catch (cleanupError) {
                        console.error('Password reset OTP cleanup failed.', cleanupError.code || cleanupError.name || 'UNKNOWN');
                    }
                    console.error('Password reset SMS delivery failed.', error.code || error.name || 'UNKNOWN');
                }
            }
        }

        return res.status(202).json({
            success: true,
            message: language === 'am'
                ? 'ንቁ መለያ ከተገኘ የማረጋገጫ ኮድ ወደተመዘገበው ስልክ ይላካል። ኮዱ በ5 ደቂቃ ውስጥ ጊዜው ያልፋል። ካልደረሰ ከICT ጋር ይገናኙ።'
                : 'If an active account matches, a verification code will be sent to its registered phone. The code expires in 5 minutes. Contact ICT if it does not arrive.',
        });
    } catch (error) {
        console.error('Password reset OTP request failed.', error.code || error.name || 'UNKNOWN');
        return res.status(500).json({
            success: false,
            error: 'Unable to process the password recovery request right now.',
            code: 'PASSWORD_RECOVERY_UNAVAILABLE',
        });
    }
};

const verifyPasswordResetOtp = async (req, res) => {
    const identifier = String(req.body?.identifier || '').trim();
    const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim() : '';
    const language = req.body?.language === 'am' ? 'am' : 'en';
    const invalidOtpResponse = () => res.status(400).json({
        success: false,
        error: language === 'am'
            ? 'ኮዱ ትክክል አይደለም ወይም ጊዜው አልፏል። አዲስ ኮድ ይጠይቁ።'
            : 'The code is invalid or expired. Request a new code.',
        code: 'OTP_INVALID',
    });

    if (!identifier || identifier.length > 100 || !isValidPasswordResetOtp(otp)) {
        return invalidOtpResponse();
    }

    try {
        const { user } = await findActivePasswordResetAccount(identifier);
        if (!user) return invalidOtpResponse();

        const otpUser = await User.findById(user._id)
            .select('+passwordResetOtpHash +passwordResetOtpExpires +passwordResetOtpAttempts');
        const attempts = Number(otpUser?.passwordResetOtpAttempts || 0);
        const now = new Date();
        if (
            !otpUser?.passwordResetOtpHash
            || !otpUser.passwordResetOtpExpires
            || otpUser.passwordResetOtpExpires <= now
            || attempts >= PASSWORD_RESET_MAX_OTP_ATTEMPTS
        ) {
            return invalidOtpResponse();
        }

        const otpMatches = await bcrypt.compare(otp, otpUser.passwordResetOtpHash);
        if (!otpMatches) {
            const nextAttempts = attempts + 1;
            const failureUpdate = nextAttempts >= PASSWORD_RESET_MAX_OTP_ATTEMPTS
                ? {
                    $set: { passwordResetOtpAttempts: nextAttempts },
                    $unset: { passwordResetOtpHash: 1, passwordResetOtpExpires: 1 },
                }
                : { $inc: { passwordResetOtpAttempts: 1 } };
            await User.updateOne(
                {
                    _id: user._id,
                    passwordResetOtpHash: otpUser.passwordResetOtpHash,
                    passwordResetOtpAttempts: attempts,
                    passwordResetOtpExpires: { $gt: now },
                    status: { $in: ['ACTIVE', 'Active'] },
                    loginEnabled: { $ne: false },
                },
                failureUpdate,
            );
            return invalidOtpResponse();
        }

        const grant = createPasswordResetGrant();
        const verifiedUser = await User.findOneAndUpdate(
            {
                _id: user._id,
                passwordResetOtpHash: otpUser.passwordResetOtpHash,
                passwordResetOtpExpires: { $gt: now },
                passwordResetOtpAttempts: attempts,
                status: { $in: ['ACTIVE', 'Active'] },
                loginEnabled: { $ne: false },
            },
            {
                $set: {
                    passwordResetGrantHash: grant.tokenHash,
                    passwordResetGrantExpires: getPasswordResetGrantExpiresAt(now.getTime()),
                },
                $unset: {
                    passwordResetOtpHash: 1,
                    passwordResetOtpExpires: 1,
                    passwordResetOtpAttempts: 1,
                },
            },
            { new: false },
        );
        if (!verifiedUser) return invalidOtpResponse();

        return res.status(200).json({
            success: true,
            resetToken: grant.token,
            message: language === 'am' ? 'ስልኩ ተረጋግጧል። አዲስ የይለፍ ቃል ያዘጋጁ።' : 'Phone verified. Set a new password.',
        });
    } catch (error) {
        console.error('Password reset OTP verification failed.', error.code || error.name || 'UNKNOWN');
        return res.status(500).json({
            success: false,
            error: 'Unable to verify the code right now.',
            code: 'OTP_VERIFICATION_UNAVAILABLE',
        });
    }
};

const resetPassword = async (req, res) => {
    const resetToken = typeof req.body?.resetToken === 'string' ? req.body.resetToken.trim() : '';
    const password = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
    const language = req.body?.language === 'am' ? 'am' : 'en';

    if (!isValidPasswordResetGrant(resetToken)) {
        return res.status(400).json({
            success: false,
            error: 'The verification session is invalid or expired. Request a new code.',
            code: 'RESET_GRANT_INVALID',
        });
    }

    try {
        const settings = await Setting.findOne().select('securitySettings').lean();
        const securitySettings = settings?.securitySettings || {};
        if (password.length > 128 || !passwordMeetsRequirements(password, securitySettings)) {
            return res.status(400).json({
                success: false,
                error: 'The new password does not meet the system security requirements.',
                code: 'PASSWORD_POLICY',
            });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.findOneAndUpdate(
            {
                passwordResetGrantHash: hashPasswordResetGrant(resetToken),
                passwordResetGrantExpires: { $gt: new Date() },
                status: { $in: ['ACTIVE', 'Active'] },
                loginEnabled: { $ne: false },
            },
            {
                $set: {
                    password: hashedPassword,
                    failedLoginAttempts: 0,
                    lockedUntil: null,
                    mustChangePassword: false,
                },
                $inc: { authTokenVersion: 1 },
                $unset: {
                    passwordResetGrantHash: 1,
                    passwordResetGrantExpires: 1,
                    passwordResetOtpHash: 1,
                    passwordResetOtpExpires: 1,
                    passwordResetOtpAttempts: 1,
                    passwordResetOtpRequestedAt: 1,
                    passwordResetTokenHash: 1,
                    passwordResetExpires: 1,
                    passwordResetRequestedAt: 1,
                },
            },
            { new: true, runValidators: true },
        );

        if (!user) {
            return res.status(400).json({
                success: false,
                error: 'The verification session is invalid or expired. Request a new code.',
                code: 'RESET_GRANT_INVALID',
            });
        }

        return res.status(200).json({
            success: true,
            message: language === 'am' ? 'የይለፍ ቃልዎ ተቀይሯል። እባክዎ ይግቡ።' : 'Your password has been reset. Please sign in.',
        });
    } catch (error) {
        console.error('Password reset failed.', error.code || error.name || 'UNKNOWN');
        return res.status(500).json({
            success: false,
            error: 'Unable to reset the password right now.',
            code: 'PASSWORD_RESET_UNAVAILABLE',
        });
    }
};

const verify = async (req, res) => {
    return res.status(200).json({ success: true, user: await buildAuthUser(req.user) });
};

export { login, requestPasswordResetOtp, resetPassword, verify, verifyPasswordResetOtp };