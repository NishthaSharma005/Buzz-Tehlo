import { Router } from "express";
import {
  createContactMessage,
  getContactMessages,
  updateContactStatus,
} from "../controllers/contactController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.post("/", createContactMessage);
router.get("/", protect, authorize("admin"), getContactMessages);
router.patch("/:id/status", protect, authorize("admin"), updateContactStatus);

export default router;
