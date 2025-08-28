
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import API from '../api/api';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const res = await API.post('/auth/login', { email, password });

      // Save token and user info
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      
      setMsg('✅ Login successful! Redirecting...');
      
      // Redirect to dashboard after a short delay
      setTimeout(() => navigate('/dashboard'), 1000);

    } catch (err) {
      console.error('Login Error:', err);
      
      if (err.response?.data?.needsVerification) {
        setMsg('❌ Please verify your email first. Check your inbox for the verification code.');
        // Optionally redirect to verification page
        setTimeout(() => {
          navigate('/verify-email', {
            state: { 
              email: err.response.data.email,
              verificationToken: null // User needs to register again or resend
            }
          });
        }, 3000);
      } else {
        setMsg(err.response?.data?.error || '❌ Login failed. Please check your credentials.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0b1220] text-white flex items-center justify-center px-4">
      <form
        onSubmit={handleLogin}
        className="bg-gray-900 p-8 rounded-xl shadow-lg w-full max-w-md"
      >
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold">Welcome Back</h2>
          <p className="text-gray-400 text-sm mt-1">Sign in to your BroBoard account</p>
        </div>

        <div className="mb-4">
          <label htmlFor="email" className="block mb-2 text-sm font-medium">Email</label>
          <input
            id="email"
            type="email"
            className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-blue-500 focus:outline-none"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>

        <div className="mb-6">
          <label htmlFor="password" className="block mb-2 text-sm font-medium">Password</label>
          <input
            id="password"
            type="password"
            className="w-full p-3 rounded-lg bg-gray-800 text-white border border-gray-600 focus:border-blue-500 focus:outline-none"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            required
          />
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-600 disabled:cursor-not-allowed py-3 rounded-lg font-semibold transition duration-200"
        >
          {isLoading ? 'Signing In...' : 'Sign In'}
        </button>

        <div className="mt-4 text-center">
          <Link 
            to="/forgot-password"
            className="text-sm text-blue-400 hover:text-blue-300"
          >
            Forgot your password?
          </Link>
        </div>

        {msg && (
          <p
            className={`mt-4 text-center text-sm ${
              msg.includes('✅') ? 'text-green-400' : 'text-red-400'
            }`}
          >
            {msg}
          </p>
        )}

        <div className="mt-6 text-center">
          <p className="text-gray-400 text-sm">
            Don't have an account?{' '}
            <Link to="/register" className="text-blue-400 hover:text-blue-300">
              Sign up here
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
};

export default Login;
