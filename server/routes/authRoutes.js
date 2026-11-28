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
import { authRateLimiter } from "../middleware/rateLimitMiddleware.js";

const router = Router();

router.post("/register", authRateLimiter, register);
router.post("/login", authRateLimiter, login);
router.post("/google", authRateLimiter, googleSignIn);
router.post("/logout", logout);
router.get("/me", protect, getCurrentUser);
router.get("/users", protect, authorize("admin"), listUsers);

export default router;
