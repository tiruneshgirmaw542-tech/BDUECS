import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createPasswordResetGrant,
  createPasswordResetOtp,
  getPasswordResetGrantExpiresAt,
  getPasswordResetOtpExpiresAt,
  hashPasswordResetGrant,
  isValidPasswordResetGrant,
  isValidPasswordResetOtp,
  passwordMeetsRequirements,
} from './authController.js';
import {
  getEffectiveEmailSettings,
  isSmsConfigured,
  sendPasswordResetOtpSms,
} from '../utils/notificationDelivery.js';
import { isTokenVersionCurrent } from '../middleware/authmiddleware.js';

test('creates a six-digit OTP and enforces the five-minute expiry', () => {
  const now = Date.parse('2026-01-01T00:00:00.000Z');
  const otp = createPasswordResetOtp();

  assert.match(otp, /^\d{6}$/);
  assert.equal(isValidPasswordResetOtp(otp), true);
  assert.equal(isValidPasswordResetOtp('12345'), false);
  assert.equal(isValidPasswordResetOtp('12a456'), false);
  assert.equal(getPasswordResetOtpExpiresAt(now).getTime() - now, 5 * 60 * 1000);
});

test('creates a one-time reset grant whose hash is distinct from the returned token', () => {
  const grant = createPasswordResetGrant();
  const now = Date.parse('2026-01-01T00:00:00.000Z');

  assert.match(grant.token, /^[a-f\d]{64}$/i);
  assert.match(grant.tokenHash, /^[a-f\d]{64}$/i);
  assert.notEqual(grant.token, grant.tokenHash);
  assert.equal(grant.tokenHash, hashPasswordResetGrant(grant.token));
  assert.equal(isValidPasswordResetGrant(grant.token), true);
  assert.equal(isValidPasswordResetGrant('not-a-grant'), false);
  assert.equal(getPasswordResetGrantExpiresAt(now).getTime() - now, 10 * 60 * 1000);
});

test('enforces the configured password requirements', () => {
  assert.equal(passwordMeetsRequirements('StrongPass1!'), true);
  assert.equal(passwordMeetsRequirements('weakpass1!'), false);
  assert.equal(passwordMeetsRequirements('StrongPass1!', {
    minPasswordLength: 13,
    requireUppercase: true,
    requireLowercase: true,
    requireNumber: true,
    requireSpecialCharacter: true,
  }), false);
  assert.equal(passwordMeetsRequirements('long-enough', {
    minPasswordLength: 8,
    requireUppercase: false,
    requireLowercase: true,
    requireNumber: false,
    requireSpecialCharacter: false,
  }), true);
});

test('SMS recovery is configured only when all Twilio settings are present', () => {
  const keys = ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_FROM_NUMBER'];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));

  try {
    for (const key of keys) process.env[key] = '';
    assert.equal(isSmsConfigured(), false);

    process.env.TWILIO_ACCOUNT_SID = 'AC00000000000000000000000000000000';
    process.env.TWILIO_AUTH_TOKEN = 'test-auth-token';
    process.env.TWILIO_FROM_NUMBER = '+15551234567';
    assert.equal(isSmsConfigured(), true);
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});

test('password reset SMS uses Twilio and normalizes Ethiopian phone numbers', async () => {
  const keys = ['TWILIO_ACCOUNT_SID', 'TWILIO_AUTH_TOKEN', 'TWILIO_FROM_NUMBER'];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  const previousFetch = globalThis.fetch;
  let request;

  Object.assign(process.env, {
    TWILIO_ACCOUNT_SID: 'AC00000000000000000000000000000000',
    TWILIO_AUTH_TOKEN: 'test-auth-token',
    TWILIO_FROM_NUMBER: '+15551234567',
  });
  globalThis.fetch = async (url, options) => {
    request = { url, options };
    return { ok: true };
  };

  try {
    await sendPasswordResetOtpSms('0912345678', '123456');
    assert.match(request.url, /\/Accounts\/AC00000000000000000000000000000000\/Messages\.json$/);
    const form = new URLSearchParams(request.options.body);
    assert.equal(form.get('To'), '+251912345678');
    assert.equal(form.get('From'), '+15551234567');
    assert.match(form.get('Body'), /123456/);
    assert.match(request.options.headers.Authorization, /^Basic /);
  } finally {
    globalThis.fetch = previousFetch;
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});

test('SMTP environment values still override saved settings for other notifications', () => {
  const keys = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_SECURE', 'EMAIL_FROM', 'EMAIL_FROM_NAME'];
  const previous = Object.fromEntries(keys.map((key) => [key, process.env[key]]));
  Object.assign(process.env, {
    SMTP_HOST: 'smtp.example.test',
    SMTP_PORT: '587',
    SMTP_USER: 'unit-user',
    SMTP_PASS: 'unit-password',
    SMTP_SECURE: 'false',
    EMAIL_FROM: 'notifications@example.test',
    EMAIL_FROM_NAME: 'Test Sender',
  });

  try {
    const settings = getEffectiveEmailSettings({
      emailSettings: {
        enabled: false,
        smtpHost: 'saved.example.test',
        smtpUsername: 'saved-user',
        senderEmail: 'saved@example.test',
      },
    });

    assert.equal(settings.enabled, true);
    assert.equal(settings.smtpHost, 'smtp.example.test');
    assert.equal(settings.smtpPort, 587);
    assert.equal(settings.smtpUsername, 'unit-user');
    assert.equal(settings.smtpPassword, 'unit-password');
    assert.equal(settings.senderEmail, 'notifications@example.test');
    assert.equal(settings.encryption, 'TLS');
  } finally {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  }
});

test('incrementing a user token version invalidates older sessions', () => {
  assert.equal(isTokenVersionCurrent(0, 0), true);
  assert.equal(isTokenVersionCurrent(undefined, 0), true);
  assert.equal(isTokenVersionCurrent(0, 1), false);
  assert.equal(isTokenVersionCurrent(2, 2), true);
});
