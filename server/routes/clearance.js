import express from "express";
import {
  addClearance,
  getClearances,
  getClearanceById,
  updateClearanceStatus,
  deleteClearance,
  getClearanceCertificate,
} from "../controllers/clearanceController.js";
import {
  getDeptHeadRequests,
  approveDeptHeadRequest,
  rejectDeptHeadRequest,
} from "../controllers/deptHeadController.js";
import authMiddleware from "../middleware/authmiddleware.js";
import { verifyRole } from "../middleware/roleMiddleware.js";

const router = express.Router();

// Get All Requests
router.get("/", authMiddleware, getClearances);

// Create New Request
router.post("/add", authMiddleware, addClearance);

// Certificate status / eligibility
router.get("/certificate", authMiddleware, getClearanceCertificate);

// Get Single Request Detail
router.get("/:id", authMiddleware, getClearanceById);

// Update Request Status (Approve/Reject)
router.put("/:id", authMiddleware, updateClearanceStatus);

// Department head workflow routes - require Department Head role
const deptHeadAuth = [authMiddleware, verifyRole(['Department Head', 'admin'])];
router.get("/dept-head/requests", deptHeadAuth, getDeptHeadRequests);
router.put("/dept-head/approve/:requestId", deptHeadAuth, approveDeptHeadRequest);
router.put("/dept-head/reject/:requestId", deptHeadAuth, rejectDeptHeadRequest);

// Delete Request
router.delete("/:id", authMiddleware, deleteClearance);

export default router;