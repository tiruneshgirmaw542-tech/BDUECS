import express from "express";
import authMiddleware from "../middleware/authmiddleware.js";
import { verifyRole } from "../middleware/roleMiddleware.js";
import {
  getReports,
  generateReport,
  getReportById,
  getDepartmentOverview,
  sendReportToEmployee,
  sendAcademicReportToHr,
  getSystemActivityReport,
} from "../controllers/reportController.js";

const router = express.Router();

router.get("/", authMiddleware, getReports);
router.post("/generate", authMiddleware, generateReport);
router.post("/send-to-employee", authMiddleware, verifyRole(["hr", "admin"]), sendReportToEmployee);
router.post("/send-to-hr", authMiddleware, verifyRole(["academic", "academic_officer", "academicofficer", "ict", "ict_officer", "library", "library_officer", "libraryofficer", "property_officer", "propertyofficer", "property", "dept_head", "depthead", "department_head", "departmenthead", "research_community_engagement_officer", "researchcommunityengagementofficer", "admin"]), sendAcademicReportToHr);
router.get("/department-overview", authMiddleware, getDepartmentOverview);
router.get("/system-activity", authMiddleware, getSystemActivityReport);
router.get("/:id", authMiddleware, getReportById);

export default router;