import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';

const LandingPage = () => {
  const navigate = useNavigate();
  const [currentFeature, setCurrentFeature] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    setIsVisible(true);
    const interval = setInterval(() => {
      setCurrentFeature(prev => (prev + 1) % 4);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  const features = [
    { icon: "🎯", title: "Smart Goals", desc: "AI-powered goal tracking" },
    { icon: "⚡", title: "Instant Setup", desc: "Get started in seconds" },
    { icon: "🤖", title: "AI Assistant", desc: "Your intelligent helper" },
    { icon: "📈", title: "Analytics", desc: "Data-driven insights" }
  ];

  const BroboardLogo = () => (
    <motion.div
      initial={{ scale: 0, rotate: -180 }}
      animate={{ scale: 1, rotate: 0 }}
      transition={{ 
        duration: 1.2, 
        type: "spring", 
        stiffness: 200, 
        damping: 15 
      }}
      className="flex items-center space-x-3"
    >
      <motion.div 
        className="relative"
        whileHover={{ scale: 1.1, rotate: 5 }}
        transition={{ type: "spring", stiffness: 300 }}
      >
        <motion.div
          animate={{ 
            boxShadow: [
              "0 0 20px rgba(99, 102, 241, 0.3)",
              "0 0 40px rgba(99, 102, 241, 0.6)", 
              "0 0 20px rgba(99, 102, 241, 0.3)"
            ]
          }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-16 h-16 bg-gradient-to-br from-indigo-500 via-purple-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-xl"
        >
          <motion.span 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="text-white font-bold text-2xl"
          >
            B
          </motion.span>
        </motion.div>
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -inset-2 bg-gradient-to-r from-indigo-500 via-purple-500 to-blue-600 rounded-2xl opacity-20 blur-sm"
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.3 }}
      >
        <motion.h1 
          className="text-4xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 bg-clip-text text-transparent"
          whileHover={{ scale: 1.05 }}
        >
          BroBoard
        </motion.h1>
        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-gray-600 text-sm"
        >
          Where teams thrive together
        </motion.p>
      </motion.div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 relative overflow-hidden">
      {/* Animated Background Elements */}
      <div className="absolute inset-0">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 180, 360],
            opacity: [0.1, 0.2, 0.1]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute top-20 right-20 w-64 h-64 bg-gradient-to-br from-indigo-400 to-purple-600 rounded-full blur-3xl"
        />
        <motion.div
          animate={{
            scale: [1, 0.8, 1],
            x: [0, 100, 0],
            opacity: [0.1, 0.15, 0.1]
          }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute bottom-20 left-20 w-48 h-48 bg-gradient-to-br from-blue-400 to-cyan-600 rounded-full blur-2xl"
        />
      </div>

      {/* Header */}
      <motion.header 
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 px-6 py-6"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <BroboardLogo />

          <div className="flex items-center space-x-4">
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="hidden md:flex items-center space-x-6 text-gray-600"
            >
              <span className="hover:text-indigo-600 cursor-pointer transition-colors">Products</span>
              <span className="hover:text-indigo-600 cursor-pointer transition-colors">Solutions</span>
              <span className="hover:text-indigo-600 cursor-pointer transition-colors">Resources</span>
              <span className="hover:text-indigo-600 cursor-pointer transition-colors">Pricing</span>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.7 }}
              className="flex items-center space-x-3"
            >
              <Link to="/login">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-6 py-2 text-indigo-600 hover:text-indigo-700 font-medium transition-colors"
                >
                  Log in
                </motion.button>
              </Link>
              <Link to="/register">
                <motion.button
                  whileHover={{ scale: 1.05, boxShadow: "0 10px 25px rgba(99, 102, 241, 0.3)" }}
                  whileTap={{ scale: 0.95 }}
                  className="px-6 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-medium shadow-lg hover:from-indigo-700 hover:to-purple-700 transition-all duration-300"
                >
                  Get Started →
                </motion.button>
              </Link>
            </motion.div>
          </div>
        </div>
      </motion.header>

      {/* Main Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-16">
        <div className="text-center mb-16">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="text-6xl lg:text-7xl font-bold text-gray-900 mb-6"
          >
            One AI work platform
          </motion.h1>
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="text-6xl lg:text-7xl font-bold text-gray-900 mb-8"
          >
            for any kind of{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 bg-clip-text text-transparent">
              teamwork
            </span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.7 }}
            className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto leading-relaxed"
          >
            Plan and execute work across projects, teams, and households with a unified, 
            AI-first collaboration suite that adapts to your workflow.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.9 }}
            className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4 mb-6"
          >
            <Link to="/register">
              <motion.button
                whileHover={{ 
                  scale: 1.05, 
                  boxShadow: "0 15px 35px rgba(99, 102, 241, 0.4)" 
                }}
                whileTap={{ scale: 0.95 }}
                className="px-8 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl font-semibold text-lg shadow-xl hover:from-indigo-700 hover:to-purple-700 transition-all duration-300"
              >
                Get Started →
              </motion.button>
            </Link>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.1 }}
            className="text-sm text-gray-500 flex items-center justify-center space-x-2"
          >
            <span>⭐ No credit card needed</span>
            <span>•</span>
            <span>🚀 Unlimited time on Free plan</span>
          </motion.p>
        </div>

        {/* Feature Showcase */}
        <motion.div
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 1.2 }}
          className="grid lg:grid-cols-2 gap-16 items-center"
        >
          {/* Left Side - Features */}
          <div className="space-y-8">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.4 }}
              className="bg-white/80 backdrop-blur-sm rounded-3xl p-8 shadow-xl border border-white/20"
            >
              <h3 className="text-2xl font-bold text-gray-900 mb-6">What would you like to manage?</h3>

              <div className="grid grid-cols-3 gap-4">
                {[
                  { icon: "📋", label: "Projects", active: currentFeature === 0 },
                  { icon: "✅", label: "Tasks", active: currentFeature === 1 },
                  { icon: "📈", label: "Marketing", active: currentFeature === 2 },
                  { icon: "🎨", label: "Design", active: currentFeature === 3 },
                  { icon: "👥", label: "CRM", active: currentFeature === 0 },
                  { icon: "💻", label: "Software", active: currentFeature === 1 },
                  { icon: "💡", label: "IT", active: currentFeature === 2 },
                  { icon: "⚙️", label: "Operations", active: currentFeature === 3 },
                  { icon: "🚀", label: "Product", active: currentFeature === 0 }
                ].map((item, index) => (
                  <motion.div
                    key={index}
                    whileHover={{ scale: 1.05 }}
                    className={`p-4 rounded-xl text-center transition-all duration-300 cursor-pointer ${
                      item.active 
                        ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg' 
                        : 'bg-gray-50 hover:bg-gray-100 text-gray-700'
                    }`}
                  >
                    <div className="text-2xl mb-2">{item.icon}</div>
                    <div className="text-sm font-medium">{item.label}</div>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Animated Features */}
            <div className="grid grid-cols-2 gap-4">
              {features.map((feature, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.6 + index * 0.1 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                  className={`p-6 rounded-2xl transition-all duration-300 cursor-pointer ${
                    currentFeature === index
                      ? 'bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-xl'
                      : 'bg-white/60 backdrop-blur-sm hover:bg-white/80 text-gray-700 shadow-lg'
                  }`}
                >
                  <div className="text-3xl mb-3">{feature.icon}</div>
                  <h4 className="font-bold text-lg mb-2">{feature.title}</h4>
                  <p className="text-sm opacity-90">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Right Side - Mock Dashboard */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.5 }}
            className="relative"
          >
            <div className="bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden">
              {/* Mock Dashboard Header */}
              <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-6">
                <div className="flex items-center justify-between text-white">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                      <span className="text-sm font-bold">B</span>
                    </div>
                    <span className="font-semibold">Project Dashboard</span>
                  </div>
                  <div className="flex space-x-2">
                    <div className="w-3 h-3 bg-white/30 rounded-full"></div>
                    <div className="w-3 h-3 bg-white/30 rounded-full"></div>
                    <div className="w-3 h-3 bg-white/30 rounded-full"></div>
                  </div>
                </div>
              </div>

              {/* Mock Content */}
              <div className="p-6 space-y-4">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={currentFeature}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    transition={{ duration: 0.5 }}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-semibold text-gray-900">
                        {features[currentFeature].title}
                      </h4>
                      <span className="text-2xl">{features[currentFeature].icon}</span>
                    </div>

                    <div className="space-y-3">
                      {[1, 2, 3].map((item) => (
                        <motion.div
                          key={item}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: item * 0.1 }}
                          className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl"
                        >
                          <div className="w-4 h-4 bg-gradient-to-br from-indigo-400 to-purple-500 rounded"></div>
                          <div className="flex-1">
                            <div className="h-2 bg-gray-200 rounded mb-1"></div>
                            <div className="h-2 bg-gray-100 rounded w-2/3"></div>
                          </div>
                          <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                            <span className="text-xs text-green-600">✓</span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            </div>

            {/* Floating Elements */}
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 3, repeat: Infinity }}
              className="absolute -top-4 -right-4 w-16 h-16 bg-gradient-to-br from-yellow-400 to-orange-500 rounded-2xl flex items-center justify-center text-2xl shadow-xl"
            >
              ⚡
            </motion.div>
            <motion.div
              animate={{ y: [0, 10, 0] }}
              transition={{ duration: 4, repeat: Infinity, delay: 1 }}
              className="absolute -bottom-4 -left-4 w-12 h-12 bg-gradient-to-br from-green-400 to-teal-500 rounded-xl flex items-center justify-center text-xl shadow-lg"
            >
              🎯
            </motion.div>
          </motion.div>
        </motion.div>

        {/* Social Proof & Testimonials */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2 }}
          className="mt-20"
        >
          <div className="text-center mb-12">
            <p className="text-gray-600 mb-8">Trusted by innovative teams worldwide</p>
            <div className="flex justify-center items-center space-x-12 opacity-60 mb-16">
              {['🏢 Enterprise', '🔒 Secure', '⚡ Fast', '🚀 Scalable', '🎯 Smart'].map((badge, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 2 + index * 0.1 }}
                  className="text-sm font-medium text-gray-500"
                >
                  {badge}
                </motion.div>
              ))}
            </div>
          </div>

          {/* Testimonials */}
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            {[
              {
                quote: "BroBoard transformed how our team collaborates. The AI suggestions are incredibly accurate!",
                author: "Sarah Chen",
                role: "Product Manager",
                company: "TechCorp"
              },
              {
                quote: "Managing household chores has never been easier. Everyone knows what to do!",
                author: "Mike Johnson",
                role: "Family Organizer",
                company: "Johnson Household"
              },
              {
                quote: "The expense tracking with AI insights saved us $500 last month alone.",
                author: "Alex Rivera",
                role: "Finance Lead",
                company: "StartupXYZ"
              }
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 2.2 + index * 0.1 }}
                className="bg-white/80 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20"
              >
                <div className="text-yellow-500 text-lg mb-3">⭐⭐⭐⭐⭐</div>
                <p className="text-gray-700 mb-4 italic">"{testimonial.quote}"</p>
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-bold">
                    {testimonial.author.charAt(0)}
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">{testimonial.author}</div>
                    <div className="text-sm text-gray-600">{testimonial.role}, {testimonial.company}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Use Cases */}
          <div className="text-center mb-16">
            <motion.h3
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 2.5 }}
              className="text-3xl font-bold text-gray-900 mb-8"
            >
              Perfect for any team structure
            </motion.h3>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                {
                  icon: "🏠",
                  title: "Households",
                  description: "Coordinate chores, expenses, and family schedules effortlessly",
                  benefits: ["Shared calendars", "Chore rotation", "Expense splitting"]
                },
                {
                  icon: "💼",
                  title: "Small Teams",
                  description: "Boost productivity with AI-powered task management",
                  benefits: ["Smart assignments", "Progress tracking", "Team insights"]
                },
                {
                  icon: "🚀",
                  title: "Startups",
                  description: "Scale efficiently with intelligent automation",
                  benefits: ["Resource optimization", "Growth analytics", "Smart budgeting"]
                }
              ].map((useCase, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 2.7 + index * 0.1 }}
                  whileHover={{ scale: 1.05, y: -5 }}
                  className="bg-white/60 backdrop-blur-sm rounded-2xl p-6 shadow-lg border border-white/20 hover:bg-white/80 transition-all duration-300"
                >
                  <div className="text-4xl mb-4">{useCase.icon}</div>
                  <h4 className="font-bold text-xl text-gray-900 mb-3">{useCase.title}</h4>
                  <p className="text-gray-600 mb-4">{useCase.description}</p>
                  <ul className="space-y-2">
                    {useCase.benefits.map((benefit, idx) => (
                      <li key={idx} className="flex items-center text-sm text-gray-700">
                        <span className="text-green-500 mr-2">✓</span>
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </motion.div>
              ))}
            </div>
          </div>
        </motion.div>
      {/* Final CTA */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 3 }}
          className="text-center bg-gradient-to-r from-indigo-600 to-purple-600 rounded-3xl p-12 text-white"
        >
          <h3 className="text-3xl font-bold mb-4">Ready to transform your teamwork?</h3>
          <p className="text-xl mb-8 opacity-90">Join thousands of teams already using BroBoard</p>
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-6">
            <Link to="/register">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-8 py-4 bg-white text-indigo-600 rounded-2xl font-semibold text-lg shadow-xl hover:shadow-2xl transition-all duration-300"
              >
                Start Free Today
              </motion.button>
            </Link>
            <Link to="/login">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-8 py-4 border-2 border-white text-white rounded-2xl font-semibold text-lg hover:bg-white hover:text-indigo-600 transition-all duration-300"
              >
                Sign In
              </motion.button>
            </Link>
          </div>
          <div className="flex items-center justify-center space-x-6 text-sm opacity-80">
            <span>✨ Free forever plan</span>
            <span>•</span>
            <span>🚀 Upgrade anytime</span>
            <span>•</span>
            <span>💳 No credit card required</span>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default LandingPage;