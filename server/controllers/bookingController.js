import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";
import TransportOption from "../models/TransportOption.js";
import SpecialDeal from "../models/SpecialDeal.js";

/**
 * Computes authoritative totalPrice server-side from catalog records.
 */
async function calculateBookingTotal({ bookingType, hotelId, transportId, dealId, checkIn, checkOut, guests, rooms }) {
  if (bookingType === "hotel") {
    const hotel = await Hotel.findById(hotelId);
    if (!hotel) {
      const err = new Error("Referenced hotel not found");
      err.statusCode = 404;
      throw err;
    }
    const start = checkIn ? new Date(checkIn) : null;
    const end = checkOut ? new Date(checkOut) : null;
    const nights =
      start && end && end > start ? Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24))) : 1;
    return hotel.pricePerNight * nights * (Number(rooms) || 1);
  }

  if (bookingType === "transport") {
    const transport = await TransportOption.findById(transportId);
    if (!transport) {
      const err = new Error("Referenced transport option not found");
      err.statusCode = 404;
      throw err;
    }
    return transport.price * (Number(guests) || 1);
  }

  if (bookingType === "deal") {
    const deal = await SpecialDeal.findById(dealId);
    if (!deal) {
      const err = new Error("Referenced special deal not found");
      err.statusCode = 404;
      throw err;
    }
    return deal.discountedPrice * (Number(guests) || 1);
  }

  const err = new Error("Invalid booking type");
  err.statusCode = 400;
  throw err;
}

/**
 * GET /api/bookings
 * Protected: admins see all bookings; users see their own bookings.
 */
export const getBookings = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role !== "admin") {
      filter.$or = [{ user: req.user._id }, { guestEmail: req.user.email }];
    } else if (req.query.email) {
      filter.guestEmail = req.query.email.toLowerCase().trim();
    }

    const bookings = await Booking.find(filter)
      .populate("hotel", "name city pricePerNight image")
      .populate("transport", "type provider title from to price")
      .populate("deal", "title destination discountedPrice image")
      .sort({ createdAt: -1 });

    res.status(200).json({ count: bookings.length, data: bookings });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/bookings/all (Admin only)
 */
export const getAllBookingsAdmin = async (_req, res, next) => {
  try {
    const bookings = await Booking.find({})
      .populate("user", "name username email role")
      .populate("hotel", "name city pricePerNight image")
      .populate("transport", "type provider title from to price")
      .populate("deal", "title destination discountedPrice image")
      .sort({ createdAt: -1 });

    res.status(200).json({ count: bookings.length, data: bookings });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/bookings
 */
export const createBooking = async (req, res, next) => {
  try {
    const {
      bookingType,
      hotel,
      transport,
      deal,
      guestName,
      guestEmail,
      checkIn,
      checkOut,
      travelDate,
      guests = 1,
      rooms = 1,
      specialRequests = "",
    } = req.body;

    const totalPrice = await calculateBookingTotal({
      bookingType,
      hotelId: hotel,
      transportId: transport,
      dealId: deal,
      checkIn,
      checkOut,
      guests,
      rooms,
    });

    const booking = await Booking.create({
      ...(req.user && { user: req.user._id }),
      bookingType,
      hotel,
      transport,
      deal,
      guestName: guestName || req.user?.name,
      guestEmail: guestEmail || req.user?.email,
      checkIn,
      checkOut,
      travelDate,
      guests,
      rooms,
      totalPrice,
      specialRequests,
    });

    res.status(201).json({ message: "Booking confirmed", data: booking });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/bookings/:id/cancel
 * Protected: owner or admin only.
 */
export const cancelBooking = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      const error = new Error("Booking not found");
      error.statusCode = 404;
      throw error;
    }

    const isOwner =
      (booking.user && booking.user.toString() === req.user._id.toString()) ||
      booking.guestEmail === req.user.email;

    if (!isOwner && req.user.role !== "admin") {
      const error = new Error("Forbidden: you can only cancel your own bookings.");
      error.statusCode = 403;
      throw error;
    }

    booking.status = "cancelled";
    await booking.save();

    res.status(200).json({ message: "Booking cancelled", data: booking });
  } catch (error) {
    next(error);
  }
};
