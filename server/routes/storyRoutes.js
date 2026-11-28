import { Router } from "express";
import { getStories, createStory, likeStory } from "../controllers/storyController.js";
import { optionalAuth } from "../middleware/authMiddleware.js";

const router = Router();

router.get("/", getStories);
router.post("/", optionalAuth, createStory);
router.patch("/:id/like", likeStory);

export default router;
