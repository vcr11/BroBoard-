
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { groupAPI } from '../api/api';

const Teams = () => {
  const { user, isAuthenticated } = useAuth();
  const [teamMembers, setTeamMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [teamStats, setTeamStats] = useState({
    totalMembers: 0,
    activeMembers: 0,
    teamCode: '',
    joinedDate: null
  });

  useEffect(() => {
    if (isAuthenticated && user?.group_code) {
      fetchTeamMembers();
    }
  }, [isAuthenticated, user]);

  const fetchTeamMembers = async () => {
    try {
      setLoading(true);
      setError('');
      console.log('🔄 Fetching team members...');
      const response = await groupAPI.getMembers();
      console.log('📥 API Response:', response.data);
      
      if (response.data.success) {
        const members = response.data.users || [];
        console.log('👥 Found members:', members.length);
        setTeamMembers(members);
        setTeamStats({
          totalMembers: members.length,
          activeMembers: members.filter(member => member.last_login && 
            new Date(member.last_login) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length,
          teamCode: user.group_code,
          joinedDate: user.created_at
        });
      } else {
        setError(response.data.error || 'Failed to load team members');
      }
    } catch (error) {
      console.error('Error fetching team members:', error);
      setError('Unable to load team members. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name) => {
    return name
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const getAvatarColor = (name) => {
    const colors = [
      'bg-gradient-to-br from-blue-500 to-blue-600',
      'bg-gradient-to-br from-purple-500 to-purple-600',
      'bg-gradient-to-br from-green-500 to-green-600',
      'bg-gradient-to-br from-orange-500 to-orange-600',
      'bg-gradient-to-br from-pink-500 to-pink-600',
      'bg-gradient-to-br from-indigo-500 to-indigo-600',
      'bg-gradient-to-br from-teal-500 to-teal-600',
      'bg-gradient-to-br from-red-500 to-red-600'
    ];
    const index = name.charCodeAt(0) % colors.length;
    return colors[index];
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Unknown';
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const getStatusColor = (member) => {
    if (!member.last_login) return 'bg-gray-100 text-gray-600';
    
    const lastLogin = new Date(member.last_login);
    const now = new Date();
    const daysDiff = (now - lastLogin) / (1000 * 60 * 60 * 24);
    
    if (daysDiff <= 1) return 'bg-green-100 text-green-700';
    if (daysDiff <= 7) return 'bg-yellow-100 text-yellow-700';
    return 'bg-red-100 text-red-700';
  };

  const getStatusText = (member) => {
    if (!member.last_login) return 'Never logged in';
    
    const lastLogin = new Date(member.last_login);
    const now = new Date();
    const daysDiff = (now - lastLogin) / (1000 * 60 * 60 * 24);
    
    if (daysDiff <= 1) return 'Active today';
    if (daysDiff <= 7) return 'Active this week';
    return 'Inactive';
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-md mx-auto px-6"
        >
          <div className="text-8xl mb-8">🔐</div>
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Access Required</h2>
          <p className="text-gray-600 mb-8 text-lg">Please sign in to view your team</p>
          <motion.a 
            href="/login" 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-lg font-semibold rounded-2xl hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            Sign In to Continue
          </motion.a>
        </motion.div>
      </div>
    );
  }

  if (!user?.group_code) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 flex items-center justify-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center max-w-md mx-auto px-6"
        >
          <div className="text-8xl mb-8">👥</div>
          <h2 className="text-3xl font-bold text-gray-900 mb-4">No Team Yet</h2>
          <p className="text-gray-600 mb-8 text-lg">Join or create a team to start collaborating</p>
          <motion.a 
            href="/join-group" 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-lg font-semibold rounded-2xl hover:from-purple-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            Join a Team
          </motion.a>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Enhanced Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 bg-clip-text text-transparent mb-2">
                👥 Team Management
              </h1>
              <p className="text-gray-600 text-lg">Collaborate with your team members efficiently</p>
              <div className="flex items-center space-x-4 mt-3">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-semibold text-green-700">{teamStats.totalMembers} team members</span>
                </div>
                <div className="text-sm text-gray-500">
                  Code: <span className="font-mono font-bold text-indigo-600">{teamStats.teamCode}</span>
                </div>
              </div>
            </div>
            <motion.button
              onClick={fetchTeamMembers}
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-2xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <span className="mr-2 text-xl">🔄</span>
              Refresh Team
            </motion.button>
          </div>
        </motion.div>

        {/* Team Stats Cards */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8"
        >
          <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                <span className="text-2xl">👥</span>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-gray-900">{teamStats.totalMembers}</p>
                <p className="text-sm text-gray-500">Total Members</p>
              </div>
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Team Size</h3>
            <p className="text-sm text-gray-600">Active collaboration network</p>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                <span className="text-2xl">⚡</span>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-gray-900">{teamStats.activeMembers}</p>
                <p className="text-sm text-gray-500">Active This Week</p>
              </div>
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Activity Level</h3>
            <p className="text-sm text-gray-600">Recently engaged members</p>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6 hover:shadow-xl transition-all duration-300">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                <span className="text-2xl">📅</span>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-gray-900">{formatDate(teamStats.joinedDate)}</p>
                <p className="text-sm text-gray-500">Team Created</p>
              </div>
            </div>
            <h3 className="font-semibold text-gray-900 mb-2">Since</h3>
            <p className="text-sm text-gray-600">Your team's journey start</p>
          </div>
        </motion.div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-red-50/80 backdrop-blur-sm border border-red-200/50 rounded-2xl p-6 mb-8 shadow-lg"
          >
            <div className="flex items-center">
              <div className="w-6 h-6 text-red-500 mr-4 text-xl">⚠️</div>
              <p className="text-sm text-red-700 font-medium">{error}</p>
            </div>
          </motion.div>
        )}

        {/* Team Members Section */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6 shadow-lg"
        >
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Team Members</h3>
              <p className="text-gray-600">All members in your team workspace</p>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs text-gray-500 font-medium">Live Status</span>
            </div>
          </div>

          <AnimatePresence>
            {loading ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-12"
              >
                <div className="w-12 h-12 mx-auto mb-4 relative">
                  <div className="w-12 h-12 border-4 border-blue-200 rounded-full"></div>
                  <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin absolute top-0"></div>
                </div>
                <div className="text-gray-700 text-lg font-medium">Loading team members...</div>
                <div className="text-gray-500 text-sm mt-2">Fetching the latest updates</div>
              </motion.div>
            ) : teamMembers.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-center py-12"
              >
                <div className="text-6xl mb-4">👥</div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">No team members found</h3>
                <p className="text-gray-600 mb-6">Invite others to join your team</p>
                <motion.button
                  onClick={fetchTeamMembers}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg"
                >
                  Try Again
                </motion.button>
              </motion.div>
            ) : (
              <div className="grid gap-4">
                {teamMembers.map((member, index) => (
                  <motion.div
                    key={member.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="group bg-gray-50/80 hover:bg-white rounded-xl border border-gray-200/50 p-5 hover:shadow-lg transition-all duration-300"
                  >
                    <div className="flex items-center space-x-4">
                      {/* Avatar */}
                      <div className={`w-14 h-14 rounded-xl flex items-center justify-center text-white font-bold text-lg shadow-lg group-hover:scale-105 transition-transform duration-200 ${getAvatarColor(member.name)}`}>
                        {getInitials(member.name)}
                      </div>
                      
                      {/* Member Info */}
                      <div className="flex-1">
                        <div className="flex items-center space-x-3 mb-1">
                          <h4 className="text-lg font-bold text-gray-900 group-hover:text-indigo-600 transition-colors">
                            {member.name}
                          </h4>
                          {member.id === user.id && (
                            <span className="px-2 py-1 bg-indigo-100 text-indigo-700 text-xs font-semibold rounded-full">
                              You
                            </span>
                          )}
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusColor(member)}`}>
                            {getStatusText(member)}
                          </span>
                        </div>
                        <p className="text-gray-600 text-sm mb-2">{member.email}</p>
                        <div className="flex items-center space-x-4 text-xs text-gray-500">
                          <span>Team: <span className="font-mono font-medium">{member.groupCode || member.group_code || teamStats.teamCode}</span></span>
                          <span>Joined: {formatDate(member.createdAt || member.created_at)}</span>
                          {member.last_login && (
                            <span>Last seen: {formatDate(member.last_login)}</span>
                          )}
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex items-center space-x-2">
                        {member.id !== user.id && (
                          <>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 font-medium text-sm rounded-lg border border-blue-200 transition-all duration-200"
                            >
                              📧 Message
                            </motion.button>
                            <motion.button
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              className="px-4 py-2 bg-purple-50 hover:bg-purple-100 text-purple-600 font-medium text-sm rounded-lg border border-purple-200 transition-all duration-200"
                            >
                              📋 Assign Task
                            </motion.button>
                          </>
                        )}
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Quick Actions */}
        {teamMembers.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8 bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6 shadow-lg"
          >
            <h3 className="text-lg font-bold text-gray-900 mb-4">🚀 Quick Team Actions</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <motion.a
                href="/create-task"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center space-x-3 p-4 bg-blue-50 hover:bg-blue-100 rounded-xl border border-blue-200 transition-all duration-200 group"
              >
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                  <span className="text-lg">📝</span>
                </div>
                <div>
                  <p className="font-semibold text-blue-700">Create Team Task</p>
                  <p className="text-xs text-blue-600">Assign work to members</p>
                </div>
              </motion.a>

              <motion.a
                href="/analytics"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center space-x-3 p-4 bg-purple-50 hover:bg-purple-100 rounded-xl border border-purple-200 transition-all duration-200 group"
              >
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                  <span className="text-lg">📊</span>
                </div>
                <div>
                  <p className="font-semibold text-purple-700">Team Analytics</p>
                  <p className="text-xs text-purple-600">View performance insights</p>
                </div>
              </motion.a>

              <motion.button
                onClick={() => {
                  navigator.clipboard.writeText(teamStats.teamCode);
                  window.showToast?.('Team code copied!', 'success');
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex items-center space-x-3 p-4 bg-green-50 hover:bg-green-100 rounded-xl border border-green-200 transition-all duration-200 group"
              >
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center group-hover:bg-green-200 transition-colors">
                  <span className="text-lg">📋</span>
                </div>
                <div>
                  <p className="font-semibold text-green-700">Share Team Code</p>
                  <p className="text-xs text-green-600">Invite new members</p>
                </div>
              </motion.button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Teams;
