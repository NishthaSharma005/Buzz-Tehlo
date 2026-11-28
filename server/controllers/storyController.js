import Story from "../models/Story.js";

/**
 * GET /api/stories
 */
export const getStories = async (req, res, next) => {
  try {
    const stories = await Story.find({ status: "approved" }).sort({ createdAt: -1 });
    res.status(200).json({ count: stories.length, data: stories });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/stories
 */
export const createStory = async (req, res, next) => {
  try {
    const { authorName, location, content, image } = req.body;
    const story = await Story.create({
      ...(req.user && { user: req.user._id }),
      authorName: authorName || req.user?.name,
      location,
      content,
      ...(image && { image }),
    });

    res.status(201).json({ message: "Story shared successfully", data: story });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/stories/:id/like
 */
export const likeStory = async (req, res, next) => {
  try {
    const story = await Story.findByIdAndUpdate(
      req.params.id,
      { $inc: { likesCount: 1 } },
      { new: true }
    );
    if (!story) {
      const error = new Error("Story not found");
      error.statusCode = 404;
      throw error;
    }
    res.status(200).json({ data: story });
  } catch (error) {
    next(error);
  }
};
