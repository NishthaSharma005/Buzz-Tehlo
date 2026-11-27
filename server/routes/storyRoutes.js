import { Router } from "express";
import { getStories, createStory, likeStory } from "../controllers/storyController.js";

const router = Router();

router.get("/", getStories);
router.post("/", createStory);
router.patch("/:id/like", likeStory);

export default router;
