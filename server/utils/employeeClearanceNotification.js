import Employee from '../models/Employee.js';
import Notification from '../models/Notification.js';
import { isNotificationEnabled, notificationEventForApproval } from './notificationPolicy.js';

const departmentNames = {
  deptHead: 'Department Head',
  finance: 'Finance',
  library: 'Library',
  property: 'Property',
  ict: 'ICT',
  academic: 'Academic',
  sport: 'Sport',
  hr: 'HR',
  admin: 'Administration',
};

export const notifyEmployeeOfClearanceDecision = async ({ clearance, department, status, reason = '' }) => {
  try {
    const normalizedStatus = String(status || '').trim();
    if (!['Approved', 'Rejected', 'Returned', 'Completed'].includes(normalizedStatus)) return;

    const event = notificationEventForApproval(normalizedStatus);
    if (!await isNotificationEnabled('employee', event)) return;

    let employee = clearance?.employeeId;
    const employeeRecordId = employee && typeof employee === 'object' ? employee._id : employee;
    if (!employee?.userId && employeeRecordId) {
      employee = await Employee.findById(employeeRecordId).select('userId').lean();
    }

    const recipient = employee?.userId?._id || employee?.userId;
    if (!recipient) {
      console.warn(`Employee notification skipped: no user account for clearance ${clearance?._id || 'unknown'}.`);
      return;
    }

    const departmentName = departmentNames[department] || String(department || 'Department');
    const resultText = normalizedStatus === 'Returned'
      ? 'returned for correction'
      : normalizedStatus.toLowerCase();
    const detail = String(reason || '').trim();

    await Notification.create({
      recipient,
      title: `${departmentName} clearance ${normalizedStatus.toLowerCase()}`,
      message: `Your ${departmentName} clearance was ${resultText}.${detail ? ` Reason: ${detail}` : ''}`,
      relatedClearance: clearance?._id || null,
      link: '/my-clearance',
      kind: ['Approved', 'Completed'].includes(normalizedStatus) ? 'success' : 'error',
    });
  } catch (error) {
    console.error('Unable to create employee clearance notification:', error.message);
  }
};