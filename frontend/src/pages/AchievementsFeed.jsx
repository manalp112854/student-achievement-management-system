import React, { useState, useEffect } from "react";
import { achievementService } from "../services/achievementService";
import FeedAchievementCard from "../components/FeedAchievementCard";
import LoadingSpinner from "../components/LoadingSpinner";
import toast from "react-hot-toast";
import { RefreshCw, Award } from "lucide-react";

const AchievementsFeed = () => {
  const [achievements, setAchievements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadFeed = async () => {
    try {
      setRefreshing(true);
      const data = await achievementService.getFeed();
      setAchievements(data);
    } catch (error) {
      toast.error("Failed to load achievements feed");
      console.error("Error loading feed:", error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadFeed();

    // Poll for updates every 30 seconds
    const interval = setInterval(() => {
      loadFeed();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const handleUpdate = () => {
    // Refresh feed when reactions/comments are updated
    loadFeed();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center p-4 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl shadow-xl mb-4 transform hover:scale-105 transition-transform duration-300">
            <Award className="h-10 w-10 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-gray-900 via-blue-800 to-indigo-900 bg-clip-text text-transparent mb-3">
            Achievements Feed
          </h1>
          <p className="text-gray-600 mt-2 text-lg md:text-xl max-w-2xl mx-auto">
            Discover and celebrate achievements from our community
          </p>
        </div>

        {/* Refresh Button */}
        <div className="flex justify-end mb-6">
          <button
            onClick={loadFeed}
            disabled={refreshing}
            className="inline-flex items-center space-x-2 px-5 py-2.5 bg-white rounded-xl shadow-md hover:shadow-xl transition-all duration-300 border border-gray-200 hover:border-blue-300 disabled:opacity-50 disabled:cursor-not-allowed group"
          >
            <RefreshCw
              className={`h-4 w-4 text-gray-600 group-hover:text-blue-600 transition-colors ${
                refreshing ? "animate-spin" : ""
              }`}
            />
            <span className="text-sm font-medium text-gray-700 group-hover:text-blue-600 transition-colors">
              Refresh
            </span>
          </button>
        </div>

        {/* Feed */}
        {achievements.length === 0 ? (
          <div className="text-center py-20 animate-fade-in">
            <div className="inline-flex items-center justify-center p-6 bg-gradient-to-br from-gray-100 to-gray-200 rounded-3xl mb-6 shadow-lg">
              <Award className="h-16 w-16 text-gray-400" />
            </div>
            <h3 className="text-2xl font-semibold text-gray-700 mb-3">
              No achievements yet
            </h3>
            <p className="text-gray-500 text-lg max-w-md mx-auto">
              Approved achievements will appear here. Check back soon!
            </p>
          </div>
        ) : (
          <div className="space-y-6 overflow-visible">
            {achievements.map((achievement, index) => (
              <div
                key={achievement._id}
                className="animate-fade-in overflow-visible"
                style={{ animationDelay: `${index * 100}ms` }}
              >
                <FeedAchievementCard
                  achievement={achievement}
                  onUpdate={handleUpdate}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AchievementsFeed;
