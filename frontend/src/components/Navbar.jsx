
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';

const Navbar = ({ isAuthenticated, setIsAuthenticated, onLogout }) => {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setIsAuthenticated(false);
    navigate('/login');
  };

  return (
    <nav className="bg-gray-800 px-6 py-4 shadow-md text-white flex justify-between items-center">
      <div className="text-xl font-bold">
        <Link to="/" className="hover:text-blue-400 transition">
          BroBoard
        </Link>
      </div>
      
      <div className="flex items-center space-x-4">
        {isAuthenticated ? (
          <>
            <Link 
              to="/dashboard" 
              className="hover:text-blue-400 transition px-3 py-2 rounded"
            >
              Dashboard
            </Link>
            <Link 
              to="/create-task" 
              className="hover:text-blue-400 transition px-3 py-2 rounded"
            >
              Create Task
            </Link>
            <Link 
              to="/availability" 
              className="hover:text-blue-400 transition px-3 py-2 rounded"
            >
              Availability
            </Link>
            <Link 
              to="/group-members" 
              className="hover:text-blue-400 transition px-3 py-2 rounded"
            >
              Group
            </Link>
            <button
              onClick={handleLogout}
              className="bg-red-500 hover:bg-red-600 text-white px-4 py-2 rounded-md transition"
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link 
              to="/login" 
              className="hover:text-blue-400 transition px-3 py-2 rounded"
            >
              Login
            </Link>
            <Link 
              to="/register" 
              className="hover:text-blue-400 transition px-3 py-2 rounded"
            >
              Register
            </Link>
          </>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
