import React, { useState, useEffect, useRef } from "react";
import {
  MessageCircle,
  Share2,
  Bookmark,
  BookmarkCheck,
  Send,
  X,
  Calendar,
  Tag,
  FileText,
  Eye,
  Copy,
  Check,
} from "lucide-react";
import { achievementService } from "../services/achievementService";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

const REACTION_TYPES = [
  {
    type: "Like",
    emoji: "👍",
    color: "text-red-500",
    bgColor: "bg-red-50",
    hoverColor: "hover:bg-red-100",
    borderColor: "border-red-200",
  },
  {
    type: "Celebrate",
    emoji: "🎉",
    color: "text-yellow-500",
    bgColor: "bg-yellow-50",
    hoverColor: "hover:bg-yellow-100",
    borderColor: "border-yellow-200",
  },
  {
    type: "Support",
    emoji: "❤️",
    color: "text-pink-500",
    bgColor: "bg-pink-50",
    hoverColor: "hover:bg-pink-100",
    borderColor: "border-pink-200",
  },
  {
    type: "Insightful",
    emoji: "💡",
    color: "text-blue-500",
    bgColor: "bg-blue-50",
    hoverColor: "hover:bg-blue-100",
    borderColor: "border-blue-200",
  },
  {
    type: "Funny",
    emoji: "😂",
    color: "text-green-500",
    bgColor: "bg-green-50",
    hoverColor: "hover:bg-green-100",
    borderColor: "border-green-200",
  },
];

