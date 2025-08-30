
import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const AllTasks = () => {
  const { user, isAuthenticated } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [groupMembers, setGroupMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, my, pending, completed
  const [editingTask, setEditingTask] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(null);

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
        fetchTasks(); // Refresh tasks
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
        fetchTasks(); // Refresh tasks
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
          fetchTasks(); // Refresh tasks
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
    switch (filter) {
      case 'my':
        return task.assigned_to === user.id;
      case 'pending':
        return task.status === 'pending';
      case 'completed':
        return task.status === 'completed';
      default:
        return true;
    }
  });

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high': return 'text-red-400 bg-red-900/20';
      case 'medium': return 'text-yellow-400 bg-yellow-900/20';
      case 'low': return 'text-green-400 bg-green-900/20';
      default: return 'text-gray-400 bg-gray-900/20';
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed': return 'text-green-400 bg-green-900/20';
      case 'in_progress': return 'text-blue-400 bg-blue-900/20';
      case 'pending': return 'text-yellow-400 bg-yellow-900/20';
      default: return 'text-gray-400 bg-gray-900/20';
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-xl mb-4">Please log in to view tasks</div>
          <a href="/login" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-white">All Tasks</h1>
            <p className="text-gray-400 mt-2">Manage group tasks and assignments</p>
          </div>
          <a
            href="/create-task"
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center gap-2 transition-colors"
          >
            <span>+</span>
            Create Task
          </a>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { key: 'all', label: 'All Tasks' },
            { key: 'my', label: 'My Tasks' },
            { key: 'pending', label: 'Pending' },
            { key: 'completed', label: 'Completed' }
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-4 py-2 rounded-lg transition-colors ${
                filter === key
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {error && (
          <div className="bg-red-600 text-white p-4 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Tasks List */}
        {loading ? (
          <div className="text-center py-12">
            <div className="text-white text-xl">Loading tasks...</div>
          </div>
        ) : filteredTasks.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-6xl mb-4">📋</div>
            <p className="text-gray-400 text-lg">No tasks found</p>
            {filter !== 'all' && (
              <button
                onClick={() => setFilter('all')}
                className="mt-4 text-blue-400 hover:text-blue-300"
              >
                View all tasks
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-4">
            {filteredTasks.map((task) => {
              const canEdit = task.created_by === user.id || task.assigned_to === user.id;
              const canDelete = task.created_by === user.id;

              return (
                <div key={task.id} className="bg-gray-800 rounded-lg p-6 border border-gray-700">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <h3 className="text-xl font-semibold text-white mb-2">{task.title}</h3>
                      {task.description && (
                        <p className="text-gray-300 mb-3">{task.description}</p>
                      )}
                      
                      <div className="flex flex-wrap gap-2 mb-3">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityColor(task.priority)}`}>
                          {task.priority.toUpperCase()} PRIORITY
                        </span>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(task.status)}`}>
                          {task.status.replace('_', ' ').toUpperCase()}
                        </span>
                        {task.due_date && (
                          <span className="px-2 py-1 rounded text-xs font-medium text-purple-400 bg-purple-900/20">
                            Due: {new Date(task.due_date).toLocaleDateString()}
                          </span>
                        )}
                      </div>

                      <div className="text-sm text-gray-400">
                        <p>Created by: {task.created_by_name || 'Unknown'}</p>
                        {task.assigned_to_name && (
                          <p>Assigned to: {task.assigned_to_name}</p>
                        )}
                        <p>Created: {new Date(task.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 ml-4">
                      {/* Status Update */}
                      {canEdit && (
                        <select
                          value={task.status}
                          onChange={(e) => updateTaskStatus(task.id, e.target.value)}
                          disabled={updatingStatus === task.id}
                          className="bg-gray-700 text-white text-sm rounded px-2 py-1 border border-gray-600"
                        >
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>
                      )}

                      {/* Assignment */}
                      {!task.assigned_to && (
                        <select
                          onChange={(e) => {
                            if (e.target.value) {
                              assignTask(task.id, parseInt(e.target.value));
                            }
                          }}
                          className="bg-gray-700 text-white text-sm rounded px-2 py-1 border border-gray-600"
                          defaultValue=""
                        >
                          <option value="">Assign to...</option>
                          {groupMembers.map(member => (
                            <option key={member.id} value={member.id}>
                              {member.name}
                            </option>
                          ))}
                        </select>
                      )}

                      {/* Delete Button */}
                      {canDelete && (
                        <button
                          onClick={() => deleteTask(task.id)}
                          className="bg-red-600 hover:bg-red-700 text-white text-xs px-2 py-1 rounded transition-colors"
                        >
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AllTasks;
