
import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';

const JoinGroup = () => {
  const { user, updateUser } = useAuth();
  const navigate = useNavigate();
  const [groupCode, setGroupCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!groupCode.trim()) {
      setError('Please enter a group code');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await fetch('/api/group/join', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({ groupCode: groupCode.trim() })
      });

      const data = await response.json();

      if (response.ok) {
        // Update user context with new group
        await updateUser();
        navigate('/dashboard');
      } else {
        setError(data.error || 'Failed to join group');
      }
    } catch (error) {
      console.error('Join group error:', error);
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-850 to-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-2">BroBoard</h1>
          <p className="text-gray-400">Professional Edition</p>
          <h2 className="mt-6 text-3xl font-extrabold text-white">
            Join a Group
          </h2>
          <p className="mt-2 text-sm text-gray-400">
            Enter the group code to join your housemates
          </p>
        </div>

        <div className="bg-gray-800 rounded-lg p-6">
          {error && (
            <div className="bg-red-600 text-white p-4 rounded-lg mb-6">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Group Code
              </label>
              <input
                type="text"
                value={groupCode}
                onChange={(e) => setGroupCode(e.target.value)}
                required
                className="w-full p-3 rounded-lg bg-gray-700 text-white border border-gray-600 focus:border-blue-500 focus:outline-none"
                placeholder="Enter group code (e.g., house123)"
                disabled={loading}
              />
              <p className="mt-1 text-xs text-gray-500">
                Ask your housemates for the group code
              </p>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-800 text-white py-3 rounded-lg font-semibold transition-colors"
            >
              {loading ? 'Joining...' : 'Join Group'}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-gray-400 text-sm">
              Don't have a group code? Contact your group administrator.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default JoinGroup;
