import mongoose from "mongoose";
import Achievement from "../models/Achievement.js";
import User from "../models/User.js";
import dotenv from "dotenv";

dotenv.config();

const checkAchievements = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");

    // Ensure models are compiled
    const UserModel = mongoose.models.User || User;
    const AchievementModel = mongoose.models.Achievement || Achievement;

    // Get all achievements
    console.log("Fetching achievements...");
    const achievements = await AchievementModel.find({}).populate(
      "student",
      "name email"
    );

    console.log(`Found ${achievements.length} achievements in the database:`);
    console.log(JSON.stringify(achievements, null, 2));

    process.exit(0);
  } catch (error) {
    console.error("Error checking achievements:", error);
    process.exit(1);
  }
};

checkAchievements();
