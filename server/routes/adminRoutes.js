import express from 'express';
import bcrypt from 'bcrypt';
import User from '../models/User.js';
import RolePermission from '../models/RolePermission.js';
import Clearance from '../models/Clearance.js';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import AuditLog from '../models/AuditLog.js';
import Notification from '../models/Notification.js';
import Certificate from '../models/Certificate.js';
import verifyUser from '../middleware/authmiddleware.js';
import { verifyRole } from '../middleware/roleMiddleware.js';

const router = express.Router();
const adminOnly = [verifyUser, verifyRole(['admin'])];

const canonicalRoleName = (roleName) => {
  const value = String(roleName || '').trim();
  const normalized = value.toLowerCase().replace(/[\s_-]+/g, '');
  return ['depthead', 'departmenthead'].includes(normalized) ? 'Department Head' : value;
};

router.get('/notifications', ...adminOnly, async (req, res) => {
  try {
    const [clearances, certificates, securityLogs] = await Promise.all([
      Clearance.find({ overallStatus: { $in: ['Pending Dept Head Approval', 'In Progress', 'Rejected'] } }).populate({ path: 'employeeId', populate: { path: 'userId', select: 'name' } }).sort({ updatedAt: -1 }).limit(30),
      Certificate.find().populate({ path: 'employeeId', populate: { path: 'userId', select: 'name' } }).sort({ createdAt: -1 }).limit(10),
      AuditLog.find().sort({ createdAt: -1 }).limit(30),
    ]);
    const events = [];
    for (const clearance of clearances) {
      const employeeName = clearance.employeeId?.userId?.name || 'Employee';
      const status = clearance.overallStatus;
      const title = status === 'Rejected' ? 'Clearance Returned' : status === 'Pending Dept Head Approval' ? 'Clearance Ready for Review' : 'Clearance In Progress';
      events.push({ title, message: `${employeeName}'s clearance is ${status.toLowerCase()}.`, link: `/admin-dashboard/clearance/${clearance._id}`, date: clearance.updatedAt, kind: status === 'Rejected' ? 'error' : status === 'In Progress' ? 'warning' : 'success', sourceId: `clearance-${clearance._id}-${status}` });
    }
    for (const certificate of certificates) {
      const employeeName = certificate.employeeId?.userId?.name || 'Employee';
      events.push({ title: 'Certificate Generated', message: `Certificate ${certificate.certificateNo} was generated for ${employeeName}.`, link: `/admin-dashboard/certificates/${certificate._id}`, date: certificate.createdAt, kind: 'success', sourceId: `certificate-${certificate._id}` });
    }
    for (const log of securityLogs) {
      const isFailure = /fail|reject|error|denied/i.test(`${log.action} ${log.details}`);
      const isWarning = /return|pending|warning/i.test(`${log.action} ${log.details}`);
      events.push({
        title: log.targetModule ? `${log.targetModule} Activity` : 'System Activity',
        message: `${log.userName || 'System'}: ${log.details}`,
        link: log.targetModule === 'Security' ? '/admin-dashboard/settings' : '/admin-dashboard/audit-log',
        date: log.createdAt,
        kind: isFailure ? 'error' : isWarning ? 'warning' : 'success',
        sourceId: `audit-${log._id}`,
        skipExternalDelivery: ['Email', 'SMS'].includes(log.targetModule),
      });
    }
    for (const event of events) {
      await Notification.updateOne(
        { recipient: req.user._id, title: event.title, message: event.message },
        { $set: { link: event.link, kind: event.kind }, $setOnInsert: { recipient: req.user._id, title: event.title, message: event.message, createdAt: event.date, skipExternalDelivery: event.skipExternalDelivery || false } },
        { upsert: true }
      );
    }
    const notifications = (await Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(50).lean()).map((notification) => {
      if (notification.link?.startsWith('/admin-dashboard/')) return notification;
      const text = `${notification.title} ${notification.message}`.toLowerCase();
      const link = text.includes('certificate') ? '/admin-dashboard/certificates' : text.includes('clearance') ? '/admin-dashboard/clearance' : text.includes('system') || text.includes('configuration') ? '/admin-dashboard/settings' : '/admin-dashboard/notifications';
      return { ...notification, link };
    });
    return res.status(200).json({ success: true, unreadCount: notifications.filter((item) => !item.isRead).length, notifications });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// ============ ADMIN DASHBOARD STATISTICS ============

// Get Dashboard Statistics
router.get('/stats', ...adminOnly, async (req, res) => {
  try {
    const [totalEmployees, totalDepartments, clearances] = await Promise.all([
      Employee.countDocuments(),
      Department.countDocuments({ status: { $ne: 'Inactive' } }),
      Clearance.find().select('overallStatus status requestDate createdAt approvals').lean(),
    ]);

    const normalizeStatus = (clearance) => {
      const rawStatus = String(clearance.overallStatus || clearance.status || 'Pending Dept Head Approval').trim();
      const normalized = {
        PENDING_DEPARTMENT_HEAD: 'Pending Dept Head Approval',
        DEPARTMENT_HEAD_APPROVED: 'In Progress',
        IN_PROGRESS: 'In Progress',
        COMPLETED: 'Completed',
        REJECTED: 'Rejected',
        RETURNED: 'Returned',
        Approved: 'Approved',
      };

      return normalized[rawStatus] || rawStatus || 'Pending Dept Head Approval';
    };

    const statusCounts = clearances.reduce((counts, clearance) => {
      const status = normalizeStatus(clearance);
      counts[status] = (counts[status] || 0) + 1;
      return counts;
    }, {});

    const pendingStatuses = ['Pending Dept Head Approval', 'Pending'];
    const pendingClearances = clearances.filter((item) => pendingStatuses.includes(normalizeStatus(item))).length;
    const approvedClearances = clearances.filter((item) => ['Approved', 'In Progress'].includes(normalizeStatus(item))).length;
    const rejectedClearances = clearances.filter((item) => ['Rejected', 'Returned'].includes(normalizeStatus(item))).length;
    const completedClearances = clearances.filter((item) => normalizeStatus(item) === 'Completed').length;

    // Calculate trend (simplified - comparing this month to last month)
    const currentDate = new Date();
    const lastMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
    const thisMonthStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
    const todayStart = new Date(currentDate.getFullYear(), currentDate.getMonth(), currentDate.getDate());

    const lastMonthClearances = clearances.filter(({ requestDate }) => requestDate >= lastMonthStart && requestDate < thisMonthStart).length;
    const thisMonthClearances = clearances.filter(({ requestDate }) => requestDate >= thisMonthStart).length;
    const [lastMonthEmployees, thisMonthEmployees, lastMonthDepartments, thisMonthDepartments] = await Promise.all([
      Employee.countDocuments({ createdAt: { $gte: lastMonthStart, $lt: thisMonthStart } }),
      Employee.countDocuments({ createdAt: { $gte: thisMonthStart } }),
      Department.countDocuments({ createdAt: { $gte: lastMonthStart, $lt: thisMonthStart } }),
      Department.countDocuments({ createdAt: { $gte: thisMonthStart } }),
    ]);
    const calculateTrend = (current, previous) => previous > 0 ? Math.round(((current - previous) / previous) * 100) : 0;
    const todayRequests = clearances.filter(({ requestDate }) => requestDate >= todayStart).length;
    const overdueRequests = clearances.filter((item) => item.requestDate < new Date(currentDate.getTime() - 14 * 86400000) && !['Completed', 'COMPLETED'].includes(normalizeStatus(item))).length;
    const awaitingDepartmentAction = clearances.filter((item) => ['Pending Dept Head Approval', 'PENDING_DEPARTMENT_HEAD'].includes(normalizeStatus(item))).length;
    const awaitingHrApproval = clearances.filter((item) => ['In Progress', 'IN_PROGRESS'].includes(normalizeStatus(item)) && item.approvals?.hr?.status !== 'Approved').length;
    const completedWithDuration = clearances.filter((item) => ['Completed', 'COMPLETED'].includes(normalizeStatus(item)) && item.requestDate && item.updatedAt);
    const averageProcessingDays = completedWithDuration.length
      ? Math.round((completedWithDuration.reduce((sum, item) => sum + (new Date(item.updatedAt) - new Date(item.requestDate)) / 86400000, 0) / completedWithDuration.length) * 10) / 10
      : 0;
    const approvalStages = [['Department Head', 'deptHead'], ['Library', 'library'], ['Finance', 'finance'], ['Property', 'property'], ['ICT', 'ict'], ['HR', 'hr']];
    const departmentProgress = approvalStages.map(([label, key]) => {
      const approved = clearances.filter((item) => ['Approved', 'Completed'].includes(item.approvals?.[key]?.status)).length;
      return [label, clearances.length ? Math.round((approved / clearances.length) * 100) : 0];
    });

    const trend = lastMonthClearances > 0 
      ? Math.round(((thisMonthClearances - lastMonthClearances) / lastMonthClearances) * 100)
      : 0;
    const trendForStatuses = (statuses) => {
      const previous = clearances.filter((item) => statuses.includes(normalizeStatus(item)) && item.requestDate >= lastMonthStart && item.requestDate < thisMonthStart).length;
      const current = clearances.filter((item) => statuses.includes(normalizeStatus(item)) && item.requestDate >= thisMonthStart).length;
      return previous > 0 ? Math.round(((current - previous) / previous) * 100) : 0;
    };

    res.status(200).json({
      success: true,
      data: {
        totalEmployees,
        totalDepartments,
        pendingClearances,
        approvedClearances,
        rejectedClearances,
        completedClearances,
        clearanceStats: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
        trend,
        employeeTrend: calculateTrend(thisMonthEmployees, lastMonthEmployees),
        departmentTrend: calculateTrend(thisMonthDepartments, lastMonthDepartments),
        clearanceTrends: {
          pending: trendForStatuses(pendingStatuses),
          approved: trendForStatuses(['Completed', 'COMPLETED']),
          rejected: trendForStatuses(['Rejected', 'REJECTED']),
          completed: trendForStatuses(['Completed', 'COMPLETED']),
        },
        todayRequests,
        overdueRequests,
        awaitingDepartmentAction,
        awaitingHrApproval,
        averageProcessingDays,
        departmentProgress,
      }
    });
  } catch (error) {
    console.error('Stats error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get Recent Activities
router.get('/activities', ...adminOnly, async (req, res) => {
  try {
    const activities = await AuditLog.find()
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('user', 'name email')
      .lean();

    const formattedActivities = activities.map(activity => ({
      _id: activity._id,
      userName: activity.userName,
      action: activity.action,
      details: activity.details,
      targetModule: activity.targetModule,
      timestamp: activity.createdAt,
      role: activity.role
    }));

    res.status(200).json({ success: true, activities: formattedActivities });
  } catch (error) {
    console.error('Activities error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ============ EXISTING ENDPOINTS ============
router.get('/users', ...adminOnly, async (req, res) => {
  try {
    const users = await User.find().populate('department');
    res.status(200).json({ success: true, users });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 2. አድሚኑ አዲስ ዩዘር ለመመዝገብ
router.post('/users/create', ...adminOnly, async (req, res) => {
  try {
    const { name, username, email, password, role, status } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'User already exists with this email.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const normalizedRole = role ? String(role).trim() : null;
    const newUser = new User({
      name,
      username: username || email.split('@')[0],
      email,
      password: hashedPassword,
      role: normalizedRole,
      status: normalizedRole === 'employee' ? 'PENDING' : (status || 'ACTIVE'),
      permissions: []
    });

    await newUser.save();
    res.status(201).json({ success: true, message: 'User created successfully', user: newUser });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// 3. ሁሉንም ሮሎች እና ፈቃዶች ለማምጣት
router.get('/roles', ...adminOnly, async (req, res) => {
  try {
    const roles = await RolePermission.find();
    res.status(200).json({ success: true, roles });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Create a role with an initially empty permissions matrix.
router.post('/roles', ...adminOnly, async (req, res) => {
  try {
    const { roleName, roleCode, description, department, status, permissions } = req.body;
    const normalizedName = canonicalRoleName(roleName);
    if (!normalizedName) {
      return res.status(400).json({ success: false, message: 'Role name is required.' });
    }

    const role = await RolePermission.create({
      roleName: normalizedName,
      roleCode: String(roleCode || '').trim().toUpperCase(),
      description: String(description || '').trim(),
      department: String(department || '').trim(),
      status: status === 'Inactive' ? 'Inactive' : 'Active',
      permissions: permissions || {},
    });
    return res.status(201).json({ success: true, role });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'A role with this name already exists.' });
    }
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/roles/:id', ...adminOnly, async (req, res) => {
  try {
    const { roleName, roleCode, description, department, status } = req.body;
    const role = await RolePermission.findByIdAndUpdate(
      req.params.id,
      {
        roleName: canonicalRoleName(roleName),
        roleCode: String(roleCode || '').trim().toUpperCase(),
        description: String(description || '').trim(),
        department: String(department || '').trim(),
        status: status === 'Inactive' ? 'Inactive' : 'Active',
      },
      { new: true, runValidators: true }
    );
    if (!role) return res.status(404).json({ success: false, message: 'Role not found.' });
    return res.status(200).json({ success: true, role });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'A role with this name already exists.' });
    return res.status(500).json({ success: false, message: error.message });
  }
});

router.delete('/roles/:id', ...adminOnly, async (req, res) => {
  try {
    const role = await RolePermission.findByIdAndDelete(req.params.id);
    if (!role) return res.status(404).json({ success: false, message: 'Role not found.' });
    return res.status(200).json({ success: true, message: 'Role deleted successfully.' });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
});

// 4. የሮል ፈቃዶችን ለማዘመን (Permissions Matrix update)
router.put('/roles/permissions/:roleName', ...adminOnly, async (req, res) => {
  try {
    const { permissions } = req.body;
    const roleName = canonicalRoleName(req.params.roleName);

    const updatedRole = await RolePermission.findOneAndUpdate(
      { roleName },
      { permissions },
      { new: true, upsert: true }
    );

    const effectivePermissions = Object.entries(permissions || {}).flatMap(([module, actions]) =>
      Object.entries(actions || {}).filter(([, enabled]) => enabled).map(([action]) => `${module}:${action}`)
    );
    if (effectivePermissions.length > 0) {
      await User.updateMany(
        { role: roleName },
        { $set: { permissions: effectivePermissions, status: 'ACTIVE' } }
      );
    }

    res.status(200).json({ success: true, message: 'Permissions updated successfully', role: updatedRole });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;