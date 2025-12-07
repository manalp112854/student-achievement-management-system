import mongoose from "mongoose";

const reactionSchema = new mongoose.Schema(
  {
    achievement: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Achievement",
      required: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    type: {
      type: String,
      enum: ["Like", "Celebrate", "Support", "Insightful", "Funny"],
      required: true,
    },
  },
  { timestamps: true }
);

// Ensure one reaction per user per achievement (user can change reaction type)
reactionSchema.index({ achievement: 1, user: 1 }, { unique: true });

const Reaction = mongoose.model("Reaction", reactionSchema);
export default Reaction;
