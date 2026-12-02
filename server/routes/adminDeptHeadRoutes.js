import express from "express";
import {
  assignDepartmentHead,
  getDepartmentHeadAssignments,
  removeDepartmentHeadAssignment,
  getAvailableHeads
} from "../controllers/adminDeptHeadController.js";
import verifyToken from "../middleware/authmiddleware.js";
import { verifyRole } from "../middleware/roleMiddleware.js";

const router = express.Router();

// All routes require admin role
const adminAuth = [verifyToken, verifyRole(["admin"])];

// Assign a User to be Department Head of a Department
router.post("/assign-department-head", adminAuth, assignDepartmentHead);

// Get all current department head assignments
router.get("/department-head-assignments", adminAuth, getDepartmentHeadAssignments);

// Get available users (not yet assigned as heads)
router.get("/available-heads", adminAuth, getAvailableHeads);

// Remove department head assignment
router.post("/remove-department-head-assignment", adminAuth, removeDepartmentHeadAssignment);

export default router;
