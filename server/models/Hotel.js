import mongoose from "mongoose";

const hotelSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Hotel name is required"],
      trim: true,
      maxlength: [120, "Hotel name cannot exceed 120 characters"],
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      trim: true,
      lowercase: true,
    },
    destination: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Destination",
    },
    city: {
      type: String,
      required: [true, "City or destination name is required"],
      trim: true,
      index: true,
    },
    neighborhood: {
      type: String,
      required: [true, "Neighborhood is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [800, "Description cannot exceed 800 characters"],
    },
    pricePerNight: {
      type: Number,
      required: [true, "Price per night is required"],
      min: [0, "Price per night cannot be negative"],
    },
    rating: {
      type: Number,
      required: true,
      min: [0, "Rating must be at least 0"],
      max: [5, "Rating cannot exceed 5"],
      default: 4.5,
    },
    badge: {
      type: String,
      trim: true,
      default: "",
    },
    badgeVariant: {
      type: String,
      enum: ["gold", "green", "dark", ""],
      default: "",
    },
    image: {
      type: String,
      required: [true, "Hotel image is required"],
      trim: true,
    },
    amenities: {
      type: [String],
      default: [],
    },
    availableRooms: {
      type: Number,
      required: true,
      min: [0, "Available rooms cannot be negative"],
      default: 10,
    },
    maxGuests: {
      type: Number,
      required: true,
      min: [1, "Max guests must be at least 1"],
      default: 4,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Hotel = mongoose.model("Hotel", hotelSchema);
export default Hotel;
