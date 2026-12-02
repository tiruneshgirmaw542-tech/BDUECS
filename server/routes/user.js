import express from "express";
import verifyUser from "../middleware/authmiddleware.js";
import {
  getUsers,
  addUser,
  getUserById,
  updateUser,
  deleteUser,
} from "../controllers/userController.js";

const router = express.Router();

router.get("/", verifyUser, getUsers);
router.post("/add", verifyUser, addUser);
router.get("/:id", verifyUser, getUserById);
router.put("/:id", verifyUser, updateUser);
router.delete("/:id", verifyUser, deleteUser);

export default router;