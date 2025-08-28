
import React from 'react';
import { useNavigate } from 'react-router-dom';

function Communication() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gray-900 py-8">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <div className="bg-gray-800 p-8 rounded-lg shadow-md">
            <div className="text-center">
              <h1 className="text-3xl font-bold text-white mb-4">Communication</h1>
              <p className="text-gray-400 mb-8">Communication features are coming soon!</p>
              
              <button
                onClick={() => navigate('/dashboard')}
                className="bg-green-600 hover:bg-green-700 text-white py-3 px-6 rounded-lg font-semibold transition duration-200"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Communication;
