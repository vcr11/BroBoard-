
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../api/api';

const Register = () => {
  const navigate = useNavigate();
  const [msg, setMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    groupCode: '',
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    
    // Validation
    if (form.password !== form.confirmPassword) {
      setMsg('❌ Passwords do not match');
      return;
    }

    if (form.password.length < 6) {
      setMsg('❌ Password must be at least 6 characters');
      return;
    }

    if (!form.name || !form.email || !form.password || !form.groupCode) {
      setMsg('❌ All fields are required');
      return;
    }

    setIsLoading(true);
    try {
      const res = await API.post('/auth/register', {
        name: form.name,
        email: form.email,
        password: form.password,
        groupCode: form.groupCode
      });

      setMsg('✅ Registration initiated! Redirecting to email verification...');
      
      // Navigate to verification page with necessary data
      setTimeout(() => {
        navigate('/verify-email', {
          state: {
            email: res.data.email,
            verificationToken: res.data.verificationToken
          }
        });
      }, 1500);

    } catch (err) {
      console.error('Registration Error:', err);
      setMsg(err.response?.data?.error || '❌ Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1220] text-white flex items-center justify-center p-4">
      <form
        onSubmit={handleRegister}
        className="bg-gray-900 p-8 rounded-xl shadow-lg w-full max-w-md"
      >
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold">Join BroBoard</h2>
          <p className="text-gray-400 text-sm mt-1">Create your account to get started</p>
        </div>

        <div className="mb-4">
          <label className="block mb-1 text-sm font-medium">Name</label>
          <input
            type="text"
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            placeholder="Your full name"
            className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-green-500 focus:outline-none"
          />
        </div>

        <div className="mb-4">
          <label className="block mb-1 text-sm font-medium">Email</label>
          <input
            type="email"
            name="email"
            value={form.email}
            onChange={handleChange}
            required
            placeholder="you@example.com"
            className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-green-500 focus:outline-none"
          />
        </div>

        <div className="mb-4">
          <label className="block mb-1 text-sm font-medium">Password</label>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            required
            minLength="6"
            placeholder="Minimum 6 characters"
            className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-green-500 focus:outline-none"
          />
        </div>

        <div className="mb-4">
          <label className="block mb-1 text-sm font-medium">Confirm Password</label>
          <input
            type="password"
            name="confirmPassword"
            value={form.confirmPassword}
            onChange={handleChange}
            required
            minLength="6"
            placeholder="Repeat your password"
            className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-green-500 focus:outline-none"
          />
        </div>

        <div className="mb-6">
          <label className="block mb-1 text-sm font-medium">Group Code</label>
          <input
            type="text"
            name="groupCode"
            value={form.groupCode}
            onChange={handleChange}
            required
            placeholder="Your roommate group code"
            className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-green-500 focus:outline-none"
          />
          <p className="text-xs text-gray-400 mt-1">
            Ask your roommates for the group code or create a new one
          </p>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-green-600 hover:bg-green-700 disabled:bg-gray-600 disabled:cursor-not-allowed py-3 rounded-lg font-semibold transition duration-200"
        >
          {isLoading ? 'Creating Account...' : 'Create Account'}
        </button>

        {msg && (
          <p className={`mt-4 text-center text-sm ${
            msg.includes('✅') ? 'text-green-400' : 'text-red-400'
          }`}>
            {msg}
          </p>
        )}

        <div className="mt-6 text-center">
          <p className="text-gray-400 text-sm">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-400 hover:text-blue-300">
              Login here
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
};

export default Register;
