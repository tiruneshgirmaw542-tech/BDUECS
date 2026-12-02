import FinanceRequest from '../models/FinanceRequest.js';
import Employee from '../models/Employee.js';
import Clearance from '../models/Clearance.js';
import FinancialClearance from '../models/FinancialClearance.js';
import ApprovalHistory from '../models/ApprovalHistory.js';
import AuditLog from '../models/AuditLog.js';
import Salary from '../models/employeeself/Salary.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { notifyEmployeeOfClearanceDecision } from '../utils/employeeClearanceNotification.js';

// Utility for creating audit trails
const logAudit = async (req, action, details) => {
  try {
    await AuditLog.create({
      user: req.user?._id || null,
      userName: req.user?.name || 'Finance Officer',
      role: req.user?.role || 'Finance Officer',
      action,
      details,
      ipAddress: req.ip
    });
  } catch (err) {
    console.error('Audit Log Error:', err);
  }
};

// ========================================================
// 1. DASHBOARD & OVERVIEW
// ========================================================
export const getDashboardStats = async (req, res) => {
  try {
    const totalRequests = await Clearance.countDocuments();
    const pendingRequests = await Clearance.countDocuments({ 'approvals.finance.status': 'Pending' });
    const approvedRequests = await Clearance.countDocuments({ 'approvals.finance.status': 'Approved' });
    const rejectedRequests = await Clearance.countDocuments({ 'approvals.finance.status': 'Rejected' });
    const completedRequests = await Clearance.countDocuments({ 'approvals.finance.status': 'Completed' });
    const inProgressRequests = await Clearance.countDocuments({ overallStatus: 'In Progress' });
    const returnedRequests = await Clearance.countDocuments({ 'approvals.finance.status': 'Returned' });
    const financialRecords = await FinancialClearance.find().select('recordType amount paymentAmount outstandingAmount paymentStatus loanAmount paidAmount balance loanStatus type');
    const financialSummary = financialRecords.reduce((summary, record) => {
      const outstanding = record.recordType === 'Loan'
        ? Number(record.balance ?? Math.max(Number(record.loanAmount || 0) - Number(record.paidAmount || 0), 0))
        : ['Paid', 'Waived'].includes(record.paymentStatus) ? 0 : Number(record.outstandingAmount ?? Math.max(Number(record.amount || 0) - Number(record.paymentAmount || 0), 0));
      const cleared = record.recordType === 'Loan' ? Number(record.paidAmount || 0) : Number(record.paymentAmount || 0);
      summary.outstanding += outstanding;
      summary.cleared += cleared;
      if (record.recordType === 'Loan') summary.loans += outstanding;
      else if (String(record.type || '').toLowerCase().includes('advance')) summary.advances += outstanding;
      else summary.other += outstanding;
      return summary;
    }, { outstanding: 0, cleared: 0, advances: 0, loans: 0, other: 0 });

    const recentClearances = await Clearance.find()
      .populate({
        path: 'employeeId',
        populate: { path: 'userId', select: 'name email' },
      })
      .populate('departmentId', 'dep_name')
      .sort({ createdAt: -1 })
      .limit(5);

    const recentRequests = recentClearances.map((clearance) => ({
      _id: clearance._id,
      employeeName: clearance.employeeId?.userId?.name || 'Unknown employee',
      empId: clearance.employeeId?.employeeId || 'N/A',
      department: clearance.departmentId?.dep_name || 'N/A',
      requestDate: clearance.requestDate,
      status: clearance.approvals?.finance?.status || 'Pending',
    }));

    return res.status(200).json({
      success: true,
      stats: {
        total: totalRequests,
        pending: pendingRequests,
        approved: approvedRequests,
        rejected: rejectedRequests,
        completed: completedRequests,
        inProgress: inProgressRequests,
        returned: returnedRequests,
        financialSummary,
      },
      recentRequests
    });
  } catch (error) {
    console.error("Error in getDashboardStats:", error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

// ========================================================
// 2. SALARY MANAGEMENT
// ========================================================
export const getAllSalaries = async (req, res) => {
  try {
    const { search, page = 1, limit = 10 } = req.query;
    const employeeQuery = search
      ? await Employee.find({ employeeId: { $regex: search, $options: 'i' } }).select('_id')
      : [];
    const query = search && employeeQuery.length ? { employeeId: { $in: employeeQuery.map((employee) => employee._id) } } : {};
    const pageNum = Number(page);
    const limitNum = Number(limit);
    const total = await Salary.countDocuments(query);
    const salaries = await Salary.find(query)
      .populate({
        path: 'employeeId',
        populate: [
          { path: 'userId', select: 'name email profileImage' },
          { path: 'department', select: 'dep_name' },
        ],
      })
      .sort({ payDate: -1 });

    const filteredSalaries = search
      ? salaries.filter((salary) => salary.employeeId?.userId?.name?.toLowerCase().includes(search.toLowerCase()))
      : salaries;

    const formattedSalaries = filteredSalaries.slice((pageNum - 1) * limitNum, pageNum * limitNum).map((salary) => ({
      _id: salary._id,
      employeeName: salary.employeeId?.userId?.name || 'N/A',
      empId: salary.employeeId?.employeeId || 'N/A',
      department: salary.employeeId?.department?.dep_name || 'N/A',
      position: salary.employeeId?.designation || 'N/A',
      basicSalary: salary.basicSalary,
      allowances: salary.allowance,
      deductions: salary.deductions,
      netSalary: salary.netSalary,
      payDate: salary.payDate,
      status: 'Paid',
    }));

    res.status(200).json({ success: true, total: filteredSalaries.length, pages: Math.ceil(filteredSalaries.length / limitNum) || 1, page: pageNum, salaries: formattedSalaries });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const addSalary = async (req, res) => {
  try {
    const { employeeId, basicSalary, allowance, allowances, deductions, payDate, effectiveDate } = req.body;
    const netSalary = Number(basicSalary) + Number(allowance || allowances || 0) - Number(deductions || 0);

    const salary = await Salary.create({
      employeeId,
      basicSalary,
      allowance: allowance || allowances || 0,
      deductions,
      netSalary,
      payDate: payDate || effectiveDate || new Date()
    });

    await logAudit(req, 'ADD_SALARY', `Added salary breakdown for employee ID: ${employeeId}`);

    res.status(201).json({ success: true, message: 'Salary created successfully', salary });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

export const getSalaryDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const salary = await Salary.findById(id).populate({
      path: 'employeeId',
      populate: [
        { path: 'userId', select: 'name email profileImage' },
        { path: 'department', select: 'dep_name' },
      ],
    });

    if (!salary) {
      return res.status(404).json({ success: false, message: 'Salary record not found' });
    }

    res.status(200).json({ success: true, salary });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========================================================
// 3. FINANCE REQUESTS & DECISIONS (በፔጂኔሽን የተስተካከለ)
// ========================================================
export const createFinanceRequest = async (req, res) => {
  try {
    const { employeeId, reason } = req.body;
    const authenticatedUserId = req.user?._id || req.user?.id;
    const employeeQuery = employeeId
      ? { _id: employeeId }
      : { userId: authenticatedUserId };

    if (!reason || !String(reason).trim()) {
      return res.status(400).json({ success: false, message: 'A finance request reason is required.' });
    }

    const employee = await Employee.findOne(employeeQuery)
      .populate('userId', 'name')
      .populate('department', 'dep_name');

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee record not found.' });
    }

    const financeRequest = await FinanceRequest.create({
      employee: employee._id,
      employeeName: employee.userId?.name || 'Unknown employee',
      empId: employee.employeeId,
      department: employee.department?.dep_name || 'Unassigned',
      reason: String(reason).trim(),
      attachmentPath: req.file ? `/uploads/${req.file.filename}` : null,
      attachmentOriginalName: req.file?.originalname || null,
      attachmentMimeType: req.file?.mimetype || null,
    });

    return res.status(201).json({
      success: true,
      message: 'Finance request submitted successfully.',
      data: financeRequest,
    });
  } catch (error) {
    console.error('Create finance request error:', error);
    return res.status(400).json({ success: false, message: 'Failed to create finance request.', error: error.message });
  }
};

export const getFinanceRequests = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;
    const query = { 'approvals.deptHead.status': 'Approved' };

    if (status && status.toLowerCase() !== 'all') {
      query['approvals.finance.status'] = status;
    }

    if (search) {
      query.$or = [
        { reason: { $regex: search, $options: 'i' } },
      ];
    }

    const pageNum = parseInt(page, 10);
    const limitNum = parseInt(limit, 10);
    const skip = (pageNum - 1) * limitNum;

    // ጠቅላላ መረጃው ምን ያህል እንደሆነ መቁጠር
    const total = await Clearance.countDocuments(query);

    // ገደብ (limit እና skip) በመጠቀም የተወሰኑ ሰዎችን ብቻ በገጽ ማምጣት
    const clearances = await Clearance.find(query)
      .populate({
        path: 'employeeId',
        populate: { path: 'userId', select: 'name email' },
      })
      .populate('departmentId', 'dep_name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum);

    const requests = clearances.map((clearance) => ({
      _id: clearance._id,
      employeeName: clearance.employeeId?.userId?.name || clearance.employeeId?.name || 'Unknown employee',
      empId: clearance.employeeId?.employeeId || 'N/A',
      department: clearance.departmentId?.dep_name || clearance.department || 'N/A',
      reason: clearance.reason,
      requestDate: clearance.requestDate,
      status: clearance.approvals?.finance?.status || 'Pending',
    }));

    res.status(200).json({ 
      success: true, 
      total,
      pages: Math.ceil(total / limitNum) || 1,
      currentPage: pageNum,
      count: requests.length, 
      requests 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const processFinanceDecision = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { decision, comment, recordChecked, noOutstandingObligation } = req.body;

    if (!['Approved', 'Rejected', 'Completed'].includes(decision)) {
      return res.status(400).json({ success: false, message: 'Invalid finance request decision.' });
    }

    if (decision === 'Approved' && (!recordChecked || !noOutstandingObligation)) {
      return res.status(400).json({ success: false, message: 'Confirm the record check and no outstanding obligation before approval.' });
    }

    const departmentHeadApproved = await Clearance.exists({
      _id: requestId,
      'approvals.deptHead.status': 'Approved',
    });
    if (!departmentHeadApproved) {
      return res.status(409).json({ success: false, message: 'Department Head approval is required before Finance can process this request.' });
    }

    const clearance = await Clearance.findByIdAndUpdate(
      requestId,
      {
        $set: {
          'approvals.finance.status': decision,
          'approvals.finance.approvedAt': new Date(),
          'approvals.finance.reason': comment || '',
          'approvals.finance.recordChecked': Boolean(recordChecked),
          'approvals.finance.noOutstandingObligation': Boolean(noOutstandingObligation),
        },
      },
      { new: true, runValidators: true }
    );
    
    if (!clearance) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }

    await clearance.populate({
      path: 'employeeId',
      populate: [
        { path: 'userId', select: 'name' },
        { path: 'department', select: 'dep_name' },
      ],
    });

    try {
      await ApprovalHistory.create({
        employeeName: clearance.employeeId?.userId?.name || 'Finance clearance request',
        department: clearance.employeeId?.department?.dep_name || 'Finance',
        approvedBy: req.user?.name || 'Finance Officer',
        action: decision,
        date: new Date(),
        status: decision
      });
    } catch (historyError) {
      console.error('Finance approval history error:', historyError);
    }

    await logAudit(req, 'PROCESS_DECISION', `Set finance clearance status to ${decision} for request ID: ${requestId}`);
    await notifyEmployeeOfClearanceDecision({ clearance, department: 'finance', status: decision, reason: comment });

    res.status(200).json({ success: true, message: `Request ${decision} successfully`, financeReq: clearance });
  } catch (error) {
    console.error("Error in processFinanceDecision:", error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========================================================
// 4. OUTSTANDING PAYMENTS & LOANS
// ========================================================
export const getOutstandingPayments = async (req, res) => {
  try {
    const payments = await FinancialClearance.find({ recordType: 'Outstanding Payment' })
      .populate({
        path: 'employee',
        select: 'employeeId department userId type description amount dueDate paymentStatus',
        populate: { path: 'userId', select: 'name email' },
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: payments.length, payments });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getFinancialLoans = async (req, res) => {
  try {
    const loans = await FinancialClearance.find({ recordType: 'Loan' })
      .populate({
        path: 'employee',
        select: 'employeeId department userId',
        populate: { path: 'userId', select: 'name email' },
      })
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: loans.length, loans });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// ========================================================
// 5. APPROVAL HISTORY & REPORTS
// ========================================================
export const getApprovalHistory = async (req, res) => {
  try {
    const history = await ApprovalHistory.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSalaryReport = async (req, res) => {
  try {
    const { fromDate, toDate, department, campus, status, clearanceType, employee } = req.query;
    const query = {};

    if (fromDate || toDate) {
      query.requestDate = {};
      if (fromDate) query.requestDate.$gte = new Date(`${fromDate}T00:00:00.000Z`);
      if (toDate) query.requestDate.$lte = new Date(`${toDate}T23:59:59.999Z`);
    }

    const clearances = await Clearance.find(query)
      .populate({
        path: 'employeeId',
        populate: [
          { path: 'userId', select: 'name email' },
          { path: 'department', select: 'dep_name' },
        ],
      })
      .populate('departmentId', 'dep_name')
      .sort({ requestDate: -1 });

    const financialRecords = await FinancialClearance.find()
      .populate({ path: 'employee', select: 'employeeId userId', populate: { path: 'userId', select: 'name' } });

    const balancesByEmployee = new Map();
    const obligationsByType = { 'Salary Advance': 0, 'Loan Balance': 0, Other: 0 };
    financialRecords.forEach((record) => {
      const employeeId = String(record.employee?._id || record.employee || '');
      const amount = record.recordType === 'Loan'
        ? Number(record.balance ?? Math.max(Number(record.loanAmount || 0) - Number(record.paidAmount || 0), 0))
        : ['Paid', 'Waived'].includes(record.paymentStatus) ? 0 : Number(record.outstandingAmount ?? Math.max(Number(record.amount || 0) - Number(record.paymentAmount || 0), 0));
      balancesByEmployee.set(employeeId, (balancesByEmployee.get(employeeId) || 0) + amount);

      if (record.recordType === 'Loan') obligationsByType['Loan Balance'] += amount;
      else if (String(record.type || '').toLowerCase().includes('salary')) obligationsByType['Salary Advance'] += amount;
      else obligationsByType.Other += amount;
    });

    const matches = clearances.filter((clearance) => {
      const currentStatus = clearance.approvals?.finance?.status || 'Pending';
      const employeeName = clearance.employeeId?.userId?.name || clearance.employeeId?.name || '';
      const departmentName = clearance.departmentId?.dep_name || clearance.employeeId?.department?.dep_name || clearance.department || '';
      const campusName = clearance.employeeId?.campus || '';
      const type = clearance.clearanceType || clearance.type || clearance.reason || 'General';
      return (!status || status === 'All Status' || currentStatus === status)
        && (!department || department === 'All Departments' || departmentName === department)
        && (!campus || campus === 'All Campuses' || campusName === campus)
        && (!clearanceType || clearanceType === 'All Types' || type === clearanceType)
        && (!employee || `${employeeName} ${clearance.employeeId?.employeeId || ''}`.toLowerCase().includes(employee.toLowerCase()));
    });

    const reportData = matches.map((clearance) => {
      const employeeRecord = clearance.employeeId;
      const currentStatus = clearance.approvals?.finance?.status || 'Pending';
      const departmentName = clearance.departmentId?.dep_name || employeeRecord?.department?.dep_name || clearance.department || 'N/A';
      const campusName = employeeRecord?.campus || 'N/A';
      const type = clearance.clearanceType || clearance.type || clearance.reason || 'General';
      return {
        _id: clearance._id,
        requestId: `CLR-${String(clearance._id).slice(-8).toUpperCase()}`,
        employeeId: employeeRecord?.employeeId || 'N/A',
        employeeName: employeeRecord?.userId?.name || employeeRecord?.name || 'Unknown employee',
        department: departmentName,
        campus: campusName,
        reason: clearance.reason || 'N/A',
        clearanceType: type,
        submittedDate: clearance.requestDate,
        verificationDate: clearance.approvals?.finance?.approvedAt || null,
        financeOfficer: clearance.approvals?.finance?.approvedBy || null,
        status: currentStatus,
        outstandingAmount: balancesByEmployee.get(String(employeeRecord?._id || '')) || 0,
        remarks: clearance.approvals?.finance?.reason || clearance.remarks || '',
      };
    });

    const counts = reportData.reduce((result, item) => {
      result[item.status] = (result[item.status] || 0) + 1;
      return result;
    }, {});
    const trend = Array.from({ length: 14 }, (_, index) => {
      const date = new Date();
      date.setHours(0, 0, 0, 0);
      date.setDate(date.getDate() - (13 - index));
      const nextDate = new Date(date);
      nextDate.setDate(nextDate.getDate() + 1);
      return {
        label: date.toLocaleDateString('en-US', { day: '2-digit', month: 'short' }),
        count: reportData.filter((item) => {
          const submittedDate = new Date(item.submittedDate);
          return submittedDate >= date && submittedDate < nextDate;
        }).length,
      };
    });

    res.status(200).json({
      success: true,
      count: reportData.length,
      reportData,
      departments: [...new Set(reportData.map((item) => item.department).filter(Boolean))].sort(),
      campuses: [...new Set(reportData.map((item) => item.campus).filter((item) => item && item !== 'N/A'))].sort(),
      clearanceTypes: [...new Set(reportData.map((item) => item.clearanceType).filter(Boolean))].sort(),
      summary: {
        total: reportData.length,
        pending: counts.Pending || 0,
        approved: counts.Approved || 0,
        rejected: counts.Rejected || 0,
        returned: counts.Returned || 0,
        totalOutstanding: reportData.reduce((sum, item) => sum + item.outstandingAmount, 0),
        totalClearedAmount: financialRecords.reduce((sum, record) => sum + Number(record.paidAmount || 0), 0),
      },
      trend,
      obligationsByType,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSalaryHistory = async (req, res) => {
  try {
    const salary = await Salary.findById(req.params.id).select('employeeId');
    if (!salary) return res.status(404).json({ success: false, message: 'Salary record not found' });
    const history = await Salary.find({ employeeId: salary.employeeId }).sort({ payDate: -1 }).populate({
      path: 'employeeId', populate: { path: 'userId', select: 'name' },
    });
    res.status(200).json({ success: true, history: history.map((item) => ({
      _id: item._id, salaryMonth: item.payDate, basicSalary: item.basicSalary,
      allowances: item.allowance, deductions: item.deductions, netSalary: item.netSalary,
      paymentStatus: 'Paid', changedDate: item.updatedAt,
    })) });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const saveFinanceDraft = async (req, res) => {
  try {
    const { comment = '', recordChecked = false, noOutstandingObligation = false } = req.body;
    const clearance = await Clearance.findByIdAndUpdate(
      req.params.requestId,
      { $set: {
        'approvals.finance.reason': comment,
        'approvals.finance.recordChecked': Boolean(recordChecked),
        'approvals.finance.noOutstandingObligation': Boolean(noOutstandingObligation),
      } },
      { new: true, runValidators: true },
    );
    if (!clearance) return res.status(404).json({ success: false, message: 'Finance request not found.' });
    return res.status(200).json({ success: true, message: 'Finance verification draft saved.', clearance });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getFinanceRequestDetails = async (req, res) => {
  try {
    const clearance = await Clearance.findById(req.params.requestId)
      .populate({
        path: 'employeeId',
        populate: [
          { path: 'userId', select: 'name email' },
          { path: 'department', select: 'dep_name' },
        ],
      })
      .populate('departmentId', 'dep_name');

    if (!clearance) return res.status(404).json({ success: false, message: 'Finance request not found.' });

    const employee = clearance.employeeId;
    const financialRecords = await FinancialClearance.find({ employee: employee?._id });
    const obligations = financialRecords.map((record) => ({
      item: record.recordType === 'Loan' ? record.loanType || 'Loan / Deduction' : record.type || 'Other Financial Obligation',
      amount: record.recordType === 'Loan'
        ? Number(record.balance ?? Math.max(Number(record.loanAmount || 0) - Number(record.paidAmount || 0), 0))
        : record.paymentStatus === 'Paid' ? 0 : Number(record.amount || 0),
      status: record.recordType === 'Loan' ? record.loanStatus : record.paymentStatus,
      remarks: record.description || '',
    }));
    const totalOutstanding = obligations.reduce((sum, record) => sum + record.amount, 0);

    return res.status(200).json({
      success: true,
      request: {
        _id: clearance._id,
        requestId: `CLR-${String(clearance._id).slice(-8).toUpperCase()}`,
        employeeId: employee?.employeeId || 'N/A',
        employeeName: employee?.userId?.name || 'Unknown employee',
        email: employee?.userId?.email || '',
        department: clearance.departmentId?.dep_name || employee?.department?.dep_name || 'N/A',
        campus: employee?.campus || 'N/A',
        position: employee?.designation || 'N/A',
        reason: clearance.reason,
        requestDate: clearance.requestDate,
        status: clearance.approvals?.finance?.status || 'Pending',
        financeReason: clearance.approvals?.finance?.reason || '',
        recordChecked: Boolean(clearance.approvals?.finance?.recordChecked),
        noOutstandingObligation: Boolean(clearance.approvals?.finance?.noOutstandingObligation),
        verificationDate: clearance.approvals?.finance?.approvedAt || null,
        obligations,
        totalOutstanding,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const sendFinanceReportToHR = async (req, res) => {
  try {
    const clearance = await Clearance.findById(req.body.clearanceId).populate({
      path: 'employeeId',
      populate: { path: 'userId', select: 'name' },
    });
    if (!clearance) return res.status(404).json({ success: false, message: 'Finance clearance not found.' });
    const hrOfficers = await User.find({ role: { $regex: /^hr(?:[_ ]?officer)?$/i } }).select('_id');
    if (!hrOfficers.length) return res.status(404).json({ success: false, message: 'No HR officers are available to receive this report.' });

    const employeeName = clearance.employeeId?.userId?.name || clearance.employeeId?.employeeId || 'employee';
    await Notification.insertMany(hrOfficers.map((officer) => ({
      recipient: officer._id,
      title: 'Finance clearance ready for HR',
      message: `The approved finance clearance for ${employeeName} is ready for HR review.`,
      relatedClearance: clearance._id,
      link: `/hr/clearance/${clearance._id}`,
      kind: 'info',
      targetRole: 'hr',
    })));
    await logAudit(req, 'SEND_FINANCE_REPORT_TO_HR', `Sent approved finance clearance ${clearance._id} to HR.`);
    return res.status(200).json({ success: true, message: 'Finance report sent to HR successfully.' });
  } catch (error) {
    console.error('Send finance report to HR error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getFinancialRecords = async (req, res) => {
  try {
    const records = await FinancialClearance.find({ recordType: 'Outstanding Payment' })
      .populate({ path: 'employee', populate: [{ path: 'userId', select: 'name email' }, { path: 'department', select: 'dep_name' }] })
      .populate('verifiedBy', 'name email').sort({ createdAt: -1 });
    return res.json({ success: true, records });
  } catch (error) { return res.status(500).json({ success: false, message: 'Unable to load financial records.', error: error.message }); }
};

const financialRecordTypes = ['Salary Advance', 'Loan', 'Fine', 'Penalty', 'Asset Damage', 'Other'];
const financialStatuses = ['Outstanding', 'Paid', 'Partially Paid', 'Waived', 'Pending'];
const MAX_FINANCIAL_AMOUNT = 1000000000;

export const getFinanceEmployees = async (req, res) => {
  try {
    const employees = await Employee.find({})
      .select('_id employeeId userId department')
      .populate('userId', 'name email')
      .populate('department', 'dep_name');
    return res.json({ success: true, employees });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to load employees for financial records.', error: error.message });
  }
};

const validateFinancialRecord = async (payload, currentId = null) => {
  const { employee, department, type, description, amount, recordDate, dueDate, paymentStatus, receiptNumber, paymentDate, paymentAmount, notes, waiverReason } = payload;
  const errors = {};
  if (!employee) errors.employee = 'Please select an employee.';
  if (!department?.trim()) errors.department = 'Employee department could not be determined.';
  if (!financialRecordTypes.includes(type)) errors.type = 'Please select a record type.';
  if (!description?.trim()) errors.description = 'Description is required.';
  else if (description.trim().length < 3) errors.description = 'Description must contain at least 3 characters.';
  else if (description.trim().length > 500) errors.description = 'Description cannot exceed 500 characters.';
  const numericAmount = Number(amount);
  if (amount === '' || amount === undefined) errors.amount = 'Amount is required.';
  else if (!Number.isFinite(numericAmount)) errors.amount = 'Please enter a valid amount.';
  else if (numericAmount <= 0) errors.amount = 'Amount must be greater than 0.';
  else if (numericAmount > MAX_FINANCIAL_AMOUNT) errors.amount = 'Amount cannot exceed 1,000,000,000 ETB.';
  else if (Math.round(numericAmount * 100) !== numericAmount * 100) errors.amount = 'Amount cannot have more than 2 decimal places.';
  if (!recordDate || Number.isNaN(new Date(recordDate).getTime())) errors.recordDate = 'Please enter a valid record date.';
  if (!dueDate || Number.isNaN(new Date(dueDate).getTime())) errors.dueDate = 'Please enter a valid due date.';
  else if (recordDate && new Date(dueDate) < new Date(recordDate)) errors.dueDate = 'Due date cannot be earlier than record date.';
  if (!financialStatuses.includes(paymentStatus)) errors.paymentStatus = 'Please select a status.';
  const paid = Number(paymentAmount || 0);
  if (paymentAmount !== '' && paymentAmount !== undefined && (Number.isNaN(paid) || paid < 0)) errors.paymentAmount = 'Payment amount must be a valid number.';
  if (paid > numericAmount) errors.paymentAmount = 'Payment amount cannot exceed the financial record amount.';
  if (['Paid', 'Partially Paid'].includes(paymentStatus) && !receiptNumber?.trim()) errors.receiptNumber = 'Receipt number is required for paid records.';
  if (['Paid', 'Partially Paid'].includes(paymentStatus) && (!paymentDate || Number.isNaN(new Date(paymentDate).getTime()))) errors.paymentDate = 'Payment date is required.';
  if (paymentDate && recordDate && new Date(paymentDate) < new Date(recordDate)) errors.paymentDate = 'Payment date cannot be before record date.';
  if (paymentStatus === 'Paid' && paid !== numericAmount) errors.paymentAmount = 'Paid records must have a payment amount equal to the record amount.';
  if (paymentStatus === 'Partially Paid' && !(paid > 0 && paid < numericAmount)) errors.paymentAmount = 'Partial payment must be greater than 0 and less than the record amount.';
  if (['Outstanding', 'Waived'].includes(paymentStatus) && paid > 0) errors.paymentAmount = 'Payment details must be empty for this status.';
  if (['Outstanding', 'Waived'].includes(paymentStatus) && receiptNumber?.trim()) errors.receiptNumber = 'Receipt number must be empty for this status.';
  if (['Outstanding', 'Waived'].includes(paymentStatus) && paymentDate) errors.paymentDate = 'Payment date must be empty for this status.';
  if (paymentStatus === 'Waived' && !waiverReason?.trim()) errors.waiverReason = 'Please provide a reason for waiving this financial obligation.';
  if (notes && notes.length > 500) errors.notes = 'Notes cannot exceed 500 characters.';
  if (receiptNumber?.trim()) {
    const duplicate = await FinancialClearance.exists({ receiptNumber: receiptNumber.trim().toUpperCase(), ...(currentId ? { _id: { $ne: currentId } } : {}) });
    if (duplicate) errors.receiptNumber = 'Receipt number already exists.';
  }
  if (employee && type && description?.trim() && Number.isFinite(numericAmount)) {
    const duplicate = await FinancialClearance.exists({
      employee,
      type: type.trim(),
      description: description.trim(),
      amount: numericAmount,
      paymentStatus: { $nin: ['Paid', 'Waived'] },
      ...(currentId ? { _id: { $ne: currentId } } : {}),
    });
    if (duplicate) errors.duplicate = 'A similar active record already exists for this employee.';
  }
  return { errors, paid, numericAmount };
};

export const createFinancialRecord = async (req, res) => {
  try {
    const body = { ...req.body, paymentStatus: req.body.paymentStatus || 'Outstanding', recordDate: req.body.recordDate || new Date() };
    const employeeRecord = await Employee.findById(body.employee).populate('department', 'dep_name');
    if (!employeeRecord) return res.status(404).json({ success: false, message: 'Selected employee was not found.' });
    body.department = employeeRecord.department?.dep_name || '';
    if (body.paymentStatus === 'Paid' && Number(body.paymentAmount) > 0 && Number(body.paymentAmount) < Number(body.amount)) body.paymentStatus = 'Partially Paid';
    const { errors, paid, numericAmount } = await validateFinancialRecord(body);
    if (Object.keys(errors).length) return res.status(400).json({ success: false, message: 'Please correct the highlighted fields before saving.', errors });
    const record = await FinancialClearance.create({ employee: employeeRecord._id, recordType: 'Outstanding Payment', type: body.type, description: body.description.trim(), department: body.department.trim(), amount: numericAmount, recordDate: body.recordDate, dueDate: body.dueDate, paymentStatus: body.paymentStatus, receiptNumber: body.receiptNumber?.trim().toUpperCase(), paymentAmount: paid, paymentDate: body.paymentDate || null, waiverReason: body.waiverReason?.trim() || '', notes: body.notes || '', receiptStatus: paid > 0 ? 'Pending Verification' : 'Not Submitted' });
    await record.populate({ path: 'employee', populate: [{ path: 'userId', select: 'name email' }, { path: 'department', select: 'dep_name' }] });
    return res.status(201).json({ success: true, message: 'Financial record created successfully.', record });
  } catch (error) { return res.status(400).json({ success: false, message: error.message }); }
};

export const updateFinancialRecord = async (req, res) => {
  try {
    const record = await FinancialClearance.findOne({ _id: req.params.id, recordType: 'Outstanding Payment' });
    if (!record) return res.status(404).json({ success: false, message: 'Financial record not found.' });
    const body = { ...record.toObject(), ...req.body, employee: record.employee, department: req.body.department || record.department, recordDate: req.body.recordDate || record.recordDate, paymentStatus: req.body.paymentStatus || record.paymentStatus, paymentAmount: req.body.paymentAmount ?? record.paymentAmount, receiptNumber: req.body.receiptNumber ?? record.receiptNumber };
    if (body.paymentStatus === 'Paid' && Number(body.paymentAmount) > 0 && Number(body.paymentAmount) < Number(body.amount)) body.paymentStatus = 'Partially Paid';
    const { errors, paid, numericAmount } = await validateFinancialRecord(body, record._id);
    if (Object.keys(errors).length) return res.status(400).json({ success: false, message: 'Please correct the highlighted fields before saving.', errors });
    record.type = body.type; record.description = body.description.trim(); record.department = body.department.trim(); record.amount = numericAmount; record.recordDate = body.recordDate; record.dueDate = body.dueDate; record.paymentStatus = body.paymentStatus; record.receiptNumber = body.receiptNumber?.trim().toUpperCase(); record.paymentAmount = paid; record.paymentDate = body.paymentDate || null; record.waiverReason = body.waiverReason?.trim() || ''; record.notes = body.notes || '';
    await record.save();
    return res.json({ success: true, message: 'Financial record updated successfully.', record });
  } catch (error) { return res.status(400).json({ success: false, message: error.message }); }
};

export const uploadFinancialReceipt = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'A payment receipt file is required.' });
    const record = await FinancialClearance.findOne({ _id: req.params.id, recordType: 'Outstanding Payment' });
    if (!record) return res.status(404).json({ success: false, message: 'Financial record not found.' });
    const receiptNumber = String(req.body.receiptNumber || '').trim().toUpperCase();
    const paymentDate = req.body.paymentDate;
    const paymentAmount = Number(req.body.paymentAmount);
    if (!receiptNumber) return res.status(400).json({ success: false, message: 'Receipt number is required for paid records.' });
    if (!paymentDate || Number.isNaN(new Date(paymentDate).getTime())) return res.status(400).json({ success: false, message: 'Payment date is required.' });
    if (new Date(paymentDate) < new Date(record.recordDate)) return res.status(400).json({ success: false, message: 'Payment date cannot be before record date.' });
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) return res.status(400).json({ success: false, message: 'Payment amount must be greater than 0.' });
    if (paymentAmount > Number(record.amount)) return res.status(400).json({ success: false, message: 'Payment amount cannot exceed the financial record amount.' });
    const duplicate = await FinancialClearance.exists({ receiptNumber, _id: { $ne: record._id } });
    if (duplicate) return res.status(409).json({ success: false, message: 'Receipt number already exists.' });
    record.receiptPath = `/uploads/${req.file.filename}`;
    record.receiptOriginalName = req.file.originalname;
    record.receiptMimeType = req.file.mimetype;
    record.receiptNumber = receiptNumber;
    record.paymentAmount = paymentAmount;
    record.paymentDate = paymentDate;
    record.paymentReference = String(req.body.paymentReference || '').trim();
    record.paymentStatus = paymentAmount < Number(record.amount) ? 'Partially Paid' : 'Pending';
    record.receiptStatus = 'Pending Verification';
    await record.save();
    await record.populate({ path: 'employee', populate: { path: 'userId', select: 'name email' } });
    return res.json({ success: true, message: 'Payment receipt uploaded for verification.', record });
  } catch (error) { return res.status(400).json({ success: false, message: error.message }); }
};

export const verifyFinancialReceipt = async (req, res) => {
  try {
    const { decision, remarks = '' } = req.body;
    if (!['Verified', 'Rejected'].includes(decision)) return res.status(400).json({ success: false, message: 'Decision must be Verified or Rejected.' });
    if (decision === 'Rejected' && !remarks.trim()) return res.status(400).json({ success: false, message: 'Remarks are required when rejecting a receipt.' });
    const record = await FinancialClearance.findOne({ _id: req.params.id, recordType: 'Outstanding Payment' });
    if (!record) return res.status(404).json({ success: false, message: 'Financial record not found.' });
    record.receiptStatus = decision; record.verificationRemarks = remarks.trim(); record.verifiedBy = req.user?._id || null; record.verifiedAt = new Date(); record.paymentStatus = decision === 'Verified' ? (Number(record.paymentAmount) < Number(record.amount) ? 'Partially Paid' : 'Paid') : 'Outstanding';
    if (decision === 'Verified' && !record.paymentDate) record.paymentDate = new Date();
    await record.save();
    return res.json({ success: true, message: `Payment receipt ${decision.toLowerCase()} successfully.`, record });
  } catch (error) { return res.status(400).json({ success: false, message: error.message }); }
};