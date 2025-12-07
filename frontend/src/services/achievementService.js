import axios from "axios";

// Achievement service functions
export const achievementService = {
  // Student functions
  async createAchievement(formData) {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("No authentication token found");
      }

      const response = await axios.post("/api/achievements", formData, {
        headers: {
          "Content-Type": "multipart/form-data",
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.data && response.data.success) {
        return response.data.data; // Return the created achievement data
      }

      throw new Error(response.data?.message || "Failed to create achievement");
    } catch (error) {
      console.error("Error creating achievement:", error);

      // Handle specific error cases
      if (error.response) {
        // The request was made and the server responded with a status code
        // that falls out of the range of 2xx
        console.error("Response data:", error.response.data);
        console.error("Response status:", error.response.status);

        // Handle validation errors
        if (error.response.status === 400) {
          throw new Error(error.response.data.message || "Validation error");
        }

        // Handle unauthorized errors
        if (error.response.status === 401) {
          throw new Error("Session expired. Please log in again.");
        }
      } else if (error.request) {
        // The request was made but no response was received
        console.error("No response received:", error.request);
        throw new Error("No response from server. Please try again later.");
      } else {
        // Something happened in setting up the request that triggered an Error
        console.error("Error setting up request:", error.message);
      }

      throw error;
    }
  },

  async getMyAchievements() {
    try {
      console.log("Fetching achievements from /api/achievements/me");
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("No authentication token found");
      }

      const response = await axios.get("/api/achievements/me", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      console.log("Achievements fetched successfully");

      // Ensure the response is an array
      if (!Array.isArray(response.data)) {
        console.warn("Expected array but got:", typeof response.data);
        return [];
      }

      // Transform the data to ensure it has the expected structure
      const formattedData = response.data.map((achievement) => {
        // If it's already in the correct format, return as is
        if (achievement.student && typeof achievement.student === "object") {
          return achievement;
        }

        // Otherwise, transform it to the expected format
        return {
          ...achievement,
          student: {
            _id: achievement.student || achievement.userId,
            name: achievement.userName || "Unknown User",
            email: achievement.userEmail || "no-email@example.com",
          },
        };
      });

      return formattedData;
    } catch (error) {
      console.error("Error fetching achievements:", error);
      if (error.response) {
        console.error("Response data:", error.response.data);
        console.error("Response status:", error.response.status);
        console.error("Response headers:", error.response.headers);
      } else if (error.request) {
        console.error("No response received:", error.request);
      } else {
        console.error("Error setting up request:", error.message);
      }
      throw error;
    }
  },

  async updateAchievement(id, formData) {
    const response = await axios.put(`/api/achievements/${id}`, formData, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    return response.data;
  },

  async deleteAchievement(id) {
    const response = await axios.delete(`/api/achievements/${id}`);
    return response.data;
  },

  // Admin functions
  async getAllAchievements(filters = {}) {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("No authentication token found");
      }

      const params = new URLSearchParams();
      if (filters.category) params.append("category", filters.category);
      if (filters.status) params.append("status", filters.status);

      const response = await axios.get(
        `/api/achievements/all?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Ensure the response is an array and format the data
      if (!Array.isArray(response.data)) {
        console.warn("Expected array but got:", typeof response.data);
        return [];
      }

      // Transform the data to ensure it has the expected structure
      return response.data.map((achievement) => {
        // If it's already in the correct format, return as is
        if (achievement.student && typeof achievement.student === "object") {
          return achievement;
        }

        // Otherwise, transform it to the expected format
        return {
          ...achievement,
          student: {
            _id: achievement.student || achievement.userId,
            name: achievement.userName || "Unknown User",
            email: achievement.userEmail || "no-email@example.com",
          },
        };
      });
    } catch (error) {
      console.error("Error fetching all achievements:", error);

      if (error.response) {
        console.error("Response data:", error.response.data);
        console.error("Response status:", error.response.status);

        if (error.response.status === 401) {
          throw new Error("Session expired. Please log in again.");
        }

        if (error.response.status === 403) {
          throw new Error("You do not have permission to view this page.");
        }
      } else if (error.request) {
        console.error("No response received:", error.request);
        throw new Error("No response from server. Please try again later.");
      } else {
        console.error("Error setting up request:", error.message);
      }

      throw error;
    }
  },

  async reviewAchievement(id, action, comment = "") {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        throw new Error("No authentication token found");
      }

      const response = await axios.post(
        `/api/achievements/${id}/review`,
        { action, comment },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.data || !response.data.success) {
        throw new Error(
          response.data?.message || "Failed to update achievement status"
        );
      }

      return response.data;
    } catch (error) {
      console.error("Error reviewing achievement:", error);

      if (error.response) {
        console.error("Response data:", error.response.data);
        console.error("Response status:", error.response.status);

        if (error.response.status === 401) {
          throw new Error("Session expired. Please log in again.");
        }

        if (error.response.status === 403) {
          throw new Error("You do not have permission to perform this action.");
        }

        if (error.response.status === 404) {
          throw new Error("Achievement not found.");
        }

        throw new Error(
          error.response.data?.message || "Failed to update achievement status"
        );
      } else if (error.request) {
        console.error("No response received:", error.request);
        throw new Error("No response from server. Please try again later.");
      } else {
        console.error("Error setting up request:", error.message);
        throw error;
      }
    }
  },

  async getAnalytics() {
    const response = await axios.get("/api/achievements/stats/analytics");
    return response.data;
  },

  // Feed functions
  async getFeed() {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const response = await axios.get("/api/feed/feed", {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching feed:", error);
      throw error;
    }
  },

  async addReaction(achievementId, type) {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const response = await axios.post(
        "/api/feed/reaction",
        { achievementId, type },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error("Error adding reaction:", error);
      throw error;
    }
  },

  async removeReaction(achievementId) {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const response = await axios.delete("/api/feed/reaction", {
        headers: { Authorization: `Bearer ${token}` },
        data: { achievementId },
      });
      return response.data;
    } catch (error) {
      console.error("Error removing reaction:", error);
      throw error;
    }
  },

  async addComment(achievementId, text, parentCommentId = null) {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const response = await axios.post(
        "/api/feed/comment",
        { achievementId, text, parentCommentId },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error("Error adding comment:", error);
      throw error;
    }
  },

  async getComments(achievementId) {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const response = await axios.get(`/api/feed/comments/${achievementId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching comments:", error);
      throw error;
    }
  },

  async saveAchievement(achievementId) {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const response = await axios.post(
        "/api/feed/save",
        { achievementId },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error("Error saving achievement:", error);
      throw error;
    }
  },

  async unsaveAchievement(achievementId) {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const response = await axios.delete("/api/feed/save", {
        headers: { Authorization: `Bearer ${token}` },
        data: { achievementId },
      });
      return response.data;
    } catch (error) {
      console.error("Error unsaving achievement:", error);
      throw error;
    }
  },

  async getSavedAchievements() {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const response = await axios.get("/api/feed/saved", {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    } catch (error) {
      console.error("Error fetching saved achievements:", error);
      throw error;
    }
  },

  async markApprovalSeen(achievementId) {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const response = await axios.post(
        "/api/feed/mark-approval-seen",
        { achievementId },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error("Error marking approval as seen:", error);
      throw error;
    }
  },

  async getNotifications(unreadOnly = false) {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const response = await axios.get(
        `/api/feed/notifications?unreadOnly=${unreadOnly}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return response.data;
    } catch (error) {
      console.error("Error fetching notifications:", error);
      throw error;
    }
  },

  async markNotificationRead(notificationId) {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const response = await axios.post(
        "/api/feed/notifications/read",
        { notificationId },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error("Error marking notification as read:", error);
      throw error;
    }
  },

  async markAllNotificationsRead() {
    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("No authentication token found");

      const response = await axios.post(
        "/api/feed/notifications/read-all",
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error("Error marking all notifications as read:", error);
      throw error;
    }
  },
};
