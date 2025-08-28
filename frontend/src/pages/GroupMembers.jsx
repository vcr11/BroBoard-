
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { groupAPI } from '../api/api';

function GroupMembers() {
  const [members, setMembers] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetchGroupMembers();
  }, []);

  const fetchGroupMembers = async () => {
    try {
      const response = await groupAPI.getMembers();
      
      if (response.data.success) {
        setMembers(response.data.users || []);
      } else {
        setError(response.data.error || 'Failed to fetch group members');
      }
    } catch (error) {
      console.error('Error fetching group members:', error);
      
      if (error.response?.data?.error) {
        setError(error.response.data.error);
      } else if (error.code === 'ERR_NETWORK') {
        setError('Unable to connect to server. Please check if the backend is running.');
      } else {
        setError('Failed to fetch group members. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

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

            {members.length === 0 ? (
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
            ) : (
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
            )}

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
