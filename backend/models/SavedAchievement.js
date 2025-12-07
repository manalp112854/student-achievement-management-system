import mongoose from "mongoose";

const savedAchievementSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    achievement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Achievement",
      required: true,
    },
  },
  { timestamps: true }
);

// Ensure one save per user per achievement
savedAchievementSchema.index({ user: 1, achievement: 1 }, { unique: true });

const SavedAchievement = mongoose.model(
  "SavedAchievement",
  savedAchievementSchema
);
export default SavedAchievement;
