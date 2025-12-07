import Achievement from "../models/Achievement.js";
import Reaction from "../models/Reaction.js";
import Comment from "../models/Comment.js";
import SavedAchievement from "../models/SavedAchievement.js";
import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { sendEmail } from "../utils/emailService.js";

// Get all approved achievements for feed
export const getFeed = async (req, res) => {
  try {
    const userId = req.user._id;

    const achievements = await Achievement.find({ status: "Approved" })
      .populate("student", "name email role")
      .sort({ createdAt: -1 })
      .lean();

    // Get user's reactions, comments count, and saved status for each achievement
    const achievementIds = achievements.map((a) => a._id);

    const [reactions, userReactions, commentsCount, savedAchievements] =
      await Promise.all([
        Reaction.aggregate([
          { $match: { achievement: { $in: achievementIds } } },
          {
            $group: {
              _id: { achievement: "$achievement", type: "$type" },
              count: { $sum: 1 },
            },
          },
        ]),
        Reaction.find({
          achievement: { $in: achievementIds },
          user: userId,
        }).lean(),
        Comment.aggregate([
          { $match: { achievement: { $in: achievementIds } } },
          { $group: { _id: "$achievement", count: { $sum: 1 } } },
        ]),
        SavedAchievement.find({
          user: userId,
          achievement: { $in: achievementIds },
        }).lean(),
      ]);

    // Transform reactions into a map
    const reactionsMap = {};
    reactions.forEach((r) => {
      const key = r._id.achievement.toString();
      if (!reactionsMap[key]) reactionsMap[key] = {};
      reactionsMap[key][r._id.type] = r.count;
    });

    // Transform user reactions into a map
    const userReactionsMap = {};
    userReactions.forEach((r) => {
      userReactionsMap[r.achievement.toString()] = r.type;
    });

    // Transform comments count into a map
    const commentsCountMap = {};
    commentsCount.forEach((c) => {
      commentsCountMap[c._id.toString()] = c.count;
    });

    // Transform saved achievements into a set
    const savedSet = new Set(
      savedAchievements.map((s) => s.achievement.toString())
    );

    // Combine data
    const feedData = achievements.map((achievement) => {
      const achievementId = achievement._id.toString();
      return {
        ...achievement,
        reactions: reactionsMap[achievementId] || {},
        userReaction: userReactionsMap[achievementId] || null,
        commentsCount: commentsCountMap[achievementId] || 0,
        isSaved: savedSet.has(achievementId),
        shouldBlink:
          achievement.student._id.toString() === userId.toString() &&
          !achievement.approvalSeenByOwner &&
          achievement.status === "Approved",
      };
    });

    res.json(feedData);
  } catch (error) {
    console.error("Error fetching feed:", error);
    res
      .status(500)
      .json({ message: "Error fetching feed", error: error.message });
  }
};

// Add or update reaction
export const addReaction = async (req, res) => {
  try {
    const { achievementId, type } = req.body;
    const userId = req.user._id;

    if (
      !["Like", "Celebrate", "Support", "Insightful", "Funny"].includes(type)
    ) {
      return res.status(400).json({ message: "Invalid reaction type" });
    }

    const achievement = await Achievement.findById(achievementId);
    if (!achievement) {
      return res.status(404).json({ message: "Achievement not found" });
    }

    // Upsert reaction
    const reaction = await Reaction.findOneAndUpdate(
      { achievement: achievementId, user: userId },
      { type },
      { upsert: true, new: true }
    );

    // Create notification for achievement owner (if not the same user)
    if (achievement.student.toString() !== userId.toString()) {
      const owner = await User.findById(achievement.student);
      if (owner) {
        await Notification.create({
          user: achievement.student,
          type: "new_reaction",
          achievement: achievementId,
          message: `Your achievement "${achievement.title}" received a new ${type} reaction.`,
          metadata: { reactionType: type, reactedBy: userId },
        });

        // Send email notification (optional, can be disabled if too many emails)
        // await sendEmail(owner.email, 'New Reaction on Your Achievement', ...);
      }
    }

    res.json({ success: true, reaction });
  } catch (error) {
    console.error("Error adding reaction:", error);
    res
      .status(500)
      .json({ message: "Error adding reaction", error: error.message });
  }
};

// Remove reaction
export const removeReaction = async (req, res) => {
  try {
    const { achievementId } = req.body;
    const userId = req.user._id;

    await Reaction.findOneAndDelete({
      achievement: achievementId,
      user: userId,
    });
    res.json({ success: true });
  } catch (error) {
    console.error("Error removing reaction:", error);
    res
      .status(500)
      .json({ message: "Error removing reaction", error: error.message });
  }
};

// Add comment
export const addComment = async (req, res) => {
  try {
    const { achievementId, text, parentCommentId } = req.body;
    const userId = req.user._id;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ message: "Comment text is required" });
    }

    const achievement = await Achievement.findById(achievementId);
    if (!achievement) {
      return res.status(404).json({ message: "Achievement not found" });
    }

    const comment = await Comment.create({
      achievement: achievementId,
      user: userId,
      text: text.trim(),
      parentComment: parentCommentId || null,
    });

    const populatedComment = await Comment.findById(comment._id).populate(
      "user",
      "name email role"
    );

    // Create notification for achievement owner (if not the same user)
    if (achievement.student.toString() !== userId.toString()) {
      const owner = await User.findById(achievement.student);
      const commenter = await User.findById(userId);
      if (owner) {
        await Notification.create({
          user: achievement.student,
          type: "new_comment",
          achievement: achievementId,
          message: `${commenter.name} commented on your achievement "${achievement.title}".`,
          metadata: { commentId: comment._id, commentedBy: userId },
        });

        // Send email notification (optional)
        // await sendEmail(owner.email, 'New Comment on Your Achievement', ...);
      }
    }

    res.json({ success: true, comment: populatedComment });
  } catch (error) {
    console.error("Error adding comment:", error);
    res
      .status(500)
      .json({ message: "Error adding comment", error: error.message });
  }
};

