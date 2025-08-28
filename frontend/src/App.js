import React, { useEffect, useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Availability from './pages/Availability';
import Navbar from './components/Navbar';
import JoinGroup from './pages/JoinGroup.jsx';
import GroupMembers from './pages/GroupMembers.jsx';
import CreateTask from './pages/CreateTask';
import VerifyEmail from './pages/VerifyEmail'; // Assuming VerifyEmail component exists
import ForgotPassword from './pages/ForgotPassword'; // Assuming ForgotPassword component exists


const AppWrapper = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('token'));

  useEffect(() => {
    const handleStorageChange = () => {
      setIsAuthenticated(!!localStorage.getItem('token'));
    };

    window.addEventListener('storage', handleStorageChange);

    return () => window.removeEventListener('storage', handleStorageChange);
  }, []);

  return (
    <div className="bg-[#0b1220] min-h-screen text-white">
      <Navbar isAuthenticated={isAuthenticated} setIsAuthenticated={setIsAuthenticated} />
      <Routes>
        <Route path="/" element={isAuthenticated ? <Navigate to="/dashboard" /> : <Login setIsAuthenticated={setIsAuthenticated} />} />
        <Route path="/login" element={<Login setIsAuthenticated={setIsAuthenticated} />} />
        <Route path="/register" element={<Register setIsAuthenticated={setIsAuthenticated} />} />
        <Route path="/verify-email" element={<VerifyEmail />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/group-members" element={<GroupMembers />} />
        <Route path="/dashboard" element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" />} />
        <Route path="/availability" element={isAuthenticated ? <Availability /> : <Navigate to="/login" />} />
        <Route path="/join-group" element={<JoinGroup />} />
        <Route path="/create-task" element={isAuthenticated ? <CreateTask /> : <Navigate to="/login" />} />
        <Route path="*" element={<h2 className="p-8 text-center">404 - Page Not Found</h2>} />
      </Routes>
    </div>
  );
};

const App = () => (
  <Router>
    <AppWrapper />
  </Router>
);

export default App;