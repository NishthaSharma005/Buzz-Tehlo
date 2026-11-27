import { Router } from "express";
import { getBookings, createBooking, cancelBooking } from "../controllers/bookingController.js";

const router = Router();

router.get("/", getBookings);
router.post("/", createBooking);
router.patch("/:id/cancel", cancelBooking);

export default router;
