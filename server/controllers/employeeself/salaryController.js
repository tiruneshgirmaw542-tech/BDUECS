import mongoose from 'mongoose';
import Salary from '../../models/employeeself/Salary.js';
import Employee from '../../models/Employee.js';

const toObjectId = (value) => {
  if (!value) return null;
  if (mongoose.Types.ObjectId.isValid(value)) {
    return new mongoose.Types.ObjectId(value);
  }
  return null;
};

export const addSalary = async (req, res) => {
  try {
    const { employeeId, basicSalary, allowance = 0, deductions = 0, payDate } = req.body;
    const parsedEmployeeId = toObjectId(employeeId);

    if (!parsedEmployeeId || basicSalary === undefined) {
      return res.status(400).json({ success: false, message: 'Valid employee ID and basic salary are required.' });
    }

    // 1. Check if provided ID belongs to Employee collection or User collection
    let employeeExists = await Employee.findById(parsedEmployeeId);
    
    // If not directly found by _id, check if it was sent as userId
    if (!employeeExists) {
      employeeExists = await Employee.findOne({
        $or: [{ userId: parsedEmployeeId }, { user: parsedEmployeeId }]
      });
    }

    if (!employeeExists) {
      return res.status(404).json({ success: false, message: 'Employee record not found.' });
    }

    const parsedBasicSalary = Number(basicSalary);
    const parsedAllowance = Number(allowance || 0);
    const parsedDeductions = Number(deductions || 0);
    const netSalary = parsedBasicSalary + parsedAllowance - parsedDeductions;

    // Save using Employee's primary _id
    const salary = await Salary.create({
      employeeId: employeeExists._id,
      basicSalary: parsedBasicSalary,
      allowance: parsedAllowance,
      deductions: parsedDeductions,
      netSalary,
      payDate: payDate ? new Date(payDate) : new Date(),
    });

    return res.status(201).json({ success: true, message: 'Salary record added successfully.', salary });
  } catch (error) {
    console.error('addSalary Error:', error);
    return res.status(500).json({ success: false, message: error.message || 'Failed to add salary record.' });
  }
};

export const getMySalary = async (req, res) => {
  try {
    const rawUserId = req.user?._id || req.user?.id;
    const userId = toObjectId(rawUserId);

    if (!userId) {
      return res.status(401).json({ success: false, message: 'User is not authenticated.' });
    }

    const employee = await Employee.findOne({
      $or: [
        { userId: userId },
        { _id: userId }
      ]
    }).lean();

    const candidateIds = [];
    if (employee) candidateIds.push(employee._id);
    candidateIds.push(userId);

    const salaries = await Salary.find({
      employeeId: { $in: candidateIds }
    }).sort({ payDate: -1 });

    return res.status(200).json({ success: true, salaries: salaries || [] });
  } catch (error) {
    console.error('getMySalary Error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch salary records.' });
  }
};