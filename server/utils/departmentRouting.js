import Department from '../models/Department.js';
import User from '../models/User.js';
import Employee from '../models/Employee.js';

const departmentHeadRolePattern = /^(department head|department-head|department_head|departmenthead|dept head|dept-head|dept_head|depthead|head)$/i;
const activeStatusPattern = /^active$/i;
const isActiveHead = (user) => (
  Boolean(user)
  && departmentHeadRolePattern.test(user.role || '')
  && activeStatusPattern.test(user.status || '')
  && user.loginEnabled !== false
);

export const findDepartmentHead = async (departmentId) => {
  if (!departmentId) return null;

  const department = await Department.findById(departmentId).select('dep_head').lean();
  if (!department) return null;

  if (department.dep_head) {
    const assignedUser = await User.findById(department.dep_head).select('_id role status loginEnabled').lean();
    if (assignedUser) {
      if (isActiveHead(assignedUser)) {
        return assignedUser._id;
      }
    } else {
      // Older department records may store the Employee ID rather than the User ID.
      const assignedEmployee = await Employee.findById(department.dep_head)
        .populate({
          path: 'userId',
          match: { status: activeStatusPattern },
          select: '_id status',
        })
        .select('userId')
        .lean();

      if (assignedEmployee?.userId?._id) {
        const userId = assignedEmployee.userId._id;
        await Promise.all([
          Department.updateOne({ _id: departmentId }, { $set: { dep_head: userId } }),
          User.updateOne(
            { _id: userId },
            { $set: { department: departmentId, role: 'Department Head' } },
          ),
        ]);
        return userId;
      }

      await Department.updateOne({ _id: departmentId, dep_head: department.dep_head }, { $set: { dep_head: null } });
    }
  }

  const head = await User.findOne({
    department: departmentId,
    role: departmentHeadRolePattern,
    status: activeStatusPattern,
    loginEnabled: { $ne: false },
  }).select('_id').sort({ createdAt: 1 }).lean();

  if (head) return head._id;

  const departmentEmployees = await Employee.find({ department: departmentId })
    .select('userId')
    .sort({ createdAt: 1 })
    .lean();
  const employeeUserIds = departmentEmployees.map((employee) => employee.userId).filter(Boolean);
  const employeeHeads = await User.find({
    _id: { $in: employeeUserIds },
    role: departmentHeadRolePattern,
    status: activeStatusPattern,
    loginEnabled: { $ne: false },
  }).select('_id').lean();

  for (const employeeHead of employeeHeads) {
    const assignedElsewhere = await Department.exists({
      dep_head: employeeHead._id,
      _id: { $ne: departmentId },
    });
    if (assignedElsewhere) continue;

    await Promise.all([
      Department.updateOne({ _id: departmentId }, { $set: { dep_head: employeeHead._id } }),
      User.updateOne(
        { _id: employeeHead._id },
        { $set: { department: departmentId, role: 'Department Head' } },
      ),
    ]);
    return employeeHead._id;
  }

  return null;
};