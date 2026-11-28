import TransportOption from "../models/TransportOption.js";
import { escapeRegex } from "../utils/escapeRegex.js";

/**
 * GET /api/transport
 * Supports ?type=flight|car|bus|train, ?from=, ?to=
 */
export const getTransportOptions = async (req, res, next) => {
  try {
    const { type, from, to } = req.query;
    const filter = {};

    if (type) {
      filter.type = type.toLowerCase();
    }
    if (from) {
      const safeFrom = escapeRegex(from);
      if (safeFrom) {
        filter.from = new RegExp(safeFrom, "i");
      }
    }
    if (to) {
      const safeTo = escapeRegex(to);
      if (safeTo) {
        filter.to = new RegExp(safeTo, "i");
      }
    }

    const options = await TransportOption.find(filter).sort({ price: 1 });
    res.status(200).json({ count: options.length, data: options });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/transport/:id
 */
export const getTransportOptionById = async (req, res, next) => {
  try {
    const option = await TransportOption.findById(req.params.id);
    if (!option) {
      const error = new Error("Transport option not found");
      error.statusCode = 404;
      throw error;
    }
    res.status(200).json({ data: option });
  } catch (error) {
    next(error);
  }
};
