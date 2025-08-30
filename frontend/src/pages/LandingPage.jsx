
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
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6 }}
      className="flex items-center space-x-3"
    >
      <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
        <span className="text-white font-bold text-lg">B</span>
      </div>
      <div>
        <h1 className="text-xl font-bold text-gray-900">BroBoard</h1>
        <p className="text-xs text-gray-500">Where teams thrive together</p>
      </div>
    </motion.div>
  );

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <motion.header 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="relative z-10 px-6 py-4 border-b border-gray-100"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <BroboardLogo />

          <div className="flex items-center space-x-8">
            <motion.nav
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
              className="hidden lg:flex items-center space-x-8"
            >
              <a href="#" className="text-gray-600 hover:text-indigo-600 font-medium transition-colors">Products</a>
              <a href="#" className="text-gray-600 hover:text-indigo-600 font-medium transition-colors">Solutions</a>
              <a href="#" className="text-gray-600 hover:text-indigo-600 font-medium transition-colors">Resources</a>
              <a href="#" className="text-gray-600 hover:text-indigo-600 font-medium transition-colors">Pricing</a>
            </motion.nav>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="flex items-center space-x-4"
            >
              <Link to="/login">
                <button className="px-4 py-2 text-gray-600 hover:text-indigo-600 font-medium transition-colors">
                  Log in
                </button>
              </Link>
              <Link to="/register">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="px-6 py-2.5 bg-indigo-600 text-white rounded-lg font-medium shadow-sm hover:bg-indigo-700 transition-all duration-200"
                >
                  Get Started →
                </motion.button>
              </Link>
            </motion.div>
          </div>
        </div>
      </motion.header>

      {/* Hero Section */}
      <section className="relative px-6 py-20 bg-gradient-to-b from-gray-50 to-white">
        <div className="max-w-4xl mx-auto text-center">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-5xl lg:text-6xl font-bold text-gray-900 mb-6 leading-tight"
          >
            One AI work platform
          </motion.h1>
          <motion.h2
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-5xl lg:text-6xl font-bold mb-8 leading-tight"
          >
            for any kind of{' '}
            <span className="text-indigo-600">teamwork</span>
          </motion.h2>

          <motion.p
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="text-xl text-gray-600 mb-12 max-w-3xl mx-auto leading-relaxed"
          >
            Plan and execute work across projects, teams, and households with a unified, 
            AI-first collaboration suite that adapts to your workflow.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.8 }}
            className="mb-8"
          >
            <Link to="/register">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-8 py-4 bg-indigo-600 text-white rounded-lg font-semibold text-lg shadow-lg hover:bg-indigo-700 transition-all duration-200"
              >
                Get Started →
              </motion.button>
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="flex items-center justify-center space-x-6 text-sm text-gray-500"
          >
            <span className="flex items-center space-x-1">
              <span>✨</span>
              <span>No credit card needed</span>
            </span>
            <span>•</span>
            <span className="flex items-center space-x-1">
              <span>🚀</span>
              <span>Unlimited time on Free plan</span>
            </span>
          </motion.div>
        </div>
      </section>

      {/* Feature Showcase */}
      <section className="px-6 py-20">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left Side - Management Options */}
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.2 }}
              className="space-y-8"
            >
              <div className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100">
                <h3 className="text-2xl font-bold text-gray-900 mb-8">What would you like to manage?</h3>

                <div className="grid grid-cols-3 gap-4 mb-8">
                  {[
                    { icon: "📋", label: "Projects", active: true },
                    { icon: "✅", label: "Tasks", active: false },
                    { icon: "📊", label: "Marketing", active: false },
                    { icon: "🎨", label: "Design", active: false },
                    { icon: "👥", label: "CRM", active: true },
                    { icon: "💻", label: "Software", active: false },
                    { icon: "💡", label: "IT", active: false },
                    { icon: "⚙️", label: "Operations", active: false },
                    { icon: "🚀", label: "Product", active: false }
                  ].map((item, index) => (
                    <motion.div
                      key={index}
                      whileHover={{ scale: 1.05 }}
                      className={`p-4 rounded-xl text-center transition-all duration-300 cursor-pointer ${
                        item.active 
                          ? 'bg-indigo-600 text-white shadow-lg' 
                          : 'bg-gray-50 hover:bg-gray-100 text-gray-700'
                      }`}
                    >
                      <div className="text-2xl mb-2">{item.icon}</div>
                      <div className="text-sm font-medium">{item.label}</div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Feature Cards */}
              <div className="grid grid-cols-2 gap-4">
                {features.map((feature, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.4 + index * 0.1 }}
                    whileHover={{ scale: 1.05, y: -5 }}
                    className={`p-6 rounded-2xl transition-all duration-300 cursor-pointer ${
                      currentFeature === index
                        ? 'bg-indigo-600 text-white shadow-xl'
                        : 'bg-white hover:bg-gray-50 text-gray-700 shadow-lg border border-gray-100'
                    }`}
                  >
                    <div className="text-3xl mb-3">{feature.icon}</div>
                    <h4 className="font-bold text-lg mb-2">{feature.title}</h4>
                    <p className="text-sm opacity-90">{feature.desc}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            {/* Right Side - Mock Dashboard */}
            <motion.div
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 1.3 }}
              className="relative"
            >
              <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">
                {/* Dashboard Header */}
                <div className="bg-indigo-600 p-6">
                  <div className="flex items-center justify-between text-white">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                        <span className="text-sm font-bold">B</span>
                      </div>
                      <span className="font-semibold">Project Dashboard</span>
                    </div>
                    <div className="w-6 h-6 bg-yellow-400 rounded-lg flex items-center justify-center">
                      <span className="text-sm">⚡</span>
                    </div>
                  </div>
                </div>

                {/* Dashboard Content */}
                <div className="p-6">
                  <div className="mb-6">
                    <h4 className="font-semibold text-gray-900 mb-4">Smart Goals</h4>
                    <div className="space-y-3">
                      {[1, 2, 3, 4].map((item) => (
                        <motion.div
                          key={item}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: 1.5 + item * 0.1 }}
                          className="flex items-center space-x-3 p-3 bg-gray-50 rounded-xl"
                        >
                          <div className="w-4 h-4 bg-indigo-600 rounded"></div>
                          <div className="flex-1">
                            <div className="h-3 bg-gray-200 rounded mb-1"></div>
                            <div className="h-2 bg-gray-100 rounded w-2/3"></div>
                          </div>
                          <div className="w-6 h-6 bg-green-100 rounded-full flex items-center justify-center">
                            <span className="text-xs text-green-600">✓</span>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-center p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center space-x-2 text-green-600">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      <span className="text-sm font-medium">All tasks on track</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Trust Indicators */}
      <section className="px-6 py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2 }}
            className="text-center mb-12"
          >
            <p className="text-gray-600 mb-8">Trusted by innovative teams worldwide</p>
            <div className="flex justify-center items-center space-x-8 text-sm text-gray-500">
              {['🏢 Enterprise', '🔒 Secure', '⚡ Fast', '🚀 Scalable', '🎯 Smart'].map((badge, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 2 + index * 0.1 }}
                  className="font-medium"
                >
                  {badge}
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Testimonials */}
          <div className="grid md:grid-cols-3 gap-8 mb-16">
            {[
              {
                quote: "BroBoard transformed how our team collaborates. The AI suggestions are incredibly accurate!",
                author: "Sarah Chen",
                role: "Product Manager",
                company: "TechCorp",
                avatar: "S"
              },
              {
                quote: "Managing household chores has never been easier. Everyone knows what to do!",
                author: "Mike Johnson",
                role: "Family Organizer", 
                company: "Johnson Household",
                avatar: "M"
              },
              {
                quote: "The expense tracking with AI insights saved us $500 last month alone.",
                author: "Alex Rivera",
                role: "Finance Lead",
                company: "StartupXYZ",
                avatar: "A"
              }
            ].map((testimonial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 2.2 + index * 0.1 }}
                className="bg-white rounded-2xl p-6 shadow-lg border border-gray-100"
              >
                <div className="text-yellow-500 text-lg mb-4">⭐⭐⭐⭐⭐</div>
                <p className="text-gray-700 mb-6 italic">"{testimonial.quote}"</p>
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <div className="font-semibold text-gray-900">{testimonial.author}</div>
                    <div className="text-sm text-gray-600">{testimonial.role}, {testimonial.company}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="px-6 py-20">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.5 }}
            className="text-center mb-16"
          >
            <h3 className="text-4xl font-bold text-gray-900 mb-4">Perfect for any team structure</h3>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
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
                className="bg-white rounded-2xl p-8 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300"
              >
                <div className="text-4xl mb-6">{useCase.icon}</div>
                <h4 className="font-bold text-xl text-gray-900 mb-4">{useCase.title}</h4>
                <p className="text-gray-600 mb-6">{useCase.description}</p>
                <ul className="space-y-3">
                  {useCase.benefits.map((benefit, idx) => (
                    <li key={idx} className="flex items-center text-sm text-gray-700">
                      <span className="text-green-500 mr-3">✓</span>
                      {benefit}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-6 py-20">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 3 }}
          className="max-w-4xl mx-auto text-center bg-indigo-600 rounded-3xl p-12 text-white"
        >
          <h3 className="text-3xl font-bold mb-4">Ready to transform your teamwork?</h3>
          <p className="text-xl mb-8 opacity-90">Join thousands of teams already using BroBoard</p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-8">
            <Link to="/register">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-8 py-4 bg-white text-indigo-600 rounded-xl font-semibold text-lg shadow-lg hover:shadow-xl transition-all duration-200"
              >
                Start Free Today
              </motion.button>
            </Link>
            <Link to="/login">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                className="px-8 py-4 border-2 border-white text-white rounded-xl font-semibold text-lg hover:bg-white hover:text-indigo-600 transition-all duration-200"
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
      </section>
    </div>
  );
};

export default LandingPage;
