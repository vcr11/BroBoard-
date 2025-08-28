import React from 'react';
import AnnouncementBoard from '../components/AnnouncementBoard';

const Communication = () => {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">📢 Communication Hub</h1>
          <p className="text-gray-600">Stay informed with house announcements</p>
        </div>

        <AnnouncementBoard />
      </div>
    </div>
  );
};

export default Communication;