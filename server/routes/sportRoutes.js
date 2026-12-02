import express from "express";
import verifyUser from "../middleware/authmiddleware.js";
import { verifyRole } from "../middleware/roleMiddleware.js";
import {
  getDashboard,
  getRequests,
  getRequest,
  decideRequest,
  getHistory,
  getReport,
  listEquipment,
  createEquipment,
  updateEquipment,
  deleteEquipment,
  listEquipmentAssignments,
  getSportMaterialRequests,
  decideSportMaterialRequest,
  assignEquipment,
  returnEquipment,
} from "../controllers/sportController.js";

const router = express.Router();
router.use(verifyUser);
router.use(verifyRole(["sport", "sport_officer", "sportofficer", "admin"]));

router.get("/dashboard", getDashboard);
router.get("/requests", getRequests);
router.get("/requests/:id", getRequest);
router.put("/requests/:id/decision", decideRequest);
router.get("/history", getHistory);
router.get("/reports", getReport);
router.get("/equipment", listEquipment);
router.post("/equipment", createEquipment);
router.get("/equipment/assignments", listEquipmentAssignments);
router.get("/equipment/material-requests", getSportMaterialRequests);
router.put("/equipment/material-requests/:id", decideSportMaterialRequest);
router.post("/equipment/assign", assignEquipment);
router.put("/equipment/assignments/:id/return", returnEquipment);
router.put("/equipment/:id", updateEquipment);
router.delete("/equipment/:id", deleteEquipment);
router.get("/materials", listEquipment);
router.post("/materials", createEquipment);
router.put("/materials/:id", updateEquipment);
router.delete("/materials/:id", deleteEquipment);

export default router;
