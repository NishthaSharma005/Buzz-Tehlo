import { Router } from "express";
import {
  createContactMessage,
  getContactMessages,
  updateContactStatus,
} from "../controllers/contactController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { contactRateLimiter } from "../middleware/rateLimitMiddleware.js";

const router = Router();

router.post("/", contactRateLimiter, createContactMessage);
router.get("/", protect, authorize("admin"), getContactMessages);
router.patch("/:id/status", protect, authorize("admin"), updateContactStatus);

export default router;
