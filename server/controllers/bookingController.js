import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import Hotel from "../models/Hotel.js";
import TransportOption from "../models/TransportOption.js";
import SpecialDeal from "../models/SpecialDeal.js";

function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function parsePositiveInteger(value, fieldName, maxLimit) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) {
    throw createHttpError(400, `${fieldName} must be a positive integer.`);
  }
  if (maxLimit && num > maxLimit) {
    throw createHttpError(400, `${fieldName} cannot exceed ${maxLimit}.`);
  }
  return num;
}

function calculateHotelNights(checkIn, checkOut) {
  const start = checkIn ? new Date(checkIn) : null;
  const end = checkOut ? new Date(checkOut) : null;
  if (start && end && end > start) {
    return Math.max(1, Math.ceil((end - start) / (1000 * 60 * 60 * 24)));
  }
  return 1;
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
 * Atomically validates inventory, reserves rooms/seats, and creates the booking in a transaction.
 */
export const createBooking = async (req, res, next) => {
  const session = await mongoose.startSession();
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

    if (!["hotel", "transport", "deal"].includes(bookingType)) {
      throw createHttpError(400, "Invalid booking type.");
    }

    const guestsCount = parsePositiveInteger(guests, "Guests", 20);
    const roomsCount = bookingType === "hotel" ? parsePositiveInteger(rooms, "Rooms") : 1;

    let createdBooking = null;

    await session.withTransaction(async () => {
      let totalPrice = 0;

      if (bookingType === "hotel") {
        if (!hotel) {
          throw createHttpError(400, "Hotel reference is required for hotel bookings.");
        }
        const hotelDoc = await Hotel.findById(hotel).session(session);
        if (!hotelDoc) {
          throw createHttpError(404, "Referenced hotel not found");
        }

        const maxAllowedGuests = (hotelDoc.maxGuests || 4) * roomsCount;
        if (guestsCount > maxAllowedGuests) {
          throw createHttpError(
            400,
            `Guest count (${guestsCount}) exceeds maximum allowed (${maxAllowedGuests}) for ${roomsCount} room(s).`
          );
        }

        const reservedHotel = await Hotel.findOneAndUpdate(
          { _id: hotel, availableRooms: { $gte: roomsCount } },
          { $inc: { availableRooms: -roomsCount } },
          { returnDocument: "after", session }
        );
        if (!reservedHotel) {
          throw createHttpError(409, "Not enough rooms available for this hotel.");
        }

        const nights = calculateHotelNights(checkIn, checkOut);
        totalPrice = reservedHotel.pricePerNight * nights * roomsCount;
      } else if (bookingType === "transport") {
        if (!transport) {
          throw createHttpError(400, "Transport reference is required for transport bookings.");
        }
        const transportExists = await TransportOption.exists({ _id: transport }).session(session);
        if (!transportExists) {
          throw createHttpError(404, "Referenced transport option not found");
        }

        const reservedTransport = await TransportOption.findOneAndUpdate(
          { _id: transport, seatsAvailable: { $gte: guestsCount } },
          { $inc: { seatsAvailable: -guestsCount } },
          { returnDocument: "after", session }
        );
        if (!reservedTransport) {
          throw createHttpError(409, "Not enough seats available for this transport option.");
        }

        totalPrice = reservedTransport.price * guestsCount;
      } else {
        if (!deal) {
          throw createHttpError(400, "Special deal reference is required for deal bookings.");
        }
        const dealDoc = await SpecialDeal.findById(deal).session(session);
        if (!dealDoc) {
          throw createHttpError(404, "Referenced special deal not found");
        }
        totalPrice = dealDoc.discountedPrice * guestsCount;
      }

      const [created] = await Booking.create(
        [
          {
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
            guests: guestsCount,
            rooms: roomsCount,
            totalPrice,
            specialRequests,
          },
        ],
        { session }
      );

      createdBooking = created;
    });

    res.status(201).json({ message: "Booking confirmed", data: createdBooking });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};

/**
 * PATCH /api/bookings/:id/cancel
 * Protected: owner or admin only. Atomically cancels booking and restores inventory in a transaction.
 */
export const cancelBooking = async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    let cancelledBooking = null;

    await session.withTransaction(async () => {
      const booking = await Booking.findById(req.params.id).session(session);
      if (!booking) {
        throw createHttpError(404, "Booking not found");
      }

      const isOwner =
        (booking.user && booking.user.toString() === req.user._id.toString()) ||
        booking.guestEmail === req.user.email;

      if (!isOwner && req.user.role !== "admin") {
        throw createHttpError(403, "Forbidden: you can only cancel your own bookings.");
      }

      if (booking.status === "cancelled") {
        throw createHttpError(400, "Booking is already cancelled.");
      }

      const updated = await Booking.findOneAndUpdate(
        { _id: booking._id, status: { $ne: "cancelled" } },
        { $set: { status: "cancelled" } },
        { returnDocument: "after", session }
      );
      if (!updated) {
        throw createHttpError(400, "Booking is already cancelled.");
      }

      if (updated.bookingType === "hotel" && updated.hotel) {
        await Hotel.findByIdAndUpdate(
          updated.hotel,
          { $inc: { availableRooms: updated.rooms || 1 } },
          { session }
        );
      } else if (updated.bookingType === "transport" && updated.transport) {
        await TransportOption.findByIdAndUpdate(
          updated.transport,
          { $inc: { seatsAvailable: updated.guests || 1 } },
          { session }
        );
      }

      cancelledBooking = updated;
    });

    res.status(200).json({ message: "Booking cancelled", data: cancelledBooking });
  } catch (error) {
    next(error);
  } finally {
    await session.endSession();
  }
};
