import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import Employee from '../models/Employee.js';
import FinancialClearance from '../models/FinancialClearance.js';
import FinancialReceipt from '../models/FinancialReceipt.js';
import MaterialReturnRequest from '../models/MaterialReturnRequest.js';
import Notification from '../models/Notification.js';
import { receiptDirectory } from '../middleware/financialReceiptUpload.js';

const getOutstandingAmount = (record) => {
  if (record.recordType === 'Loan') {
    return Math.max(Number(record.balance ?? Number(record.loanAmount || 0) - Number(record.paidAmount || 0)), 0);
  }
  return Math.max(Number(record.amount || 0) - Number(record.paymentAmount || 0), 0);
};

const populateEmployee = {
  path: 'employee',
  populate: [
    { path: 'userId', select: 'name email' },
    { path: 'department', select: 'dep_name name' },
  ],
};

const removeUploadedFile = (req) => {
  if (req.file?.path) fs.promises.unlink(req.file.path).catch(() => {});
};

const rejectUpload = (req, res, status, message) => {
  removeUploadedFile(req);
  return res.status(status).json({ success: false, message });
};

const getEmployeeForUser = (userId) => Employee.findOne({ userId })
  .populate('userId', 'name email')
  .populate('department', 'dep_name name');

export const getEmployeeFinancialRecords = async (req, res) => {
  try {
    const employee = await getEmployeeForUser(req.user._id);
    if (!employee) return res.status(404).json({ success: false, message: 'Employee profile was not found.' });

    const requestedId = String(req.params.id);
    if (![String(employee._id), employee.employeeId].includes(requestedId)) {
      return res.status(403).json({ success: false, message: 'You can only view your own financial records.' });
    }

    const pendingReceipts = await FinancialReceipt.find({ employee: employee._id, status: 'Pending Verification' }).select('record');
    const pendingRecordIds = pendingReceipts.map((receipt) => receipt.record);
    const records = await FinancialClearance.find({
      employee: employee._id,
      $or: [
        { recordType: 'Loan', loanStatus: 'Ongoing' },
        { recordType: 'Outstanding Payment', paymentStatus: { $nin: ['Paid', 'Waived'] } },
      ],
    }).sort({ createdAt: -1 });

    const activeRecords = records
      .filter((record) => getOutstandingAmount(record) > 0 && record.receiptStatus !== 'Pending Verification' && !pendingRecordIds.some((id) => String(id) === String(record._id)))
      .map((record) => ({
        _id: record._id,
        recordType: record.recordType,
        employeeId: employee.employeeId,
        employeeName: employee.userId?.name || 'Employee',
        department: employee.department?.dep_name || employee.department?.name || '',
        obligationType: record.recordType === 'Loan' ? record.loanType || 'Loan' : record.type || 'Financial Obligation',
        description: record.description || '',
        totalAmount: record.recordType === 'Loan' ? Number(record.loanAmount || 0) : Number(record.amount || 0),
        outstandingAmount: getOutstandingAmount(record),
        paymentStatus: record.recordType === 'Loan' ? record.loanStatus : record.paymentStatus,
      }));

    return res.json({ success: true, employee: { employeeId: employee.employeeId, name: employee.userId?.name || '', department: employee.department?.dep_name || employee.department?.name || '' }, records: activeRecords });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to load active financial records.' });
  }
};

