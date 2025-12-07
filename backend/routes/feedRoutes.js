import { Router } from "express";
import { authenticate } from "../middleware/authMiddleware.js";
import {
  getFeed,
  addReaction,
  removeReaction,
  addComment,
  getComments,
  saveAchievement,
  unsaveAchievement,
  getSavedAchievements,
  markApprovalSeen,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../controllers/feedController.js";

const router = Router();

// All routes require authentication
router.get("/feed", authenticate, getFeed);
router.post("/reaction", authenticate, addReaction);
router.delete("/reaction", authenticate, removeReaction);
router.post("/comment", authenticate, addComment);
router.get("/comments/:achievementId", authenticate, getComments);
router.post("/save", authenticate, saveAchievement);
router.delete("/save", authenticate, unsaveAchievement);
router.get("/saved", authenticate, getSavedAchievements);
router.post("/mark-approval-seen", authenticate, markApprovalSeen);
router.get("/notifications", authenticate, getNotifications);
router.post("/notifications/read", authenticate, markNotificationRead);
router.post("/notifications/read-all", authenticate, markAllNotificationsRead);

export default router;
