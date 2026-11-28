import Hotel from "../models/Hotel.js";
import { escapeRegex } from "../utils/escapeRegex.js";

/**
 * GET /api/hotels
 * Supports ?q=, ?minPrice=, ?maxPrice=, ?minRating=, ?amenities=, ?guests=, ?sort=
 */
export const getHotels = async (req, res, next) => {
  try {
    const { q, minPrice, maxPrice, minRating, amenities, guests, sort } = req.query;
    const filter = {};

    if (q) {
      const safeQuery = escapeRegex(q);
      if (safeQuery) {
        const regex = new RegExp(safeQuery, "i");
        filter.$or = [{ name: regex }, { city: regex }, { neighborhood: regex }];
      }
    }

    if (minPrice || maxPrice) {
      filter.pricePerNight = {};
      if (minPrice) filter.pricePerNight.$gte = Number(minPrice);
      if (maxPrice) filter.pricePerNight.$lte = Number(maxPrice);
    }

    if (minRating) {
      filter.rating = { $gte: Number(minRating) };
    }

    if (guests) {
      filter.maxGuests = { $gte: Number(guests) };
    }

    if (amenities) {
      const amenityList = amenities
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean);
      if (amenityList.length > 0) {
        filter.amenities = { $all: amenityList };
      }
    }

    const sortMap = {
      price_asc: { pricePerNight: 1 },
      price_desc: { pricePerNight: -1 },
      rating_desc: { rating: -1 },
      recommended: { isFeatured: -1, rating: -1 },
    };
    const sortOrder = sortMap[sort] || sortMap.recommended;

    const hotels = await Hotel.find(filter)
      .populate("destination", "name slug country")
      .sort(sortOrder);

    res.status(200).json({ count: hotels.length, data: hotels });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/hotels/:id
 */
export const getHotelById = async (req, res, next) => {
  try {
    const hotel = await Hotel.findById(req.params.id).populate("destination", "name slug country");
    if (!hotel) {
      const error = new Error("Hotel not found");
      error.statusCode = 404;
      throw error;
    }
    res.status(200).json({ data: hotel });
  } catch (error) {
    next(error);
  }
};
