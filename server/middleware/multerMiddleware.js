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