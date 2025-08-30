
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence, useAnimation } from 'framer-motion';
import { Link } from 'react-router-dom';

const LandingPage = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [currentDemo, setCurrentDemo] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [activeAiDemo, setActiveAiDemo] = useState('scheduling');
  const [aiProgress, setAiProgress] = useState(0);
  const [isAiRunning, setIsAiRunning] = useState(false);
  const [metrics, setMetrics] = useState({
    tasksProcessed: 0,
    efficiency: 0,
    timeSaved: 0,
    conflicts: 0
  });

  // Initialize theme
  useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
      setIsDarkMode(savedTheme === 'dark');
    } else {
      setIsDarkMode(window.matchMedia('(prefers-color-scheme: dark)').matches);
    }
    setIsVisible(true);
  }, []);

  // Apply theme
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkMode);
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
  }, [isDarkMode]);

  // AI Demos with animations
  const aiDemos = [
    {
      id: 'scheduling',
      title: 'AI Task Scheduler',
      icon: '🧠',
      description: 'Neural networks optimize task distribution',
      steps: [
        'Analyzing team availability...',
        'Processing task complexity...',
        'Optimizing distribution...',
        'Tasks scheduled perfectly!'
      ]
    },
    {
      id: 'expenses',
      title: 'Smart Expense AI',
      icon: '💰',
      description: 'ML algorithms ensure fair splitting',
      steps: [
        'Scanning expense data...',
        'Calculating fair distribution...',
        'Applying fairness algorithms...',
        'Perfect split calculated!'
      ]
    },
    {
      id: 'conflicts',
      title: 'LLM Conflict Resolution',
      icon: '🤝',
      description: 'AI mediates and resolves disputes',
      steps: [
        'Understanding conflict context...',
        'Generating solutions...',
        'Analyzing emotional intelligence...',
        'Harmony restored!'
      ]
    },
    {
      id: 'predictions',
      title: 'Predictive Analytics',
      icon: '📊',
      description: 'Future insights with deep learning',
      steps: [
        'Collecting behavioral patterns...',
        'Running prediction models...',
        'Generating future insights...',
        'Predictions ready!'
      ]
    }
  ];

  // Animate metrics
  useEffect(() => {
    const interval = setInterval(() => {
      setMetrics(prev => ({
        tasksProcessed: Math.min(prev.tasksProcessed + Math.random() * 50, 9847),
        efficiency: Math.min(prev.efficiency + Math.random() * 2, 94.7),
        timeSaved: Math.min(prev.timeSaved + Math.random() * 10, 1250),
        conflicts: Math.min(prev.conflicts + Math.random() * 5, 156)
      }));
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  // Auto-rotate AI demos
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentDemo(prev => (prev + 1) % aiDemos.length);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Run AI Demo Animation
  const runAiDemo = (demoId) => {
    setActiveAiDemo(demoId);
    setIsAiRunning(true);
    setAiProgress(0);

    const demo = aiDemos.find(d => d.id === demoId);
    let stepIndex = 0;

    const interval = setInterval(() => {
      setAiProgress(prev => {
        const newProgress = prev + 25;
        if (newProgress >= 100) {
          clearInterval(interval);
          setTimeout(() => setIsAiRunning(false), 1000);
        }
        return newProgress;
      });
      stepIndex++;
    }, 800);
  };

  const ThemeToggle = () => (
    <motion.button
      onClick={() => setIsDarkMode(!isDarkMode)}
      className={`fixed top-6 right-6 z-50 p-4 rounded-full transition-all duration-300 ${
        isDarkMode 
          ? 'bg-yellow-400 text-gray-900 shadow-2xl shadow-yellow-400/25' 
          : 'bg-gray-800 text-yellow-400 shadow-2xl shadow-gray-800/25'
      } hover:scale-110 backdrop-blur-md`}
      whileHover={{ scale: 1.1, rotate: 180 }}
      whileTap={{ scale: 0.95 }}
    >
      <motion.span
        animate={{ rotate: isDarkMode ? 360 : 0 }}
        transition={{ duration: 0.5 }}
        className="text-2xl"
      >
        {isDarkMode ? '☀️' : '🌙'}
      </motion.span>
    </motion.button>
  );

  if (!isVisible) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-20 h-20 border-4 border-blue-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-all duration-700 ${
      isDarkMode ? 'dark bg-gray-900 text-white' : 'bg-white text-gray-900'
    }`}>
      <ThemeToggle />
      
      {/* Enhanced Navigation */}
      <motion.nav 
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className={`fixed top-0 w-full z-40 backdrop-blur-md transition-all duration-500 ${
          isDarkMode 
            ? 'bg-gray-900/90 border-gray-700/50' 
            : 'bg-white/90 border-gray-200/50'
        } border-b shadow-lg`}
      >
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <motion.div 
              className="flex items-center space-x-4"
              whileHover={{ scale: 1.05 }}
              transition={{ type: "spring", stiffness: 300 }}
            >
              <motion.div 
                className="w-12 h-12 bg-gradient-to-r from-blue-500 via-purple-600 to-pink-500 rounded-xl flex items-center justify-center"
                animate={{ 
                  boxShadow: ["0 0 20px rgba(59, 130, 246, 0.5)", "0 0 30px rgba(168, 85, 247, 0.7)", "0 0 20px rgba(59, 130, 246, 0.5)"]
                }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <span className="text-white font-bold text-xl">B</span>
              </motion.div>
              <div>
                <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-500 via-purple-600 to-pink-500 bg-clip-text text-transparent">
                  BroBoard
                </h1>
                <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                  AI-Powered Team Intelligence
                </p>
              </div>
            </motion.div>

            <div className="hidden md:flex items-center space-x-8">
              {['Features', 'AI Demos', 'Pricing', 'Enterprise'].map((item, index) => (
                <motion.a
                  key={item}
                  href={`#${item.toLowerCase().replace(' ', '-')}`}
                  className={`text-sm font-medium transition-all duration-300 relative ${
                    isDarkMode 
                      ? 'text-gray-300 hover:text-white' 
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                  whileHover={{ scale: 1.05 }}
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  {item}
                  <motion.div
                    className="absolute -bottom-1 left-0 w-0 h-0.5 bg-gradient-to-r from-blue-500 to-purple-600"
                    whileHover={{ width: "100%" }}
                    transition={{ duration: 0.3 }}
                  />
                </motion.a>
              ))}
            </div>

            <div className="flex items-center space-x-4">
              <Link 
                to="/login"
                className={`text-sm font-medium transition-all duration-300 hover:scale-105 ${
                  isDarkMode 
                    ? 'text-gray-300 hover:text-white' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Sign In
              </Link>
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <Link
                  to="/register"
                  className="bg-gradient-to-r from-blue-500 via-purple-600 to-pink-500 text-white px-6 py-3 rounded-xl text-sm font-medium shadow-xl hover:shadow-2xl transition-all duration-300 backdrop-blur-sm"
                >
                  🚀 Get Started Free
                </Link>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.nav>

      {/* Hero Section with AI Animation */}
      <section className="pt-32 pb-20 px-6 relative overflow-hidden">
        <div className="max-w-7xl mx-auto">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            {/* Left - Hero Content */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8 }}
              className="text-center lg:text-left"
            >
              <motion.h1 
                className="text-6xl md:text-7xl lg:text-8xl font-bold mb-8 leading-tight"
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.2 }}
              >
                <motion.span
                  className="block bg-gradient-to-r from-blue-500 via-purple-600 to-pink-500 bg-clip-text text-transparent"
                  animate={{ 
                    backgroundSize: ["100% 100%", "150% 150%", "100% 100%"],
                  }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  The Future
                </motion.span>
                <motion.span
                  className={`block ${isDarkMode ? 'text-white' : 'text-gray-900'}`}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5, type: "spring" }}
                >
                  of Teamwork
                </motion.span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 }}
                className={`text-xl md:text-2xl mb-12 leading-relaxed ${
                  isDarkMode ? 'text-gray-300' : 'text-gray-600'
                }`}
              >
                Revolutionize productivity with{' '}
                <motion.span
                  className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-purple-600 font-bold"
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  AI agents
                </motion.span>
                , neural networks, and LLM intelligence that work 24/7 to supercharge your team.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.9 }}
                className="flex flex-col sm:flex-row items-center lg:items-start lg:justify-start justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-12"
              >
                <motion.div 
                  whileHover={{ scale: 1.05, boxShadow: "0 20px 40px rgba(59, 130, 246, 0.3)" }} 
                  whileTap={{ scale: 0.95 }}
                >
                  <Link
                    to="/register"
                    className="bg-gradient-to-r from-blue-500 via-purple-600 to-pink-500 text-white px-10 py-4 rounded-2xl text-lg font-bold shadow-2xl hover:shadow-blue-500/25 transition-all duration-300 flex items-center space-x-3 backdrop-blur-sm"
                  >
                    <span>🚀 Start Free Trial</span>
                    <motion.span
                      animate={{ x: [0, 5, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      →
                    </motion.span>
                  </Link>
                </motion.div>
                
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => runAiDemo('scheduling')}
                  className={`px-10 py-4 rounded-2xl text-lg font-bold border-2 transition-all duration-300 backdrop-blur-sm ${
                    isDarkMode
                      ? 'border-gray-600 text-gray-300 hover:border-gray-400 hover:bg-gray-800/30'
                      : 'border-gray-300 text-gray-700 hover:border-gray-500 hover:bg-gray-50/30'
                  }`}
                >
                  🎬 Watch AI Demo
                </motion.button>
              </motion.div>

              {/* Real-time Metrics */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.1 }}
                className="grid grid-cols-2 md:grid-cols-4 gap-4"
              >
                {[
                  { label: 'Tasks Processed', value: Math.floor(metrics.tasksProcessed), suffix: '+' },
                  { label: 'Efficiency', value: metrics.efficiency.toFixed(1), suffix: '%' },
                  { label: 'Hours Saved', value: Math.floor(metrics.timeSaved), suffix: 'h' },
                  { label: 'Conflicts Resolved', value: Math.floor(metrics.conflicts), suffix: '+' }
                ].map((stat, index) => (
                  <motion.div
                    key={stat.label}
                    className={`text-center p-4 rounded-xl ${
                      isDarkMode ? 'bg-gray-800/50' : 'bg-gray-50/50'
                    } backdrop-blur-sm border ${
                      isDarkMode ? 'border-gray-700' : 'border-gray-200'
                    }`}
                    whileHover={{ y: -5, scale: 1.05 }}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 1.3 + index * 0.1 }}
                  >
                    <motion.div
                      className="text-2xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent"
                      animate={{ scale: [1, 1.1, 1] }}
                      transition={{ duration: 2, repeat: Infinity, delay: index * 0.5 }}
                    >
                      {stat.value}{stat.suffix}
                    </motion.div>
                    <div className={`text-xs font-medium ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                      {stat.label}
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>

            {/* Right - AI Demo Visualization */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="relative"
            >
              <div className={`p-8 rounded-3xl ${
                isDarkMode ? 'bg-gray-800/50' : 'bg-gray-50/50'
              } backdrop-blur-sm border ${
                isDarkMode ? 'border-gray-700' : 'border-gray-200'
              } shadow-2xl relative overflow-hidden`}>
                
                {/* Neural Network Animation Background */}
                <div className="absolute inset-0 overflow-hidden">
                  {[...Array(15)].map((_, i) => (
                    <motion.div
                      key={i}
                      className={`absolute w-1 h-1 rounded-full ${
                        isDarkMode ? 'bg-blue-400/30' : 'bg-blue-500/20'
                      }`}
                      animate={{
                        x: [0, Math.random() * 400],
                        y: [0, Math.random() * 300],
                        opacity: [0, 1, 0],
                      }}
                      transition={{
                        duration: Math.random() * 3 + 2,
                        repeat: Infinity,
                        delay: Math.random() * 2,
                      }}
                      style={{
                        left: Math.random() * 100 + '%',
                        top: Math.random() * 100 + '%',
                      }}
                    />
                  ))}
                </div>

                <div className="relative z-10">
                  <h3 className="text-2xl font-bold mb-6 flex items-center space-x-3">
                    <motion.span
                      animate={{ rotate: [0, 360] }}
                      transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                      className="text-3xl"
                    >
                      🧠
                    </motion.span>
                    <span>AI Intelligence Center</span>
                  </h3>

                  {/* AI Demo Selector */}
                  <div className="grid grid-cols-2 gap-3 mb-8">
                    {aiDemos.map((demo, index) => (
                      <motion.button
                        key={demo.id}
                        onClick={() => runAiDemo(demo.id)}
                        className={`p-4 rounded-xl text-left transition-all duration-300 ${
                          activeAiDemo === demo.id
                            ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white shadow-lg'
                            : isDarkMode
                              ? 'bg-gray-700/50 text-gray-300 hover:bg-gray-700'
                              : 'bg-white/50 text-gray-700 hover:bg-white'
                        } border ${
                          isDarkMode ? 'border-gray-600' : 'border-gray-200'
                        }`}
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.1 }}
                      >
                        <div className="text-2xl mb-2">{demo.icon}</div>
                        <div className="font-semibold text-sm">{demo.title}</div>
                        <div className="text-xs opacity-80">{demo.description}</div>
                      </motion.button>
                    ))}
                  </div>

                  {/* AI Process Visualization */}
                  <AnimatePresence mode="wait">
                    {isAiRunning && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.8 }}
                        className={`p-6 rounded-2xl ${
                          isDarkMode ? 'bg-gray-700/50' : 'bg-white/70'
                        } border ${
                          isDarkMode ? 'border-gray-600' : 'border-gray-200'
                        }`}
                      >
                        <div className="flex items-center space-x-3 mb-4">
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full"
                          />
                          <span className="font-semibold">AI Processing...</span>
                        </div>
                        
                        <div className={`w-full h-2 rounded-full mb-4 ${
                          isDarkMode ? 'bg-gray-600' : 'bg-gray-200'
                        }`}>
                          <motion.div
                            className="h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full"
                            initial={{ width: "0%" }}
                            animate={{ width: `${aiProgress}%` }}
                            transition={{ duration: 0.5 }}
                          />
                        </div>

                        <div className="text-sm font-medium">
                          {aiDemos.find(d => d.id === activeAiDemo)?.steps[Math.floor(aiProgress / 25)] || "Initializing..."}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Live AI Status */}
                  <div className="mt-6 grid grid-cols-1 gap-3">
                    {[
                      { icon: '⚡', label: 'Neural Networks', status: 'Active', color: 'green' },
                      { icon: '🤖', label: 'LLM Agents', status: 'Learning', color: 'blue' },
                      { icon: '📊', label: 'Predictive Models', status: 'Optimizing', color: 'purple' },
                      { icon: '🔄', label: 'Auto-Sync', status: 'Real-time', color: 'orange' }
                    ].map((item, index) => (
                      <motion.div
                        key={item.label}
                        className="flex items-center justify-between p-3 rounded-lg bg-gradient-to-r from-transparent to-transparent hover:from-blue-500/10 hover:to-purple-600/10 transition-all duration-300"
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 1.5 + index * 0.1 }}
                        whileHover={{ x: 5 }}
                      >
                        <div className="flex items-center space-x-3">
                          <span className="text-xl">{item.icon}</span>
                          <span className="font-medium">{item.label}</span>
                        </div>
                        <motion.div
                          className={`px-3 py-1 rounded-full text-xs font-bold ${
                            item.color === 'green' ? 'bg-green-500/20 text-green-400' :
                            item.color === 'blue' ? 'bg-blue-500/20 text-blue-400' :
                            item.color === 'purple' ? 'bg-purple-500/20 text-purple-400' :
                            'bg-orange-500/20 text-orange-400'
                          }`}
                          animate={{ scale: [1, 1.1, 1] }}
                          transition={{ duration: 2, repeat: Infinity, delay: index * 0.5 }}
                        >
                          {item.status}
                        </motion.div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* AI Demonstrations Section */}
      <section id="ai-demos" className={`py-20 px-6 ${isDarkMode ? 'bg-gray-800/30' : 'bg-gray-50/30'}`}>
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-5xl md:text-6xl font-bold mb-6">
              <span className="bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 bg-clip-text text-transparent">
                AI in Action
              </span>
            </h2>
            <p className={`text-xl max-w-4xl mx-auto leading-relaxed ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
              Experience the power of artificial intelligence transforming team collaboration in real-time
            </p>
          </motion.div>

          <div className="grid lg:grid-cols-2 gap-12">
            {/* Interactive Demo Controls */}
            <motion.div
              initial={{ opacity: 0, x: -50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="space-y-6"
            >
              <h3 className="text-2xl font-bold mb-6">Interactive AI Demonstrations</h3>
              
              {aiDemos.map((demo, index) => (
                <motion.div
                  key={demo.id}
                  className={`p-6 rounded-2xl cursor-pointer transition-all duration-300 ${
                    activeAiDemo === demo.id
                      ? 'bg-gradient-to-r from-blue-500/20 to-purple-600/20 border-2 border-blue-500/50'
                      : isDarkMode
                        ? 'bg-gray-800/50 border border-gray-700 hover:bg-gray-800/70'
                        : 'bg-white/50 border border-gray-200 hover:bg-white/70'
                  } backdrop-blur-sm shadow-xl`}
                  onClick={() => runAiDemo(demo.id)}
                  whileHover={{ scale: 1.02, y: -5 }}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="flex items-center space-x-4 mb-4">
                    <motion.div
                      className="text-4xl"
                      animate={{ 
                        scale: activeAiDemo === demo.id ? [1, 1.2, 1] : 1,
                        rotate: activeAiDemo === demo.id ? [0, 10, -10, 0] : 0
                      }}
                      transition={{ duration: 1, repeat: activeAiDemo === demo.id ? Infinity : 0 }}
                    >
                      {demo.icon}
                    </motion.div>
                    <div>
                      <h4 className="text-xl font-bold">{demo.title}</h4>
                      <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                        {demo.description}
                      </p>
                    </div>
                  </div>
                  
                  {activeAiDemo === demo.id && isAiRunning && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="space-y-2"
                    >
                      {demo.steps.map((step, stepIndex) => (
                        <motion.div
                          key={stepIndex}
                          className={`flex items-center space-x-3 p-2 rounded-lg ${
                            stepIndex <= Math.floor(aiProgress / 25)
                              ? 'bg-green-500/20 text-green-400'
                              : isDarkMode ? 'bg-gray-700/50 text-gray-500' : 'bg-gray-200/50 text-gray-500'
                          }`}
                          initial={{ opacity: 0, x: -20 }}
                          animate={{ 
                            opacity: stepIndex <= Math.floor(aiProgress / 25) ? 1 : 0.5,
                            x: 0
                          }}
                          transition={{ delay: stepIndex * 0.8 }}
                        >
                          <motion.div
                            animate={{ 
                              scale: stepIndex === Math.floor(aiProgress / 25) ? [1, 1.2, 1] : 1
                            }}
                            transition={{ duration: 0.5, repeat: Infinity }}
                          >
                            {stepIndex <= Math.floor(aiProgress / 25) ? '✅' : '⏳'}
                          </motion.div>
                          <span className="text-sm font-medium">{step}</span>
                        </motion.div>
                      ))}
                    </motion.div>
                  )}
                </motion.div>
              ))}
            </motion.div>

            {/* Live AI Visualization */}
            <motion.div
              initial={{ opacity: 0, x: 50 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className={`p-8 rounded-3xl ${
                isDarkMode ? 'bg-gray-800/50' : 'bg-white/50'
              } backdrop-blur-sm border ${
                isDarkMode ? 'border-gray-700' : 'border-gray-200'
              } shadow-2xl relative overflow-hidden`}
            >
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 via-purple-600/5 to-pink-500/5"></div>
              
              <div className="relative">
                <h3 className="text-2xl font-bold mb-8 flex items-center space-x-3">
                  <motion.span
                    animate={{ rotate: [0, 360] }}
                    transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                  >
                    ⚙️
                  </motion.span>
                  <span>Live AI Dashboard</span>
                </h3>

                {/* Neural Network Visualization */}
                <div className="mb-8">
                  <h4 className="text-lg font-semibold mb-4">Neural Network Activity</h4>
                  <div className="grid grid-cols-3 gap-4">
                    {[...Array(9)].map((_, i) => (
                      <motion.div
                        key={i}
                        className={`w-12 h-12 rounded-full ${
                          isDarkMode ? 'bg-blue-500/20' : 'bg-blue-500/10'
                        } flex items-center justify-center`}
                        animate={{
                          scale: [1, 1.2, 1],
                          backgroundColor: [
                            isDarkMode ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.1)',
                            isDarkMode ? 'rgba(168, 85, 247, 0.3)' : 'rgba(168, 85, 247, 0.2)',
                            isDarkMode ? 'rgba(59, 130, 246, 0.2)' : 'rgba(59, 130, 246, 0.1)'
                          ]
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          delay: i * 0.2,
                        }}
                      >
                        <motion.div
                          className="w-2 h-2 bg-blue-500 rounded-full"
                          animate={{ opacity: [0.3, 1, 0.3] }}
                          transition={{ duration: 1, repeat: Infinity, delay: i * 0.1 }}
                        />
                      </motion.div>
                    ))}
                  </div>
                </div>

                {/* Real-time Processing */}
                <div className="space-y-4">
                  <h4 className="text-lg font-semibold">Live Processing Queue</h4>
                  {[
                    { task: 'Optimizing task distribution', progress: 89, icon: '🎯' },
                    { task: 'Analyzing expense patterns', progress: 67, icon: '💰' },
                    { task: 'Generating smart suggestions', progress: 92, icon: '🧠' },
                    { task: 'Predicting team performance', progress: 45, icon: '📈' }
                  ].map((item, index) => (
                    <motion.div
                      key={item.task}
                      className={`p-4 rounded-xl ${
                        isDarkMode ? 'bg-gray-700/30' : 'bg-gray-100/50'
                      }`}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.2 }}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center space-x-2">
                          <span className="text-lg">{item.icon}</span>
                          <span className="font-medium text-sm">{item.task}</span>
                        </div>
                        <span className="text-sm font-bold text-blue-500">{item.progress}%</span>
                      </div>
                      <div className={`w-full h-1.5 rounded-full ${
                        isDarkMode ? 'bg-gray-600' : 'bg-gray-200'
                      }`}>
                        <motion.div
                          className="h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full"
                          initial={{ width: "0%" }}
                          animate={{ width: `${item.progress}%` }}
                          transition={{ duration: 2, delay: index * 0.3 }}
                        />
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-5xl md:text-6xl font-bold mb-6">
              <span className="bg-gradient-to-r from-green-500 via-blue-500 to-purple-600 bg-clip-text text-transparent">
                World-Class Features
              </span>
            </h2>
            <p className={`text-xl max-w-4xl mx-auto ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
              Enterprise-grade AI tools that transform how teams collaborate
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: '🧠',
                title: 'Neural Task Intelligence',
                description: 'Deep learning algorithms automatically categorize, prioritize, and assign tasks based on team patterns and individual strengths.',
                features: ['Smart Auto-Assignment', 'Complexity Analysis', 'Performance Prediction']
              },
              {
                icon: '💰',
                title: 'AI Expense Management',
                description: 'Machine learning ensures fair expense splitting while detecting patterns and suggesting optimizations.',
                features: ['Fair Split Algorithms', 'Spending Analysis', 'Budget Predictions']
              },
              {
                icon: '🤝',
                title: 'LLM Conflict Resolution',
                description: 'Advanced language models mediate disputes, suggest compromises, and maintain team harmony.',
                features: ['Automated Mediation', 'Emotional Intelligence', 'Solution Generation']
              },
              {
                icon: '📊',
                title: 'Predictive Analytics',
                description: 'AI forecasts team performance, identifies bottlenecks, and suggests proactive improvements.',
                features: ['Performance Forecasting', 'Bottleneck Detection', 'Trend Analysis']
              },
              {
                icon: '⚡',
                title: 'Smart Automation',
                description: 'Intelligent automation learns from your team\'s behavior to streamline repetitive processes.',
                features: ['Workflow Automation', 'Smart Reminders', 'Process Optimization']
              },
              {
                icon: '🔄',
                title: 'Real-time Sync',
                description: 'Advanced synchronization ensures everyone stays updated with lightning-fast real-time collaboration.',
                features: ['Instant Updates', 'Conflict Resolution', 'Offline Support']
              }
            ].map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 100 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -10, scale: 1.03 }}
                className={`group p-8 rounded-3xl transition-all duration-500 ${
                  isDarkMode
                    ? 'bg-gray-800/50 border border-gray-700 hover:bg-gray-800/70 hover:border-gray-600'
                    : 'bg-white/50 border border-gray-200 hover:bg-white/80 hover:border-gray-300'
                } backdrop-blur-sm shadow-xl hover:shadow-2xl`}
              >
                <motion.div
                  className="text-5xl mb-6"
                  whileHover={{ scale: 1.2, rotate: 5 }}
                  transition={{ type: "spring", stiffness: 300 }}
                >
                  {feature.icon}
                </motion.div>
                
                <h3 className="text-2xl font-bold mb-4 group-hover:text-blue-500 transition-colors duration-300">
                  {feature.title}
                </h3>
                
                <p className={`text-base mb-6 leading-relaxed ${
                  isDarkMode ? 'text-gray-300' : 'text-gray-600'
                }`}>
                  {feature.description}
                </p>

                <div className="space-y-2">
                  {feature.features.map((feat, featIndex) => (
                    <motion.div
                      key={feat}
                      className="flex items-center space-x-2"
                      initial={{ opacity: 0, x: -20 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 + featIndex * 0.05 }}
                    >
                      <div className="w-2 h-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full"></div>
                      <span className={`text-sm font-medium ${
                        isDarkMode ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        {feat}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Enhanced CTA Section */}
      <section className="py-20 px-6 relative">
        <div className="max-w-6xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ type: "spring", stiffness: 100 }}
          >
            <h2 className="text-5xl md:text-6xl font-bold mb-8">
              <span className="bg-gradient-to-r from-yellow-400 via-pink-500 to-purple-600 bg-clip-text text-transparent">
                Ready to Experience AI Magic?
              </span>
            </h2>
            
            <motion.p
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
              className={`text-2xl mb-12 max-w-4xl mx-auto leading-relaxed ${
                isDarkMode ? 'text-gray-300' : 'text-gray-600'
              }`}
            >
              Join <motion.span
                className="font-bold text-blue-500"
                animate={{ scale: [1, 1.1, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                50,000+ teams
              </motion.span> already using AI to work smarter, faster, and better together.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.5 }}
              className="flex flex-col sm:flex-row items-center justify-center space-y-6 sm:space-y-0 sm:space-x-8"
            >
              <motion.div 
                whileHover={{ 
                  scale: 1.05, 
                  boxShadow: "0 25px 50px rgba(59, 130, 246, 0.4)" 
                }} 
                whileTap={{ scale: 0.95 }}
              >
                <Link
                  to="/register"
                  className="group bg-gradient-to-r from-blue-500 via-purple-600 to-pink-500 text-white px-12 py-5 rounded-2xl text-xl font-bold shadow-2xl hover:shadow-blue-500/25 transition-all duration-300 flex items-center space-x-4 backdrop-blur-sm"
                >
                  <motion.span
                    animate={{ rotate: [0, 360] }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                  >
                    🚀
                  </motion.span>
                  <span>Start Your AI Journey</span>
                  <motion.span
                    animate={{ x: [0, 5, 0] }}
                    transition={{ duration: 1, repeat: Infinity }}
                    className="group-hover:translate-x-2 transition-transform"
                  >
                    →
                  </motion.span>
                </Link>
              </motion.div>
              
              <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                <button 
                  onClick={() => runAiDemo('scheduling')}
                  className={`px-12 py-5 rounded-2xl text-xl font-bold border-2 transition-all duration-300 backdrop-blur-sm ${
                    isDarkMode
                      ? 'border-gray-600 text-gray-300 hover:border-gray-400 hover:bg-gray-800/50'
                      : 'border-gray-300 text-gray-700 hover:border-gray-500 hover:bg-gray-50/50'
                  } flex items-center space-x-3`}
                >
                  <span>🎬</span>
                  <span>Watch AI Demo</span>
                </button>
              </motion.div>
            </motion.div>

            {/* Trust Indicators */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.7 }}
              className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-8"
            >
              {[
                { icon: '🔒', title: 'Enterprise Security', desc: 'SOC 2 Type II Certified' },
                { icon: '⚡', title: '99.9% Uptime', desc: 'Always Available AI' },
                { icon: '🌍', title: 'Global Scale', desc: 'Used in 100+ Countries' }
              ].map((trust, index) => (
                <motion.div
                  key={trust.title}
                  className={`p-6 rounded-2xl ${
                    isDarkMode ? 'bg-gray-800/30' : 'bg-gray-50/30'
                  } backdrop-blur-sm`}
                  whileHover={{ scale: 1.05 }}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <div className="text-3xl mb-3">{trust.icon}</div>
                  <h4 className="font-bold mb-1">{trust.title}</h4>
                  <p className={`text-sm ${isDarkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                    {trust.desc}
                  </p>
                </motion.div>
              ))}
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Floating Particles Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {[...Array(50)].map((_, i) => (
          <motion.div
            key={i}
            className={`absolute rounded-full ${
              isDarkMode 
                ? 'bg-gradient-to-r from-blue-400/10 to-purple-500/10' 
                : 'bg-gradient-to-r from-blue-500/5 to-purple-600/5'
            }`}
            style={{
              width: Math.random() * 6 + 2,
              height: Math.random() * 6 + 2,
            }}
            initial={{
              x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1200),
              y: Math.random() * (typeof window !== 'undefined' ? window.innerHeight : 800),
            }}
            animate={{
              x: Math.random() * (typeof window !== 'undefined' ? window.innerWidth : 1200),
              y: Math.random() * (typeof window !== 'undefined' ? window.innerHeight : 800),
              scale: [1, 1.5, 1],
              opacity: [0.3, 0.8, 0.3],
            }}
            transition={{
              duration: Math.random() * 15 + 10,
              repeat: Infinity,
              ease: 'linear',
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default LandingPage;
