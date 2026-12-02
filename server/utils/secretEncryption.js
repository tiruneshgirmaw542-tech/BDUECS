import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';

const ENCRYPTED_PREFIX = 'enc:v1:';

const getEncryptionKey = () => {
  const key = process.env.SMTP_PASSWORD_ENCRYPTION_KEY || '';
  if (!/^[\da-f]{64}$/i.test(key)) {
    throw new Error('SMTP_PASSWORD_ENCRYPTION_KEY must be set to a 32-byte hexadecimal key.');
  }
  return Buffer.from(key, 'hex');
};

export const isEncryptedSecret = (value) =>
  typeof value === 'string' && value.startsWith(ENCRYPTED_PREFIX);

export const encryptSecret = (value) => {
  if (!value || isEncryptedSecret(value)) return value;

  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return `${ENCRYPTED_PREFIX}${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${encrypted.toString('base64')}`;
};

export const decryptSecret = (value) => {
  if (!value || !isEncryptedSecret(value)) return value || '';

  const [, , ivValue, tagValue, encryptedValue] = value.split(':');
  if (!ivValue || !tagValue || !encryptedValue) {
    throw new Error('Stored SMTP password has an invalid encrypted format.');
  }

  const decipher = createDecipheriv('aes-256-gcm', getEncryptionKey(), Buffer.from(ivValue, 'base64'));
  decipher.setAuthTag(Buffer.from(tagValue, 'base64'));
  return Buffer.concat([
    decipher.update(Buffer.from(encryptedValue, 'base64')),
    decipher.final(),
  ]).toString('utf8');
};
