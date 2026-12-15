import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    employeeId: { type: String, default: "" },
    username: { type: String, required: true, unique: true },
    email: { type: String, required: true, unique: true },
    phone: { type: String, default: "" },
    department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", default: null },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, default: "" },
    address: { type: String, default: "" },
    permissions: { type: [String], default: [] },
    password: { type: String, required: true },
    profileImage: { type: String, default: null },
    twoFactorEnabled: { type: Boolean, default: false },
    notificationPreferences: {
      newClearanceRequest: { type: Boolean, default: true },
      departmentActionRequired: { type: Boolean, default: true },
      clearanceCompleted: { type: Boolean, default: true },
      securityAlerts: { type: Boolean, default: true },
      systemAlerts: { type: Boolean, default: false },
      emailNotifications: { type: Boolean, default: true },
      inAppNotifications: { type: Boolean, default: true }
    },
    role: { type: String, default: null },
    status: { type: String, enum: ["PENDING", "ACTIVE", "INACTIVE", "Active", "Inactive"], default: "PENDING" },
    loginEnabled: { type: Boolean, default: true },
    mustChangePassword: { type: Boolean, default: false },
    lastLogin: { type: Date, default: null },
    failedLoginAttempts: { type: Number, default: 0 },
    lockedUntil: { type: Date, default: null },
    passwordResetOtpHash: { type: String, default: null, select: false },
    passwordResetOtpExpires: { type: Date, default: null, select: false },
    passwordResetOtpAttempts: { type: Number, default: 0, select: false },
    passwordResetOtpRequestedAt: { type: Date, default: null, select: false },
    passwordResetGrantHash: { type: String, default: null, select: false },
    passwordResetGrantExpires: { type: Date, default: null, select: false },
    authTokenVersion: { type: Number, default: 0, select: false },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);
export default User;