import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

function Navbar({ isAuthenticated, setIsAuthenticated, onLogout }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    }
    navigate('/login');
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <nav className="bg-gray-800 border-b border-gray-700">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center">
            <Link to="/dashboard" className="text-white text-xl font-bold">
              BroBoard
            </Link>
          </div>

          <div className="hidden md:block">
            <div className="ml-10 flex items-baseline space-x-4">
              <Link
                to="/dashboard"
                className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition duration-200"
              >
                Dashboard
              </Link>
              <Link
                to="/create-task"
                className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition duration-200"
              >
                Create Task
              </Link>
              <Link
                to="/availability"
                className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition duration-200"
              >
                Availability
              </Link>
              <Link
                to="/all-tasks"
                className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition duration-200"
              >
                All Tasks
              </Link>
              <Link to="/expenses" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition duration-200">
                    Expenses
                  </Link>
                  <Link to="/analytics" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition duration-200">
                    Analytics
                  </Link>
              <Link to="/group-members" className="text-gray-300 hover:text-white px-3 py-2 rounded-md text-sm font-medium transition duration-200">
                Group
              </Link>
            </div>
          </div>

          <div className="flex items-center">
            <button
              onClick={handleLogout}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-md text-sm font-medium transition duration-200"
            >
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      <div className="md:hidden">
        <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
          <Link
            to="/dashboard"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition duration-200"
          >
            Dashboard
          </Link>
          <Link
            to="/create-task"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition duration-200"
          >
            Create Task
          </Link>
          <Link
            to="/availability"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition duration-200"
          >
            Availability
          </Link>
          <Link
            to="/all-tasks"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition duration-200"
          >
            All Tasks
          </Link>
          <Link
            to="/expenses"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition duration-200"
          >
            Expenses
          </Link>
          <Link
            to="/analytics"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition duration-200"
          >
            Analytics
          </Link>
          <Link
            to="/group-members"
            className="text-gray-300 hover:text-white block px-3 py-2 rounded-md text-base font-medium transition duration-200"
          >
            Group
          </Link>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;