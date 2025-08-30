
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';

const Register = () => {
  const { register, loading } = useAuth();
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    groupCode: 'DEFAULT'
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleChange = (e) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
    if (error) setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.password || !formData.confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    try {
      setIsLoading(true);
      setError('');

      const result = await register(formData.name, formData.email, formData.password);

      if (result.success) {
        navigate('/dashboard', { replace: true });
      } else {
        setError(result.error || 'Registration failed');
      }
    } catch (error) {
      console.error('Registration error:', error);
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-900 via-teal-900 to-cyan-800 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, -180, -360],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "linear"
          }}
          className="absolute top-16 right-24 w-40 h-40 bg-white/5 rounded-full"
        />
        <motion.div
          animate={{
            scale: [1, 0.7, 1],
            x: [0, 40, 0],
          }}
          transition={{
            duration: 18,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 2
          }}
          className="absolute bottom-24 left-24 w-28 h-28 bg-white/10 rounded-3xl"
        />
        <motion.div
          animate={{
            y: [0, -40, 0],
            rotate: [0, 45, 0],
          }}
          transition={{
            duration: 22,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 4
          }}
          className="absolute top-1/3 right-16 w-20 h-20 bg-white/8 rounded-2xl"
        />
      </div>

      <div className="relative z-10 flex flex-col lg:flex-row min-h-screen">
        {/* Left Panel - Hero Section */}
        <div className="flex-1 flex flex-col justify-center items-center px-8 py-16 text-center lg:text-left">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="max-w-lg"
          >
            {/* Logo */}
            <div className="flex items-center justify-center lg:justify-start mb-8">
              <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center shadow-2xl mr-4">
                <span className="text-emerald-600 font-bold text-2xl">B</span>
              </div>
              <div>
                <h1 className="text-3xl font-bold text-white">BroBoard</h1>
                <p className="text-emerald-200 text-sm">Your team's new superpower</p>
              </div>
            </div>

            {/* Main Heading */}
            <h2 className="text-5xl lg:text-6xl font-bold text-white leading-tight mb-6">
              Join thousands of teams
              <span className="bg-gradient-to-r from-yellow-400 to-orange-400 bg-clip-text text-transparent block">
                revolutionizing work
              </span>
            </h2>

            <p className="text-xl text-emerald-100 mb-8 leading-relaxed">
              Get started with BroBoard's AI-powered workspace in under 2 minutes. 
              Transform how your team collaborates and achieves goals.
            </p>

            {/* Feature Grid */}
            <div className="grid grid-cols-2 gap-4 mb-8">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm text-center"
              >
                <div className="text-3xl mb-2">🎯</div>
                <p className="text-emerald-100 text-sm font-medium">Smart Goals</p>
              </motion.div>
              
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm text-center"
              >
                <div className="text-3xl mb-2">⚡</div>
                <p className="text-emerald-100 text-sm font-medium">Instant Setup</p>
              </motion.div>
              
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm text-center"
              >
                <div className="text-3xl mb-2">🤖</div>
                <p className="text-emerald-100 text-sm font-medium">AI Assistant</p>
              </motion.div>
              
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="bg-white/10 rounded-2xl p-4 backdrop-blur-sm text-center"
              >
                <div className="text-3xl mb-2">📈</div>
                <p className="text-emerald-100 text-sm font-medium">Analytics</p>
              </motion.div>
            </div>

            {/* Customer Testimonial */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="bg-white/10 rounded-2xl p-6 backdrop-blur-sm"
            >
              <p className="text-emerald-100 text-sm italic mb-3">
                "BroBoard transformed our team's productivity. We're getting 3x more done!"
              </p>
              <div className="flex items-center">
                <div className="w-8 h-8 bg-white/20 rounded-full mr-3"></div>
                <div>
                  <p className="text-white text-sm font-medium">Sarah Chen</p>
                  <p className="text-emerald-200 text-xs">Product Manager, TechCorp</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>

        {/* Right Panel - Register Form */}
        <div className="flex-1 flex items-center justify-center p-8">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            className="w-full max-w-md"
          >
            <div className="bg-white/95 backdrop-blur-lg rounded-3xl shadow-2xl border border-white/20 p-10">
              <div className="text-center mb-8">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.3, type: "spring", stiffness: 200 }}
                  className="w-20 h-20 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg"
                >
                  <span className="text-white font-bold text-2xl">B</span>
                </motion.div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">Get started for free</h2>
                <p className="text-gray-600">Create your BroBoard account in seconds</p>
              </div>

              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6 p-4 bg-red-50 border-l-4 border-red-400 rounded-lg"
                >
                  <div className="flex items-center">
                    <div className="text-red-500 mr-3 text-xl">⚠️</div>
                    <p className="text-sm text-red-700 font-medium">{error}</p>
                  </div>
                </motion.div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1 }}
                >
                  <label htmlFor="name" className="block text-sm font-bold text-gray-700 mb-2">
                    Full Name
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={formData.name}
                    onChange={handleChange}
                    className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all duration-300 bg-gray-50 focus:bg-white text-lg placeholder-gray-400"
                    placeholder="Enter your full name"
                    disabled={isLoading || loading}
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  <label htmlFor="email" className="block text-sm font-bold text-gray-700 mb-2">
                    Work Email
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all duration-300 bg-gray-50 focus:bg-white text-lg placeholder-gray-400"
                    placeholder="Enter your work email"
                    disabled={isLoading || loading}
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 }}
                >
                  <label htmlFor="password" className="block text-sm font-bold text-gray-700 mb-2">
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all duration-300 bg-gray-50 focus:bg-white text-lg placeholder-gray-400"
                    placeholder="Create a secure password"
                    disabled={isLoading || loading}
                  />
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  <label htmlFor="confirmPassword" className="block text-sm font-bold text-gray-700 mb-2">
                    Confirm Password
                  </label>
                  <input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    autoComplete="new-password"
                    required
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="w-full px-5 py-4 border-2 border-gray-200 rounded-2xl focus:ring-4 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all duration-300 bg-gray-50 focus:bg-white text-lg placeholder-gray-400"
                    placeholder="Confirm your password"
                    disabled={isLoading || loading}
                  />
                </motion.div>

                <div className="flex items-start pt-2">
                  <input
                    type="checkbox"
                    required
                    className="w-5 h-5 text-emerald-600 border-2 border-gray-300 rounded focus:ring-emerald-500 mt-1"
                  />
                  <label className="ml-3 text-sm text-gray-700 leading-relaxed">
                    I agree to BroBoard's{' '}
                    <Link to="/terms" className="text-emerald-600 hover:text-emerald-500 font-bold underline">
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" className="text-emerald-600 hover:text-emerald-500 font-bold underline">
                      Privacy Policy
                    </Link>
                  </label>
                </div>

                <motion.button
                  type="submit"
                  disabled={isLoading || loading}
                  whileHover={{ scale: isLoading ? 1 : 1.02 }}
                  whileTap={{ scale: isLoading ? 1 : 0.98 }}
                  className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 text-white py-4 px-6 rounded-2xl font-bold text-lg hover:from-emerald-700 hover:to-teal-700 focus:outline-none focus:ring-4 focus:ring-emerald-500/30 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 shadow-xl"
                >
                  {isLoading || loading ? (
                    <div className="flex items-center justify-center">
                      <div className="w-6 h-6 border-3 border-white border-t-transparent rounded-full animate-spin mr-3"></div>
                      Creating your account...
                    </div>
                  ) : (
                    'Create your free account'
                  )}
                </motion.button>
              </form>

              <div className="mt-8 pt-6 border-t border-gray-100">
                <p className="text-center text-gray-600">
                  Already have an account?{' '}
                  <Link to="/login" className="text-emerald-600 hover:text-emerald-500 font-bold">
                    Sign in here
                  </Link>
                </p>
              </div>

              {/* Security Badges */}
              <div className="mt-8 pt-6 border-t border-gray-100">
                <div className="text-center">
                  <p className="text-xs text-gray-500 mb-4">Enterprise-grade security & compliance</p>
                  <div className="flex justify-center items-center space-x-6">
                    <div className="flex flex-col items-center">
                      <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center mb-1">
                        <span className="text-lg">🔐</span>
                      </div>
                      <span className="text-xs text-gray-600 font-medium">256-bit SSL</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center mb-1">
                        <span className="text-lg">🛡️</span>
                      </div>
                      <span className="text-xs text-gray-600 font-medium">SOC 2</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center mb-1">
                        <span className="text-lg">✓</span>
                      </div>
                      <span className="text-xs text-gray-600 font-medium">GDPR</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Floating Illustration Elements (Slack-style) */}
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1, duration: 0.8 }}
          className="absolute top-28 left-28 hidden lg:block"
        >
          <div className="w-28 h-28 bg-white/10 rounded-3xl backdrop-blur-sm flex items-center justify-center">
            <span className="text-4xl">👥</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.3, duration: 0.8 }}
          className="absolute bottom-32 left-40 hidden lg:block"
        >
          <div className="w-24 h-24 bg-white/15 rounded-2xl backdrop-blur-sm flex items-center justify-center"
          >
            <span className="text-3xl">🚀</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 1.6, duration: 0.8 }}
          className="absolute top-56 right-32 hidden lg:block"
        >
          <div className="w-36 h-24 bg-white/10 rounded-3xl backdrop-blur-sm flex items-center justify-center"
          >
            <span className="text-white text-sm font-bold">💼 Enterprise Ready</span>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Register;
