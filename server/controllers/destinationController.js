import Destination from "../models/Destination.js";

/**
 * GET /api/destinations
 * Supports optional ?category= and ?top=true filters.
 */
export const getDestinations = async (req, res, next) => {
  try {
    const { category, top } = req.query;
    const filter = {};

    if (category) {
      filter.category = category.toLowerCase();
    }
    if (top === "true") {
      filter.isTopDestination = true;
    }

    const destinations = await Destination.find(filter).sort({ isTopDestination: -1, name: 1 });
    res.status(200).json({ count: destinations.length, data: destinations });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/destinations/:slug
 */
export const getDestinationBySlug = async (req, res, next) => {
  try {
    const destination = await Destination.findOne({ slug: req.params.slug.toLowerCase() });
    if (!destination) {
      const error = new Error("Destination not found");
      error.statusCode = 404;
      throw error;
    }
    res.status(200).json({ data: destination });
  } catch (error) {
    next(error);
  }
};