export const submitFinancialReceipt = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: 'A receipt file is required.' });
    const employee = await getEmployeeForUser(req.user._id);
    if (!employee) return rejectUpload(req, res, 404, 'Employee profile was not found.');

    const { recordId, paymentDate, paymentReference = '' } = req.body;
    const receiptNumber = String(req.body.receiptNumber || '').trim().toUpperCase();
    const paymentAmount = Number(req.body.paymentAmount);
    if (!mongoose.isValidObjectId(recordId)) return rejectUpload(req, res, 400, 'Select a valid financial record.');
    if (!receiptNumber || receiptNumber.length > 50) return rejectUpload(req, res, 400, 'Receipt number is required and must be 50 characters or fewer.');
    if (!paymentDate || Number.isNaN(new Date(paymentDate).getTime()) || new Date(paymentDate) > new Date()) return rejectUpload(req, res, 400, 'Enter a valid payment date that is not in the future.');
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0 || Math.round(paymentAmount * 100) !== paymentAmount * 100) return rejectUpload(req, res, 400, 'Payment amount must be greater than zero with at most two decimal places.');
    if (String(paymentReference).trim().length > 200) return rejectUpload(req, res, 400, 'Payment reference cannot exceed 200 characters.');

    const record = await FinancialClearance.findOne({ _id: recordId, employee: employee._id });
    if (!record) return rejectUpload(req, res, 404, 'Financial record was not found for this employee.');
    const outstandingAmount = getOutstandingAmount(record);
    if (outstandingAmount <= 0) return rejectUpload(req, res, 409, 'This financial record has no outstanding balance.');
    if (paymentAmount > outstandingAmount) return rejectUpload(req, res, 400, 'Payment amount cannot exceed the outstanding balance.');

    const [duplicateNumber, oldDuplicate, pendingReceipt, pendingLegacy] = await Promise.all([
      FinancialReceipt.exists({ receiptNumber }),
      FinancialClearance.exists({ receiptNumber }),
      FinancialReceipt.exists({ record: record._id, status: 'Pending Verification' }),
      FinancialClearance.exists({ _id: record._id, receiptStatus: 'Pending Verification' }),
    ]);
    if (duplicateNumber || oldDuplicate) return rejectUpload(req, res, 409, 'Receipt number already exists.');
    if (pendingReceipt || pendingLegacy) return rejectUpload(req, res, 409, 'A receipt for this financial record is already awaiting verification.');

    const receipt = await FinancialReceipt.create({
      record: record._id,
      employee: employee._id,
      submittedBy: req.user._id,
      submitterDepartment: employee.department?.dep_name || employee.department?.name || 'Unknown',
      receiptNumber,
      paymentAmount,
      paymentDate,
      paymentReference: String(paymentReference).trim(),
      storageKey: req.file.filename,
      receiptOriginalName: req.file.originalname,
      receiptMimeType: req.file.mimetype,
    });
    return res.status(201).json({ success: true, message: 'Receipt submitted for Finance verification.', receipt: { _id: receipt._id, receiptNumber: receipt.receiptNumber, status: receipt.status } });
  } catch (error) {
    removeUploadedFile(req);
    if (error.code === 11000) return res.status(409).json({ success: false, message: 'A receipt number or pending receipt already exists.' });
    return res.status(500).json({ success: false, message: 'Unable to submit receipt.' });
  }
};

export const getPendingFinancialReceipts = async (_req, res) => {
  try {
    const [receipts, legacyRecords, materialReturnReceipts] = await Promise.all([
      FinancialReceipt.find({ status: 'Pending Verification' })
        .populate('record')
        .populate(populateEmployee)
        .sort({ createdAt: 1 }),
      FinancialClearance.find({ receiptStatus: 'Pending Verification' })
        .populate(populateEmployee)
        .sort({ updatedAt: 1 }),
      MaterialReturnRequest.find({
        paymentReceiptUrl: { $ne: '' },
        financeVerified: { $ne: true },
      })
        .populate({
          path: 'employeeId',
          populate: [
            { path: 'userId', select: 'name email' },
            { path: 'department', select: 'dep_name name' },
          ],
        })
        .sort({ updatedAt: 1 }),
    ]);

    const pending = [
      ...receipts.map((receipt) => ({
        _id: receipt._id,
        financialRecordId: receipt.record?._id,
        employee: receipt.employee,
        department: receipt.submitterDepartment,
        obligationType: receipt.record?.recordType === 'Loan' ? receipt.record.loanType || 'Loan' : receipt.record?.type || 'Financial Obligation',
        totalAmount: receipt.record?.recordType === 'Loan' ? Number(receipt.record.loanAmount || 0) : Number(receipt.record?.amount || 0),
        outstandingAmount: receipt.record ? getOutstandingAmount(receipt.record) : 0,
        paymentAmount: receipt.paymentAmount,
        paymentDate: receipt.paymentDate,
        paymentReference: receipt.paymentReference,
        receiptNumber: receipt.receiptNumber,
        receiptOriginalName: receipt.receiptOriginalName,
        status: receipt.status,
        createdAt: receipt.createdAt,
        isLegacy: false,
      })),
      ...legacyRecords.map((record) => ({
        _id: record._id,
        financialRecordId: record._id,
        employee: record.employee,
        department: record.department || record.employee?.department?.dep_name || 'Unknown',
        obligationType: record.recordType === 'Loan' ? record.loanType || 'Loan' : record.type || 'Financial Obligation',
        totalAmount: record.recordType === 'Loan' ? Number(record.loanAmount || 0) : Number(record.amount || 0),
        outstandingAmount: getOutstandingAmount(record),
        paymentAmount: Number(record.paymentAmount || 0),
        paymentDate: record.paymentDate,
        paymentReference: record.paymentReference,
        receiptNumber: record.receiptNumber,
        receiptOriginalName: record.receiptOriginalName,
        receiptPath: record.receiptPath,
        status: record.receiptStatus,
        createdAt: record.updatedAt,
        isLegacy: true,
      })),
    ].sort((left, right) => new Date(left.createdAt) - new Date(right.createdAt));

    return res.json({
      success: true,
      receipts: pending,
      materialReturnReceipts: materialReturnReceipts.map((receipt) => ({
        _id: receipt._id,
        employee: receipt.employeeId,
        department: receipt.department,
        material: receipt.material,
        assetNo: receipt.assetNo,
        returnStatus: receipt.returnStatus,
        paymentAmount: receipt.repairReplacementCost,
        paymentReceiptName: receipt.paymentReceiptName,
        paymentReceiptUrl: receipt.paymentReceiptUrl,
        financeVerified: receipt.financeVerified,
        status: 'Pending Verification',
        createdAt: receipt.updatedAt,
      })),
    });
  } catch (error) {
    console.error('Unable to load pending receipt verifications:', error);
    return res.status(500).json({ success: false, message: 'Unable to load pending receipt verifications.' });
  }
};

