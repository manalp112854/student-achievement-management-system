import fs from "fs";
import path from "path";
import Achievement from "../models/Achievement.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import {
  sendApprovalNotification,
  sendAchievementAnnouncement,
} from "../utils/emailService.js";

const deleteFileIfExists = (filePath) => {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch (e) {
    // ignore
  }
};

export const createAchievement = async (req, res) => {
  try {
    const { title, category, description, date } = req.body;

    // Validate required fields
    if (!title || !category || !date) {
      return res.status(400).json({
        message: "Title, category, and date are required",
      });
    }

    if (!req.file) {
      return res.status(400).json({
        message: "Certificate file is required",
      });
    }

    // Check if the category is valid
    const validCategories = ["Academic", "Sports", "Extracurricular"];
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        message: `Invalid category. Must be one of: ${validCategories.join(
          ", "
        )}`,
      });
    }

    // Create achievement with user reference
    const achievement = await Achievement.create({
      student: req.user._id,
      title,
      category,
      description: description || "",
      date,
      filePath: `/uploads/${req.file.filename}`,
      fileOriginalName: req.file.originalname,
      // Set status based on user role
      status: req.user.role === "admin" ? "Approved" : "Pending",
    });

    // Populate user data in the response
    const populatedAchievement = await Achievement.findById(
      achievement._id
    ).populate("student", "name email role");

    res.status(201).json({
      success: true,
      data: populatedAchievement,
    });
  } catch (error) {
    console.error("Error creating achievement:", error);

    // Delete the uploaded file if there was an error
    if (req.file) {
      const filePath = path.join("uploads", req.file.filename);
      deleteFileIfExists(filePath);
    }

    res.status(500).json({
      success: false,
      message: "Error creating achievement",
      error: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
};

export const getMyAchievements = async (req, res) => {
  try {
    console.log("Fetching achievements for user:", req.user._id);
    const items = await Achievement.find({ student: req.user._id })
      .populate("student", "name email")
      .sort({ createdAt: -1 });

    // Transform the data to ensure consistent structure
    const formattedItems = items.map((item) => {
      // If the item is in the new format (with student object), return as is
      if (item.student && typeof item.student === "object") {
        return item;
      }

      // If the item is in the old format, transform it to match the expected structure
      return {
        ...item.toObject(),
        student: {
          _id: req.user._id,
          name: item.userName || req.user.name,
          email: req.user.email,
        },
      };
    });

    console.log(`Found ${formattedItems.length} achievements`);
    res.json(formattedItems);
  } catch (error) {
    console.error("Error in getMyAchievements:", error);
    res
      .status(500)
      .json({ message: "Error fetching achievements", error: error.message });
  }
};

export const updateMyAchievement = async (req, res) => {
  const { id } = req.params;
  const achievement = await Achievement.findOne({
    _id: id,
    student: req.user._id,
  });
  if (!achievement) return res.status(404).json({ message: "Not found" });

  const { title, category, description, date } = req.body;
  if (title !== undefined) achievement.title = title;
  if (category !== undefined) achievement.category = category;
  if (description !== undefined) achievement.description = description;
  if (date !== undefined) achievement.date = date;

  if (req.file) {
    const oldPath = achievement.filePath
      ? path.join("uploads", achievement.filePath.replace(/^\/uploads\//, ""))
      : null;
    achievement.filePath = `/uploads/${req.file.filename}`;
    achievement.fileOriginalName = req.file.originalname;
    deleteFileIfExists(oldPath);
  }
  // Reset status to Pending on edit
  achievement.status = "Pending";
  achievement.reviewerComment = "";
  await achievement.save();
  res.json(achievement);
};

export const deleteMyAchievement = async (req, res) => {
  const { id } = req.params;
  const achievement = await Achievement.findOneAndDelete({
    _id: id,
    student: req.user._id,
  });
  if (!achievement) return res.status(404).json({ message: "Not found" });
  const absPath = achievement.filePath
    ? path.join(
        process.cwd(),
        "backend",
        achievement.filePath.replace(/^\/+/, "")
      )
    : null;
  deleteFileIfExists(absPath);
  res.json({ success: true });
};

export const adminListAll = async (req, res) => {
  const { category, status } = req.query;
  const filter = {};
  if (category) filter.category = category;
  if (status) filter.status = status;
  const items = await Achievement.find(filter)
    .populate("student", "name email")
    .sort({ createdAt: -1 });
  res.json(items);
};

export const adminReview = async (req, res) => {
  const { id } = req.params;
  const { action, comment } = req.body; // action: approve|reject
  const achievement = await Achievement.findById(id).populate(
    "student",
    "name email role"
  );
  if (!achievement) return res.status(404).json({ message: "Not found" });

  const wasApproved = action === "approve" && achievement.status !== "Approved";

  if (action === "approve") {
    achievement.status = "Approved";
    achievement.approvalSeenByOwner = false; // Reset when approved
  } else if (action === "reject") {
    achievement.status = "Rejected";
  } else return res.status(400).json({ message: "Invalid action" });

  achievement.reviewerComment = comment || "";
  await achievement.save();

  // If achievement was just approved, send notifications
  if (wasApproved && achievement.student) {
    const owner = achievement.student;

    try {
      // Create notification for the owner
      await Notification.create({
        user: owner._id,
        type: "achievement_approved",
        achievement: achievement._id,
        message: `Your achievement "${achievement.title}" has been approved!`,
        metadata: {},
      });

      // Send email to owner
      sendApprovalNotification(achievement, owner)
        .then((result) => {
          if (result.success) {
            console.log(`✅ Approval email sent to ${owner.email}`);
          } else {
            console.error(
              `❌ Failed to send approval email to ${owner.email}:`,
              result.message || result.error
            );
          }
        })
        .catch((err) => {
          console.error("❌ Error sending approval email:", err);
        });

      // Send announcement emails to all other users (students, professors, campus)
      // Get all users except the owner
      const allUsers = await User.find({
        _id: { $ne: owner._id },
        role: { $in: ["student", "professor", "campus"] },
      });

      // Send announcement emails (in background, don't wait)
      Promise.all(
        allUsers.map((user) =>
          sendAchievementAnnouncement(achievement, owner, user.role)
        )
      ).catch((err) =>
        console.error("Error sending announcement emails:", err)
      );
    } catch (notificationError) {
      // Log error but don't fail the approval
      console.error("Error creating notification:", notificationError);
    }
  }

  res.json({
    success: true,
    data: achievement,
    message: `Achievement ${
      action === "approve" ? "approved" : "rejected"
    } successfully`,
  });
};

export const analytics = async (req, res) => {
  const [byCategory, byStatus, monthly] = await Promise.all([
    Achievement.aggregate([
      { $group: { _id: "$category", count: { $sum: 1 } } },
      { $project: { category: "$_id", count: 1, _id: 0 } },
    ]),
    Achievement.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $project: { status: "$_id", count: 1, _id: 0 } },
    ]),
    Achievement.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $project: { month: "$_id", count: 1, _id: 0 } },
    ]),
  ]);
  res.json({ byCategory, byStatus, monthly });
};
