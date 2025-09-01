import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import { ErrorState, SkeletonLoader } from '../components/ErrorBoundary';
import TaskCard from '../components/TaskCard';
import { MoreHorizontal, Grid, List, Filter, ArrowUpDown, User, Zap, Bot, Plus } from 'lucide-react';
import CustomDropdown from '../components/CustomDropdown';
import api from '../api/api';

const Tasks = () => {
  const { user, isAuthenticated } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [groupMembers, setGroupMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [viewMode, setViewMode] = useState('kanban');
  const [updatingStatus, setUpdatingStatus] = useState(null);
  const [sortBy, setSortBy] = useState('newest');
  const [filterBy, setFilterBy] = useState({ assignee: [], priority: [], dueDate: 'all' });
  const [showFilters, setShowFilters] = useState(false);
  const [isAssigning, setIsAssigning] = useState(null);
  const [autoAssignLoading, setAutoAssignLoading] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      fetchTasks();
      fetchGroupMembers();
    }
  }, [isAuthenticated]);

  const fetchTasks = async () => {
    try {
      setError('');
      const response = await api.get('/tasks');
      setTasks(response.data.tasks || []);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setError('Failed to load tasks');
    } finally {
      setLoading(false);
    }
  };

  const fetchGroupMembers = async () => {
    try {
      const response = await api.get('/group/users');
      setGroupMembers(response.data.data?.users || response.data.users || []);
    } catch (error) {
      console.error('Error fetching group members:', error);
    }
  };

  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      setUpdatingStatus(taskId);
      
      // Map old status format to new format
      const statusMap = {
        'pending': 'todo',
        'in_progress': 'inprogress', 
        'completed': 'done'
      };
      
      const mappedStatus = statusMap[newStatus] || newStatus;
      
      const response = await api.patch(`/tasks/${taskId}/status`, { status: mappedStatus });
      
      if (response.data.success) {
        fetchTasks();
        
        const toast = document.createElement('div');
        toast.className = 'fixed top-6 right-6 bg-green-500 text-white px-6 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2';
        toast.innerHTML = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>Task status updated!';
        document.body.appendChild(toast);
        setTimeout(() => {
          if (document.body.contains(toast)) {
            document.body.removeChild(toast);
          }
        }, 3000);
      } else {
        throw new Error('Failed to update task');
      }
    } catch (error) {
      console.error('Error updating task status:', error);
      const errorToast = document.createElement('div');
      errorToast.className = 'fixed top-6 right-6 bg-red-500 text-white px-6 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2';
      errorToast.innerHTML = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path></svg>' + error.message;
      document.body.appendChild(errorToast);
      setTimeout(() => {
        if (document.body.contains(errorToast)) {
          document.body.removeChild(errorToast);
        }
      }, 3000);
    } finally {
      setUpdatingStatus(null);
    }
  };

  const assignTask = async (taskId, userId) => {
    try {
      setIsAssigning(taskId);
      const response = await api.put(`/tasks/${taskId}`, { assigned_to: userId });
      
      if (response.data.success) {
        // Optimistic update
        setTasks(prev => prev.map(task => 
          task.id === taskId 
            ? { ...task, assigned_to: userId, assigned_to_name: groupMembers.find(m => m.id === userId)?.name }
            : task
        ));
        
        const toast = document.createElement('div');
        toast.className = 'fixed top-6 right-6 bg-green-500 text-white px-6 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2';
        toast.innerHTML = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>Task assigned!';
        document.body.appendChild(toast);
        setTimeout(() => {
          if (document.body.contains(toast)) {
            document.body.removeChild(toast);
          }
        }, 3000);
      } else {
        throw new Error('Failed to assign task');
      }
    } catch (error) {
      console.error('Error assigning task:', error);
      const errorToast = document.createElement('div');
      errorToast.className = 'fixed top-6 right-6 bg-red-500 text-white px-6 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2';
      errorToast.innerHTML = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path></svg>Assignment failed';
      document.body.appendChild(errorToast);
      setTimeout(() => {
        if (document.body.contains(errorToast)) {
          document.body.removeChild(errorToast);
        }
      }, 3000);
    } finally {
      setIsAssigning(null);
    }
  };

  const deleteTask = async (taskId) => {
    if (window.confirm('Are you sure you want to delete this task?')) {
      try {
        const response = await api.delete(`/tasks/${taskId}`);
        
        if (response.data.success) {
          fetchTasks();
          window.showToast?.('Task deleted successfully!', 'success');
        } else {
          throw new Error('Failed to delete task');
        }
      } catch (error) {
        console.error('Error deleting task:', error);
        window.showToast?.(error.message, 'error');
      }
    }
  };

  const runAutoAssignment = async () => {
    try {
      setAutoAssignLoading(true);
      const response = await api.post('/auto-assign/run');
      
      if (response.data.success) {
        const data = response.data;
        fetchTasks();
        
        // Show detailed assignment results
        const assignments = data.assignments || [];
        let toastContent = `<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"></path></svg>`;
        
        if (assignments.length > 0) {
          toastContent += `<div><div class="font-semibold">Assignments Complete!</div>`;
          const memberCounts = {};
          assignments.forEach(a => {
            memberCounts[a.assignedTo] = (memberCounts[a.assignedTo] || 0) + 1;
          });
          Object.entries(memberCounts).forEach(([name, count]) => {
            toastContent += `<div class="text-xs opacity-90">${count} tasks → ${name}</div>`;
          });
          toastContent += `</div>`;
        } else {
          toastContent += `<div>No unassigned tasks found</div>`;
        }
        
        const toast = document.createElement('div');
        toast.className = 'fixed top-6 right-6 bg-green-500 text-white px-6 py-4 rounded-xl shadow-lg z-50 flex items-start gap-3 max-w-sm';
        toast.innerHTML = toastContent;
        document.body.appendChild(toast);
        setTimeout(() => {
          if (document.body.contains(toast)) {
            document.body.removeChild(toast);
          }
        }, 5000);
      } else {
        throw new Error('Auto-assignment failed');
      }
    } catch (error) {
      console.error('Error running auto-assignment:', error);
      const errorToast = document.createElement('div');
      errorToast.className = 'fixed top-6 right-6 bg-red-500 text-white px-6 py-3 rounded-xl shadow-lg z-50 flex items-center gap-2';
      errorToast.innerHTML = '<svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path></svg>Auto-assignment failed';
      document.body.appendChild(errorToast);
      setTimeout(() => {
        if (document.body.contains(errorToast)) {
          document.body.removeChild(errorToast);
        }
      }, 3000);
    } finally {
      setAutoAssignLoading(false);
    }
  };

  const cycleStatus = (currentStatus) => {
    const statusCycle = ['pending', 'in_progress', 'completed'];
    const normalizedStatus = currentStatus === 'todo' ? 'pending' : 
                           currentStatus === 'inprogress' ? 'in_progress' : 
                           currentStatus === 'done' ? 'completed' : currentStatus;
    const currentIndex = statusCycle.indexOf(normalizedStatus || 'pending');
    return statusCycle[(currentIndex + 1) % statusCycle.length];
  };

  const filteredAndSortedTasks = tasks
    .filter(task => {
      const matchesFilter = (() => {
        switch (filter) {
          case 'my': return task.assigned_to === user.id;
          case 'todo': return task.status === 'pending' || task.status === 'todo' || !task.status;
          case 'inprogress': return task.status === 'in_progress' || task.status === 'inprogress';
          case 'done': return task.status === 'completed' || task.status === 'done';
          default: return true;
        }
      })();
      
      const matchesAssignee = filterBy.assignee.length === 0 || filterBy.assignee.includes(task.assigned_to?.toString());
      const matchesPriority = filterBy.priority.length === 0 || filterBy.priority.includes(task.priority);
      
      return matchesFilter && matchesAssignee && matchesPriority;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'oldest': return new Date(a.created_at) - new Date(b.created_at);
        case 'priority': 
          const priorityOrder = { high: 3, medium: 2, low: 1 };
          return (priorityOrder[b.priority] || 2) - (priorityOrder[a.priority] || 2);
        case 'due': 
          if (!a.due_date && !b.due_date) return 0;
          if (!a.due_date) return 1;
          if (!b.due_date) return -1;
          return new Date(a.due_date) - new Date(b.due_date);
        default: return new Date(b.created_at) - new Date(a.created_at);
      }
    });

  const tasksByStatus = {
    todo: filteredAndSortedTasks.filter(t => t.status === 'pending' || t.status === 'todo' || !t.status),
    inprogress: filteredAndSortedTasks.filter(t => t.status === 'in_progress' || t.status === 'inprogress'),
    done: filteredAndSortedTasks.filter(t => t.status === 'completed' || t.status === 'done')
  };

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
      case 'completed':
      case 'done': 
        return 'bg-green-500/20 text-green-400 border-green-500/30';
      case 'in_progress':
      case 'inprogress': 
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
      case 'pending':
      case 'todo':
      case null:
      case undefined:
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
      default: 
        return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-7xl mx-auto">
          <SkeletonLoader type="task" count={6} />
        </div>
      </div>
    );
  }

  if (error && !tasks.length) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-6">
        <div className="max-w-7xl mx-auto">
          <ErrorState 
            title="Unable to load tasks"
            message={error}
            onRetry={fetchTasks}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-7xl mx-auto px-6 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Tasks</h1>
            <p className="text-slate-600 text-sm mt-1">{filteredAndSortedTasks.length} tasks</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex bg-white rounded-lg border border-slate-200 p-1">
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'list' ? 'bg-blue-500 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('kanban')}
                className={`p-2 rounded-md transition-colors ${
                  viewMode === 'kanban' ? 'bg-blue-500 text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Grid className="w-4 h-4" />
              </button>
            </div>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 transition-colors ${
                showFilters ? 'bg-blue-50 border-blue-200 text-blue-700' : ''
              }`}
            >
              <Filter className="w-4 h-4" />
              Filters
            </button>
            <button
              onClick={runAutoAssignment}
              disabled={autoAssignLoading}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium hover:from-purple-600 hover:to-pink-600 transition-all disabled:opacity-50"
            >
              {autoAssignLoading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <Bot className="w-4 h-4" />
              )}
              {autoAssignLoading ? 'Assigning...' : 'Auto Assign'}
            </button>
            <motion.a
              href="/create-task"
              whileHover={{ scale: 1.02 }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Task
            </motion.a>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { key: 'all', label: 'All Tasks', count: tasks.length },
            { key: 'my', label: 'My Tasks', count: tasks.filter(t => t.assigned_to === user.id).length },
            { key: 'todo', label: 'To Do', count: tasksByStatus.todo.length },
            { key: 'inprogress', label: 'In Progress', count: tasksByStatus.inprogress.length },
            { key: 'done', label: 'Done', count: tasksByStatus.done.length }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setFilter(tab.key)}
              className={`px-4 py-2 rounded-full font-medium transition-all ${
                filter === tab.key
                  ? 'bg-blue-500 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {tab.label} <span className="ml-1 text-xs opacity-75">({tab.count})</span>
            </button>
          ))}
        </div>

        {/* Advanced Filters */}
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white rounded-lg border border-slate-200 p-6 mb-6"
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <CustomDropdown
                label="Sort by"
                icon={ArrowUpDown}
                options={[
                  { value: 'newest', label: 'Newest First' },
                  { value: 'oldest', label: 'Oldest First' },
                  { value: 'priority', label: 'Priority' },
                  { value: 'due', label: 'Due Date' }
                ]}
                value={sortBy}
                onChange={setSortBy}
                placeholder="Select sort order"
              />
              <CustomDropdown
                label="Assignee"
                icon={User}
                options={groupMembers.map(member => ({
                  value: member.id.toString(),
                  label: member.name,
                  avatar: member.name.charAt(0)
                }))}
                value={filterBy.assignee}
                onChange={(value) => setFilterBy(prev => ({ ...prev, assignee: value }))}
                multiSelect
                placeholder="All members"
              />
              <CustomDropdown
                label="Priority"
                icon={Zap}
                options={[
                  { value: 'high', label: 'High Priority' },
                  { value: 'medium', label: 'Medium Priority' },
                  { value: 'low', label: 'Low Priority' }
                ]}
                value={filterBy.priority}
                onChange={(value) => setFilterBy(prev => ({ ...prev, priority: value }))}
                multiSelect
                placeholder="All priorities"
              />
            </div>
          </motion.div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <div className="text-red-500 mr-3">⚠️</div>
                <p className="text-sm text-red-700">{error}</p>
              </div>
              <button 
                onClick={fetchTasks}
                className="text-red-600 hover:text-red-800 text-sm font-medium"
              >
                Try Again
              </button>
            </div>
          </div>
        )}

        {/* Task Content */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : filteredAndSortedTasks.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">🎉</div>
            <h3 className="text-xl font-semibold text-slate-900 mb-2">
              {filter === 'all' ? 'No tasks yet!' : `No ${filter} tasks`}
            </h3>
            <p className="text-slate-600 mb-6">
              {filter === 'all' ? 'Add your first task to get started.' : 'Try a different filter or create new tasks.'}
            </p>
            <motion.a
              href="/create-task"
              whileHover={{ scale: 1.02 }}
              className="inline-flex items-center gap-2 px-6 py-3 bg-blue-500 text-white rounded-lg font-medium hover:bg-blue-600 transition-colors"
            >
              <Plus className="w-4 h-4" />
              Create Your First Task
            </motion.a>
          </div>
        ) : viewMode === 'kanban' ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { key: 'todo', title: 'To Do', tasks: tasksByStatus.todo, color: 'slate' },
              { key: 'inprogress', title: 'In Progress', tasks: tasksByStatus.inprogress, color: 'blue' },
              { key: 'done', title: 'Done', tasks: tasksByStatus.done, color: 'green' }
            ].map(column => (
              <div key={column.key} className="bg-slate-100 rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold text-slate-900">{column.title}</h3>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    column.color === 'slate' ? 'bg-slate-200 text-slate-700' :
                    column.color === 'blue' ? 'bg-blue-100 text-blue-700' :
                    'bg-green-100 text-green-700'
                  }`}>
                    {column.tasks.length}
                  </span>
                </div>
                <div className="space-y-3">
                  {column.tasks.map(task => (
                    <TaskCard key={task.id} task={task} user={user} groupMembers={groupMembers} 
                      onStatusUpdate={updateTaskStatus} onAssign={assignTask} onDelete={deleteTask}
                      cycleStatus={cycleStatus} updatingStatus={updatingStatus} isAssigning={isAssigning} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
            <div className="divide-y divide-slate-200">
              {filteredAndSortedTasks.map(task => (
                <TaskCard key={task.id} task={task} user={user} groupMembers={groupMembers}
                  onStatusUpdate={updateTaskStatus} onAssign={assignTask} onDelete={deleteTask}
                  cycleStatus={cycleStatus} updatingStatus={updatingStatus} viewMode="list" isAssigning={isAssigning} />
              ))}
            </div>
          </div>
        )}


      </div>
    </div>
  );
};

export default Tasks;