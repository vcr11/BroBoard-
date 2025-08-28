import React, { useState, useEffect } from 'react';
import { taskAPI } from '../api/api';
import MessageChat from './MessageChat'; // Assuming MessageChat component is in the same directory or a known path

function AllTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [assignmentMessage, setAssignmentMessage] = useState('');
  const [selectedTaskForChat, setSelectedTaskForChat] = useState(null); // State to manage which task is selected for chat

  useEffect(() => {
    fetchAllTasks();
  }, []);

  const fetchAllTasks = async () => {
    try {
      const response = await taskAPI.getAllTasks();
      setTasks(response.data.tasks || []);
    } catch (error) {
      console.error('Error fetching tasks:', error);
      setError('Failed to fetch tasks');
    } finally {
      setLoading(false);
    }
  };

  const assignTasks = async () => {
    setAssigning(true);
    setAssignmentMessage('');
    setError('');

    try {
      const response = await taskAPI.assignExistingTasks();
      if (response.data.success || response.status === 200) {
        setAssignmentMessage(response.data.message || 'Tasks assigned successfully!');
        // Refresh the tasks list
        await fetchAllTasks();
      } else {
        setError(response.data.error || 'Failed to assign tasks');
      }
    } catch (error) {
      console.error('Error assigning tasks:', error);

      if (error.response?.data?.error) {
        setError(error.response.data.error);
      } else if (error.code === 'ERR_NETWORK') {
        setError('Unable to connect to server. Please check if the backend is running.');
      } else {
        setError('Failed to assign tasks. Please try again.');
      }
    } finally {
      setAssigning(false);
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

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'text-red-400';
      case 'medium':
        return 'text-yellow-400';
      case 'low':
        return 'text-green-400';
      default:
        return 'text-gray-400';
    }
  };

  // Dummy function for getNextStatus, replace with actual logic if needed elsewhere
  const getNextStatus = (currentStatus) => {
    switch (currentStatus) {
      case 'pending': return 'in_progress';
      case 'in_progress': return 'completed';
      case 'completed': return 'pending';
      default: return 'pending';
    }
  };

  // Dummy function for updateTaskStatus, replace with actual API call if needed elsewhere
  const updateTaskStatus = async (taskId, newStatus) => {
    console.log(`Updating task ${taskId} to status ${newStatus}`);
    // In a real app, you'd make an API call here:
    // await taskAPI.updateStatus(taskId, newStatus);
    // then refresh the tasks list:
    // await fetchAllTasks();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white">Loading tasks...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-white">📋 All Group Tasks</h1>
            <p className="text-gray-400 mt-2">View all tasks in your group</p>
          </div>
          <button
            onClick={assignTasks}
            disabled={assigning}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 text-white px-6 py-3 rounded-lg font-semibold transition duration-200"
          >
            {assigning ? 'Assigning...' : 'Auto Assign Tasks'}
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded mb-6">
            {error}
          </div>
        )}

        {assignmentMessage && (
          <div className="bg-green-500/10 border border-green-500 text-green-400 px-4 py-3 rounded mb-6">
            {assignmentMessage}
          </div>
        )}

        <div className="bg-gray-800 rounded-lg overflow-hidden">
          {tasks.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-gray-400 text-lg">No tasks found in your group.</p>
              <p className="text-gray-500 mt-2">Create a task or assign tasks to get started!</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-700">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Task
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Assigned To
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Created By
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Priority
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Created
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-700">
                  {tasks.map((task) => (
                    <tr key={task.id} className="hover:bg-gray-700/50">
                      <td className="px-6 py-4">
                        <div className="text-white font-medium">{task.title}</div>
                        <div className="text-gray-400 text-sm mt-1">{task.description}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-gray-300">
                          {task.assigned_to_name || 'Unassigned'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-gray-300">
                          {task.created_by_name || 'Unknown'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`font-medium ${getPriorityColor(task.priority)}`}>
                          {task.priority || 'medium'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(task.status)}`}>
                          {task.status || 'pending'}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-400 text-sm">
                        {new Date(task.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 flex items-center space-x-2">
                        <button
                          onClick={() => updateTaskStatus(task.id, getNextStatus(task.status))}
                          className={`px-3 py-1 rounded text-sm ${getStatusColor(getNextStatus(task.status))}`}
                        >
                          Mark as {getNextStatus(task.status).replace('_', ' ')}
                        </button>
                        <button
                          onClick={() => setSelectedTaskForChat(task)}
                          className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
                        >
                          💬 Chat
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Task Chat Modal */}
        {selectedTaskForChat && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-3/4 overflow-y-auto">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold">Task Discussion: {selectedTaskForChat.title}</h2>
                <button
                  onClick={() => setSelectedTaskForChat(null)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              <MessageChat
                relatedType="task"
                relatedId={selectedTaskForChat.id}
                title={selectedTaskForChat.title}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AllTasks;