export const verifyMaterialReturnReceipt = async (req, res) => {
  const decision = req.body.decision;
  const remarks = String(req.body.remarks || '').trim();

  if (!['Verified', 'Rejected'].includes(decision)) {
    return res.status(400).json({ success: false, message: 'Decision must be Verified or Rejected.' });
  }
  if (decision === 'Rejected' && !remarks) {
    return res.status(400).json({ success: false, message: 'Remarks are required when rejecting a receipt.' });
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'A valid return receipt ID is required.' });
  }

  try {
    const receipt = await MaterialReturnRequest.findOne({
      _id: req.params.id,
      paymentReceiptUrl: { $ne: '' },
      financeVerified: { $ne: true },
    }).populate('employeeId', 'userId employeeId');
    if (!receipt) {
      return res.status(404).json({ success: false, message: 'Pending material return receipt was not found.' });
    }

    const employee = receipt.employeeId;
    if (decision === 'Verified') {
      receipt.receiptVerified = true;
      receipt.financeVerified = true;
      receipt.paymentStatus = 'Paid';
      receipt.resolved = true;
    } else {
      receipt.paymentReceiptUrl = '';
      receipt.paymentReceiptName = '';
      receipt.receiptVerified = false;
      receipt.financeVerified = false;
      receipt.paymentStatus = 'Unpaid';
      receipt.resolved = false;
    }
    receipt.officerRemarks = remarks;
    await receipt.save();

    if (employee?.userId) {
      try {
        await Notification.create({
          recipient: employee.userId,
          title: decision === 'Verified' ? 'Material payment receipt verified' : 'Material payment receipt rejected',
          message: decision === 'Verified'
            ? `Finance verified the payment receipt for ${receipt.material}.`
            : `Finance rejected the payment receipt for ${receipt.material}. ${remarks}`,
          link: '/my-materials',
          kind: decision === 'Verified' ? 'success' : 'error',
          targetRole: 'employee',
        });
      } catch (notificationError) {
        console.error('Material payment receipt notification failed:', notificationError);
      }
    }

    return res.json({
      success: true,
      message: decision === 'Verified'
        ? 'Material payment receipt verified successfully.'
        : 'Material payment receipt rejected. The employee can upload a corrected receipt.',
    });
  } catch (error) {
    console.error('Unable to verify material return receipt:', error);
    return res.status(500).json({ success: false, message: 'Unable to verify material return receipt.' });
  }
};

