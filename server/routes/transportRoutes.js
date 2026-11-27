import { Router } from "express";
import { getTransportOptions, getTransportOptionById } from "../controllers/transportController.js";

const router = Router();

router.get("/", getTransportOptions);
router.get("/:id", getTransportOptionById);

export default router;
