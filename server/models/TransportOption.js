import mongoose from "mongoose";

const transportOptionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: [true, "Transport type is required"],
      enum: ["flight", "car", "bus", "train"],
      index: true,
    },
    provider: {
      type: String,
      required: [true, "Provider name is required"],
      trim: true,
    },
    title: {
      type: String,
      required: [true, "Route or vehicle title is required"],
      trim: true,
    },
    from: {
      type: String,
      required: [true, "Origin / pick-up location is required"],
      trim: true,
      index: true,
    },
    to: {
      type: String,
      trim: true,
      default: "",
      index: true,
    },
    departureTime: {
      type: String,
      required: [true, "Departure or pick-up time is required"],
      trim: true,
    },
    arrivalTime: {
      type: String,
      trim: true,
      default: "",
    },
    duration: {
      type: String,
      trim: true,
      default: "",
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    seatsAvailable: {
      type: Number,
      required: true,
      min: [0, "Seats available cannot be negative"],
      default: 20,
    },
    vehicleClass: {
      type: String,
      trim: true,
      default: "Standard",
    },
    image: {
      type: String,
      required: [true, "Transport image is required"],
      trim: true,
    },
  },
  { timestamps: true }
);

const TransportOption = mongoose.model("TransportOption", transportOptionSchema);
export default TransportOption;
