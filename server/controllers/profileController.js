import User from '../models/User.js';
import Employee from '../models/Employee.js';
import Department from '../models/Department.js';
import bcrypt from 'bcrypt';
import fs from 'fs/promises';
import AuditLog from '../models/AuditLog.js';

// Get current user profile
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .populate('department', 'dep_name dep_code')
      .lean();
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }
    const employee = await Employee.findOne({ userId: user._id })
      .select('department employeeId dob gender phone designation maritalStatus createdAt')
      .populate('department', 'dep_name dep_code')
      .lean();
    const departmentId = employee?.department?._id || user.department?._id || user.department;
    const departmentDetails = departmentId
      ? await Department.findById(departmentId).select('dep_name dep_code email phone location status').lean()
      : null;
    const employeeCount = departmentId
      ? await Employee.countDocuments({ department: departmentId })
      : 0;
    return res.status(200).json({
      success: true,
      user: {
        ...user,
        department: employee?.department?.dep_name || user.department?.dep_name || null,
        departmentId: employee?.department?._id || user.department?._id || null,
        departmentCode: employee?.department?.dep_code || null,
        employeeId: employee?.employeeId || user.employeeId || null,
        dateOfBirth: employee?.dob || user.dateOfBirth || null,
        gender: employee?.gender || user.gender || "",
        phone: employee?.phone || user.phone || "",
        designation: employee?.designation || "Department Head",
        maritalStatus: employee?.maritalStatus || "",
        employeeCreatedAt: employee?.createdAt || null,
        departmentDetails: departmentDetails || employee?.department || user.department || null,
        employeeCount,
      },
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Update user profile details
export const updateProfile = async (req, res) => {
  try {
    const { name, email, phone, dateOfBirth, gender, address, currentPassword, newPassword } = req.body;
    const trimmedName = String(name || '').trim().replace(/\s+/g, ' ');
    const trimmedEmail = String(email || '').trim().toLowerCase();
    const trimmedPhone = String(phone || '').trim();
    const allowedGenders = ['Male', 'Female', 'Other', 'Prefer not to say'];
    const normalizedGender = (() => {
      const raw = String(gender || '').trim();
      if (!raw) return '';
      const lower = raw.toLowerCase();
      const mapping = {
        male: 'Male',
        female: 'Female',
        other: 'Other',
        'prefer not to say': 'Prefer not to say',
        prefernottosay: 'Prefer not to say',
      };
      return mapping[lower] || raw;
    })();

    if (!trimmedName || trimmedName.length < 2 || trimmedName.length > 100 || !/^[\p{L} ]+$/u.test(trimmedName)) return res.status(400).json({ success: false, error: 'Full name must contain only letters and spaces.' });
    if (!trimmedEmail || trimmedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    if (!/^09\d{8}$|^\+2519\d{8}$/.test(trimmedPhone)) return res.status(400).json({ success: false, error: 'Please enter a valid Ethiopian phone number.' });
    const existingPhone = await User.findOne({ phone: trimmedPhone, _id: { $ne: req.user._id } });
    if (existingPhone) return res.status(400).json({ success: false, error: 'Phone number is already taken.' });
    const hasGender = Boolean(String(gender || '').trim());
    const hasDateOfBirth = Boolean(dateOfBirth);
    if (hasGender && !allowedGenders.includes(normalizedGender)) return res.status(400).json({ success: false, error: 'Please select a valid gender.' });
    if (hasDateOfBirth && Number.isNaN(new Date(dateOfBirth).getTime())) return res.status(400).json({ success: false, error: 'Please enter a valid date of birth.' });
    const birthDate = hasDateOfBirth ? new Date(dateOfBirth) : null;
    if (birthDate && birthDate > new Date()) return res.status(400).json({ success: false, error: 'Date of birth cannot be in the future.' });
    const minimumBirthDate = new Date(); minimumBirthDate.setFullYear(minimumBirthDate.getFullYear() - 18);
    if (birthDate && birthDate > minimumBirthDate) return res.status(400).json({ success: false, error: 'Employee must be at least 18 years old.' });
    if (String(address || '').trim().length > 200) return res.status(400).json({ success: false, error: 'Address cannot exceed 200 characters.' });

    if (trimmedEmail !== String(req.user.email || '').toLowerCase()) {
      const existingUser = await User.findOne({ email: trimmedEmail, _id: { $ne: req.user._id } });
      if (existingUser) {
        return res.status(400).json({ success: false, error: "Email is already taken" });
      }
    }

    if (newPassword) {
      const userWithPassword = await User.findById(req.user._id).select('password');
      if (!currentPassword || !(await bcrypt.compare(currentPassword, userWithPassword.password))) return res.status(400).json({ success: false, error: currentPassword ? 'Current password is incorrect' : 'Current password is required.' });
      if (await bcrypt.compare(newPassword, userWithPassword.password)) return res.status(400).json({ success: false, error: 'New password must be different from the current password.' });
      if (newPassword.length < 8 || newPassword.length > 128 || !/[A-Z]/.test(newPassword) || !/[a-z]/.test(newPassword) || !/\d/.test(newPassword) || !/[^A-Za-z0-9]/.test(newPassword)) {
        return res.status(400).json({ success: false, error: 'Password must be 8-128 characters and include uppercase, lowercase, number, and special character.' });
      }
    }

    const update = { name: trimmedName, email: trimmedEmail, phone: trimmedPhone, address: String(address || '').trim(), updatedAt: Date.now() };
    if (birthDate) update.dateOfBirth = birthDate;
    if (hasGender) update.gender = normalizedGender;
    if (newPassword) update.password = await bcrypt.hash(newPassword, 10);
    const updatedUser = await User.findByIdAndUpdate(req.user._id, { $set: update }, { new: true, runValidators: false }).select('-password');

    const employeeUpdate = { phone: trimmedPhone };
    if (birthDate) employeeUpdate.dob = birthDate;
    if (hasGender) employeeUpdate.gender = normalizedGender;
    await Employee.updateOne({ userId: req.user._id }, { $set: employeeUpdate });

    return res.status(200).json({ 
      success: true, 
      message: "Profile updated successfully", 
      user: updatedUser 
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Update the authenticated user's profile photo.
export const updateProfilePhoto = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, error: "A profile photo is required" });
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(req.file.mimetype) || req.file.size > 10 * 1024 * 1024) {
      return res.status(400).json({ success: false, error: 'Only JPG, PNG, or WEBP images up to 10 MB are allowed.' });
    }
    const fileBytes = await fs.readFile(req.file.path);
    const validSignature = (req.file.mimetype === 'image/jpeg' && fileBytes[0] === 0xff && fileBytes[1] === 0xd8)
      || (req.file.mimetype === 'image/png' && fileBytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
      || (req.file.mimetype === 'image/webp' && fileBytes.subarray(0, 4).toString() === 'RIFF' && fileBytes.subarray(8, 12).toString() === 'WEBP');
    if (!validSignature) return res.status(400).json({ success: false, error: 'Invalid or corrupted image file.' });
    const profileImage = `/uploads/${req.file.filename}`;
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { profileImage, updatedAt: Date.now() } },
      { new: true, runValidators: false }
    ).select('-password');

    return res.status(200).json({ success: true, message: "Profile photo updated successfully", user: updatedUser });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const updateEmployeeProfilePhoto = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: "A profile photo is required." });
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(req.file.mimetype) || req.file.size > 2 * 1024 * 1024) {
      return res.status(400).json({ success: false, error: "Only JPG, PNG, or WEBP images up to 2 MB are allowed." });
    }

    const employee = await Employee.findById(req.params.employeeId).select('userId');
    if (!employee?.userId) return res.status(404).json({ success: false, error: "Employee profile not found." });

    const fileBytes = await fs.readFile(req.file.path);
    const validSignature = (req.file.mimetype === 'image/jpeg' && fileBytes[0] === 0xff && fileBytes[1] === 0xd8)
      || (req.file.mimetype === 'image/png' && fileBytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])))
      || (req.file.mimetype === 'image/webp' && fileBytes.subarray(0, 4).toString() === 'RIFF' && fileBytes.subarray(8, 12).toString() === 'WEBP');
    if (!validSignature) return res.status(400).json({ success: false, error: "Invalid or corrupted image file." });

    const updatedUser = await User.findByIdAndUpdate(
      employee.userId,
      { $set: { profileImage: `/uploads/${req.file.filename}`, updatedAt: Date.now() } },
      { new: true, runValidators: false }
    ).select('-password');
    if (!updatedUser) return res.status(404).json({ success: false, error: "Employee user account not found." });

    return res.status(200).json({ success: true, message: "Employee profile photo updated successfully.", user: updatedUser });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message || "Unable to update employee profile photo." });
  }
};

