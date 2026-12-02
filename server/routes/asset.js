import express from "express";
import {
  addAsset,
  getAssets,
  getAssetById,
  updateAsset,
  deleteAsset,
} from "../controllers/assetController.js";
import authMiddleware from "../middleware/authmiddleware.js";
import { verifyRole } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get("/", authMiddleware, getAssets);
const propertyOfficerOnly = [authMiddleware, verifyRole(['property_officer', 'admin'])];
router.post("/add", ...propertyOfficerOnly, addAsset);
router.get("/:id", authMiddleware, getAssetById);
router.put("/:id", ...propertyOfficerOnly, updateAsset);
router.delete("/:id", ...propertyOfficerOnly, deleteAsset);

export default router;
