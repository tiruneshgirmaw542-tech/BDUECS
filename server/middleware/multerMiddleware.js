import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const uploadDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "public", "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname).toLowerCase();
    const fieldName = file.fieldname.replace(/[^a-zA-Z0-9_-]/g, "_");
    cb(null, `${fieldName}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const mimetype = file.mimetype === "image/jpg" ? "image/jpeg" : file.mimetype;
  const allowedTypes = {
    ".jpg": ["image/jpeg", "image/jpg", "application/octet-stream"],
    ".jpeg": ["image/jpeg", "image/jpg", "application/octet-stream"],
    ".png": ["image/png", "application/octet-stream"],
    ".webp": ["image/webp", "application/octet-stream"],
    ".pdf": ["application/pdf", "application/octet-stream"],
    ".doc": ["application/msword", "application/octet-stream"],
    ".docx": ["application/vnd.openxmlformats-officedocument.wordprocessingml.document", "application/octet-stream"],
  };
  const extension = path.extname(file.originalname).toLowerCase();
  const expectedMimeTypes = allowedTypes[extension];

  if (file.fieldname === "document" && ![".pdf", ".jpg", ".jpeg", ".png"].includes(extension)) {
    cb(new Error("Unsupported file type. Use PDF, JPG, or PNG."));
    return;
  }

  if (file.fieldname === "profilePhoto" && mimetype.startsWith("image/")) {
    return cb(null, true);
  }

  if (expectedMimeTypes && (!mimetype || expectedMimeTypes.includes(mimetype))) {
    return cb(null, true);
  }

  cb(new Error("Unsupported file type. Use JPG, PNG, WEBP, PDF, DOC, or DOCX."));
};

export const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: fileFilter,
});

const clearanceDocumentMimeTypes = {
  ".pdf": ["application/pdf"],
  ".jpg": ["image/jpeg", "image/jpg"],
  ".jpeg": ["image/jpeg", "image/jpg"],
  ".png": ["image/png"],
};

const clearanceDocumentFileFilter = (_req, file, cb) => {
  const extension = path.extname(file.originalname).toLowerCase();
  const allowedMimeTypes = clearanceDocumentMimeTypes[extension];

  if (allowedMimeTypes?.includes(file.mimetype)) {
    cb(null, true);
    return;
  }

  cb(new Error("Unsupported file type. Use PDF, JPG, or PNG."));
};

export const clearanceDocumentUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 2 },
  fileFilter: clearanceDocumentFileFilter,
}).fields([
  { name: "resignationLetter", maxCount: 1 },
  { name: "supportingDocument", maxCount: 1 },
]);