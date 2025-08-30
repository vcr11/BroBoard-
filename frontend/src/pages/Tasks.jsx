import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import TaskCard from '../components/TaskCard';

const Tasks = () => {
  const { user, isAuthenticated } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [groupMembers, setGroupMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [updatingStatus, setUpdatingStatus] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false); // Added state for create form visibility

  useEffect(() => {
    if (isAuthenticated) {
      fetchTasks();
      fetchGroupMembers();
    }
  }, [isAuthenticated]);

  const fetchTasks = async () => {
    try {
      setError('');
      const response = await fetch('/api/tasks', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setTasks(data.tasks || []);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to fetch tasks');
      }
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setError('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const fetchGroupMembers = async () => {
    try {
      const response = await fetch('/api/group/users', {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setGroupMembers(data.data?.users || data.users || []);
      }
    } catch (error) {
      console.error('Error fetching group members:', error);
    }
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      setUpdatingStatus(taskId);
      const response = await fetch(`/api/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ status: newStatus })
      });

      if (response.ok) {
        fetchTasks();
        window.showToast?.('Task status updated!', 'success');
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to update task');
      }
    } catch (error) {
      console.error('Error updating task status:', error);
      window.showToast?.(error.message, 'error');
    } finally {
      setUpdatingStatus(null);
    }
  };

  const assignTask = async (taskId, userId) => {
    try {
      const response = await fetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ assigned_to: userId })
      });

      if (response.ok) {
        fetchTasks();
        window.showToast?.('Task assigned successfully!', 'success');
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to assign task');
      }
    } catch (error) {
      console.error('Error assigning task:', error);
      window.showToast?.(error.message, 'error');
    }
  };

  const deleteTask = async (taskId) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        const response = await fetch(`/api/tasks/${taskId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });

        if (response.ok) {
          fetchTasks();
          window.showToast?.('Task deleted successfully!', 'success');
        } else {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to delete task');
        }
      } catch (error) {
        console.error('Error deleting task:', error);
        window.showToast?.(error.message, 'error');
      }
    }
  };

  const filteredTasks = tasks.filter(task => {
    const matchesFilter = (() => {
      switch (filter) {
        case 'my':
          return task.assigned_to === user.id;
        case 'pending':
          return task.status === 'pending';
        case 'in_progress':
          return task.status === 'in_progress';
        case 'completed':
          return task.status === 'completed';
        case 'high':
          return task.priority === 'high';
        case 'medium':
          return task.priority === 'medium';
        case 'low':
          return task.priority === 'low';
        default:
          return true;
      }
    })();

    const matchesSearch = searchTerm === '' || 
      task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      task.description?.toLowerCase().includes(searchTerm.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'bg-red-500/20 text-red-400 border-red-500/30';
      case 'medium': return 'bg-orange-500/20 text-orange-400 border-orange-500/30';
      case 'low': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'in_progress': return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'pending': return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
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
          <p className="text-gray-600 mb-8 text-lg">Please sign in to access your tasks</p>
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-gray-900 via-blue-900 to-indigo-900 bg-clip-text text-transparent mb-2">
                📋 Tasks Management
              </h1>
              <p className="text-gray-600 text-lg">Organize, track, and complete your team tasks efficiently</p>
              <div className="flex items-center space-x-4 mt-3">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-semibold text-green-700">{filteredTasks.length} tasks visible</span>
                </div>
                <div className="text-sm text-gray-500">
                  Total: {tasks.length} | Completed: {tasks.filter(t => t.status === 'completed').length}
                </div>
              </div>
            </div>
            <div className="flex space-x-3">
            <motion.a
              href="/create-task"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="inline-flex items-center px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-2xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              <span className="mr-2 text-xl">✨</span>
              Create New Task
            </motion.a>

            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => window.location.href = '/ai-insights?tab=tasks'}
              className="bg-gradient-to-r from-purple-600 to-pink-600 text-white px-6 py-3 rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 flex items-center space-x-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              <span>AI Optimize</span>
            </motion.button>
          </div>
          </div>
        </motion.div>

        {/* Search and Filters */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6 mb-8 shadow-lg"
        >
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search Bar */}
            <div className="flex-1">
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <input
                  type="text"
                  placeholder="Search tasks..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="block w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 bg-gray-50 focus:bg-white"
                />
              </div>
            </div>

            {/* Filter Buttons */}
            <div className="flex flex-wrap gap-2">
              {[
                { key: 'all', label: 'All', icon: '📋' },
                { key: 'my', label: 'My Tasks', icon: '👤' },
                { key: 'pending', label: 'Pending', icon: '⏳' },
                { key: 'in_progress', label: 'In Progress', icon: '🔄' },
                { key: 'completed', label: 'Completed', icon: '✅' },
                { key: 'high', label: 'High Priority', icon: '🔴' },
                { key: 'medium', label: 'Medium', icon: '🟡' },
                { key: 'low', label: 'Low Priority', icon: '🔵' }
              ].map(({ key, label, icon }) => (
                <motion.button
                  key={key}
                  onClick={() => setFilter(key)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`px-4 py-2 rounded-xl transition-all duration-200 flex items-center space-x-2 font-medium text-sm ${
                    filter === key
                      ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200 hover:shadow-md'
                  }`}
                >
                  <span>{icon}</span>
                  <span>{label}</span>
                </motion.button>
              ))}
            </div>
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

        {/* Tasks Grid */}
        <AnimatePresence>
          {loading ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <div className="w-16 h-16 mx-auto mb-6 relative">
                <div className="w-16 h-16 border-4 border-blue-200 rounded-full"></div>
                <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin absolute top-0"></div>
              </div>
              <div className="text-gray-700 text-xl font-medium">Loading your tasks...</div>
              <div className="text-gray-500 text-sm mt-2">Fetching the latest updates</div>
            </motion.div>
          ) : filteredTasks.length === 0 ? (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20"
            >
              <div className="text-8xl mb-6">
                {searchTerm ? '🔍' : filter === 'all' ? '📋' : '🎯'}
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-3">
                {searchTerm ? 'No tasks match your search' : 
                 filter === 'all' ? 'No tasks yet' : `No ${filter} tasks`}
              </h3>
              <p className="text-gray-600 text-lg mb-8">
                {searchTerm ? 'Try adjusting your search terms' : 
                 filter === 'all' ? 'Create your first task to get started' : 
                 'Try a different filter or create new tasks'}
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                {searchTerm || filter !== 'all' ? (
                  <motion.button
                    onClick={() => {
                      setSearchTerm('');
                      setFilter('all');
                    }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl transition-all duration-200"
                  >
                    Clear Filters
                  </motion.button>
                ) : null}
                <motion.a
                  href="/create-task"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white font-semibold rounded-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-200 shadow-lg"
                >
                  ✨ Create Your First Task
                </motion.a>
              </div>
            </motion.div>
          ) : (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
            >
              {filteredTasks.map((task, index) => {
                const canEdit = task.created_by === user.id || task.assigned_to === user.id;
                const canDelete = task.created_by === user.id;

                return (
                  <motion.div
                    key={task.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6 hover:shadow-xl hover:bg-white/90 transition-all duration-300 group"
                  >
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex-1">
                        <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-indigo-600 transition-colors">
                          {task.title}
                        </h3>
                        {task.description && (
                          <p className="text-gray-600 text-sm mb-4 line-clamp-3">{task.description}</p>
                        )}

                        <div className="flex flex-wrap gap-2 mb-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getPriorityColor(task.priority)}`}>
                            {task.priority?.toUpperCase() || 'MEDIUM'} PRIORITY
                          </span>
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${getStatusColor(task.status)}`}>
                            {task.status?.replace('_', ' ').toUpperCase() || 'PENDING'}
                          </span>
                          {task.due_date && (
                            <span className="px-3 py-1 rounded-full text-xs font-semibold text-purple-600 bg-purple-100 border border-purple-200">
                              Due: {new Date(task.due_date).toLocaleDateString()}
                            </span>
                          )}
                        </div>

                        <div className="text-sm text-gray-500 space-y-1">
                          <p>Created by: <span className="font-medium text-gray-700">{task.created_by_name || 'Unknown'}</span></p>
                          {task.assigned_to_name && (
                            <p>Assigned to: <span className="font-medium text-gray-700">{task.assigned_to_name}</span></p>
                          )}
                          <p>Created: <span className="font-medium text-gray-700">{new Date(task.created_at).toLocaleDateString()}</span></p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3">
                      {/* Status Update */}
                      {canEdit && (
                        <div className="flex gap-2">
                          <select
                            value={task.status}
                            onChange={(e) => updateTaskStatus(task.id, e.target.value)}
                            disabled={updatingStatus === task.id}
                            className="flex-1 bg-gray-50 border border-gray-200 text-gray-700 text-sm rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                          >
                            <option value="pending">📋 Pending</option>
                            <option value="in_progress">🔄 In Progress</option>
                            <option value="completed">✅ Completed</option>
                          </select>
                          {updatingStatus === task.id && (
                            <div className="flex items-center px-3">
                              <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Assignment */}
                      {!task.assigned_to && (
                        <select
                          onChange={(e) => {
                            if (e.target.value) {
                              assignTask(task.id, parseInt(e.target.value));
                            }
                          }}
                          className="w-full bg-gray-50 border border-gray-200 text-gray-700 text-sm rounded-xl px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200"
                          defaultValue=""
                        >
                          <option value="">👥 Assign to...</option>
                          {groupMembers.map(member => (
                            <option key={member.id} value={member.id}>
                              {member.name}
                            </option>
                          ))}
                        </select>
                      )}

                      {/* Action Buttons */}
                      <div className="flex gap-2">
                        {canDelete && (
                          <motion.button
                            onClick={() => deleteTask(task.id)}
                            whileHover={{ scale: 1.05 }}
                            whileTap={{ scale: 0.95 }}
                            className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-sm px-4 py-2 rounded-xl border border-red-200 transition-all duration-200"
                          >
                            🗑️ Delete
                          </motion.button>
                        )}
                        <motion.button
                          whileHover={{ scale: 1.05 }}
                          whileTap={{ scale: 0.95 }}
                          className="flex-1 bg-blue-50 hover:bg-blue-100 text-blue-600 font-semibold text-sm px-4 py-2 rounded-xl border border-blue-200 transition-all duration-200"
                        >
                          📝 Edit
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick Stats */}
        {tasks.length > 0 && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-8 bg-white/80 backdrop-blur-sm rounded-2xl border border-gray-200/50 p-6 shadow-lg"
          >
            <h3 className="text-lg font-bold text-gray-900 mb-4">📊 Quick Overview</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-indigo-600">{tasks.length}</div>
                <div className="text-sm text-gray-600">Total Tasks</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600">{tasks.filter(t => t.status === 'completed').length}</div>
                <div className="text-sm text-gray-600">Completed</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-yellow-600">{tasks.filter(t => t.status === 'in_progress').length}</div>
                <div className="text-sm text-gray-600">In Progress</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-gray-600">{tasks.filter(t => t.status === 'pending').length}</div>
                <div className="text-sm text-gray-600">Pending</div>
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default Tasks;