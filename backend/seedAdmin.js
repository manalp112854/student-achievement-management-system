import mongoose from "mongoose";
import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import User from "./models/User.js";

dotenv.config();

const createAdminUser = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log("Connected to MongoDB...");

    // Check if admin already exists
    const adminExists = await User.findOne({ email: "admin@example.com" });

    if (adminExists) {
      console.log("Admin user already exists");
      process.exit(0);
    }

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash("admin123", salt);

    // Create admin user
    // Update the user creation part in seedAdmin.js to:
    const admin = new User({
      name: "Admin User",
      email: "admin@example.com",
      password: "admin123", // Let the model handle the hashing
      role: "admin",
    });
    await admin.save(); // This will trigger the pre-save hook

    console.log("Admin user created successfully:");
    console.log(`Email: admin@example.com`);
    console.log(`Password: admin123`);
    console.log("Please change this password after first login!");

    process.exit(0);
  } catch (error) {
    console.error("Error creating admin user:", error);
    process.exit(1);
  }
};

createAdminUser();
