import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';

function GroupMembers() {
  const [members, setMembers] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchGroupMembers = async () => {
      try {
        setLoading(true);
        setError('');

        // Get current user info from localStorage first
        const storedUser = localStorage.getItem('user');
        let currentUser = null;

        if (storedUser) {
          try {
            currentUser = JSON.parse(storedUser);
          } catch (e) {
            console.log('Error parsing stored user:', e);
          }
        }

        // If no stored user or no group code, fetch from API
        if (!currentUser || (!currentUser.groupCode && !currentUser.group_code)) {
          try {
            const userResponse = await api.get('/auth/me');
            currentUser = userResponse.data.user;
          } catch (error) {
            console.error('Error fetching user data:', error);
            setError('Please log in again');
            setLoading(false);
            return;
          }
        }

        // Check if user has a group code
        const groupCode = currentUser.groupCode || currentUser.group_code;
        if (!groupCode) {
          setError('User is not in any group');
          setLoading(false);
          return;
        }

        console.log('User group code:', groupCode);

        // Fetch group members
        const response = await api.get('/group/users');
        console.log('Group members response:', response.data);
        setMembers(response.data.users || []);
      } catch (error) {
        console.error('Error fetching group members:', error);
        if (error.response?.status === 401) {
          setError('Please log in again');
        } else {
          setError(error.response?.data?.error || 'Failed to load group members');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchGroupMembers();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-white text-xl">Loading group members...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gray-800 p-8 rounded-lg shadow-md">
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-white">Group Members</h1>
              <p className="text-gray-400 mt-2">View all members in your group</p>
            </div>

            {error && (
              <div className="bg-red-500/10 border border-red-500 text-red-400 px-4 py-3 rounded mb-6">
                {error}
              </div>
            )}

            {members.length === 0 && !error ? (
              <div className="text-center py-8">
                <div className="text-gray-400 text-lg mb-4">
                  No group members found
                </div>
                <button
                  onClick={() => navigate('/join-group')}
                  className="bg-green-600 hover:bg-green-700 text-white py-2 px-6 rounded-lg font-semibold transition duration-200"
                >
                  Join a Group
                </button>
              </div>
            ) : members.length > 0 ? (
              <>
                <div className="mb-6">
                  <div className="text-white text-lg">
                    Total Members: <span className="text-green-400 font-semibold">{members.length}</span>
                  </div>
                </div>

                <div className="grid gap-4">
                  {members.map((member, index) => (
                    <div key={member.id || index} className="bg-gray-700 p-4 rounded-lg">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="text-white font-semibold text-lg">
                            {member.name}
                          </h3>
                          <p className="text-gray-400">
                            {member.email}
                          </p>
                          {member.groupCode && (
                            <p className="text-gray-500 text-sm">
                              Group: {member.groupCode}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          {member.createdAt && (
                            <p className="text-gray-500 text-sm">
                              Joined: {new Date(member.createdAt).toLocaleDateString()}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : null}

            <div className="flex gap-4 mt-8">
              <button
                onClick={() => navigate('/dashboard')}
                className="bg-gray-600 hover:bg-gray-700 text-white py-3 px-6 rounded-lg font-semibold transition duration-200"
              >
                Back to Dashboard
              </button>

              <button
                onClick={() => navigate('/join-group')}
                className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition duration-200"
              >
                Join Different Group
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GroupMembers;
import React from 'react';
import { useAuth } from '../contexts/AuthContext';

const GroupMembers = () => {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-white text-xl mb-4">Please log in to view group members</div>
          <a href="/login" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
            Go to Login
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">👥 Group Members</h1>
          <p className="text-gray-300 text-lg">Manage your group members</p>
        </div>

        <div className="bg-gray-800 rounded-lg p-8 text-center">
          <div className="text-6xl mb-4">👨‍👩‍👧‍👦</div>
          <h2 className="text-2xl font-bold text-white mb-4">Group Management</h2>
          <p className="text-gray-300 mb-6">
            Invite friends, manage permissions, and organize your group.
          </p>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors">
            Invite Members
          </button>
        </div>
      </div>
    </div>
  );
};

export default GroupMembers;
