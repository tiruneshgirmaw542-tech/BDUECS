import express from "express";
import {
  getHRDashboardStats,
  createHRClearance,
  getAllHRClearances,
  processHRDecision,
  getHRApprovalHistory,
} from "../controllers/hrController.js";
import {
  getPersonnelRecords,
  addPersonnelRecord,
  deletePersonnelRecord,
} from "../controllers/recordController.js";
import { upload } from "../middleware/multerMiddleware.js";
import verifyToken from "../middleware/authmiddleware.js";
import { verifyRole } from "../middleware/roleMiddleware.js";
import { updateEmployeeProfilePhoto } from "../controllers/profileController.js";

const router = express.Router();

// HR Dashboard Stats & Summary
router.get("/dashboard-stats", getHRDashboardStats);
router.put("/employees/:employeeId/profile-photo", verifyToken, verifyRole(["hr_officer", "hr", "admin"]), upload.single("profilePhoto"), updateEmployeeProfilePhoto);

// HR Clearance Request Endpoints
router.post("/clearances", verifyToken, verifyRole(["hr_officer", "hr", "hrofficer", "admin"]), upload.single("document"), createHRClearance);
router.get("/clearances", verifyToken, verifyRole(["hr_officer", "hr", "hrofficer", "admin"]), getAllHRClearances);
router.post("/decision", verifyToken, processHRDecision);
router.get("/history", verifyToken, getHRApprovalHistory);

// Personnel Records (Document Upload) Endpoints
router.get("/records", getPersonnelRecords);
router.post("/records/upload", upload.single("document"), addPersonnelRecord);
router.delete("/records/:id", deletePersonnelRecord);

export default router;