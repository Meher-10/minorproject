import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  User,
  Mail,
  Calendar,
  MessageSquare,
  BookOpen,
  Award,
  TrendingUp,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { gitaAPI } from '../api/auth';

export default function Profile() {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalChats: 0,
    recentChats: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadUserStats();
  }, []);

  const loadUserStats = async () => {
    try {
      const response = await gitaAPI.getChatHistory(0, 5);
      setStats({
        totalChats: response.total,
        recentChats: response.chats,
      });
    } catch (error) {
      console.error('Failed to load stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const statCards = [
    {
      icon: <MessageSquare className="h-6 w-6" />,
      label: 'Total Chats',
      value: stats.totalChats,
      color: 'orange',
    },
    {
      icon: <BookOpen className="h-6 w-6" />,
      label: 'Verses Explored',
      value: stats.totalChats * 3,
      color: 'blue',
    },
    {
      icon: <Award className="h-6 w-6" />,
      label: 'Wisdom Points',
      value: stats.totalChats * 10,
      color: 'purple',
    },
    {
      icon: <TrendingUp className="h-6 w-6" />,
      label: 'Learning Streak',
      value: Math.min(stats.totalChats, 7),
      color: 'green',
      suffix: ' days',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-orange-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            Your Profile
          </h1>
          <p className="text-gray-600">
            Track your spiritual journey and growth
          </p>
        </motion.div>

        {/* Profile Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="bg-white rounded-2xl shadow-xl p-8 mb-8 border border-gray-100"
        >
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            {/* Avatar */}
            <div className="grid place-content-center h-24 w-24 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 shadow-lg flex-shrink-0">
              <User className="h-12 w-12 text-white" />
            </div>

            {/* Info */}
            <div className="flex-1 text-center md:text-left">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {user?.full_name || user?.username}
              </h2>
              <p className="text-gray-600 mb-4">@{user?.username}</p>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-gray-700 justify-center md:justify-start">
                  <Mail className="h-5 w-5 text-gray-500" />
                  <span>{user?.email}</span>
                </div>
                <div className="flex items-center gap-2 text-gray-700 justify-center md:justify-start">
                  <Calendar className="h-5 w-5 text-gray-500" />
                  <span>
                    Joined{' '}
                    {new Date(user?.created_at).toLocaleDateString('en-US', {
                      month: 'long',
                      year: 'numeric',
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          {statCards.map((stat, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 + index * 0.1 }}
              className="bg-white rounded-xl shadow-md p-6 border border-gray-100 hover:shadow-lg transition"
            >
              <div
                className={`w-12 h-12 bg-${stat.color}-100 rounded-xl flex items-center justify-center text-${stat.color}-600 mb-4`}
                style={{
                  backgroundColor:
                    stat.color === 'orange'
                      ? '#fed7aa'
                      : stat.color === 'blue'
                      ? '#bfdbfe'
                      : stat.color === 'purple'
                      ? '#e9d5ff'
                      : '#bbf7d0',
                  color:
                    stat.color === 'orange'
                      ? '#ea580c'
                      : stat.color === 'blue'
                      ? '#2563eb'
                      : stat.color === 'purple'
                      ? '#9333ea'
                      : '#16a34a',
                }}
              >
                {stat.icon}
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-1">
                {stat.value}
                {stat.suffix || ''}
              </h3>
              <p className="text-sm text-gray-600">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Recent Activity */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.6 }}
          className="bg-white rounded-2xl shadow-xl p-8 border border-gray-100"
        >
          <h3 className="text-2xl font-bold text-gray-900 mb-6">
            Recent Activity
          </h3>

          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
              <p className="mt-4 text-gray-600">Loading...</p>
            </div>
          ) : stats.recentChats.length === 0 ? (
            <div className="text-center py-8">
              <BookOpen className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">
                No activity yet. Start a conversation!
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {stats.recentChats.map((chat, index) => (
                <motion.div
                  key={chat.id}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.7 + index * 0.1 }}
                  className="p-4 bg-gradient-to-r from-orange-50 to-transparent rounded-xl border border-orange-100 hover:border-orange-200 transition"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center text-orange-600 flex-shrink-0">
                      <MessageSquare className="h-5 w-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-gray-900 font-medium mb-1">
                        {chat.question}
                      </p>
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {chat.answer.substring(0, 120)}...
                      </p>
                      <p className="text-xs text-gray-500 mt-2">
                        {new Date(chat.created_at).toLocaleDateString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Achievements */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.8 }}
          className="mt-8 bg-gradient-to-r from-orange-500 to-orange-600 rounded-2xl shadow-xl p-8 text-white"
        >
          <div className="text-center">
            <Award className="h-16 w-16 mx-auto mb-4" />
            <h3 className="text-2xl font-bold mb-2">Keep Going!</h3>
            <p className="text-orange-100 mb-6">
              You're on a path of continuous learning and spiritual growth.
              Every question brings you closer to wisdom.
            </p>
            <div className="flex flex-wrap gap-3 justify-center">
              {stats.totalChats >= 1 && (
                <span className="px-4 py-2 bg-white/20 rounded-full text-sm font-medium">
                  🎯 First Steps
                </span>
              )}
              {stats.totalChats >= 5 && (
                <span className="px-4 py-2 bg-white/20 rounded-full text-sm font-medium">
                  🌟 Wisdom Seeker
                </span>
              )}
              {stats.totalChats >= 10 && (
                <span className="px-4 py-2 bg-white/20 rounded-full text-sm font-medium">
                  🔥 Dedicated Learner
                </span>
              )}
              {stats.totalChats >= 25 && (
                <span className="px-4 py-2 bg-white/20 rounded-full text-sm font-medium">
                  ⭐ Gita Scholar
                </span>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
