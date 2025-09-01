import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../api/api';
import { toast } from 'react-toastify';

const GroupSelector = () => {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupType, setGroupType] = useState('general');
  const [joinCode, setJoinCode] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    loadGroups();
  }, []);

  const loadGroups = async () => {
    try {
      const response = await api.get('/groups');
      if (response.data.success) {
        setGroups(response.data.groups);
      }
    } catch (error) {
      console.error('Error loading groups:', error);
    } finally {
      setLoading(false);
    }
  };

  const createGroup = async () => {
    if (!groupName.trim()) {
      toast.error('Group name is required');
      return;
    }

    setCreating(true);
    try {
      const response = await api.post('/groups', {
        group_name: groupName,
        group_type: groupType
      });

      if (response.data.success) {
        toast.success('Group created successfully!');
        const newGroupId = response.data.group_id;
        localStorage.setItem('selectedGroupId', newGroupId);
        setShowCreateModal(false);
        setGroupName('');
        setGroupType('general');
        // Redirect to new group home
        navigate(`/g/${newGroupId}/home`);
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to create group');
    } finally {
      setCreating(false);
    }
  };

  const joinGroup = async () => {
    if (!joinCode.trim()) {
      toast.error('Join code is required');
      return;
    }

    setJoining(true);
    try {
      const response = await api.post('/groups/join', {
        join_code: joinCode
      });

      if (response.data.success) {
        toast.success('Joined group successfully!');
        setShowJoinModal(false);
        setJoinCode('');
        // Reload groups and redirect to first group
        const groupsRes = await api.get('/groups');
        if (groupsRes.data.success && groupsRes.data.groups.length > 0) {
          const firstGroup = groupsRes.data.groups[0];
          localStorage.setItem('selectedGroupId', firstGroup.group_id);
          navigate(`/g/${firstGroup.group_id}/home`);
        }
      }
    } catch (error) {
      toast.error(error.response?.data?.error || 'Failed to join group');
    } finally {
      setJoining(false);
    }
  };

  const selectGroup = (groupId) => {
    localStorage.setItem('selectedGroupId', groupId);
    // Check if this is first time in group (no tasks or expenses)
    // For now, always go to home
    navigate(`/g/${groupId}/home`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 relative overflow-hidden">
      {/* Animated Background */}
      <div className="absolute inset-0 -z-10">
        <motion.div
          className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full filter blur-3xl"
          animate={{
            x: [0, 100, 0],
            y: [0, -50, 0],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear"
          }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-br from-purple-400/20 to-pink-400/20 rounded-full filter blur-3xl"
          animate={{
            x: [0, -100, 0],
            y: [0, 50, 0],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "linear"
          }}
        />
      </div>

      <div className="relative z-10 p-6">
        <div className="max-w-6xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="flex items-center justify-center space-x-4 mb-8"
            >
              <motion.div
                whileHover={{ scale: 1.1, rotate: 5 }}
                className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-3xl flex items-center justify-center shadow-2xl"
              >
                <span className="text-white font-bold text-2xl">B</span>
              </motion.div>
              <div>
                <h1 className="text-5xl font-bold bg-gradient-to-r from-white to-blue-200 bg-clip-text text-transparent">
                  BroBoard
                </h1>
                <p className="text-blue-200/80 text-lg">AI-Powered Team Collaboration</p>
              </div>
            </motion.div>
            
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <h2 className="text-3xl font-bold text-white mb-4">
                {groups.length === 0 
                  ? "🚀 Let's Get Started"
                  : "👥 Your Workspace"
                }
              </h2>
              <p className="text-blue-200/80 text-xl max-w-2xl mx-auto">
                {groups.length === 0 
                  ? "Create your first group or join an existing team to unlock the power of AI-driven collaboration"
                  : "Select a group to continue or create a new workspace for your team"
                }
              </p>
            </motion.div>
          </motion.div>

          {groups.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.6 }}
              className="bg-white/10 backdrop-blur-xl rounded-3xl p-12 text-center border border-white/20 shadow-2xl"
            >
              <motion.div
                animate={{ 
                  rotate: [0, 10, -10, 0],
                  scale: [1, 1.1, 1]
                }}
                transition={{ duration: 4, repeat: Infinity }}
                className="text-8xl mb-8"
              >
                🚀
              </motion.div>
              <h3 className="text-3xl font-bold text-white mb-6">Ready to Transform Your Team?</h3>
              <p className="text-blue-200/80 text-lg mb-10 max-w-md mx-auto leading-relaxed">
                Join thousands of teams already using AI to streamline their workflow and boost productivity
              </p>
              
              <div className="flex flex-col sm:flex-row gap-6 justify-center">
                <motion.button
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowCreateModal(true)}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-xl transition-all duration-300 flex items-center justify-center space-x-3"
                >
                  <span>✨</span>
                  <span>Create Group</span>
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.05, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => setShowJoinModal(true)}
                  className="bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white px-10 py-4 rounded-2xl font-bold text-lg border border-white/30 transition-all duration-300 flex items-center justify-center space-x-3"
                >
                  <span>🔑</span>
                  <span>Join Group</span>
                </motion.button>
              </div>
            </motion.div>
          ) : (
            <div>
              <div className="flex justify-between items-center mb-8">
                <div className="flex gap-4">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowCreateModal(true)}
                    className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-6 py-3 rounded-xl font-semibold transition-all duration-300 shadow-lg flex items-center space-x-2"
                  >
                    <span>✨</span>
                    <span>Create New</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setShowJoinModal(true)}
                    className="bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white px-6 py-3 rounded-xl font-semibold border border-white/30 transition-all duration-300 flex items-center space-x-2"
                  >
                    <span>🔑</span>
                    <span>Join via Code</span>
                  </motion.button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {groups.map((group, index) => (
                  <motion.div
                    key={group.group_id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={{ y: -8, scale: 1.02 }}
                    onClick={() => selectGroup(group.group_id)}
                    className="group bg-white/10 backdrop-blur-xl rounded-3xl p-8 cursor-pointer border border-white/20 hover:border-blue-400/50 transition-all duration-300 shadow-xl hover:shadow-2xl"
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center shadow-lg">
                          <span className="text-white font-bold text-lg">{group.group_name.charAt(0)}</span>
                        </div>
                        <div>
                          <h3 className="text-xl font-bold text-white group-hover:text-blue-200 transition-colors">{group.group_name}</h3>
                          {group.group_type && (
                            <p className="text-blue-200/60 text-sm capitalize">{group.group_type}</p>
                          )}
                        </div>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                        group.role === 'admin' 
                          ? 'bg-gradient-to-r from-yellow-400 to-orange-500 text-white shadow-lg' 
                          : 'bg-white/20 text-blue-200 border border-white/30'
                      }`}>
                        {group.role === 'admin' ? '👑 Admin' : '👤 Member'}
                      </span>
                    </div>
                    
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-blue-200/80">Join Code:</span>
                        <span className="font-mono text-white bg-white/20 px-2 py-1 rounded-lg">{group.join_code}</span>
                      </div>
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-blue-200/80">Created:</span>
                        <span className="text-white">{new Date(group.created_at).toLocaleDateString()}</span>
                      </div>
                    </div>
                    
                    <div className="mt-6 pt-4 border-t border-white/10">
                      <div className="flex items-center text-blue-200/80 text-sm group-hover:text-blue-200 transition-colors">
                        <span>Click to enter workspace</span>
                        <motion.svg 
                          className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" 
                          fill="none" 
                          stroke="currentColor" 
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </motion.svg>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          )}

          {/* Create Group Modal */}
          {showCreateModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 w-full max-w-md border border-white/20 shadow-2xl"
              >
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
                    <span className="text-2xl">✨</span>
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">Create New Group</h3>
                  <p className="text-blue-200/80">Start your AI-powered collaboration journey</p>
                </div>
              
                <div className="space-y-6">
                  <div>
                    <label className="block text-white text-sm font-semibold mb-3">
                      Group Name *
                    </label>
                    <input
                      type="text"
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      className="w-full bg-white/20 backdrop-blur-sm text-white rounded-xl px-4 py-4 border border-white/30 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent placeholder-blue-200/60 transition-all duration-300"
                      placeholder="Enter your group name"
                    />
                  </div>
                  
                  <div>
                    <label className="block text-white text-sm font-semibold mb-3">
                      Group Type (Optional)
                    </label>
                    <select
                      value={groupType}
                      onChange={(e) => setGroupType(e.target.value)}
                      className="w-full bg-white/20 backdrop-blur-sm text-white rounded-xl px-4 py-4 border border-white/30 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all duration-300"
                    >
                      <option value="" className="bg-gray-800">Select type</option>
                      <option value="roommate" className="bg-gray-800">🏠 Roommate</option>
                      <option value="family" className="bg-gray-800">👨‍👩‍👧‍👦 Family</option>
                      <option value="team" className="bg-gray-800">💼 Team</option>
                      <option value="friends" className="bg-gray-800">👥 Friends</option>
                    </select>
                  </div>
                </div>
              
                <div className="flex gap-4 mt-8">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowCreateModal(false)}
                    className="flex-1 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white py-4 rounded-xl font-semibold border border-white/30 transition-all duration-300"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={createGroup}
                    disabled={creating}
                    className="flex-1 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white py-4 rounded-xl font-semibold transition-all duration-300 disabled:opacity-50 shadow-xl flex items-center justify-center space-x-2"
                  >
                    {creating ? (
                      <>
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                          className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                        />
                        <span>Creating...</span>
                      </>
                    ) : (
                      <>
                        <span>✨</span>
                        <span>Create Group</span>
                      </>
                    )}
                  </motion.button>
                </div>
              </motion.div>
            </div>
          )}

          {/* Join Group Modal */}
          {showJoinModal && (
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
              <motion.div
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 w-full max-w-md border border-white/20 shadow-2xl"
              >
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-xl">
                    <span className="text-2xl">🔑</span>
                  </div>
                  <h3 className="text-2xl font-bold text-white mb-2">Join Group</h3>
                  <p className="text-blue-200/80">Enter the code shared by your team</p>
                </div>
              
                <div>
                  <label className="block text-white text-sm font-semibold mb-3">
                    Join Code *
                  </label>
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    className="w-full bg-white/20 backdrop-blur-sm text-white rounded-xl px-4 py-4 border border-white/30 focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent placeholder-blue-200/60 transition-all duration-300 text-center text-lg font-mono tracking-widest"
                    placeholder="ABC123"
                    maxLength={6}
                  />
                  <p className="text-blue-200/60 text-sm mt-3 text-center">
                    Enter the 6-digit code shared by your group admin
                  </p>
                </div>
              
                <div className="flex gap-4 mt-8">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setShowJoinModal(false)}
                    className="flex-1 bg-white/20 hover:bg-white/30 backdrop-blur-sm text-white py-4 rounded-xl font-semibold border border-white/30 transition-all duration-300"
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={joinGroup}
                    disabled={joining}
                    className="flex-1 bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white py-4 rounded-xl font-semibold transition-all duration-300 disabled:opacity-50 shadow-xl flex items-center justify-center space-x-2"
                  >
                    {joining ? (
                      <>
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                          className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                        />
                        <span>Joining...</span>
                      </>
                    ) : (
                      <>
                        <span>🔑</span>
                        <span>Join Group</span>
                      </>
                    )}
                  </motion.button>
                </div>
              </motion.div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GroupSelector;