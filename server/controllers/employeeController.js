import bcrypt from "bcrypt";
import Employee from "../models/Employee.js";
import User from "../models/User.js";
import Department from "../models/Department.js";
import Clearance from "../models/Clearance.js";

const parseDateValue = (value) => {
  if (!value) return null;

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }

  const trimmed = String(value).trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
    const [day, month, year] = trimmed.split('/');
    const parsed = new Date(`${year}-${month}-${day}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const isAtLeast18 = (dateOfBirth) => {
  const birthDate = parseDateValue(dateOfBirth);
  if (!birthDate) return false;
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const birthdayPassed = today.getMonth() > birthDate.getMonth() ||
    (today.getMonth() === birthDate.getMonth() && today.getDate() >= birthDate.getDate());
  if (!birthdayPassed) age -= 1;
  return age >= 18;
};

const fullNamePattern = /^[A-Za-z]+(?:[ '-][A-Za-z]+)*$/;
const employeeIdPattern = /^[A-Za-z0-9]+$/;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ethiopianPhonePattern = /^(?:09\d{8}|\+2519\d{8})$/;
const strongPasswordPattern = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d]).+$/;

// Helper function: Employee Record ከሌለ በራስ-ሰር ለመፍጠር
const ensureEmployeeRecord = async (userId) => {
  let employee = await Employee.findOne({ userId });
  if (employee) return employee;

  const user = await User.findById(userId);
  if (!user) return null;

  let department = await Department.findOne();
  if (!department) {
    department = await Department.create({
      dep_name: 'General Department',
      dep_code: 'GENERAL',
      description: 'Automatically created default department for employee records.',
    });
  }

  employee = await Employee.create({
    userId,
    employeeId: `EMP-${Date.now().toString().slice(-6)}`,
    department: department._id,
    designation: 'Employee',
    salary: 0,
    maritalStatus: 'single',
    gender: 'male',
    dob: null,
  });

  return employee;
};

// 1. የሁሉንም ሰራተኞች ዝርዝር ማምጫ
const getEmployees = async (req, res) => {
  try {
    const employees = await Employee.find()
      .populate("userId", { password: 0 })
      .populate({
        path: "department",
        populate: { path: "dep_head", select: "name email role" },
      });
    return res.status(200).json({ success: true, employees });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: "get employees server error" });
  }
};

// 2. የአንድን ሰራተኛ መረጃ በ ID ማምጫ
const getEmployee = async (req, res) => {
  const { id } = req.params;
  try {
    let employee = await Employee.findById({ _id: id })
      .populate("userId", { password: 0 })
      .populate({
        path: "department",
        populate: { path: "dep_head", select: "name email role" },
      });

    if (!employee) {
      employee = await Employee.findOne({ userId: id })
        .populate("userId", { password: 0 })
        .populate({
          path: "department",
          populate: { path: "dep_head", select: "name email role" },
        });
    }

    return res.status(200).json({ success: true, employee });
  } catch (error) {
    return res
      .status(500)
      .json({ success: false, error: "get employee server error" });
  }
};

// 3. አዲስ ሰራተኛ መመዝገቢያ
const addEmployee = async (req, res) => {
  try {
    const {
      name,
      email,
      phone,
      country,
      region,
      city,
      subCity,
      woreda,
      kebele,
      houseNumber,
      streetAddress,
      employeeId,
      dob,
      gender,
      maritalStatus,
      designation,
      position,
      campus,
      employmentType,
      department,
      hireDate,
      password,
    } = req.body;

    if (!name || !email || !employeeId || !department || !hireDate || !password) {
      return res
        .status(400)
        .json({ success: false, error: "Name, email, employee ID, department, hire date, and password are required." });
    }

    if (!isAtLeast18(dob)) {
      return res.status(400).json({ success: false, error: "Employee must be at least 18 years old." });
    }
    const parsedHireDate = parseDateValue(hireDate);
    if (!parsedHireDate || parsedHireDate >= new Date('2027-01-01T00:00:00.000Z')) return res.status(400).json({ success: false, error: "Hire date must be before 2027." });

    if (!fullNamePattern.test(name.trim())) return res.status(400).json({ success: false, error: "Full name may contain letters, spaces, apostrophes, or hyphens only." });
    if (!employeeIdPattern.test(employeeId.trim())) return res.status(400).json({ success: false, error: "Employee ID may contain letters and numbers only." });
    if (!emailPattern.test(email.trim())) return res.status(400).json({ success: false, error: "Enter one email address, e.g. name@gmail.com or name@bdu.edu.et." });
    if (phone && !ethiopianPhonePattern.test(phone.replace(/\s/g, ''))) return res.status(400).json({ success: false, error: "Phone number must start with 09 or +251 and contain a valid Ethiopian mobile number." });
    if (!strongPasswordPattern.test(password)) return res.status(400).json({ success: false, error: "Password must contain a letter, a number, and a special character." });

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(409)
        .json({ success: false, error: "Email is already in use." });
    }

    const existingEmployee = await Employee.findOne({ employeeId });
    if (existingEmployee) {
      return res
        .status(409)
        .json({ success: false, error: "Employee ID is already in use." });
    }

    const departmentRecord = await Department.findById(department);
    if (!departmentRecord) {
      return res
        .status(404)
        .json({ success: false, error: "Department not found." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const addressDetails = [region, city, subCity, woreda, kebele, houseNumber, streetAddress]
      .some((part) => String(part || "").trim());
    const addressCountry = addressDetails ? String(country || "").trim() : "";
    const address = [
      streetAddress,
      houseNumber && `House ${houseNumber}`,
      kebele && `Kebele ${kebele}`,
      woreda && `Woreda ${woreda}`,
      subCity,
      city,
      region,
      addressCountry,
    ].map((part) => String(part || "").trim()).filter(Boolean).join(", ");

    const newUser = new User({
      name,
      username: employeeId,
      email,
      address,
      password: hashedPassword,
      role: null,
      status: 'PENDING',
      permissions: [],
      profileImage: req.file?.filename,
    });
    await newUser.save();

    const newEmployee = new Employee({
      userId: newUser._id,
      employeeId,
      phone: phone || "",
      country: addressCountry,
      region: region?.trim() || "",
      city: city?.trim() || "",
      subCity: subCity?.trim() || "",
      woreda: woreda?.trim() || "",
      kebele: kebele?.trim() || "",
      houseNumber: houseNumber?.trim() || "",
      streetAddress: streetAddress?.trim() || "",
      dob,
      gender,
      maritalStatus,
      designation: designation || position,
      position: position || designation,
      campus: campus || "",
      employmentType: employmentType || "",
      hireDate: parsedHireDate,
      department: departmentRecord._id,
    });
    await newEmployee.save();

    return res.status(201).json({ success: true, employee: newEmployee });
  } catch (error) {
    console.error("Add employee server error:", error);
    return res
      .status(500)
      .json({ success: false, error: "add employee server error" });
  }
};

// 4. የሰራተኛ መረጃ ማስተካከያ (Update Employee) - ተስተካክሏል
const updateEmployee = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, phone, dob, gender, maritalStatus, designation, department, hireDate } = req.body;

    const employee = await Employee.findById(id);
    if (!employee) {
      return res
        .status(404)
        .json({ success: false, error: "Employee not found." });
    }

    if (!isAtLeast18(dob)) {
      return res.status(400).json({ success: false, error: "Employee must be at least 18 years old." });
    }
    const parsedHireDate = parseDateValue(hireDate);
    if (!parsedHireDate || parsedHireDate >= new Date('2027-01-01T00:00:00.000Z')) return res.status(400).json({ success: false, error: "Hire date must be before 2027." });

    if (!fullNamePattern.test(name.trim())) return res.status(400).json({ success: false, error: "Full name may contain letters, spaces, apostrophes, or hyphens only." });
    if (phone && !ethiopianPhonePattern.test(phone.replace(/\s/g, ''))) return res.status(400).json({ success: false, error: "Phone number must start with 09 or +251 and contain a valid Ethiopian mobile number." });

    // User ስም ወይም ፎቶ ከተቀየረ ማስተካከል
    const userUpdates = {};
    if (name) userUpdates.name = name;
    if (req.file) userUpdates.profileImage = req.file.filename;

    if (Object.keys(userUpdates).length > 0) {
      await User.findByIdAndUpdate(employee.userId, userUpdates);
    }

    // Employee መረጃዎችን ማስተካከል
    const updatedEmployee = await Employee.findByIdAndUpdate(
      id,
      {
        phone,
        dob,
        gender,
        maritalStatus,
        designation,
        hireDate: parsedHireDate,
        department,
        updatedAt: Date.now(),
      },
      { new: true }
    ).populate("userId", { password: 0 }).populate("department");

    return res
      .status(200)
      .json({ success: true, message: "Employee updated successfully", employee: updatedEmployee });
  } catch (error) {
    console.error("Update employee error:", error);
    return res
      .status(500)
      .json({ success: false, error: "update employee server error" });
  }
};

// 5. ሰራተኛው የራሱን Profile ለማየት
const getMyProfile = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;

    let employee = await Employee.findOne({ userId })
      .populate('userId', '-password')
      .populate({
        path: 'department',
        populate: {
          path: 'dep_head',
          populate: { path: 'userId', select: 'name' },
        },
      });

    if (!employee) {
      employee = await ensureEmployeeRecord(userId);
      if (employee) {
        employee = await Employee.findById(employee._id)
          .populate('userId', '-password')
          .populate('department', 'dep_name');
      }
    }

    if (!employee) {
      const user = await User.findById(userId).select('-password');
      return res.status(200).json({
        success: true,
        employee: {
          _id: null,
          employeeId: 'N/A',
          department: { dep_name: 'N/A' },
          designation: 'N/A',
          gender: 'N/A',
          maritalStatus: 'N/A',
          dob: null,
          userId: user
            ? { _id: user._id, name: user.name, email: user.email, role: user.role }
            : { _id: userId, name: 'Employee Name', email: 'No email available' }
        }
      });
    }

    return res.status(200).json({ success: true, employee });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 6. የ Clearance Status ማየት
const getMyClearanceStatus = async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id;
    const employee = await Employee.findOne({ userId });

    if (!employee) {
      return res.status(200).json({ success: true, clearance: [] });
    }

    const clearance = await Clearance.find({ employeeId: employee._id }).sort({ createdAt: -1 });
    return res.status(200).json({ success: true, clearance });
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

// 7. Clearance ማስጀመር
const startClearance = async (req, res) => {
  try {
    const { reason } = req.body;
    const userId = req.user?._id || req.user?.id;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'User authentication failed' });
    }

    let employee = await Employee.findOne({ userId });
    if (!employee) {
      employee = await ensureEmployeeRecord(userId);
    }

    if (!employee) {
      return res.status(404).json({ success: false, message: 'Employee record not found' });
    }

    let department = await Department.findById(employee.department);
    if (!department) {
      department = await Department.findOne();
    }
    if (!department) {
      department = await Department.create({
        dep_name: 'General Department',
        dep_code: 'GENERAL',
        description: 'General Department',
      });
    }

    const defaultApprovals = {
      deptHead: { status: 'Pending', approvedAt: null, reason: '' },
      library: { status: 'Pending', approvedAt: null, reason: '' },
      finance: { status: 'Pending', approvedAt: null, reason: '' },
      property: { status: 'Pending', approvedAt: null, reason: '' },
      ict: { status: 'Pending', approvedAt: null, reason: '' },
      academic: { status: 'Pending', approvedAt: null, reason: '', isRequired: false },
      hr: { status: 'Pending', approvedAt: null, reason: '' },
    };

    const newClearance = new Clearance({
      employeeId: employee._id,
      departmentId: employee.department || department._id,
      reason: reason || 'Resignation due to new opportunity',
      status: 'Pending Dept Head Approval',
      overallStatus: 'Pending Dept Head Approval',
      approvals: defaultApprovals,
    });

    await newClearance.save();

    return res.status(201).json({
      success: true,
      message: 'Your clearance request was submitted successfully',
      clearance: newClearance,
    });
  } catch (error) {
    console.error('Backend Error in startClearance:', error);
    return res.status(400).json({
      success: false,
      message: error.message || 'Failed to submit request',
    });
  }
};

const deleteEmployee = async (req, res) => {
  try {
    const employee = await Employee.findByIdAndDelete(req.params.id);

    if (!employee) {
      return res.status(404).json({ success: false, error: "Employee not found." });
    }

    await User.findByIdAndDelete(employee.userId);
    return res.status(200).json({ success: true, message: "Employee deleted successfully." });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export {
  getEmployees,
  getEmployee,
  addEmployee,
  updateEmployee,
  deleteEmployee,
  getMyProfile,
  getMyClearanceStatus,
  startClearance
};