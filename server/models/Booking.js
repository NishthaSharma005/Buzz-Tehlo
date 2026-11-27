import mongoose from "mongoose";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    bookingType: {
      type: String,
      required: [true, "Booking type is required"],
      enum: ["hotel", "transport", "deal"],
      index: true,
    },
    hotel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hotel",
    },
    transport: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TransportOption",
    },
    deal: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SpecialDeal",
    },
    guestName: {
      type: String,
      required: [true, "Guest name is required"],
      trim: true,
      minlength: [2, "Guest name must be at least 2 characters"],
    },
    guestEmail: {
      type: String,
      required: [true, "Guest email is required"],
      trim: true,
      lowercase: true,
      match: [emailRegex, "Please provide a valid email address"],
    },
    checkIn: {
      type: Date,
    },
    checkOut: {
      type: Date,
    },
    travelDate: {
      type: Date,
    },
    guests: {
      type: Number,
      required: true,
      min: [1, "At least 1 guest is required"],
      max: [20, "Guests cannot exceed 20"],
      default: 1,
    },
    rooms: {
      type: Number,
      min: [1, "At least 1 room is required"],
      max: [10, "Rooms cannot exceed 10"],
      default: 1,
    },
    totalPrice: {
      type: Number,
      required: [true, "Total price is required"],
      min: [0, "Total price cannot be negative"],
    },
    specialRequests: {
      type: String,
      trim: true,
      maxlength: [500, "Special requests cannot exceed 500 characters"],
      default: "",
    },
    status: {
      type: String,
      enum: ["confirmed", "pending", "cancelled"],
      default: "confirmed",
    },
    bookingReference: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
  },
  { timestamps: true }
);

bookingSchema.pre("validate", function () {
  if (!this.bookingReference) {
    const suffix = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.bookingReference = `BT-${Date.now().toString().slice(-6)}-${suffix}`;
  }

  if (this.bookingType === "hotel" && !this.hotel) {
    this.invalidate("hotel", "Hotel reference is required for hotel bookings");
  }
  if (this.bookingType === "transport" && !this.transport) {
    this.invalidate("transport", "Transport reference is required for transport bookings");
  }
  if (this.bookingType === "deal" && !this.deal) {
    this.invalidate("deal", "Special deal reference is required for deal bookings");
  }

  if (this.checkIn && this.checkOut && this.checkOut <= this.checkIn) {
    this.invalidate("checkOut", "Check-out date must be after check-in date");
  }
});

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
