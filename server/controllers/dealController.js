import SpecialDeal from "../models/SpecialDeal.js";

/**
 * GET /api/deals
 */
export const getSpecialDeals = async (req, res, next) => {
  try {
    const deals = await SpecialDeal.find({ isActive: true })
      .populate("destinationRef", "name slug country")
      .sort({ discountedPrice: 1 });

    res.status(200).json({ count: deals.length, data: deals });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/deals/:slug
 */
export const getSpecialDealBySlug = async (req, res, next) => {
  try {
    const deal = await SpecialDeal.findOne({ slug: req.params.slug.toLowerCase() }).populate(
      "destinationRef",
      "name slug country"
    );
    if (!deal) {
      const error = new Error("Special deal not found");
      error.statusCode = 404;
      throw error;
    }
    res.status(200).json({ data: deal });
  } catch (error) {
    next(error);
  }
};
