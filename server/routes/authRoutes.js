import { Router } from "express";
import {
  register,
  login,
  googleSignIn,
  logout,
  getCurrentUser,
  listUsers,
} from "../controllers/authController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/google", googleSignIn);
router.post("/logout", logout);
router.get("/me", protect, getCurrentUser);
router.get("/users", protect, authorize("admin"), listUsers);

export default router;
