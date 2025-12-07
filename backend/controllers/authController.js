import jwt from "jsonwebtoken";
import { validationResult } from "express-validator";
import User from "../models/User.js";

const generateToken = (id, role) =>
  jwt.sign({ id, role }, process.env.JWT_SECRET, { expiresIn: "7d" });

// In backend/controllers/authController.js
export const register = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ errors: errors.array() });

  const {
    name,
    email,
    password,
    role = "student",
    rollNo,
    course,
    school,
    phone,
    dob,
    department,
  } = req.body;

  try {
    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ message: "Email already registered" });
    }

    // Create user with all provided fields
    const userData = {
      name,
      email,
      password,
      role,
      phone,
      dob: dob ? new Date(dob) : undefined,
    };

    // Add role-specific fields
    if (role === "student" || role === "professor") {
      userData.rollNo = rollNo;
      userData.school = school;
      if (role === "student") {
        userData.course = course;
      }
    }
    if (role === "campus") {
      userData.department = department;
    }

    const user = await User.create(userData);
    const token = generateToken(user._id, user.role);

    res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        // Include other user fields as needed
      },
      token,
    });
  } catch (error) {
    console.error("Registration error:", error);
    res
      .status(500)
      .json({ message: "Error creating user", error: error.message });
  }
};

export const login = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty())
    return res.status(400).json({ errors: errors.array() });
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(400).json({ message: "Invalid credentials" });
  const match = await user.comparePassword(password);
  if (!match) return res.status(400).json({ message: "Invalid credentials" });
  const token = generateToken(user._id, user.role);
  res.json({
    user: { id: user._id, name: user.name, email: user.email, role: user.role },
    token,
  });
};

export const me = async (req, res) => {
  res.json({ user: req.user });
};
