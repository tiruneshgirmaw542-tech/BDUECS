import Setting from '../models/Setting.js';
import User from '../models/User.js';
import bcrypt from 'bcrypt';
import AuditLog from '../models/AuditLog.js';
import nodemailer from 'nodemailer';
import mongoose from 'mongoose';
import os from 'os';
import { sendTestSms } from '../utils/notificationDelivery.js';
import { decryptSecret } from '../utils/secretEncryption.js';

// Fetch all system settings
export const getSettings = async (req, res) => {
  try {
    let settings = await Setting.findOne();
    if (!settings) {
      settings = await Setting.create({});
    }
    return res.status(200).json({ success: true, settings });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Update University Info
export const updateUniversityInfo = async (req, res) => {
  try {
    const { universityName, address, phone, email, website } = req.body;
    let settings = await Setting.findOne();

    if (!settings) {
      settings = new Setting();
    }

    let logoPath = settings.universityInfo.logo;
    if (req.file) {
      logoPath = req.file.filename;
    }

    settings.universityInfo = {
      universityName,
      address,
      phone,
      email,
      website,
      logo: logoPath
    };
    settings.updatedAt = Date.now();

    await settings.save();
    await AuditLog.create({ user: req.user._id, userName: req.user.name, role: req.user.role, action: 'UPDATE_SETTINGS', targetModule: 'University Information', details: 'Updated university information', ipAddress: req.ip });
    return res.status(200).json({ success: true, message: "University Information updated successfully", settings });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Update System Settings
export const updateSystemSettings = async (req, res) => {
  try {
    const { systemName, theme, maxUploadSizeMB, emailNotifications, maintenanceMode } = req.body;
    let settings = await Setting.findOne();

    if (!settings) {
      settings = new Setting();
    }

    settings.systemSettings = {
      systemName,
      theme,
      maxUploadSizeMB,
      emailNotifications,
      maintenanceMode
    };
    settings.updatedAt = Date.now();

    await settings.save();
    await AuditLog.create({ user: req.user._id, userName: req.user.name, role: req.user.role, action: 'UPDATE_SETTINGS', targetModule: 'System Settings', details: 'Updated system settings', ipAddress: req.ip });
    return res.status(200).json({ success: true, message: "System settings updated successfully", settings });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Backup Database (Trigger JSON/Dump download)
export const backupDatabase = async (req, res) => {
  try {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupFileName = `database-backup-${timestamp}.json`;

    const collections = {};
    const collectionNames = (await mongoose.connection.db.listCollections().toArray()).map(({ name }) => name);
    for (const collectionName of collectionNames) {
      collections[collectionName] = await mongoose.connection.db.collection(collectionName).find({}).toArray();
    }
    const backupData = { backupDate: new Date(), status: "Success", version: "1.0.0", collections };
    await AuditLog.create({ user: req.user._id, userName: req.user.name, role: req.user.role, action: 'BACKUP_CREATED', targetModule: 'Backup & Recovery', details: `Database backup generated: ${backupFileName}`, ipAddress: req.ip });

    return res.status(200).json({
      success: true,
      message: "Database backup generated successfully",
      fileName: backupFileName,
      data: backupData
    });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

// Change Password
export const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const settings = await Setting.findOne();
    const policy = settings?.securitySettings || {};
    const passwordErrors = [];
    if (newPassword.length < (policy.minPasswordLength || 8)) passwordErrors.push(`at least ${policy.minPasswordLength || 8} characters`);
    if (policy.requireUppercase !== false && !/[A-Z]/.test(newPassword)) passwordErrors.push('an uppercase letter');
    if (policy.requireLowercase !== false && !/[a-z]/.test(newPassword)) passwordErrors.push('a lowercase letter');
    if (policy.requireNumber !== false && !/[0-9]/.test(newPassword)) passwordErrors.push('a number');
    if (policy.requireSpecialCharacter !== false && !/[^A-Za-z0-9]/.test(newPassword)) passwordErrors.push('a special character');
    if (passwordErrors.length) return res.status(400).json({ success: false, error: `Password must contain ${passwordErrors.join(', ')}.` });
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({ success: false, error: "Incorrect current password" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await User.updateOne({ _id: user._id }, { password: hashedPassword });
    await AuditLog.create({ user: req.user._id, userName: req.user.name, role: req.user.role, action: 'PASSWORD_CHANGED', targetModule: 'Security', details: 'Password changed successfully', ipAddress: req.ip });

    return res.status(200).json({ success: true, message: "Password changed successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const updateAdvancedSettings = async (req, res) => {
  try {
    const { section, values } = req.body;
    const allowedSections = ['notificationSettings', 'emailSettings', 'workflowSettings', 'securitySettings'];
    if (!allowedSections.includes(section) || !values || typeof values !== 'object') {
      return res.status(400).json({ success: false, error: 'Invalid settings section.' });
    }

    let settings = await Setting.findOne();
    if (!settings) settings = new Setting();
    const nextValues = { ...values };
    if (section === 'emailSettings' && !nextValues.smtpPassword) {
      delete nextValues.smtpPassword;
    }
    settings[section] = { ...settings[section]?.toObject?.(), ...nextValues };
    settings.updatedAt = Date.now();
    await settings.save();
    await AuditLog.create({ user: req.user._id, userName: req.user.name, role: req.user.role, action: 'UPDATE_SETTINGS', targetModule: section, details: `Updated ${section}`, ipAddress: req.ip });
    return res.status(200).json({ success: true, message: 'Settings updated successfully.', settings });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const getSecurityOverview = async (req, res) => {
  try {
    const [activity, lockedAccounts] = await Promise.all([
      AuditLog.find({ targetModule: 'Security' }).populate('user', 'name email role').sort({ createdAt: -1 }).limit(10),
      User.find({ lockedUntil: { $gt: new Date() } }).select('name email role lockedUntil failedLoginAttempts').sort({ lockedUntil: 1 }).limit(10)
    ]);
    return res.status(200).json({ success: true, activity, lockedAccounts });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

const createTransporter = (emailSettings) => nodemailer.createTransport({
  host: emailSettings.smtpHost,
  port: Number(emailSettings.smtpPort) || 587,
  secure: emailSettings.encryption === 'SSL',
  requireTLS: emailSettings.encryption === 'TLS',
  auth: emailSettings.smtpUsername ? { user: String(emailSettings.smtpUsername).trim(), pass: decryptSecret(emailSettings.smtpPassword).replace(/\s/g, '') } : undefined,
});

export const sendTestEmail = async (req, res) => {
  try {
    const { email, language = 'English' } = req.body;
    if (!email) return res.status(400).json({ success: false, error: 'Test email address is required.' });
    const settings = await Setting.findOne();
    const emailSettings = settings?.emailSettings;
    if (!emailSettings?.smtpHost || !emailSettings.senderEmail) return res.status(400).json({ success: false, error: 'Save SMTP host and sender email before testing.' });
    const transporter = createTransporter(emailSettings);
    await transporter.sendMail({ from: `"${emailSettings.senderName}" <${emailSettings.senderEmail}>`, to: email, subject: 'BDU Clearance System email test', text: language === 'Amharic' ? 'ይህ ከBDU Clearance System የተላከ የሙከራ ኢሜይል ነው።' : 'This is a test email from the BDU Clearance System.' });
    await AuditLog.create({ user: req.user._id, userName: req.user.name, role: req.user.role, action: 'EMAIL_SENT', targetModule: 'Email', details: `Test email sent to ${email}`, ipAddress: req.ip });
    return res.status(200).json({ success: true, message: 'Test email sent successfully.' });
  } catch (error) {
    await AuditLog.create({ user: req.user._id, userName: req.user.name, role: req.user.role, action: 'EMAIL_FAILED', targetModule: 'Email', details: error.message, ipAddress: req.ip }).catch(() => {});
    return res.status(502).json({ success: false, error: error.message || 'Email service is unavailable.' });
  }
};

export const sendTestSmsNotification = async (req, res) => {
  try {
    const phone = String(req.body.phone || '').trim();
    if (!phone) return res.status(400).json({ success: false, error: 'Test phone number is required.' });
    await sendTestSms(phone);
    await AuditLog.create({ user: req.user._id, userName: req.user.name, role: req.user.role, action: 'SMS_SENT', targetModule: 'SMS', details: 'Test SMS sent successfully', ipAddress: req.ip });
    return res.status(200).json({ success: true, message: 'Test SMS sent successfully.' });
  } catch (error) {
    await AuditLog.create({ user: req.user._id, userName: req.user.name, role: req.user.role, action: 'SMS_FAILED', targetModule: 'SMS', details: error.message, ipAddress: req.ip }).catch(() => {});
    return res.status(502).json({ success: false, error: error.message || 'SMS service is unavailable.' });
  }
};

export const getEmailOverview = async (req, res) => {
  try {
    const [logs, sent, failed] = await Promise.all([
      AuditLog.find({ targetModule: 'Email' }).sort({ createdAt: -1 }).limit(10),
      AuditLog.countDocuments({ targetModule: 'Email', action: 'EMAIL_SENT' }),
      AuditLog.countDocuments({ targetModule: 'Email', action: 'EMAIL_FAILED' })
    ]);
    return res.status(200).json({ success: true, logs, statistics: { sent, failed, total: sent + failed } });
  } catch (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
};

export const testEmailConnection = async (req, res) => {
  try {
    const settings = await Setting.findOne();
    const emailSettings = settings?.emailSettings;
    if (!emailSettings?.smtpHost) return res.status(400).json({ success: false, error: 'Save an SMTP host before testing the connection.' });
    const transporter = createTransporter(emailSettings);
    await transporter.verify();
    await AuditLog.create({ user: req.user._id, userName: req.user.name, role: req.user.role, action: 'EMAIL_CONNECTION_TESTED', targetModule: 'Email', details: `SMTP connection verified for ${emailSettings.smtpHost}`, ipAddress: req.ip });
    return res.status(200).json({ success: true, message: 'SMTP connection verified successfully.' });
  } catch (error) {
    await AuditLog.create({ user: req.user._id, userName: req.user.name, role: req.user.role, action: 'EMAIL_CONNECTION_FAILED', targetModule: 'Email', details: error.message, ipAddress: req.ip }).catch(() => {});
    return res.status(502).json({ success: false, error: error.message || 'SMTP connection failed.' });
  }
};

export const getSystemInformation = async (req, res) => {
  try {
    const connection = mongoose.connection;
    const connected = connection.readyState === 1 && Boolean(connection.db);
    const database = connected ? await connection.db.stats() : null;
    const collections = connected ? await connection.db.listCollections().toArray() : [];
    const settings = await Setting.findOne().select('updatedAt universityInfo systemSettings').lean();
    const lastBackup = await AuditLog.findOne({ action: 'BACKUP_CREATED' }).sort({ createdAt: -1 }).select('createdAt').lean();

    return res.status(200).json({
      success: true,
      application: {
        name: settings?.systemSettings?.systemName || 'BDU Employee Clearance System',
        version: 'v1.0.0',
        environment: process.env.NODE_ENV || 'development',
        language: 'English',
        lastSettingsUpdate: settings?.updatedAt || null,
      },
      database: {
        name: connection.name || 'MongoDB',
        host: connection.host || 'unknown',
        port: connection.port || null,
        status: connected ? 'Connected' : 'Disconnected',
        sizeBytes: database?.dataSize || 0,
        collections: collections.length,
        indexes: database?.indexes || 0,
      },
      server: {
        name: 'Node.js / Express',
        nodeVersion: process.version,
        host: os.hostname(),
        port: Number(process.env.PORT) || 5007,
        operatingSystem: `${os.platform()} ${os.release()}`,
        uptimeSeconds: Math.floor(process.uptime()),
        memoryUsedBytes: process.memoryUsage().rss,
        memoryTotalBytes: os.totalmem(),
      },
      status: {
        online: true,
        lastBackup: lastBackup?.createdAt || null,
        maintenanceMode: settings?.systemSettings?.maintenanceMode === true,
        ssl: req.secure,
      },
      organization: {
        name: settings?.universityInfo?.universityName || 'Bahir Dar University',
        email: settings?.universityInfo?.email || '',
        website: settings?.universityInfo?.website || '',
      },
    });
  } catch (error) {
    console.error('Error loading system information:', error);
    return res.status(500).json({ success: false, error: 'Unable to load system information.' });
  }
};