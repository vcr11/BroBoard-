
import React, { useState } from 'react';
import AnnouncementBoard from '../components/AnnouncementBoard';
import VideoCall from '../components/VideoCall';

const Communication = () => {
  const [showVideoCall, setShowVideoCall] = useState(false);
  const [activeTab, setActiveTab] = useState('announcements');

  const user = JSON.parse(localStorage.getItem('user') || '{}');

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">💬 Communication Hub</h1>
          <p className="text-gray-600">Stay connected with your housemates</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <button
            onClick={() => setShowVideoCall(true)}
            className="bg-green-500 text-white p-6 rounded-lg hover:bg-green-600 transition-colors"
          >
            <div className="text-3xl mb-2">📹</div>
            <h3 className="font-semibold">Start House Meeting</h3>
            <p className="text-sm opacity-90">Video call with all roommates</p>
          </button>

          <button
            onClick={() => setActiveTab('messages')}
            className="bg-blue-500 text-white p-6 rounded-lg hover:bg-blue-600 transition-colors"
          >
            <div className="text-3xl mb-2">💬</div>
            <h3 className="font-semibold">Group Chat</h3>
            <p className="text-sm opacity-90">Quick messages with everyone</p>
          </button>

          <button
            onClick={() => setActiveTab('announcements')}
            className="bg-purple-500 text-white p-6 rounded-lg hover:bg-purple-600 transition-colors"
          >
            <div className="text-3xl mb-2">📢</div>
            <h3 className="font-semibold">Announcements</h3>
            <p className="text-sm opacity-90">Important house updates</p>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="border-b border-gray-200 mb-6">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => setActiveTab('announcements')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'announcements'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              📢 Announcements
            </button>
            <button
              onClick={() => setActiveTab('messages')}
              className={`py-2 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'messages'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              💬 Group Messages
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        {activeTab === 'announcements' && <AnnouncementBoard />}
        
        {activeTab === 'messages' && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-bold mb-4">💬 Group Chat</h2>
            <div className="text-center py-8 text-gray-500">
              <div className="text-4xl mb-2">🚧</div>
              <p>Group chat feature coming soon!</p>
              <p className="text-sm">For now, use task and expense comments for communication.</p>
            </div>
          </div>
        )}

        {/* Video Call Modal */}
        {showVideoCall && (
          <VideoCall
            groupCode={user.groupCode}
            onClose={() => setShowVideoCall(false)}
          />
        )}
      </div>
    </div>
  );
};

export default Communication;
