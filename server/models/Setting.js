import mongoose from 'mongoose';
import { encryptSecret } from '../utils/secretEncryption.js';

const settingSchema = new mongoose.Schema({
  universityInfo: {
    universityName: { type: String, default: "Bahir Dar University" },
    address: { type: String, default: "P.O.Box 79, Bahir Dar, Ethiopia" },
    phone: { type: String, default: "058-220-0000" },
    email: { type: String, default: "info@bdu.edu.et" },
    website: { type: String, default: "www.bdu.edu.et" },
    logo: { type: String, default: "" }
  },
  systemSettings: {
    systemName: { type: String, default: "BDU Clearance System" },
    theme: { type: String, default: "light" },
    maxUploadSizeMB: { type: Number, default: 10 },
    emailNotifications: { type: Boolean, default: true },
    maintenanceMode: { type: Boolean, default: false }
  },
  securitySettings: {
    minPasswordLength: { type: Number, default: 8 },
    requireUppercase: { type: Boolean, default: true },
    requireLowercase: { type: Boolean, default: true },
    requireNumber: { type: Boolean, default: true },
    requireSpecialCharacter: { type: Boolean, default: true },
    passwordExpirationDays: { type: Number, default: 90 },
    forcePasswordChange: { type: String, default: "On first login (New users)" },
    maxLoginAttempts: { type: Number, default: 5 },
    accountLockDuration: { type: Number, default: 15 },
    sessionTimeout: { type: Number, default: 30 },
    twoFactorAuthentication: { type: Boolean, default: false },
    loginActivityMonitoring: { type: Boolean, default: true },
    adminAccessRestriction: { type: String, default: "Admin Only (Recommended)" },
    notifyFailedLogin: { type: Boolean, default: true },
    notifyAccountLock: { type: Boolean, default: true },
    notifyPasswordChange: { type: Boolean, default: true },
    notifyNewAdmin: { type: Boolean, default: true },
    notifyCriticalChanges: { type: Boolean, default: true }
  },
  notificationSettings: {
    enabled: { type: Boolean, default: true },
    channels: {
      inApp: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      sms: { type: Boolean, default: false }
    },
    departments: {
      hr: { type: Boolean, default: true },
      ict: { type: Boolean, default: true },
      finance: { type: Boolean, default: true },
      library: { type: Boolean, default: true },
      property: { type: Boolean, default: true },
      academicAffairs: { type: Boolean, default: true },
      sport: { type: Boolean, default: true },
      deptHead: { type: Boolean, default: true },
      employee: { type: Boolean, default: true }
    },
    events: { type: Map, of: Boolean, default: {} },
    retentionDays: { type: Number, default: 90 }
  },
  emailSettings: {
    enabled: { type: Boolean, default: true },
    smtpHost: { type: String, default: "" },
    smtpPort: { type: Number, default: 587 },
    smtpUsername: { type: String, default: "" },
    smtpPassword: { type: String, default: "" },
    senderName: { type: String, default: "BDU Clearance System" },
    senderEmail: { type: String, default: "" },
    replyToEmail: { type: String, default: "" },
    ccEmail: { type: String, default: "" },
    encryption: { type: String, default: "TLS" },
    authentication: { type: String, default: "Login" },
    departmentRouting: { type: Map, of: [String], default: {} },
    templates: {
      clearanceSubmitted: { type: String, default: "Clearance request submitted for review." },
      clearanceApproved: { type: String, default: "Your clearance request has been approved." },
      clearanceReturned: { type: String, default: "Your clearance request needs correction." },
      certificateGenerated: { type: String, default: "Your clearance certificate is ready." },
      passwordReset: { type: String, default: "Your password has been reset successfully." }
    }
  },
  workflowSettings: {
    enabled: { type: Boolean, default: true },
    requireAllDepartments: { type: Boolean, default: true },
    approvalMode: { type: String, default: "Sequential" },
    reminderDays: { type: Number, default: 3 },
    autoEscalation: { type: Boolean, default: true },
    escalationDays: { type: Number, default: 2 },
    rejectionReasonRequired: { type: Boolean, default: true },
    finalApprovalRequired: { type: Boolean, default: true },
    allowEmployeeCancel: { type: Boolean, default: true },
    deadlineDays: { type: Number, default: 3 },
    description: { type: String, default: "This workflow defines the standard employee clearance process." },
    steps: {
      type: [{
        key: { type: String, required: true },
        name: { type: String, required: true },
        description: { type: String, default: "" },
        required: { type: Boolean, default: true },
        enabled: { type: Boolean, default: true }
      }],
      default: [
        { key: "deptHead", name: "Department Head", description: "Initial review and recommendation" },
        { key: "library", name: "Library", description: "Library clearance" },
        { key: "finance", name: "Finance", description: "Financial clearance" },
        { key: "property", name: "Property", description: "Property clearance" },
        { key: "ict", name: "ICT", description: "ICT clearance" },
        { key: "hr", name: "HR", description: "Human resources clearance" },
        { key: "sport", name: "Sport", description: "Sport clearance" },
        { key: "finalApproval", name: "Final Approval (HR)", description: "Final clearance approval" },
        { key: "certificate", name: "Certificate Generation", description: "Generate clearance certificate", required: false }
      ]
    }
  },
  updatedAt: { type: Date, default: Date.now }
}, {
  toJSON: {
    transform: (doc, ret) => {
      if (ret.emailSettings) {
        ret.emailSettings.smtpPasswordConfigured = Boolean(ret.emailSettings.smtpPassword);
        delete ret.emailSettings.smtpPassword;
      }
      return ret;
    }
  }
});

settingSchema.pre('save', function () {
  const password = this.emailSettings?.smtpPassword;
  if (password) this.emailSettings.smtpPassword = encryptSecret(password);
});

const Setting = mongoose.model("Setting", settingSchema);
export default Setting;