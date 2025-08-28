import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { taskAPI, authAPI } from '../api/api';
import TaskCard from '../components/TaskCard';

import DashboardWidget from '../components/DashboardWidget';
import SwipeableTaskCard from '../components/SwipeableTaskCard';

function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(null);
  const [widgets, setWidgets] = useState([
    { id: 1, type: 'tasks', size: 'large', data: [] },
    { id: 2, type: 'stats', size: 'small', data: {} },
    { id: 3, type: 'quick-actions', size: 'small', data: {} },
    { id: 4, type: 'expenses', size: 'large', data: [] }
  ]);
  const [draggingWidget, setDraggingWidget] = useState(null);
  const [showQuickTaskForm, setShowQuickTaskForm] = useState(false);
  const [quickTask, setQuickTask] = useState({ title: '', priority: 'medium' });

  useEffect(() => {
    fetchUserData();
    fetchTasks();
  }, []);

  // Update widgets when tasks change
  useEffect(() => {
    updateWidgetData();
  }, [tasks]);

  const updateWidgetData = () => {
    const stats = {
      completed: tasks.filter(task => task.status === 'completed').length,
      pending: tasks.filter(task => task.status === 'pending' || !task.status).length,
      inProgress: tasks.filter(task => task.status === 'in_progress').length
    };

    setWidgets(prev => prev.map(widget => {
      switch (widget.type) {
        case 'tasks':
          return { ...widget, data: tasks };
        case 'stats':
          return { ...widget, data: stats };
        default:
          return widget;
      }
    }));
  };

  const handleWidgetMove = (draggedId, targetId) => {
    const draggedIndex = widgets.findIndex(w => w.id === parseInt(draggedId));
    const targetIndex = widgets.findIndex(w => w.id === parseInt(targetId));
    
    if (draggedIndex === -1 || targetIndex === -1) return;
    
    const newWidgets = [...widgets];
    const [draggedWidget] = newWidgets.splice(draggedIndex, 1);
    newWidgets.splice(targetIndex, 0, draggedWidget);
    
    setWidgets(newWidgets);
  };

  const handleWidgetResize = (widgetId, newSize) => {
    setWidgets(prev => prev.map(widget => 
      widget.id === widgetId ? { ...widget, size: newSize } : widget
    ));
  };

  const handleQuickTaskCreate = async () => {
    if (!quickTask.title.trim()) return;
    
    try {
      const newTask = {
        title: quickTask.title,
        description: 'Quick task',
        priority: quickTask.priority,
        dueDate: new Date().toISOString().split('T')[0]
      };
      
      await taskAPI.createTask(newTask);
      setQuickTask({ title: '', priority: 'medium' });
      setShowQuickTaskForm(false);
      fetchTasks();
    } catch (error) {
      console.error('Error creating quick task:', error);
    }
  };

  const fetchUserData = async () => {
    try {
      // First try to get user from localStorage
      const storedUser = localStorage.getItem('user');
      if (storedUser) {
        setUser(JSON.parse(storedUser));
      } else {
        // If not in localStorage, fetch from API
        const response = await authAPI.getMe();
        setUser(response.data.user);
        localStorage.setItem('user', JSON.stringify(response.data.user));
      }
    } catch (error) {
      console.error('❌ Error fetching user data:', error);
      setError('Failed to fetch user data');
    }
  };

  const fetchTasks = async () => {
    try {
      console.log('📋 Fetching user tasks...');
      const response = await taskAPI.getMyTasks();
      console.log('✅ Tasks fetched:', response.data);
      const userTasks = response.data.tasks || [];
      console.log('📊 Number of tasks:', userTasks.length);
      setTasks(userTasks);
    } catch (error) {
      console.error('❌ Error fetching tasks:', error);
      setError('Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    setUpdatingStatus(taskId);
    try {
      await taskAPI.updateTaskStatus(taskId, newStatus);
      // Refresh tasks after status update
      await fetchTasks();
      setError('');
    } catch (error) {
      console.error('❌ Error updating task status:', error);
      setError('Failed to update task status');
    } finally {
      setUpdatingStatus(null);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return 'text-green-400 bg-green-900/30';
      case 'in_progress':
        return 'text-yellow-400 bg-yellow-900/30';
      case 'pending':
        return 'text-gray-400 bg-gray-700/30';
      default:
        return 'text-gray-400 bg-gray-700/30';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">Loading...</div>
      </div>
    );
  }

  const completedTasks = tasks.filter(task => task.status === 'completed').length;
  const inProgressTasks = tasks.filter(task => task.status === 'in_progress').length;
  const pendingTasks = tasks.filter(task => task.status === 'pending' || !task.status).length;
  const overdueTasks = tasks.filter(task => {
    if (!task.due_date) return false;
    const dueDate = new Date(task.due_date);
    const now = new Date();
    return dueDate < now && task.status !== 'completed';
  }).length;
  
  const completionRate = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;
  
  // Calculate task completion trend (last 7 days)
  const last7Days = Array.from({length: 7}, (_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - i);
    return date.toISOString().split('T')[0];
  }).reverse();
  
  const completionTrend = last7Days.map(date => 
    tasks.filter(task => 
      task.status === 'completed' && 
      task.updated_at && 
      task.updated_at.split('T')[0] === date
    ).length
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-850 to-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">
                Welcome back, <span className="text-green-400">{user?.name || 'User'}</span>!
              </h1>
              <p className="text-gray-400 flex items-center gap-2">
                <span className="inline-block w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                Group: <span className="text-white font-medium">{user?.groupCode || user?.group_code || 'N/A'}</span>
              </p>
            </div>
            <div className="text-right">
              <div className="text-3xl font-bold text-green-400">{completionRate}%</div>
              <div className="text-sm text-gray-400">Completion Rate</div>
            </div>
          </div>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded-lg mb-6 backdrop-blur-sm">
            <div className="flex items-center gap-2">
              <div className="w-5 h-5">⚠️</div>
              {error}
            </div>
          </div>
        )}

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 text-white">
            <h3 className="text-lg font-semibold mb-2">📋 Total Tasks</h3>
            <p className="text-3xl font-bold">{tasks.length}</p>
            <p className="text-blue-200 text-sm mt-1">Active assignments</p>
          </div>

          <div className="bg-gradient-to-r from-yellow-600 to-yellow-700 rounded-xl p-6 text-white">
            <h3 className="text-lg font-semibold mb-2">⏳ In Progress</h3>
            <p className="text-3xl font-bold">{inProgressTasks}</p>
            <p className="text-yellow-200 text-sm mt-1">Currently working on</p>
          </div>

          <div className="bg-gradient-to-r from-green-600 to-green-700 rounded-xl p-6 text-white">
            <h3 className="text-lg font-semibold mb-2">✅ Completed</h3>
            <p className="text-3xl font-bold">{completedTasks}</p>
            <p className="text-green-200 text-sm mt-1">{completionRate}% completion rate</p>
          </div>

          <div className="bg-gradient-to-r from-purple-600 to-purple-700 rounded-xl p-6 text-white">
            <h3 className="text-lg font-semibold mb-2">⚖️ Pending</h3>
            <p className="text-3xl font-bold">{pendingTasks}</p>
            <p className="text-purple-200 text-sm mt-1">Awaiting action</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
            <h3 className="text-xl font-semibold text-white mb-6 flex items-center gap-2">
              <span className="text-2xl">🚀</span>
              Quick Actions
            </h3>
            <div className="space-y-4">
              <button
                onClick={() => navigate('/create-task')}
                className="w-full bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 hover:shadow-lg flex items-center justify-center gap-2"
              >
                <span className="text-lg">➕</span>
                Create Task
              </button>
              <button
                onClick={() => navigate('/availability')}
                className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 hover:shadow-lg flex items-center justify-center gap-2"
              >
                <span className="text-lg">📅</span>
                Set Availability
              </button>
              <button
                onClick={() => navigate('/all-tasks')}
                className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 hover:shadow-lg flex items-center justify-center gap-2"
              >
                <span className="text-lg">📋</span>
                View All Tasks
              </button>
              <button
                onClick={() => navigate('/group-members')}
                className="w-full bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white py-3 px-4 rounded-lg transition-all duration-200 transform hover:scale-105 hover:shadow-lg flex items-center justify-center gap-2"
              >
                <span className="text-lg">👥</span>
                View Group
              </button>
            </div>
          </div>

          {/* My Tasks Section */}
          <div className="lg:col-span-2 bg-gradient-to-br from-gray-800 to-gray-750 rounded-xl p-6 border border-gray-700/50">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                <span className="text-3xl">📝</span>
                My Tasks
              </h2>
              {tasks.length > 0 && (
                <div className="text-sm text-gray-400">
                  {tasks.length} task{tasks.length !== 1 ? 's' : ''}
                </div>
              )}
            </div>
            {tasks.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-6xl mb-4">📋</div>
                <p className="text-gray-400 text-lg mb-4">No tasks assigned yet</p>
                <button
                  onClick={() => navigate('/create-task')}
                  className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg transition-colors"
                >
                  Create Your First Task
                </button>
              </div>
            ) : (
              <div className="space-y-4 max-h-96 overflow-y-auto">
                {tasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    onStatusUpdate={updateTaskStatus}
                    isUpdating={updatingStatus}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="bg-gray-800 p-6 rounded-lg">
            <h3 className="text-xl font-semibold text-white mb-4">Statistics</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-gray-300">
                <span>Tasks Completed:</span>
                <span className="text-green-400">
                  {tasks.filter(task => task.status === 'completed').length}
                </span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Tasks In Progress:</span>
                <span className="text-yellow-400">
                  {tasks.filter(task => task.status === 'in_progress').length}
                </span>
              </div>
              <div className="flex justify-between text-gray-300">
                <span>Tasks Pending:</span>
                <span className="text-gray-400">
                  {tasks.filter(task => task.status === 'pending' || !task.status).length}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;