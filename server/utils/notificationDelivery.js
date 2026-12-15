import nodemailer from 'nodemailer';
import Setting from '../models/Setting.js';
import User from '../models/User.js';
import Employee from '../models/Employee.js';
import AuditLog from '../models/AuditLog.js';
import { decryptSecret } from './secretEncryption.js';

const normalizePhone = (phone) => {
  const compactPhone = String(phone || '').trim().replace(/[\s()-]/g, '');
  let internationalPhone = compactPhone;
  if (/^09\d{8}$/.test(compactPhone)) internationalPhone = `+251${compactPhone.slice(1)}`;
  else if (/^2519\d{8}$/.test(compactPhone)) internationalPhone = `+${compactPhone}`;
  else if (/^00\d+$/.test(compactPhone)) internationalPhone = `+${compactPhone.slice(2)}`;

  if (!/^\+[1-9]\d{7,14}$/.test(internationalPhone)) {
    throw new Error('Enter a valid phone number, such as +2519XXXXXXXX or 09XXXXXXXX.');
  }
  return internationalPhone;
};

const sendSms = async (phone, message) => {
  const { TWILIO_ACCOUNT_SID: accountSid, TWILIO_AUTH_TOKEN: authToken, TWILIO_FROM_NUMBER: fromNumber } = process.env;
  if (!accountSid || !authToken || !fromNumber) throw new Error('SMS is not configured. Set the Twilio account SID, auth token, and sender number on the server.');

  const body = new URLSearchParams({ To: normalizePhone(phone), From: fromNumber, Body: message });
  const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from(`${accountSid}:${authToken}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!response.ok) {
    const result = await response.json().catch(() => null);
    throw new Error(result?.message || `SMS provider returned ${response.status}.`);
  }
};

export const sendTestSms = (phone) => sendSms(phone, 'This is a test SMS from the BDU Clearance System.');

export const getEffectiveEmailSettings = (settings) => {
  const saved = settings?.emailSettings || {};
  const smtpHost = process.env.SMTP_HOST?.trim() || saved.smtpHost;
  const senderEmail = process.env.EMAIL_FROM?.trim() || saved.senderEmail;
  const smtpUsername = process.env.SMTP_USER?.trim() || saved.smtpUsername;
  const secureOverride = process.env.SMTP_SECURE?.trim().toLowerCase();
  const encryption = secureOverride === 'true'
    ? 'SSL'
    : secureOverride === 'false'
      ? 'TLS'
      : saved.encryption || 'TLS';
  const hasEnvironmentConfiguration = Boolean(process.env.SMTP_HOST?.trim() || process.env.EMAIL_FROM?.trim());

  return {
    ...saved,
    enabled: hasEnvironmentConfiguration ? Boolean(smtpHost && senderEmail) : saved.enabled,
    smtpHost,
    smtpPort: Number(process.env.SMTP_PORT) || Number(saved.smtpPort) || 587,
    smtpUsername,
    smtpPassword: process.env.SMTP_PASS || (smtpUsername ? decryptSecret(saved.smtpPassword) : ''),
    senderEmail,
    senderName: process.env.EMAIL_FROM_NAME?.trim() || saved.senderName || 'BDU Clearance System',
    encryption,
  };
};

const createEmailTransporter = (emailSettings) => nodemailer.createTransport({
  host: emailSettings.smtpHost,
  port: Number(emailSettings.smtpPort) || 587,
  secure: emailSettings.encryption === 'SSL',
  requireTLS: emailSettings.encryption === 'TLS',
  auth: emailSettings.smtpUsername
    ? { user: String(emailSettings.smtpUsername).trim(), pass: emailSettings.smtpPassword }
    : undefined,
});

const sendEmail = async (recipient, notification, settings) => {
  const emailSettings = getEffectiveEmailSettings(settings);
  if (!recipient?.email) throw new Error('Recipient does not have an email address.');
  if (!emailSettings?.enabled || !emailSettings.smtpHost || !emailSettings.senderEmail) throw new Error('Email is not configured. Set up and enable SMTP in Admin Settings.');
  const transporter = createEmailTransporter(emailSettings);
  await transporter.sendMail({
    from: `"${emailSettings.senderName || 'BDU Clearance System'}" <${emailSettings.senderEmail}>`,
    to: recipient.email,
    cc: emailSettings.ccEmail || undefined,
    replyTo: emailSettings.replyToEmail || undefined,
    subject: notification.title,
    text: `${notification.message}${notification.link ? `\n\nOpen the system: ${notification.link}` : ''}`,
  });
};

export const isEmailConfigured = (settings) => {
  const emailSettings = getEffectiveEmailSettings(settings);
  return Boolean(emailSettings.enabled && emailSettings.smtpHost && emailSettings.senderEmail);
};

export const sendPasswordResetOtpEmail = async (email, otp, language = 'en', settings) => {
  if (!/^\d{6}$/.test(otp)) throw new Error('Password reset OTP must be six digits.');
  if (!email) throw new Error('Recipient does not have an email address.');

  const emailSettings = getEffectiveEmailSettings(settings);
  if (!emailSettings.enabled || !emailSettings.smtpHost || !emailSettings.senderEmail) {
    throw new Error('Email is not configured. Set up and enable SMTP in Admin Settings.');
  }

  const subject = language === 'am'
    ? 'የይለፍ ቃል ማደሻ ማረጋገጫ ኮድ'
    : 'Password reset verification code';
  const message = language === 'am'
    ? `የይለፍ ቃልዎን ለማደስ የማረጋገጫ ኮድዎ ${otp} ነው። ኮዱ በ5 ደቂቃ ውስጥ ጊዜው ያልፋል። ኮዱን ለማንም አያጋሩ።`
    : `Your password reset verification code is ${otp}. It expires in 5 minutes. Do not share this code with anyone.`;

  const transporter = createEmailTransporter(emailSettings);
  await transporter.sendMail({
    from: `"${emailSettings.senderName || 'BDU Clearance System'}" <${emailSettings.senderEmail}>`,
    to: email,
    subject,
    text: message,
  });
};

export const deliverNotification = async (notificationId) => {
  try {
    const Notification = (await import('../models/Notification.js')).default;
    const [notification, settings] = await Promise.all([
      Notification.findById(notificationId).lean(),
      Setting.findOne().lean(),
    ]);
    if (!notification || notification.skipExternalDelivery || settings?.notificationSettings?.enabled === false) return;

    const recipient = await User.findById(notification.recipient).select('name role email phone notificationPreferences').lean();
    if (!recipient) return;
    const employee = await Employee.findOne({ userId: recipient._id }).select('phone').lean();
    recipient.phone = recipient.phone || employee?.phone || '';
    const channels = settings?.notificationSettings?.channels || {};
    const deliveries = [];
    if (channels.email !== false && recipient.notificationPreferences?.emailNotifications !== false) {
      deliveries.push({ channel: 'Email', send: () => sendEmail(recipient, notification, settings) });
    }
    if (channels.sms === true) deliveries.push({ channel: 'SMS', send: () => sendSms(recipient.phone, notification.message) });

    await Promise.all(deliveries.map(async ({ channel, send }) => {
      try {
        await send();
        await AuditLog.create({
          user: recipient._id,
          userName: recipient.name || 'Recipient',
          role: recipient.role || 'unknown',
          action: `${channel.toUpperCase()}_SENT`,
          targetModule: channel,
          details: `${channel} delivered for "${notification.title}".`,
        });
      } catch (error) {
        let message = String(error.message || 'Delivery failed.');
        if (recipient.email) message = message.replaceAll(recipient.email, '[email]');
        if (recipient.phone) message = message.replaceAll(recipient.phone, '[phone]');
        await AuditLog.create({
          user: recipient._id,
          userName: recipient.name || 'Recipient',
          role: recipient.role || 'unknown',
          action: `${channel.toUpperCase()}_FAILED`,
          targetModule: channel,
          details: `${channel} failed for "${notification.title}": ${message}`,
        }).catch(() => {});
        console.error(`${channel} notification delivery failed:`, message);
      }
    }));
  } catch (error) {
    console.error('Notification delivery setup failed:', error.message);
  }
};
