import React from 'react';
// import { useAuth } from '../contexts/AuthContext';

const AllTasks = () => {
  // const { isAuthenticated } = useAuth();

  // if (!isAuthenticated) {
  //   return (
  //     <div className="min-h-screen bg-gray-900 flex items-center justify-center">
  //       <div className="text-center">
  //         <div className="text-white text-xl mb-4">Please log in to view tasks</div>
  //         <a href="/login" className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
  //           Go to Login
  //         </a>
  //       </div>
  //     </div>
  //   );
  // }

  return (
    <div className="min-h-screen bg-gray-900 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-4">📋 All Tasks</h1>
          <p className="text-gray-300 text-lg">Manage and track all group tasks</p>
        </div>

        <div className="bg-gray-800 rounded-lg p-8 text-center">
          <div className="text-6xl mb-4">📝</div>
          <h2 className="text-2xl font-bold text-white mb-4">No Tasks Yet</h2>
          <p className="text-gray-300 mb-6">
            Start by creating your first task to organize your group's activities.
          </p>
          <a
            href="/create-task"
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg transition-colors"
          >
            Create First Task
          </a>
        </div>
      </div>
    </div>
  );
};

export default AllTasks;