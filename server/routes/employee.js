import express from "express";
import multer from "multer";
import authMiddleware from "../middleware/authmiddleware.js";
import {
  addEmployee,
  getEmployees,
  getEmployee,
  updateEmployee,
  deleteEmployee,
} from "../controllers/employeeController.js";

const router = express.Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, "public/uploads");
  },
  filename: (req, file, cb) => {
    const timestamp = Date.now();
    const safeName = file.originalname.replace(/\s+/g, "_");
    cb(null, `${timestamp}-${safeName}`);
  },
});

const upload = multer({ storage });

router.get("/", authMiddleware, getEmployees);
router.get("/:id", authMiddleware, getEmployee);
router.post("/add", authMiddleware, upload.single("image"), addEmployee);
router.delete("/:id", authMiddleware, deleteEmployee);

// የ PUT ራውት ላይ ፎቶ መቀየር ከፈለግክ upload.single("image") እንዲኖረው ተደረገ
router.put("/:id", authMiddleware, upload.single("image"), updateEmployee);

export default router;