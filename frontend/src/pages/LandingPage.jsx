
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
  const [robotAction, setRobotAction] = useState('idle');
  const [currentStep, setCurrentStep] = useState(0);
  const [aiThoughts, setAiThoughts] = useState('');
  const [processedTasks, setProcessedTasks] = useState([]);
  const [expenseData, setExpenseData] = useState([]);
  const [assignmentResults, setAssignmentResults] = useState([]);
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

  // AI Robot Demonstrations
  const aiDemos = [
    {
      id: 'scheduling',
      title: 'AI Task Scheduler',
      icon: '🤖',
      description: 'Watch AI optimize task distribution in real-time',
      robotActions: [
        { action: 'scanning', thought: 'Scanning team availability...', duration: 2000 },
        { action: 'processing', thought: 'Analyzing task complexity...', duration: 2500 },
        { action: 'optimizing', thought: 'Optimizing assignments...', duration: 2000 },
        { action: 'completed', thought: 'Perfect schedule created!', duration: 1500 }
      ],
      tasks: [
        { name: 'Kitchen Cleaning', complexity: 'medium', assignedTo: 'Sarah', match: '95%' },
        { name: 'Grocery Shopping', complexity: 'low', assignedTo: 'Mike', match: '92%' },
        { name: 'Laundry', complexity: 'low', assignedTo: 'Alex', match: '88%' },
        { name: 'Meal Prep', complexity: 'high', assignedTo: 'Emma', match: '97%' }
      ]
    },
    {
      id: 'expenses',
      title: 'Smart Expense AI',
      icon: '💰',
      description: 'AI analyzes and splits expenses intelligently',
      robotActions: [
        { action: 'scanning', thought: 'Processing expense receipts...', duration: 2000 },
        { action: 'categorizing', thought: 'Categorizing transactions...', duration: 2200 },
        { action: 'calculating', thought: 'Calculating fair splits...', duration: 1800 },
        { action: 'completed', thought: 'Fair distribution calculated!', duration: 1500 }
      ],
      expenses: [
        { item: 'Groceries', amount: '$127.50', category: 'Food', split: '$31.88 each' },
        { item: 'Utilities', amount: '$89.20', category: 'Bills', split: '$22.30 each' },
        { item: 'Entertainment', amount: '$65.00', category: 'Fun', split: '$16.25 each' },
        { item: 'Cleaning Supplies', amount: '$43.75', category: 'Household', split: '$10.94 each' }
      ]
    },
    {
      id: 'analysis',
      title: 'Predictive Analytics',
      icon: '📊',
      description: 'AI predicts patterns and optimizes efficiency',
      robotActions: [
        { action: 'analyzing', thought: 'Analyzing behavioral patterns...', duration: 2200 },
        { action: 'predicting', thought: 'Generating predictions...', duration: 2000 },
        { action: 'optimizing', thought: 'Creating optimization plan...', duration: 1800 },
        { action: 'completed', thought: 'Future insights ready!', duration: 1500 }
      ],
      insights: [
        { metric: 'Efficiency Gain', prediction: '+23%', confidence: '94%' },
        { metric: 'Time Saved', prediction: '4.5 hrs/week', confidence: '89%' },
        { metric: 'Cost Reduction', prediction: '$180/month', confidence: '91%' },
        { metric: 'Conflict Prevention', prediction: '87% fewer', confidence: '96%' }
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
      if (!isAiRunning) {
        runAiDemo(aiDemos[(currentDemo + 1) % aiDemos.length].id);
      }
    }, 8000);
    return () => clearInterval(interval);
  }, [currentDemo, isAiRunning]);

  // Run AI Demo Animation
  const runAiDemo = (demoId) => {
    const demo = aiDemos.find(d => d.id === demoId);
    if (!demo) return;

    setActiveAiDemo(demoId);
    setIsAiRunning(true);
    setAiProgress(0);
    setCurrentStep(0);
    setProcessedTasks([]);
    setExpenseData([]);
    setAssignmentResults([]);

    // Execute robot actions sequentially
    let actionIndex = 0;
    const executeNextAction = () => {
      if (actionIndex < demo.robotActions.length) {
        const action = demo.robotActions[actionIndex];
        setRobotAction(action.action);
        setAiThoughts(action.thought);
        setCurrentStep(actionIndex);
        setAiProgress((actionIndex / demo.robotActions.length) * 100);

        // Update demo-specific data
        if (demoId === 'scheduling' && actionIndex === 2) {
          setProcessedTasks(demo.tasks);
        } else if (demoId === 'expenses' && actionIndex === 2) {
          setExpenseData(demo.expenses);
        } else if (demoId === 'analysis' && actionIndex === 2) {
          setAssignmentResults(demo.insights);
        }

        setTimeout(() => {
          actionIndex++;
          if (actionIndex < demo.robotActions.length) {
            executeNextAction();
          } else {
            setAiProgress(100);
            setRobotAction('completed');
            setTimeout(() => {
              setIsAiRunning(false);
              setRobotAction('idle');
            }, 1500);
          }
        }, action.duration);
      }
    };

    executeNextAction();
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

  // AI Robot Component
  const AIRobot = () => (
    <motion.div
      className="relative"
      animate={{
        scale: robotAction === 'processing' ? [1, 1.05, 1] : 1,
        rotate: robotAction === 'scanning' ? [0, 5, -5, 0] : 0,
      }}
      transition={{ duration: 0.5, repeat: robotAction === 'processing' ? Infinity : 0 }}
    >
      {/* Robot Body */}
      <motion.div
        className={`w-32 h-40 rounded-3xl ${
          isDarkMode ? 'bg-gradient-to-b from-blue-400 to-blue-600' : 'bg-gradient-to-b from-blue-500 to-blue-700'
        } border-4 border-white shadow-2xl relative overflow-hidden`}
        animate={{
          boxShadow: isAiRunning 
            ? ["0 0 20px rgba(59, 130, 246, 0.5)", "0 0 40px rgba(59, 130, 246, 0.8)", "0 0 20px rgba(59, 130, 246, 0.5)"]
            : "0 10px 25px rgba(0, 0, 0, 0.2)"
        }}
        transition={{ duration: 1, repeat: isAiRunning ? Infinity : 0 }}
      >
        {/* Robot Eyes */}
        <div className="flex justify-center space-x-4 mt-6">
          <motion.div
            className="w-6 h-6 bg-white rounded-full flex items-center justify-center"
            animate={{
              backgroundColor: robotAction === 'scanning' ? '#10B981' : 
                             robotAction === 'processing' ? '#F59E0B' :
                             robotAction === 'completed' ? '#10B981' : '#ffffff'
            }}
          >
            <motion.div
              className="w-3 h-3 bg-gray-900 rounded-full"
              animate={{
                x: robotAction === 'scanning' ? [0, 3, -3, 0] : 0,
                scale: robotAction === 'processing' ? [1, 0.5, 1] : 1
              }}
              transition={{ duration: 0.8, repeat: robotAction === 'scanning' ? Infinity : 0 }}
            />
          </motion.div>
          <motion.div
            className="w-6 h-6 bg-white rounded-full flex items-center justify-center"
            animate={{
              backgroundColor: robotAction === 'scanning' ? '#10B981' : 
                             robotAction === 'processing' ? '#F59E0B' :
                             robotAction === 'completed' ? '#10B981' : '#ffffff'
            }}
          >
            <motion.div
              className="w-3 h-3 bg-gray-900 rounded-full"
              animate={{
                x: robotAction === 'scanning' ? [0, 3, -3, 0] : 0,
                scale: robotAction === 'processing' ? [1, 0.5, 1] : 1
              }}
              transition={{ duration: 0.8, repeat: robotAction === 'scanning' ? Infinity : 0, delay: 0.1 }}
            />
          </motion.div>
        </div>

        {/* Robot Mouth */}
        <motion.div
          className="mt-4 flex justify-center"
          animate={{
            y: robotAction === 'processing' ? [0, 2, 0] : 0
          }}
          transition={{ duration: 0.3, repeat: robotAction === 'processing' ? Infinity : 0 }}
        >
          <div className={`w-8 h-2 rounded-full ${
            robotAction === 'completed' ? 'bg-green-400' : 'bg-gray-700'
          }`} />
        </motion.div>

        {/* Processing Indicators */}
        {isAiRunning && (
          <motion.div
            className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
            animate={{ x: [-100, 100] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        )}

        {/* Robot Arms */}
        <motion.div
          className="absolute -left-4 top-12 w-8 h-8 bg-blue-500 rounded-full"
          animate={{
            rotate: robotAction === 'processing' ? [0, 45, -45, 0] : 0,
            y: robotAction === 'optimizing' ? [0, -5, 5, 0] : 0
          }}
          transition={{ duration: 1, repeat: isAiRunning ? Infinity : 0 }}
        />
        <motion.div
          className="absolute -right-4 top-12 w-8 h-8 bg-blue-500 rounded-full"
          animate={{
            rotate: robotAction === 'processing' ? [0, -45, 45, 0] : 0,
            y: robotAction === 'optimizing' ? [0, 5, -5, 0] : 0
          }}
          transition={{ duration: 1, repeat: isAiRunning ? Infinity : 0, delay: 0.2 }}
        />
      </motion.div>

      {/* Robot Base */}
      <motion.div
        className={`w-24 h-8 mx-auto mt-2 rounded-full ${
          isDarkMode ? 'bg-gray-700' : 'bg-gray-600'
        } shadow-lg`}
        animate={{
          scale: robotAction === 'processing' ? [1, 1.02, 1] : 1
        }}
        transition={{ duration: 0.5, repeat: robotAction === 'processing' ? Infinity : 0 }}
      />

      {/* AI Thought Bubble */}
      <AnimatePresence>
        {isAiRunning && aiThoughts && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 20 }}
            className={`absolute -top-16 left-1/2 transform -translate-x-1/2 px-4 py-2 rounded-2xl ${
              isDarkMode ? 'bg-gray-800/90 text-white border border-gray-600' : 'bg-white/90 text-gray-900 border border-gray-200'
            } backdrop-blur-sm shadow-xl min-w-[200px] text-center`}
          >
            <div className="text-sm font-medium">{aiThoughts}</div>
            <div className={`absolute -bottom-2 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-8 border-transparent ${
              isDarkMode ? 'border-t-gray-800/90' : 'border-t-white/90'
            }`} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Activity Indicators */}
      {isAiRunning && (
        <div className="absolute -bottom-8 left-1/2 transform -translate-x-1/2">
          <div className="flex space-x-1">
            {[...Array(3)].map((_, i) => (
              <motion.div
                key={i}
                className="w-2 h-2 bg-blue-500 rounded-full"
                animate={{
                  scale: [1, 1.5, 1],
                  opacity: [0.5, 1, 0.5]
                }}
                transition={{
                  duration: 1,
                  repeat: Infinity,
                  delay: i * 0.2
                }}
              />
            ))}
          </div>
        </div>
      )}
    </motion.div>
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

      {/* Hero Section with AI Robot Animation */}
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
                  AI-Powered
                </motion.span>
                <motion.span
                  className={`block ${isDarkMode ? 'text-white' : 'text-gray-900'}`}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.5, type: "spring" }}
                >
                  Team Intelligence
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
                Watch our AI robot intelligently{' '}
                <motion.span
                  className="text-transparent bg-clip-text bg-gradient-to-r from-blue-500 to-purple-600 font-bold"
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 2, repeat: Infinity }}
                >
                  schedule tasks, manage expenses, and optimize workflows
                </motion.span>
                {' '}in real-time with advanced neural networks.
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
                  🎬 Watch AI Robot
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

            {/* Right - AI Robot Demonstration */}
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
                  {[...Array(20)].map((_, i) => (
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
                  <h3 className="text-2xl font-bold mb-8 flex items-center space-x-3">
                    <motion.span
                      animate={{ rotate: [0, 360] }}
                      transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                      className="text-3xl"
                    >
                      🤖
                    </motion.span>
                    <span>AI Robot Control Center</span>
                  </h3>

                  {/* AI Robot Display */}
                  <div className="flex justify-center mb-8">
                    <AIRobot />
                  </div>

                  {/* Demo Selector */}
                  <div className="grid grid-cols-1 gap-3 mb-8">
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
                        <div className="flex items-center space-x-3">
                          <div className="text-2xl">{demo.icon}</div>
                          <div>
                            <div className="font-semibold text-sm">{demo.title}</div>
                            <div className="text-xs opacity-80">{demo.description}</div>
                          </div>
                        </div>
                      </motion.button>
                    ))}
                  </div>

                  {/* Active Demo Results */}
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
                          <span className="font-semibold">AI Robot Working...</span>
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

                        {/* Demo-specific results */}
                        {activeAiDemo === 'scheduling' && processedTasks.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="font-semibold text-sm mb-2">Task Assignments:</h4>
                            {processedTasks.map((task, index) => (
                              <motion.div
                                key={task.name}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className={`flex justify-between items-center p-2 rounded-lg ${
                                  isDarkMode ? 'bg-gray-600/30' : 'bg-gray-100/50'
                                }`}
                              >
                                <span className="text-sm">{task.name}</span>
                                <div className="text-right">
                                  <div className="text-xs font-medium">{task.assignedTo}</div>
                                  <div className="text-xs text-green-500">{task.match} match</div>
                                </div>
                              </motion.div>
                            ))}
                          </div>
                        )}

                        {activeAiDemo === 'expenses' && expenseData.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="font-semibold text-sm mb-2">Expense Analysis:</h4>
                            {expenseData.map((expense, index) => (
                              <motion.div
                                key={expense.item}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className={`flex justify-between items-center p-2 rounded-lg ${
                                  isDarkMode ? 'bg-gray-600/30' : 'bg-gray-100/50'
                                }`}
                              >
                                <div>
                                  <div className="text-sm font-medium">{expense.item}</div>
                                  <div className="text-xs text-gray-500">{expense.category}</div>
                                </div>
                                <div className="text-right">
                                  <div className="text-sm font-bold">{expense.amount}</div>
                                  <div className="text-xs text-blue-500">{expense.split}</div>
                                </div>
                              </motion.div>
                            ))}
                          </div>
                        )}

                        {activeAiDemo === 'analysis' && assignmentResults.length > 0 && (
                          <div className="space-y-2">
                            <h4 className="font-semibold text-sm mb-2">Predictions:</h4>
                            {assignmentResults.map((result, index) => (
                              <motion.div
                                key={result.metric}
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.1 }}
                                className={`flex justify-between items-center p-2 rounded-lg ${
                                  isDarkMode ? 'bg-gray-600/30' : 'bg-gray-100/50'
                                }`}
                              >
                                <span className="text-sm">{result.metric}</span>
                                <div className="text-right">
                                  <div className="text-sm font-bold text-green-500">{result.prediction}</div>
                                  <div className="text-xs text-gray-500">{result.confidence} confidence</div>
                                </div>
                              </motion.div>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className={`py-20 px-6 ${isDarkMode ? 'bg-gray-800/30' : 'bg-gray-50/30'}`}>
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-5xl md:text-6xl font-bold mb-6">
              <span className="bg-gradient-to-r from-green-500 via-blue-500 to-purple-600 bg-clip-text text-transparent">
                AI-Powered Features
              </span>
            </h2>
            <p className={`text-xl max-w-4xl mx-auto ${isDarkMode ? 'text-gray-300' : 'text-gray-600'}`}>
              Watch our AI robot intelligently manage your team's workflow
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                icon: '🤖',
                title: 'AI Task Robot',
                description: 'Intelligent robot that analyzes, schedules, and assigns tasks based on team patterns and individual strengths.',
                features: ['Smart Auto-Assignment', 'Complexity Analysis', 'Performance Prediction']
              },
              {
                icon: '💰',
                title: 'Expense Intelligence',
                description: 'AI robot processes receipts, categorizes expenses, and calculates fair splits automatically.',
                features: ['Receipt Scanning', 'Smart Categorization', 'Fair Split Algorithms']
              },
              {
                icon: '📊',
                title: 'Predictive Analytics',
                description: 'Advanced AI forecasts team performance, identifies bottlenecks, and suggests improvements.',
                features: ['Performance Forecasting', 'Bottleneck Detection', 'Optimization Suggestions']
              },
              {
                icon: '⚡',
                title: 'Real-time Processing',
                description: 'Lightning-fast AI processing with live updates and instant synchronization across all devices.',
                features: ['Instant Updates', 'Live Sync', 'Real-time Analysis']
              },
              {
                icon: '🧠',
                title: 'Neural Networks',
                description: 'Deep learning algorithms continuously improve task assignment and expense management.',
                features: ['Continuous Learning', 'Pattern Recognition', 'Smart Optimization']
              },
              {
                icon: '🔄',
                title: 'Automated Workflows',
                description: 'AI robot automates repetitive tasks and creates efficient workflows for your team.',
                features: ['Workflow Automation', 'Smart Reminders', 'Process Optimization']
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
                Ready for AI Revolution?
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
                100,000+ teams
              </motion.span> already using our AI robot to transform their productivity.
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
                    🤖
                  </motion.span>
                  <span>Start AI Revolution</span>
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
                  <span>Watch AI Robot</span>
                </button>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Floating Particles Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {[...Array(60)].map((_, i) => (
          <motion.div
            key={i}
            className={`absolute rounded-full ${
              isDarkMode 
                ? 'bg-gradient-to-r from-blue-400/10 to-purple-500/10' 
                : 'bg-gradient-to-r from-blue-500/5 to-purple-600/5'
            }`}
            style={{
              width: Math.random() * 8 + 2,
              height: Math.random() * 8 + 2,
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
              duration: Math.random() * 20 + 15,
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
