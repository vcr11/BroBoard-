
import React, { useState } from 'react';
import API from '../api/api';

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const CreateTask = () => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [preferredDays, setPreferredDays] = useState([]);
  const [message, setMessage] = useState('');

  const toggleDay = (day) => {
    if (preferredDays.includes(day)) {
      setPreferredDays(preferredDays.filter((d) => d !== day));
    } else {
      setPreferredDays([...preferredDays, day]);
    }
  };

  const createTask = async (e) => {
    e.preventDefault();
    
    if (!title.trim()) {
      setMessage('❌ Task title is required');
      return;
    }

    if (preferredDays.length === 0) {
      setMessage('❌ Please select at least one preferred day');
      return;
    }

    try {
      const res = await API.post('/tasks', {
        title,
        description,
        preferredDays
      });
      
      setMessage('✅ Task created and assigned successfully!');
      setTitle('');
      setDescription('');
      setPreferredDays([]);
    } catch (err) {
      console.error('Error creating task:', err);
      setMessage('❌ Failed to create task. ' + (err.response?.data?.message || 'Server error'));
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1220] text-white p-6">
      <h2 className="text-2xl font-bold mb-6">Create New Task</h2>
      
      <form onSubmit={createTask} className="max-w-md">
        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Task Title</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            placeholder="e.g., Clean Kitchen"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-2">Description (Optional)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 bg-gray-800 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            placeholder="Additional details about the task..."
            rows="3"
          />
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium mb-2">Preferred Days</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {daysOfWeek.map((day) => (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`px-3 py-2 rounded-lg border text-sm transition ${
                  preferredDays.includes(day)
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : 'bg-gray-800 border-gray-600 text-gray-300'
                }`}
              >
                {day}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="bg-blue-600 hover:bg-blue-700 px-6 py-2 rounded-lg font-semibold"
        >
          Create Task
        </button>

        {message && <p className="mt-4 text-sm">{message}</p>}
      </form>
    </div>
  );
};

export default CreateTask;
