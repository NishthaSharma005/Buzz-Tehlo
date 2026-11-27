import mongoose from "mongoose";

const storySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    authorName: {
      type: String,
      required: [true, "Author name is required"],
      trim: true,
      minlength: [2, "Author name must be at least 2 characters"],
      maxlength: [80, "Author name cannot exceed 80 characters"],
    },
    location: {
      type: String,
      required: [true, "Travel location is required"],
      trim: true,
      minlength: [2, "Location must be at least 2 characters"],
      maxlength: [100, "Location cannot exceed 100 characters"],
    },
    content: {
      type: String,
      required: [true, "Story content is required"],
      trim: true,
      minlength: [10, "Story must be at least 10 characters"],
      maxlength: [1500, "Story cannot exceed 1500 characters"],
    },
    image: {
      type: String,
      trim: true,
      default: "/images/lakemountains.jpg",
    },
    likesCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    likedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    status: {
      type: String,
      enum: ["approved", "pending"],
      default: "approved",
    },
  },
  { timestamps: true }
);

const Story = mongoose.model("Story", storySchema);
export default Story;
