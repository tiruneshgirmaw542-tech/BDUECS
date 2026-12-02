import multer from 'multer';
import path from 'path';
import { randomUUID } from 'crypto';
import { fileURLToPath } from 'url';
import fs from 'fs';

const middlewareDirectory = path.dirname(fileURLToPath(import.meta.url));
const receiptDirectory = path.resolve(middlewareDirectory, '../private/receipts');
fs.mkdirSync(receiptDirectory, { recursive: true });

const allowedTypes = new Map([
  ['.pdf', 'application/pdf'],
  ['.jpg', 'image/jpeg'],
  ['.jpeg', 'image/jpeg'],
  ['.png', 'image/png'],
  ['.webp', 'image/webp'],
]);

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => callback(null, receiptDirectory),
  filename: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    callback(null, `${randomUUID()}${extension}`);
  },
});

const fileFilter = (_req, file, callback) => {
  const extension = path.extname(file.originalname).toLowerCase();
  if (allowedTypes.get(extension) === file.mimetype) return callback(null, true);
  return callback(new Error('Receipt must be a PDF, JPG, PNG, or WEBP file.'));
};

export const financialReceiptUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter,
});

export { receiptDirectory };