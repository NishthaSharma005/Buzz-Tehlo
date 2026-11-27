import "dotenv/config";
import mongoose from "mongoose";
import connectDB, { getDbState } from "../config/db.js";
import Destination from "../models/Destination.js";
import Hotel from "../models/Hotel.js";
import TransportOption from "../models/TransportOption.js";
import SpecialDeal from "../models/SpecialDeal.js";
import Story from "../models/Story.js";
import Booking from "../models/Booking.js";
import ContactMessage from "../models/ContactMessage.js";
import User from "../models/User.js";

const testDatabaseConnection = async () => {
  try {
    await connectDB();
    const pingResult = await mongoose.connection.db.admin().ping();

    const [destinations, hotels, transportOptions, specialDeals, stories, bookings, contactMessages, users] =
      await Promise.all([
        Destination.countDocuments(),
        Hotel.countDocuments(),
        TransportOption.countDocuments(),
        SpecialDeal.countDocuments(),
        Story.countDocuments(),
        Booking.countDocuments(),
        ContactMessage.countDocuments(),
        User.countDocuments(),
      ]);

    console.log("Database test passed:", {
      state: getDbState(),
      ping: pingResult.ok === 1 ? "ok" : "failed",
      database: mongoose.connection.name,
      collections: {
        destinations,
        hotels,
        transportOptions,
        specialDeals,
        stories,
        bookings,
        contactMessages,
        users,
      },
    });
  } catch (error) {
    console.error("Database connection test failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

testDatabaseConnection();
