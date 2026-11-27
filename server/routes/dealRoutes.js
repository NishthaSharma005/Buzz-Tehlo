import { Router } from "express";
import { getSpecialDeals, getSpecialDealBySlug } from "../controllers/dealController.js";

const router = Router();

router.get("/", getSpecialDeals);
router.get("/:slug", getSpecialDealBySlug);

export default router;
