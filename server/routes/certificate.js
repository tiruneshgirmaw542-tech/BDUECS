import express from "express";
import authMiddleware from "../middleware/authmiddleware.js";
import { verifyRole } from "../middleware/roleMiddleware.js";
import {
  getCertificates,
  generateCertificate,
  getCertificateById,
} from "../controllers/certificateController.js";

const router = express.Router();

router.get("/", authMiddleware, getCertificates);
router.post("/generate", authMiddleware, verifyRole(["hr"]), generateCertificate);
router.get("/:id", authMiddleware, getCertificateById);

export default router;