// Get comments for an achievement
export const getComments = async (req, res) => {
  try {
    const { achievementId } = req.params;

    const comments = await Comment.find({
      achievement: achievementId,
      parentComment: null,
    })
      .populate("user", "name email role")
      .sort({ createdAt: -1 })
      .lean();

    // Get replies for each comment
    const commentIds = comments.map((c) => c._id);
    const replies = await Comment.find({ parentComment: { $in: commentIds } })
      .populate("user", "name email role")
      .sort({ createdAt: 1 })
      .lean();

    const repliesMap = {};
    replies.forEach((reply) => {
      const parentId = reply.parentComment.toString();
      if (!repliesMap[parentId]) repliesMap[parentId] = [];
      repliesMap[parentId].push(reply);
    });

    const commentsWithReplies = comments.map((comment) => ({
      ...comment,
      replies: repliesMap[comment._id.toString()] || [],
    }));

    res.json(commentsWithReplies);
  } catch (error) {
    console.error("Error fetching comments:", error);
    res
      .status(500)
      .json({ message: "Error fetching comments", error: error.message });
  }
};

// Save achievement
export const saveAchievement = async (req, res) => {
  try {
    const { achievementId } = req.body;
    const userId = req.user._id;

    const achievement = await Achievement.findById(achievementId);
    if (!achievement) {
      return res.status(404).json({ message: "Achievement not found" });
    }

    await SavedAchievement.findOneAndUpdate(
      { user: userId, achievement: achievementId },
      { user: userId, achievement: achievementId },
      { upsert: true, new: true }
    );

    res.json({ success: true });
  } catch (error) {
    console.error("Error saving achievement:", error);
    res
      .status(500)
      .json({ message: "Error saving achievement", error: error.message });
  }
};

// Unsave achievement
export const unsaveAchievement = async (req, res) => {
  try {
    const { achievementId } = req.body;
    const userId = req.user._id;

    await SavedAchievement.findOneAndDelete({
      user: userId,
      achievement: achievementId,
    });
    res.json({ success: true });
  } catch (error) {
    console.error("Error unsaving achievement:", error);
    res
      .status(500)
      .json({ message: "Error unsaving achievement", error: error.message });
  }
};

// Get saved achievements
export const getSavedAchievements = async (req, res) => {
  try {
    const userId = req.user._id;

    const saved = await SavedAchievement.find({ user: userId })
      .populate({
        path: "achievement",
        populate: { path: "student", select: "name email role" },
      })
      .sort({ createdAt: -1 })
      .lean();

    const achievements = saved
      .filter((s) => s.achievement && s.achievement.status === "Approved")
      .map((s) => s.achievement);

    res.json(achievements);
  } catch (error) {
    console.error("Error fetching saved achievements:", error);
    res
      .status(500)
      .json({
        message: "Error fetching saved achievements",
        error: error.message,
      });
  }
};

// Mark approval as seen
export const markApprovalSeen = async (req, res) => {
  try {
    const { achievementId } = req.body;
    const userId = req.user._id;

    const achievement = await Achievement.findOne({
      _id: achievementId,
      student: userId,
    });

    if (!achievement) {
      return res.status(404).json({ message: "Achievement not found" });
    }

    achievement.approvalSeenByOwner = true;
    await achievement.save();

    res.json({ success: true });
  } catch (error) {
    console.error("Error marking approval as seen:", error);
    res
      .status(500)
      .json({
        message: "Error marking approval as seen",
        error: error.message,
      });
  }
};

// Get notifications
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user._id;
    const { unreadOnly } = req.query;

    const filter = { user: userId };
    if (unreadOnly === "true") {
      filter.read = false;
    }

    const notifications = await Notification.find(filter)
      .populate("achievement", "title")
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    res.json(notifications);
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res
      .status(500)
      .json({ message: "Error fetching notifications", error: error.message });
  }
};

// Mark notification as read
export const markNotificationRead = async (req, res) => {
  try {
    const { notificationId } = req.body;
    const userId = req.user._id;

    const notification = await Notification.findOneAndUpdate(
      { _id: notificationId, user: userId },
      { read: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    res.json({ success: true, notification });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    res
      .status(500)
      .json({
        message: "Error marking notification as read",
        error: error.message,
      });
  }
};

// Mark all notifications as read
export const markAllNotificationsRead = async (req, res) => {
  try {
    const userId = req.user._id;

    await Notification.updateMany(
      { user: userId, read: false },
      { read: true }
    );

    res.json({ success: true });
  } catch (error) {
    console.error("Error marking all notifications as read:", error);
    res
      .status(500)
      .json({
        message: "Error marking all notifications as read",
        error: error.message,
      });
  }
};