const FeedAchievementCard = ({ achievement, onUpdate }) => {
  const { user } = useAuth();
  const [reactions, setReactions] = useState(achievement.reactions || {});
  const [userReaction, setUserReaction] = useState(
    achievement.userReaction || null
  );
  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [isSaved, setIsSaved] = useState(achievement.isSaved || false);
  const [shouldBlink, setShouldBlink] = useState(
    achievement.shouldBlink || false
  );
  const [commentsCount, setCommentsCount] = useState(
    achievement.commentsCount || 0
  );
  const [loading, setLoading] = useState(false);
  const [showReactions, setShowReactions] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const cardRef = useRef(null);

  // Blinking animation effect
  useEffect(() => {
    if (shouldBlink && cardRef.current) {
      const card = cardRef.current;
      card.classList.add("animate-pulse");
      const timer = setTimeout(() => {
        card.classList.remove("animate-pulse");
        setShouldBlink(false);
        // Mark as seen
        if (achievement._id) {
          achievementService
            .markApprovalSeen(achievement._id)
            .catch(console.error);
        }
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [shouldBlink, achievement._id]);

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (cardRef.current && !cardRef.current.contains(event.target)) {
        setShowReactions(false);
        setShowShareMenu(false);
      }
    };

    if (showReactions || showShareMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showReactions, showShareMenu]);

  // Load comments when opened
  useEffect(() => {
    if (showComments && comments.length === 0) {
      loadComments();
    }
  }, [showComments]);

  const loadComments = async () => {
    try {
      const data = await achievementService.getComments(achievement._id);
      setComments(data);
    } catch (error) {
      console.error("Error loading comments:", error);
    }
  };

  const handleReaction = async (type) => {
    try {
      setLoading(true);
      if (userReaction === type) {
        // Remove reaction
        await achievementService.removeReaction(achievement._id);
        setUserReaction(null);
        setReactions((prev) => ({
          ...prev,
          [type]: Math.max(0, (prev[type] || 0) - 1),
        }));
      } else {
        // Add or change reaction
        if (userReaction) {
          // Remove old reaction count
          setReactions((prev) => ({
            ...prev,
            [userReaction]: Math.max(0, (prev[userReaction] || 0) - 1),
          }));
        }
        await achievementService.addReaction(achievement._id, type);
        setUserReaction(type);
        setReactions((prev) => ({
          ...prev,
          [type]: (prev[type] || 0) + 1,
        }));
      }
      if (onUpdate) onUpdate();
    } catch (error) {
      toast.error("Failed to update reaction");
      console.error("Error handling reaction:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleComment = async () => {
    if (!commentText.trim()) return;

    try {
      setLoading(true);
      const response = await achievementService.addComment(
        achievement._id,
        commentText
      );
      setComments((prev) => [response.comment, ...prev]);
      setCommentText("");
      setCommentsCount((prev) => prev + 1);
      if (onUpdate) onUpdate();
      toast.success("Comment added!");
    } catch (error) {
      toast.error("Failed to add comment");
      console.error("Error adding comment:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      if (isSaved) {
        await achievementService.unsaveAchievement(achievement._id);
        setIsSaved(false);
        toast.success("Achievement unsaved");
      } else {
        await achievementService.saveAchievement(achievement._id);
        setIsSaved(true);
        toast.success("Achievement saved");
      }
    } catch (error) {
      toast.error("Failed to save achievement");
      console.error("Error saving achievement:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async (platform) => {
    const shareUrl = `${window.location.origin}/feed/${achievement._id}`;
    const shareText = `Check out this achievement: ${achievement.title}`;

    if (platform === "whatsapp") {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(shareText + " " + shareUrl)}`,
        "_blank"
      );
    } else if (platform === "link") {
      navigator.clipboard
        .writeText(shareUrl)
        .then(() => {
          setLinkCopied(true);
          toast.success("Link copied to clipboard!");
          setTimeout(() => setLinkCopied(false), 2000);
        })
        .catch(() => {
          toast.error("Failed to copy link");
        });
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getCategoryColor = (category) => {
    switch (category) {
      case "Academic":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Sports":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "Extracurricular":
        return "bg-purple-100 text-purple-800 border-purple-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const isOwner = achievement.student?._id === user?.id;

  return (
    <div
      ref={cardRef}
      className={`bg-white rounded-2xl shadow-md hover:shadow-xl border border-gray-200 overflow-visible transition-all duration-300 relative ${
        shouldBlink ? "ring-4 ring-blue-400 animate-pulse" : ""
      }`}
    >
      <div className="p-6 overflow-visible">
        {/* Header */}
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center space-x-3 flex-1 group cursor-pointer">
            <div className="w-14 h-14 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center shadow-lg ring-2 ring-white transform group-hover:scale-105 transition-transform duration-300">
              <span className="text-white text-xl font-bold">
                {achievement.student?.name?.charAt(0).toUpperCase() || "U"}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="font-semibold text-gray-900 text-lg group-hover:text-blue-600 transition-colors">
                {achievement.student?.name || "Unknown"}
              </h3>
              <p className="text-sm text-gray-500 truncate">
                {achievement.student?.email || ""}
              </p>
              {achievement.student?.role && (
                <span className="inline-block mt-1 text-xs px-2 py-0.5 bg-blue-50 text-blue-700 rounded-full font-medium">
                  {achievement.student.role}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={handleSave}
            disabled={loading}
            className="p-2.5 hover:bg-gray-100 rounded-full transition-all duration-300 hover:scale-110 active:scale-95"
            title={isSaved ? "Unsave achievement" : "Save achievement"}
          >
            {isSaved ? (
              <BookmarkCheck className="h-5 w-5 text-blue-600" />
            ) : (
              <Bookmark className="h-5 w-5 text-gray-400 hover:text-gray-600" />
            )}
          </button>
        </div>

        {/* Achievement Content */}
        <div className="mb-5">
          <h2 className="text-2xl font-bold text-gray-900 mb-4 leading-tight">
            {achievement.title}
          </h2>

          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border shadow-sm ${getCategoryColor(
                achievement.category
              )}`}
            >
              {achievement.category}
            </span>
            <div className="flex items-center space-x-1.5 text-sm text-gray-600">
              <Calendar className="h-4 w-4 text-gray-400" />
              <span className="font-medium">
                {formatDate(achievement.date)}
              </span>
            </div>
          </div>

          {achievement.description && (
            <p className="text-gray-700 mb-4 leading-relaxed text-base whitespace-pre-wrap">
              {achievement.description}
            </p>
          )}

          {achievement.filePath && (
            <a
              href={`http://localhost:5000${achievement.filePath}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-2 px-4 py-2.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-sm font-semibold transition-all duration-300 hover:shadow-md group"
            >
              <Eye className="h-4 w-4 group-hover:scale-110 transition-transform" />
              <span>View Certificate</span>
            </a>
          )}
        </div>

        {/* Reactions Bar */}
        <div className="flex items-center justify-between py-3 border-t border-gray-200 gap-2">
          <div className="flex items-center space-x-1 flex-wrap min-w-0 flex-1">
            {REACTION_TYPES.map(({ type, emoji, bgColor, borderColor }) => {
              const count = reactions[type] || 0;
              if (count === 0 && userReaction !== type) return null;
              const isActive = userReaction === type;
              return (
                <button
                  key={type}
                  onClick={() => handleReaction(type)}
                  disabled={loading}
                  className={`reaction-button relative group flex items-center space-x-1 px-2 py-1 rounded-full transition-all duration-300 transform hover:scale-105 active:scale-95 flex-shrink-0 ${
                    isActive
                      ? `${bgColor} border-2 ${borderColor} shadow-md`
                      : "hover:bg-gray-100 border-2 border-transparent"
                  }`}
                  title={`${type} (${count})`}
                >
                  <span
                    className={`reaction-emoji leading-none transition-transform duration-300 ${
                      isActive ? "scale-110" : "group-hover:scale-115"
                    }`}
                    style={{ fontSize: "1.1rem" }}
                  >
                    {emoji}
                  </span>
                  {count > 0 && (
                    <span
                      className={`text-xs font-bold transition-colors whitespace-nowrap ${
                        isActive ? "text-gray-700" : "text-gray-500"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center space-x-1 flex-shrink-0">
            <div className="relative">
              <button
                onClick={() => setShowReactions(!showReactions)}
                className="flex items-center space-x-2 px-3 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-300 font-medium text-sm whitespace-nowrap"
              >
                <span>React</span>
              </button>
              {showReactions && (
                <>
                  {/* Backdrop to close on click outside */}
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowReactions(false)}
                  ></div>
                  {/* -translate-x-1/2 */}
                  <div className="absolute bottom-full left-1/2 transform  mb-2 bg-white rounded-2xl shadow-2xl border-2 border-gray-200 p-3 z-30 animate-scale-in min-w-max">
                    <div className="flex items-center justify-center gap-2 flex-wrap">
                      {REACTION_TYPES.map(
                        ({ type, emoji, bgColor, hoverColor, borderColor }) => (
                          <button
                            key={type}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleReaction(type);
                              setShowReactions(false);
                            }}
                            disabled={loading}
                            className={`relative group p-2.5 rounded-xl transition-all duration-300 transform hover:scale-125 active:scale-95 flex-shrink-0 ${bgColor} ${hoverColor} border-2 ${
                              userReaction === type
                                ? `${borderColor} ring-2 ring-blue-400 shadow-lg scale-110`
                                : "border-transparent hover:border-gray-300 hover:shadow-md"
                            }`}
                            title={type}
                          >
                            <span
                              className="reaction-emoji leading-none block transform transition-transform duration-300 group-hover:rotate-12"
                              style={{ fontSize: "1.5rem" }}
                            >
                              {emoji}
                            </span>
                            {userReaction === type && (
                              <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full border-2 border-white shadow-sm animate-pulse"></div>
                            )}
                          </button>
                        )
                      )}
                    </div>
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <p className="text-xs text-gray-500 text-center font-medium whitespace-nowrap">
                        Choose your reaction
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
            <button
              onClick={() => setShowComments(!showComments)}
              className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-300 font-medium text-sm"
            >
              <MessageCircle className="h-5 w-5" />
              <span>{commentsCount}</span>
            </button>
            <div className="relative">
              <button
                onClick={() => setShowShareMenu(!showShareMenu)}
                className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all duration-300 font-medium text-sm"
              >
                <Share2 className="h-5 w-5" />
                <span className="hidden sm:inline">Share</span>
              </button>
              {showShareMenu && (
                <div className="absolute bottom-full right-0 mb-2 bg-white rounded-xl shadow-2xl border border-gray-200 p-2 z-20 min-w-[200px] animate-scale-in">
                  <button
                    onClick={() => {
                      handleShare("whatsapp");
                      setShowShareMenu(false);
                    }}
                    className="w-full px-4 py-2.5 text-sm text-green-600 hover:bg-green-50 rounded-lg transition-colors text-left font-medium flex items-center space-x-2"
                  >
                    <span>📱</span>
                    <span>Share on WhatsApp</span>
                  </button>
                  <button
                    onClick={() => {
                      handleShare("link");
                      setShowShareMenu(false);
                    }}
                    className="w-full px-4 py-2.5 text-sm text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center justify-center space-x-2 font-medium"
                  >
                    {linkCopied ? (
                      <>
                        <Check className="h-4 w-4" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Comments Section */}
      {showComments && (
        <div className="border-t border-gray-200 bg-gray-50 px-6 py-4 space-y-4">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-indigo-500 rounded-full flex items-center justify-center flex-shrink-0 ring-2 ring-white">
              <span className="text-white text-sm font-bold">
                {user?.name?.charAt(0).toUpperCase() || "U"}
              </span>
            </div>
            <div className="flex-1 flex items-center space-x-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyPress={(e) => e.key === "Enter" && handleComment()}
                placeholder="Write a comment..."
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white text-sm"
              />
              <button
                onClick={handleComment}
                disabled={loading || !commentText.trim()}
                className="p-2.5 bg-blue-600 text-white rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-md"
                title="Post comment"
              >
                <Send className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
            {comments.map((comment) => (
              <div
                key={comment._id}
                className="flex items-start space-x-3 p-3 bg-white rounded-xl hover:shadow-md transition-shadow duration-300"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-gray-400 to-gray-500 rounded-full flex items-center justify-center flex-shrink-0 ring-2 ring-gray-100">
                  <span className="text-white text-sm font-bold">
                    {comment.user?.name?.charAt(0).toUpperCase() || "U"}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center space-x-2 mb-1">
                    <p className="font-semibold text-sm text-gray-900">
                      {comment.user?.name || "Unknown"}
                    </p>
                    {comment.user?.role && (
                      <span className="text-xs px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full">
                        {comment.user.role}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {comment.text}
                  </p>
                  <p className="text-xs text-gray-500 mt-2">
                    {new Date(comment.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
            {comments.length === 0 && (
              <div className="text-center py-8">
                <MessageCircle className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="text-gray-500 text-sm font-medium">
                  No comments yet. Be the first to comment!
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Timestamp */}
      <div className="px-6 pb-4 pt-2 border-t border-gray-100">
        <p className="text-xs text-gray-400">
          Posted {formatDate(achievement.createdAt)}
        </p>
      </div>
    </div>
  );
};

export default FeedAchievementCard;
