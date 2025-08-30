
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/api';

function GroupMembers() {
  const [members, setMembers] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [groupInfo, setGroupInfo] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchGroupData = async () => {
      try {
        setLoading(true);
        setError('');

        // Get current user info
        let userData = null;
        const storedUser = localStorage.getItem('user');
        
        if (storedUser) {
          try {
            userData = JSON.parse(storedUser);
          } catch (e) {
            console.log('Error parsing stored user:', e);
          }
        }

        // If no stored user or incomplete data, fetch from API
        if (!userData || (!userData.groupCode && !userData.group_code)) {
          try {
            const userResponse = await api.get('/auth/me');
            userData = userResponse.data.user;
            // Update localStorage with fresh user data
            localStorage.setItem('user', JSON.stringify(userData));
          } catch (error) {
            console.error('Error fetching user data:', error);
            setError('Please log in again');
            setLoading(false);
            return;
          }
        }

        setCurrentUser(userData);
        const groupCode = userData.groupCode || userData.group_code;
        
        if (!groupCode) {
          setError('You are not in any group. Join a group to see members.');
          setLoading(false);
          return;
        }

        // Fetch group members and info in parallel
        const [membersResponse, groupInfoResponse] = await Promise.all([
          api.get('/group/users'),
          api.get('/group/info').catch(() => null) // Don't fail if group info isn't available
        ]);

        console.log('Group members response:', membersResponse.data);
        
        const membersData = membersResponse.data.users || membersResponse.data.data?.users || [];
        setMembers(membersData);
        
        if (groupInfoResponse?.data) {
          setGroupInfo(groupInfoResponse.data.group);
        }

      } catch (error) {
        console.error('Error fetching group data:', error);
        if (error.response?.status === 401) {
          setError('Session expired. Please log in again.');
          localStorage.removeItem('token');
          localStorage.removeItem('user');
        } else {
          setError(error.response?.data?.error || 'Failed to load group members');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchGroupData();
  }, []);

  const handleRefresh = () => {
    setLoading(true);
    setError('');
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <div className="text-white text-xl">Loading group members...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 py-8">
      <div className="container mx-auto px-4 max-w-6xl">
        {/* Header Section */}
        <div className="bg-gradient-to-r from-blue-800 to-purple-800 p-8 rounded-xl shadow-lg mb-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-4xl font-bold text-white mb-2">Group Members</h1>
              <p className="text-blue-100 text-lg">
                {groupInfo ? `Group: ${groupInfo.code}` : 'Manage your group members'}
              </p>
            </div>
            <div className="mt-4 md:mt-0 flex gap-3">
              <button
                onClick={handleRefresh}
                className="bg-white/20 hover:bg-white/30 text-white py-2 px-4 rounded-lg font-medium transition duration-200 flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-500/10 border border-red-500 text-red-400 px-6 py-4 rounded-lg mb-6 flex items-center gap-3">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="font-medium">{error}</p>
              {error.includes('log in') && (
                <button
                  onClick={() => navigate('/login')}
                  className="mt-2 text-red-300 underline hover:text-red-200"
                >
                  Go to Login
                </button>
              )}
            </div>
          </div>
        )}

        {/* Group Stats */}
        {members.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Total Members</p>
                  <p className="text-white text-2xl font-bold">{members.length}</p>
                </div>
              </div>
            </div>
            
            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">Group Code</p>
                  <p className="text-white text-lg font-bold">{currentUser?.groupCode || currentUser?.group_code || 'N/A'}</p>
                </div>
              </div>
            </div>

            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                  <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">You are</p>
                  <p className="text-white text-lg font-bold">{currentUser?.name || 'Unknown'}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Members List */}
        {members.length === 0 && !error ? (
          <div className="bg-gray-800 p-12 rounded-xl border border-gray-700 text-center">
            <div className="w-16 h-16 bg-gray-700 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No Group Members Found</h3>
            <p className="text-gray-400 mb-6">It looks like you're not part of any group yet.</p>
            <button
              onClick={() => navigate('/join-group')}
              className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition duration-200 inline-flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
              </svg>
              Join a Group
            </button>
          </div>
        ) : members.length > 0 ? (
          <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
            <div className="p-6 border-b border-gray-700">
              <h2 className="text-xl font-semibold text-white">Members List</h2>
              <p className="text-gray-400 mt-1">All members in your group</p>
            </div>
            
            <div className="divide-y divide-gray-700">
              {members.map((member, index) => (
                <div key={member.id || index} className="p-6 hover:bg-gray-750 transition duration-200">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                        <span className="text-white font-bold text-lg">
                          {member.name?.charAt(0)?.toUpperCase() || 'U'}
                        </span>
                      </div>
                      <div>
                        <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                          {member.name}
                          {currentUser && (member.id === currentUser.id || member.email === currentUser.email) && (
                            <span className="bg-blue-500 text-white text-xs px-2 py-1 rounded-full">You</span>
                          )}
                        </h3>
                        <p className="text-gray-400">{member.email}</p>
                        {member.groupCode && (
                          <p className="text-gray-500 text-sm mt-1">
                            Group: {member.groupCode}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      {member.createdAt && (
                        <p className="text-gray-500 text-sm">
                          Joined: {new Date(member.createdAt).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          })}
                        </p>
                      )}
                      <div className="mt-2">
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          Active
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-4 mt-8 justify-center">
          <button
            onClick={() => navigate('/dashboard')}
            className="bg-gray-600 hover:bg-gray-700 text-white py-3 px-6 rounded-lg font-semibold transition duration-200 flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Dashboard
          </button>

          <button
            onClick={() => navigate('/join-group')}
            className="bg-blue-600 hover:bg-blue-700 text-white py-3 px-6 rounded-lg font-semibold transition duration-200 flex items-center justify-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            Join Different Group
          </button>
        </div>
      </div>
    </div>
  );
}

export default GroupMembers;
