import express from "express";
import verifyUser from "../middleware/authmiddleware.js";
import {
  getLibrarySummary,
  getClearanceRequests,
  getLibraryHistory,
  getClearanceDetails,
  approveClearance,
  rejectClearance,
  saveClearanceDraft,
  issueLibraryAsset,
  returnLibraryAsset,
  markLibraryAssetLost,
  getAllLibraryAssets,
  getLibraryMaterialRequests,
  getLibraryReturnRequests,
  registerLibraryAsset,
  approveLibraryMaterialRequest,
  rejectLibraryMaterialRequest,
  inspectReturnRequest,
  getEmployees,
} from "../controllers/libraryController.js";

const router = express.Router();

// Middleware: All routes require authentication
router.use(verifyUser);

// Dashboard Summary Route
router.get("/summary", getLibrarySummary);

// Clearance Requests Routes
router.get("/requests", getClearanceRequests);
router.get("/history", getLibraryHistory);
router.get("/requests/:id", getClearanceDetails);
router.put("/requests/:id/approve", approveClearance);
router.put("/requests/:id/reject", rejectClearance);
router.put("/requests/:id/draft", saveClearanceDraft);

// Asset Management Routes
router.get("/assets", getAllLibraryAssets);
router.post("/assets/register", registerLibraryAsset);
router.post("/assets/issue", issueLibraryAsset);
router.put("/assets/:id/return", returnLibraryAsset);
router.put("/assets/:id/lost", markLibraryAssetLost);

// Material Request / Return Request Routes
router.get("/material-requests", getLibraryMaterialRequests);
router.put("/material-requests/:id/approve", approveLibraryMaterialRequest);
router.put("/material-requests/:id/reject", rejectLibraryMaterialRequest);
router.get("/return-requests", getLibraryReturnRequests);
router.put("/return-requests/:id/inspect", inspectReturnRequest);

// Employee Management Route
router.get("/employees", getEmployees);

export default router;