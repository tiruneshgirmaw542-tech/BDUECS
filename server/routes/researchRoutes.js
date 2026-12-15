import express from "express";
import verifyUser from "../middleware/authmiddleware.js";
import { verifyRole } from "../middleware/roleMiddleware.js";
import {
  getResearchDashboard,
  listDirectorateActivities,
  createDirectorateActivity,
  updateDirectorateActivity,
  deleteDirectorateActivity,
  getResearchClearances,
  decideResearchClearance,
  getResearchHistory,
  getResearchReports,
  getResearchNotifications,
} from "../controllers/researchController.js";
import {
  listResearchResources,
  getResearchResource,
  createResearchResource,
  updateResearchResource,
  deleteResearchResource,
  verifyResearchPublication,
} from "../controllers/researchManagementController.js";
import {
  getResearchEquipmentWorkspace,
  createResearchEquipment,
  updateResearchEquipment,
  updateResearchEquipmentStatus,
  retireResearchEquipment,
  assignResearchEquipment,
  handoverApprovedEquipmentRequest,
  returnResearchEquipment,
  createEquipmentMaintenance,
  updateEquipmentMaintenance,
  listMyEquipmentRequests,
  createEquipmentRequest,
  decideEquipmentRequest,
} from "../controllers/researchEquipmentController.js";
import {
  getPartnershipWorkspace,
  createPartnershipPartner,
  updatePartnershipPartner,
  deletePartnershipPartner,
  createPartnershipAgreement,
  updatePartnershipAgreement,
  updatePartnershipAgreementStatus,
  requestPartnershipRenewal,
  updatePartnershipRenewalStatus,
  deletePartnershipAgreement,
  createCollaborationActivity,
  updateCollaborationActivity,
  deleteCollaborationActivity,
  createPartnershipMonitoring,
  deletePartnershipMonitoring,
} from "../controllers/partnershipManagementController.js";
import { upload } from "../middleware/multerMiddleware.js";

const router = express.Router();
router.use(verifyUser);
router.get("/equipment/requests/mine", listMyEquipmentRequests);
router.post("/equipment/requests", createEquipmentRequest);
router.use(verifyRole([
  "research_community_engagement_officer",
  "researchcommunityengagementofficer",
  "admin",
]));

router.get("/dashboard", getResearchDashboard);
router.get("/activities", listDirectorateActivities);
router.post("/activities", createDirectorateActivity);
router.put("/activities/:id", updateDirectorateActivity);
router.delete("/activities/:id", deleteDirectorateActivity);
router.get("/clearances", getResearchClearances);
router.put("/clearances/:id/decision", decideResearchClearance);
router.get("/history", getResearchHistory);
router.get("/reports", getResearchReports);
router.get("/notifications", getResearchNotifications);
router.patch("/publications/:id/verification", verifyResearchPublication);
router.get("/equipment/workspace", getResearchEquipmentWorkspace);
router.post("/equipment/assets", upload.fields([{ name: "image", maxCount: 1 }, { name: "document", maxCount: 1 }]), createResearchEquipment);
router.put("/equipment/assets/:id", upload.fields([{ name: "image", maxCount: 1 }, { name: "document", maxCount: 1 }]), updateResearchEquipment);
router.patch("/equipment/assets/:id/status", updateResearchEquipmentStatus);
router.post("/equipment/assets/:id/retire", retireResearchEquipment);
router.post("/equipment/assets/:id/assign", assignResearchEquipment);
router.post("/equipment/requests/:requestId/handover", handoverApprovedEquipmentRequest);
router.post("/equipment/assignments/:assignmentId/return", returnResearchEquipment);
router.post("/equipment/assets/:id/maintenance", createEquipmentMaintenance);
router.patch("/equipment/maintenance/:maintenanceId", updateEquipmentMaintenance);
router.patch("/equipment/requests/:requestId/decision", decideEquipmentRequest);
router.get("/partnerships/dashboard", getPartnershipWorkspace);
router.post("/partnerships/partners", upload.single("document"), createPartnershipPartner);
router.put("/partnerships/partners/:id", upload.single("document"), updatePartnershipPartner);
router.delete("/partnerships/partners/:id", deletePartnershipPartner);
router.post("/partnerships/agreements", upload.single("document"), createPartnershipAgreement);
router.put("/partnerships/agreements/:id", upload.single("document"), updatePartnershipAgreement);
router.patch("/partnerships/agreements/:id/status", updatePartnershipAgreementStatus);
router.post("/partnerships/agreements/:id/renewal", requestPartnershipRenewal);
router.patch("/partnerships/agreements/:id/renewal-status", updatePartnershipRenewalStatus);
router.delete("/partnerships/agreements/:id", deletePartnershipAgreement);
router.post("/partnerships/activities", createCollaborationActivity);
router.put("/partnerships/activities/:id", updateCollaborationActivity);
router.delete("/partnerships/activities/:id", deleteCollaborationActivity);
router.post("/partnerships/monitoring", createPartnershipMonitoring);
router.delete("/partnerships/monitoring/:id", deletePartnershipMonitoring);
router.get("/:resource", listResearchResources);
router.post("/:resource", upload.single("document"), createResearchResource);
router.get("/:resource/:id", getResearchResource);
router.put("/:resource/:id", upload.single("document"), updateResearchResource);
router.delete("/:resource/:id", deleteResearchResource);

export default router;
