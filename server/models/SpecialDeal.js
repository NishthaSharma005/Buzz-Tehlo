import mongoose from "mongoose";

const specialDealSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Deal title is required"],
      trim: true,
      maxlength: [150, "Deal title cannot exceed 150 characters"],
    },
    slug: {
      type: String,
      required: [true, "Slug is required"],
      unique: true,
      trim: true,
      lowercase: true,
    },
    destinationRef: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Destination",
    },
    destination: {
      type: String,
      required: [true, "Destination is required"],
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [600, "Description cannot exceed 600 characters"],
    },
    discountedPrice: {
      type: Number,
      required: [true, "Discounted price is required"],
      min: [0, "Discounted price cannot be negative"],
    },
    originalPrice: {
      type: Number,
      required: [true, "Original price is required"],
      min: [0, "Original price cannot be negative"],
      validate: {
        validator: function (value) {
          return value >= this.discountedPrice;
        },
        message: "Original price must be greater than or equal to discounted price",
      },
    },
    durationDays: {
      type: Number,
      required: true,
      min: [1, "Duration must be at least 1 day"],
      default: 5,
    },
    highlights: {
      type: [String],
      default: [],
    },
    image: {
      type: String,
      required: [true, "Deal image is required"],
      trim: true,
    },
    validUntil: {
      type: Date,
      required: [true, "Expiration date is required"],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const SpecialDeal = mongoose.model("SpecialDeal", specialDealSchema);
export default SpecialDeal;