export const verifyFinancialReceiptWorkflow = async (req, res) => {
  const receiptId = req.params.id || req.body.receiptId;
  const decision = ['Verified', 'Approved', 'Verify'].includes(req.body.decision) ? 'Verified' : req.body.decision;
  const remarks = String(req.body.remarks || '').trim();
  if (!['Verified', 'Rejected'].includes(decision)) return res.status(400).json({ success: false, message: 'Decision must be Verified or Rejected.' });
  if (decision === 'Rejected' && !remarks) return res.status(400).json({ success: false, message: 'Remarks are required when rejecting a receipt.' });
  if (!mongoose.isValidObjectId(receiptId)) return res.status(400).json({ success: false, message: 'A valid receipt ID is required.' });

  const session = await mongoose.startSession();
  let employeeUserId = null;
  try {
    await session.withTransaction(async () => {
      const receipt = await FinancialReceipt.findById(receiptId).session(session);
      if (!receipt) {
        const legacyRecord = await FinancialClearance.findOne({ _id: receiptId, receiptStatus: 'Pending Verification' }).session(session);
        if (!legacyRecord) throw Object.assign(new Error('Pending receipt was not found.'), { statusCode: 404 });
        legacyRecord.receiptStatus = decision;
        legacyRecord.verificationRemarks = remarks;
        legacyRecord.verifiedBy = req.user._id;
        legacyRecord.verifiedAt = new Date();
        legacyRecord.paymentStatus = decision === 'Verified'
          ? (Number(legacyRecord.paymentAmount) < Number(legacyRecord.amount) ? 'Partially Paid' : 'Paid')
          : 'Outstanding';
        await legacyRecord.save({ session });
        return;
      }
      if (receipt.status !== 'Pending Verification') throw Object.assign(new Error('This receipt has already been reviewed.'), { statusCode: 409 });

      const record = await FinancialClearance.findById(receipt.record).session(session);
      if (!record) throw Object.assign(new Error('Financial record for this receipt was not found.'), { statusCode: 404 });
      employeeUserId = (await Employee.findById(receipt.employee).select('userId').session(session))?.userId || null;

      receipt.status = decision;
      receipt.verificationRemarks = remarks;
      receipt.verifiedBy = req.user._id;
      receipt.verifiedAt = new Date();
      if (decision === 'Verified') {
        const currentOutstanding = getOutstandingAmount(record);
        if (receipt.paymentAmount > currentOutstanding) throw Object.assign(new Error('Payment exceeds the current outstanding balance.'), { statusCode: 409 });

        if (record.recordType === 'Loan') {
          record.paidAmount = Number(record.paidAmount || 0) + receipt.paymentAmount;
          record.balance = Math.max(Number(record.loanAmount || 0) - record.paidAmount, 0);
          record.loanStatus = record.balance === 0 ? 'Cleared' : 'Ongoing';
          record.paymentAmount = record.paidAmount;
          record.paymentStatus = record.balance === 0 ? 'Paid' : 'Partially Paid';
          record.receiptNumber = receipt.receiptNumber;
          record.paymentDate = receipt.paymentDate;
          record.paymentReference = receipt.paymentReference;
          record.receiptStatus = 'Verified';
          record.verificationRemarks = remarks;
          record.verifiedBy = req.user._id;
          record.verifiedAt = new Date();
        } else {
          record.paymentAmount = Number(record.paymentAmount || 0) + receipt.paymentAmount;
          record.paymentStatus = getOutstandingAmount({ ...record.toObject(), paymentAmount: record.paymentAmount }) === 0 ? 'Paid' : 'Partially Paid';
          record.receiptNumber = receipt.receiptNumber;
          record.paymentDate = receipt.paymentDate;
          record.paymentReference = receipt.paymentReference;
          record.receiptStatus = 'Verified';
          record.verificationRemarks = remarks;
          record.verifiedBy = req.user._id;
          record.verifiedAt = new Date();
        }
        await record.save({ session });
      }
      await receipt.save({ session });
    });

    if (employeeUserId) {
      try {
        await Notification.create({
          recipient: employeeUserId,
          title: decision === 'Verified' ? 'Payment receipt verified' : 'Payment receipt rejected',
          message: decision === 'Verified'
            ? 'Finance verified your payment receipt and updated your outstanding balance.'
            : `Finance rejected your payment receipt. ${remarks}`,
          link: '/upload-receipt',
          kind: decision === 'Verified' ? 'success' : 'error',
          targetRole: 'employee',
        });
      } catch (notificationError) {
        console.error('Payment verification notification failed:', notificationError.message);
      }
    }

    return res.json({ success: true, message: `Receipt ${decision.toLowerCase()} successfully.` });
  } catch (error) {
    return res.status(error.statusCode || 500).json({ success: false, message: error.message || 'Unable to verify receipt.' });
  } finally {
    await session.endSession();
  }
};

export const getFinancialReceiptFile = async (req, res) => {
  try {
    const receipt = await FinancialReceipt.findById(req.params.id).populate('employee', 'userId');
    if (!receipt) return res.status(404).json({ success: false, message: 'Receipt file was not found.' });
    const role = String(req.user.role || '').toLowerCase().replace(/[\s-]+/g, '_');
    const isFinance = ['finance_officer', 'admin'].includes(role);
    const isOwner = String(receipt.employee?.userId) === String(req.user._id);
    if (!isFinance && !isOwner) return res.status(403).json({ success: false, message: 'You do not have permission to view this receipt.' });

    const filePath = path.join(receiptDirectory, path.basename(receipt.storageKey));
    if (!fs.existsSync(filePath)) return res.status(404).json({ success: false, message: 'Receipt file is no longer available.' });
    res.setHeader('Content-Type', receipt.receiptMimeType);
    const safeFilename = path.basename(receipt.receiptOriginalName).replace(/["\r\n]/g, '_');
    res.setHeader('Content-Disposition', `inline; filename="${safeFilename}"`);
    return res.sendFile(filePath);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Unable to open receipt file.' });
  }
};