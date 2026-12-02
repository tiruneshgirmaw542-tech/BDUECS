import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import bcrypt from 'bcrypt';
import AuditLog from '../models/AuditLog.js';
import Setting from '../models/Setting.js';
import RolePermission from '../models/RolePermission.js';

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
        });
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

        const token = jwt.sign({ _id: user._id, role: user.role }, process.env.JWT_KEY, {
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

const verify = async (req, res) => {
    return res.status(200).json({ success: true, user: await buildAuthUser(req.user) });
};

export { login, verify };