import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Target, Zap, Brain, Clock, Plus, DollarSign, UserPlus, BarChart3, Check, Circle } from 'lucide-react';
import api from '../api/api';

const TaskStatusChips = ({ taskId, currentStatus, onStatusChange, size = 'default' }) => {
  const [isUpdating, setIsUpdating] = useState(false);
  const [optimisticStatus, setOptimisticStatus] = useState(currentStatus);

  // Sync optimistic status with prop changes
  useEffect(() => {
    setOptimisticStatus(currentStatus);
  }, [currentStatus]);

  const statuses = [
    { value: 'todo', label: 'To-do', icon: Circle, colors: 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200' },
    { value: 'inprogress', label: 'In Progress', icon: Clock, colors: 'bg-blue-500 text-white border-blue-500' },
    { value: 'done', label: 'Done', icon: Check, colors: 'bg-green-500 text-white border-green-500' }
  ];

  const handleStatusChange = async (newStatus) => {
    if (newStatus === optimisticStatus || isUpdating) return;
    const previousStatus = optimisticStatus;
    setOptimisticStatus(newStatus);
    setIsUpdating(true);

    try {
      const response = await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
      if (response.data?.success) {
        onStatusChange?.();
        // Show success toast
        const toast = document.createElement('div');
        toast.className = 'fixed top-6 right-6 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50 text-sm';
        toast.textContent = `Task marked as ${statuses.find(s => s.value === newStatus)?.label}`;
        document.body.appendChild(toast);
        setTimeout(() => document.body.contains(toast) && document.body.removeChild(toast), 2000);
      } else {
        throw new Error('Update failed');
      }
    } catch (error) {
      console.error('Status update failed:', error);
      setOptimisticStatus(previousStatus);
      // Show error toast
      const toast = document.createElement('div');
      toast.className = 'fixed top-6 right-6 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg z-50 text-sm';
      toast.textContent = 'Failed to update status';
      document.body.appendChild(toast);
      setTimeout(() => document.body.contains(toast) && document.body.removeChild(toast), 2000);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex bg-gray-50 rounded-lg p-1 w-fit">
      {statuses.map((status) => {
        const isActive = optimisticStatus === status.value;
        const Icon = status.icon;
        return (
          <motion.button
            key={status.value}
            onClick={() => handleStatusChange(status.value)}
            disabled={isUpdating}
            className={`px-2 py-1 text-xs rounded-md font-medium transition-all duration-200 border flex items-center gap-1 ${
              isActive ? status.colors : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-100'
            } ${isUpdating ? 'opacity-50' : ''}`}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Icon className="w-3 h-3" />
            {size !== 'small' && status.label}
          </motion.button>
        );
      })}
    </div>
  );
};

const TaskProgressBar = ({ tasks = [] }) => {
  const totalTasks = tasks.length;
  const doneTasks = tasks.filter(task => task.status === 'done').length;
  const inProgressTasks = tasks.filter(task => task.status === 'inprogress').length;
  const donePercentage = totalTasks > 0 ? (doneTasks / totalTasks) * 100 : 0;
  const inProgressPercentage = totalTasks > 0 ? (inProgressTasks / totalTasks) * 100 : 0;

  if (totalTasks === 0) return null;

  return (
    <div className="mb-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-4 text-sm">
          <span className="text-gray-600"><span className="font-semibold text-green-600">{doneTasks}</span> done</span>
          <span className="text-gray-600"><span className="font-semibold text-blue-600">{inProgressTasks}</span> in progress</span>
        </div>
        <span className="text-sm font-medium text-gray-700">{Math.round(donePercentage)}% complete</span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
        <div className="flex h-full">
          <motion.div initial={{ width: 0 }} animate={{ width: `${donePercentage}%` }} className="bg-green-500" />
          <motion.div initial={{ width: 0 }} animate={{ width: `${inProgressPercentage}%` }} className="bg-blue-500" />
        </div>
      </div>
    </div>
  );
};

const GroupHome = () => {
  const { groupId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [myTasks, setMyTasks] = useState([]);
  const [recentBoards, setRecentBoards] = useState([]);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [showFirstTimeChecklist, setShowFirstTimeChecklist] = useState(false);
  const [checklistProgress, setChecklistProgress] = useState({ task: false, expense: false, invite: false });
  const [showQuickAdd, setShowQuickAdd] = useState(false);

  const timeOfDay = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'morning';
    if (hour < 18) return 'afternoon';
    return 'evening';
  };

  useEffect(() => {
    loadGroupData();
  }, [groupId]);

  const loadGroupData = async () => {
    try {
      const [tasksRes, expensesRes] = await Promise.all([
        api.get('/tasks'),
        api.get('/expenses')
      ]);

      const tasks = tasksRes.data.tasks || [];
      const expenses = expensesRes.data.expenses || [];

      // Filter my tasks
      const myAssignedTasks = tasks.filter(task => 
        task.assigned_to === user.id && task.status !== 'done'
      );

      setMyTasks(myAssignedTasks);

      // Check if first time (no tasks or expenses)
      if (tasks.length === 0 && expenses.length === 0) {
        setShowFirstTimeChecklist(true);
      }

      // Generate AI suggestions
      const suggestions = [];
      const unassignedTasks = tasks.filter(t => !t.assigned_to);
      if (unassignedTasks.length > 0) {
        suggestions.push({
          type: 'assignment',
          title: `${unassignedTasks.length} tasks need owners. Auto-assign them?`,
          action: 'Auto-assign',
          message: `I can assign these based on workload and expertise`
        });
      }

      const overdueTasks = myAssignedTasks.filter(t => 
        t.due_date && new Date(t.due_date) < new Date()
      );
      if (overdueTasks.length > 0) {
        suggestions.push({
          type: 'overdue',
          title: `${overdueTasks.length} tasks are overdue. Reschedule them?`,
          action: 'Reschedule',
          message: `Move to tomorrow or notify owners`
        });
      }

      if (tasks.length > 0 && myAssignedTasks.filter(t => t.status === 'done').length / tasks.length > 0.8) {
        suggestions.push({
          type: 'celebration',
          title: `Strong performance: ${Math.round((myAssignedTasks.filter(t => t.status === 'done').length / tasks.length) * 100)}% completion rate`,
          action: 'View Report',
          message: `See detailed performance analytics`
        });
      }

      setAiSuggestions(suggestions);
      setRecentBoards([
        { name: 'Tasks', icon: '📋', path: '/tasks', lastAccessed: new Date() },
        { name: 'Expenses', icon: '💰', path: '/expenses', lastAccessed: new Date() }
      ]);

    } catch (error) {
      console.error('Error loading group data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'text-red-400 bg-red-500/10';
      case 'medium': return 'text-orange-400 bg-orange-500/10';
      case 'low': return 'text-blue-400 bg-blue-500/10';
      default: return 'text-gray-400 bg-gray-500/10';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'in_progress': return 'text-yellow-400 bg-yellow-500/10';
      case 'pending': return 'text-gray-400 bg-gray-500/10';
      default: return 'text-gray-400 bg-gray-500/10';
    }
  };

  const isOverdue = (dueDate) => {
    return dueDate && new Date(dueDate) < new Date();
  };

  const isDueToday = (dueDate) => {
    if (!dueDate) return false;
    const today = new Date().toDateString();
    return new Date(dueDate).toDateString() === today;
  };

  const isDueThisWeek = (dueDate) => {
    if (!dueDate) return false;
    const weekFromNow = new Date();
    weekFromNow.setDate(weekFromNow.getDate() + 7);
    return new Date(dueDate) <= weekFromNow && new Date(dueDate) > new Date();
  };

  const QuickAddModal = () => (
    <AnimatePresence>
      {showQuickAdd && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 w-full max-w-md border border-white/20"
          >
            <h3 className="text-xl font-bold text-white mb-4">Quick Add</h3>
            <div className="space-y-3">
              <button
                onClick={() => { setShowQuickAdd(false); navigate('/create-task'); }}
                className="w-full flex items-center space-x-3 p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
              >
                <span className="text-2xl">📝</span>
                <div className="text-left">
                  <div className="font-semibold text-white">Create Task</div>
                  <div className="text-sm text-blue-200/70">Add a new task with AI suggestions</div>
                </div>
              </button>
              <button
                onClick={() => { setShowQuickAdd(false); navigate('/expenses'); }}
                className="w-full flex items-center space-x-3 p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
              >
                <span className="text-2xl">💳</span>
                <div className="text-left">
                  <div className="font-semibold text-white">Add Expense</div>
                  <div className="text-sm text-blue-200/70">Record and split expenses</div>
                </div>
              </button>
              <button
                onClick={() => { setShowQuickAdd(false); navigate('/teams'); }}
                className="w-full flex items-center space-x-3 p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
              >
                <span className="text-2xl">👥</span>
                <div className="text-left">
                  <div className="font-semibold text-white">Invite Member</div>
                  <div className="text-sm text-blue-200/70">Add teammates to your group</div>
                </div>
              </button>
            </div>
            <button
              onClick={() => setShowQuickAdd(false)}
              className="w-full mt-4 py-2 text-blue-200/70 hover:text-white transition-colors"
            >
              Cancel
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center"
        >
          <div className="w-12 h-12 border-4 border-blue-400/30 border-t-blue-400 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white">Loading your workspace...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* Welcome Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <h1 className="text-2xl font-semibold text-slate-800 mb-1">
            Good {timeOfDay()}, {user?.name}
          </h1>
          <p className="text-slate-600 text-sm">Here's what needs your attention today</p>
        </motion.div>

        {/* First Time Checklist */}
        {showFirstTimeChecklist && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/10 backdrop-blur-xl rounded-2xl border border-white/20 p-6 mb-8"
          >
            <h2 className="text-xl font-bold text-white mb-4">🚀 Get Started</h2>
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${checklistProgress.task ? 'bg-green-500' : 'bg-white/20'}`}>
                  {checklistProgress.task ? '✓' : '1'}
                </div>
                <span className="text-white">Create your first task</span>
                <button
                  onClick={() => navigate('/create-task')}
                  className="ml-auto px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm transition-colors"
                >
                  Do it
                </button>
              </div>
              <div className="flex items-center space-x-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${checklistProgress.expense ? 'bg-green-500' : 'bg-white/20'}`}>
                  {checklistProgress.expense ? '✓' : '2'}
                </div>
                <span className="text-white">Add your first expense</span>
                <button
                  onClick={() => navigate('/expenses')}
                  className="ml-auto px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm transition-colors"
                >
                  Do it
                </button>
              </div>
              <div className="flex items-center space-x-3">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center ${checklistProgress.invite ? 'bg-green-500' : 'bg-white/20'}`}>
                  {checklistProgress.invite ? '✓' : '3'}
                </div>
                <span className="text-white">Invite a teammate</span>
                <button
                  onClick={() => navigate('/teams')}
                  className="ml-auto px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg text-sm transition-colors"
                >
                  Do it
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Hero Section - My Focus */}
        {!showFirstTimeChecklist && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-3xl p-8 shadow-lg border border-slate-200/50 mb-8"
          >
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                  <Target className="w-5 h-5 text-white" />
                </div>
                My Focus
              </h2>
              <span className="text-sm text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                {myTasks.filter(t => t.status !== 'done').length} active
              </span>
            </div>
            
            <TaskProgressBar tasks={myTasks} />
            
            {myTasks.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gradient-to-r from-green-400 to-blue-500 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Target className="w-8 h-8 text-white" />
                </div>
                <h3 className="text-lg font-semibold text-slate-800 mb-2">You're on track</h3>
                <p className="text-slate-600 mb-4">No pending tasks for now</p>
                <button 
                  onClick={() => navigate('/create-task')}
                  className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-2 rounded-xl hover:shadow-lg transition-all duration-200"
                >
                  Create your first task
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Overdue */}
                {myTasks.filter(task => isOverdue(task.due_date)).map(task => (
                  <div key={task.id} className="group bg-red-50 rounded-2xl p-5 border border-red-200/50 hover:shadow-md transition-all duration-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-6 h-6 rounded-full border-2 border-red-500 flex items-center justify-center">
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-lg text-slate-800">{task.title}</p>
                          <p className="text-sm text-red-600 mt-1">Overdue • {task.board || 'Tasks'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <TaskStatusChips 
                          taskId={task.id}
                          currentStatus={task.status || 'todo'}
                          onStatusChange={() => loadGroupData()}
                          size="small"
                        />
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">
                          {task.priority}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Due Today */}
                {myTasks.filter(task => isDueToday(task.due_date)).map(task => (
                  <div key={task.id} className="group bg-yellow-50 rounded-2xl p-5 border border-yellow-200/50 hover:shadow-md transition-all duration-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-6 h-6 rounded-full border-2 border-yellow-500 flex items-center justify-center">
                          <div className="w-2 h-2 bg-yellow-500 rounded-full"></div>
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-lg text-slate-800">{task.title}</p>
                          <p className="text-sm text-yellow-700 mt-1">Due today • {task.board || 'Tasks'}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <TaskStatusChips 
                          taskId={task.id}
                          currentStatus={task.status || 'todo'}
                          onStatusChange={() => loadGroupData()}
                          size="small"
                        />
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">
                          {task.priority}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}

                {/* Upcoming & Other Tasks */}
                {myTasks.filter(task => !isOverdue(task.due_date) && !isDueToday(task.due_date)).slice(0, 3).map(task => (
                  <div key={task.id} className="group bg-slate-50/50 rounded-2xl p-5 border border-slate-200/50 hover:shadow-md hover:bg-white transition-all duration-200">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="w-6 h-6 rounded-full border-2 border-slate-300 hover:border-green-500 transition-all duration-200 flex items-center justify-center group-hover:scale-110">
                          <div className="w-2 h-2 bg-slate-400 rounded-full"></div>
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-lg text-slate-800">{task.title}</p>
                          <p className="text-sm text-slate-500 mt-1">
                            {task.due_date ? `Due ${new Date(task.due_date).toLocaleDateString()}` : 'No due date'} • {task.board || 'Tasks'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <TaskStatusChips 
                          taskId={task.id}
                          currentStatus={task.status || 'todo'}
                          onStatusChange={() => loadGroupData()}
                          size="small"
                        />
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                          task.priority === 'high' ? 'bg-red-100 text-red-700' :
                          task.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                          {task.priority}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* Secondary Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quick Actions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50"
          >
            <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-orange-500" />
              Quick Actions
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => navigate('/create-task')}
                className="flex items-center gap-3 p-4 bg-blue-50 hover:bg-blue-100 rounded-xl transition-colors group"
              >
                <Plus className="w-5 h-5 text-blue-600 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium text-blue-700">Add Task</span>
              </button>
              <button 
                onClick={() => navigate('/expenses')}
                className="flex items-center gap-3 p-4 bg-green-50 hover:bg-green-100 rounded-xl transition-colors group"
              >
                <DollarSign className="w-5 h-5 text-green-600 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium text-green-700">Log Expense</span>
              </button>
              <button 
                onClick={() => navigate('/teams')}
                className="flex items-center gap-3 p-4 bg-purple-50 hover:bg-purple-100 rounded-xl transition-colors group"
              >
                <UserPlus className="w-5 h-5 text-purple-600 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium text-purple-700">Invite Member</span>
              </button>
              <button 
                onClick={() => navigate('/dashboard')}
                className="flex items-center gap-3 p-4 bg-orange-50 hover:bg-orange-100 rounded-xl transition-colors group"
              >
                <BarChart3 className="w-5 h-5 text-orange-600 group-hover:scale-110 transition-transform" />
                <span className="text-sm font-medium text-orange-700">View Analytics</span>
              </button>
            </div>
          </motion.div>

          {/* AI Suggestions */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50"
          >
            <h3 className="text-lg font-semibold text-slate-800 mb-4 flex items-center gap-2">
              <Brain className="w-5 h-5 text-pink-500" />
              AI Suggestions
            </h3>
            {aiSuggestions.length === 0 ? (
              <div className="text-center py-8">
                <div className="w-12 h-12 bg-gradient-to-r from-green-400 to-blue-500 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Brain className="w-6 h-6 text-white" />
                </div>
                <p className="text-slate-600 text-sm">No suggestions at the moment</p>
              </div>
            ) : (
              <div className="space-y-4">
                {aiSuggestions.map((suggestion, index) => (
                  <div key={index} className={`rounded-xl p-4 border ${
                    suggestion.type === 'assignment' ? 'bg-gradient-to-r from-yellow-50 to-orange-50 border-yellow-200/50' :
                    suggestion.type === 'overdue' ? 'bg-gradient-to-r from-red-50 to-pink-50 border-red-200/50' :
                    'bg-gradient-to-r from-green-50 to-emerald-50 border-green-200/50'
                  }`}>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <div className="w-6 h-6 rounded-lg bg-slate-100 flex items-center justify-center">
                            {suggestion.type === 'assignment' && <UserPlus className="w-4 h-4 text-slate-600" />}
                            {suggestion.type === 'overdue' && <Clock className="w-4 h-4 text-slate-600" />}
                            {suggestion.type === 'celebration' && <Target className="w-4 h-4 text-slate-600" />}
                          </div>
                          <p className="text-slate-800 text-sm font-semibold">{suggestion.title}</p>
                        </div>
                        {suggestion.message && (
                          <p className="text-slate-600 text-xs mb-3">{suggestion.message}</p>
                        )}
                        <div className="flex gap-2">
                          <button className="bg-gradient-to-r from-blue-500 to-purple-600 text-white text-xs px-3 py-1.5 rounded-lg hover:shadow-md transition-all">
                            {suggestion.action}
                          </button>
                          <button className="border border-slate-300 text-slate-600 text-xs px-3 py-1.5 rounded-lg hover:bg-slate-50 transition-all">
                            Later
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>

        {/* Recent Activity - Compact */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50 mt-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-800 flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-500" />
              Recent Activity
            </h3>
            <button className="text-sm text-slate-500 hover:text-slate-700 transition-colors">
              View all
            </button>
          </div>
          <div className="space-y-3">
            {recentBoards.map((board, index) => (
              <button
                key={index}
                onClick={() => navigate(board.path)}
                className="w-full flex items-center gap-3 p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <span className="text-xl">{board.icon}</span>
                <div className="flex-1 text-left">
                  <div className="text-slate-800 font-medium">{board.name}</div>
                  <div className="text-slate-500 text-sm">Last accessed today</div>
                </div>
              </button>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default GroupHome;