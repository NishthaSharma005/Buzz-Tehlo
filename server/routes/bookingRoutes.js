import { Router } from "express";
import {
  getBookings,
  getAllBookingsAdmin,
  createBooking,
  cancelBooking,
} from "../controllers/bookingController.js";
import { protect, optionalAuth, authorize } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", protect, getBookings);
router.get("/my", protect, getBookings);
router.get("/all", protect, authorize("admin"), getAllBookingsAdmin);
router.post("/", optionalAuth, createBooking);
router.patch("/:id/cancel", protect, cancelBooking);

export default router;