// Update security preferences without changing profile fields.
export const updateSecuritySettings = async (req, res) => {
  try {
    if (typeof req.body.twoFactorEnabled !== "boolean") {
      return res.status(400).json({ success: false, error: "twoFactorEnabled must be a boolean" });
    }

    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { twoFactorEnabled: req.body.twoFactorEnabled, updatedAt: Date.now() } },
      { new: true, runValidators: false }
    ).select('-password');

    return res.status(200).json({ success: true, message: "Security settings updated successfully", user: updatedUser });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const getProfileOverview = async (req, res) => {
  try {
    const activities = await AuditLog.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(10).lean();
    const user = await User.findById(req.user._id).select('notificationPreferences twoFactorEnabled lastLogin').lean();
    return res.status(200).json({ success: true, activities, preferences: user?.notificationPreferences || {}, twoFactorEnabled: user?.twoFactorEnabled || false, lastLogin: user?.lastLogin || null });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const updateNotificationPreferences = async (req, res) => {
  try {
    const allowed = ['newClearanceRequest', 'departmentActionRequired', 'clearanceCompleted', 'securityAlerts', 'systemAlerts', 'emailNotifications', 'inAppNotifications'];
    const preferences = Object.fromEntries(Object.entries(req.body).filter(([key, value]) => allowed.includes(key) && typeof value === 'boolean'));
    const updatedUser = await User.findByIdAndUpdate(req.user._id, { $set: Object.fromEntries(Object.entries(preferences).map(([key, value]) => [`notificationPreferences.${key}`, value])) }, { new: true }).select('notificationPreferences');
    return res.status(200).json({ success: true, preferences: updatedUser.notificationPreferences });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};