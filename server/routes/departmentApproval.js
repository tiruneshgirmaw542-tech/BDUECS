import express from "express";
import verifyUser from "../middleware/authmiddleware.js";
import {
  getDepartmentApprovals,
  updateDepartmentApproval,
  getDepartmentApprovalById,
} from "../controllers/departmentApprovalController.js";

const router = express.Router();

router.get("/:dept", verifyUser, getDepartmentApprovals);
router.get("/detail/:id", verifyUser, getDepartmentApprovalById);
router.put("/:dept/:id", verifyUser, updateDepartmentApproval);

export default router;
