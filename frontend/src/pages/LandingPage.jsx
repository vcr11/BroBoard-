
import React, { useState, useEffect, useRef, useId } from 'react';
import { motion, AnimatePresence, useReducedMotion, useInView, useMotionValue, useTransform } from 'framer-motion';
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

  /* eslint-disable no-unused-vars */
  // Vector primitives and Scenes (defined inside component)
  const VectorHuman = ({ x = 0, y = 0, action = 'wave', active = true, palette }) => {
    const id = useId();
    const skinId = `lp_skin_${id}`;
    const shirtId = `lp_shirt_${id}`;
    const pantId = `lp_pant_${id}`;
    const prefersReduced = useReducedMotion();

    const blink = {
      animate: active && !prefersReduced ? { scale: [1, 0.85, 1] } : {},
      transition: { duration: 2, repeat: Infinity }
    };

    const shirtWave = active && !prefersReduced
      ? (action === 'wave' ? { rotate: [0, 20, 0] } : { y: [0, 2, 0] })
      : {};
    const typeOrWave = active && !prefersReduced
      ? (action === 'typing' ? { y: [0, 2, 0] } : { rotate: [0, -10, 0] })
      : {};

    const skinStops = palette?.skin || ['#FFD6C9', '#FFC1AE'];
    const shirtStops = palette?.shirt || ['#AEE1F9', '#C7F0FF'];
    const pantStops = palette?.pant || ['#CED4FF', '#E3E7FF'];

    return (
      <motion.svg width="180" height="180" viewBox="0 0 180 180" className="overflow-visible" role="img" aria-label="Animated human"
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <title>Human collaborator</title>
        <defs>
          <linearGradient id={skinId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={skinStops[0]} />
            <stop offset="100%" stopColor={skinStops[1]} />
          </linearGradient>
          <linearGradient id={shirtId} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor={shirtStops[0]} />
            <stop offset="100%" stopColor={shirtStops[1]} />
          </linearGradient>
          <linearGradient id={pantId} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor={pantStops[0]} />
            <stop offset="100%" stopColor={pantStops[1]} />
          </linearGradient>
        </defs>
        <g transform={`translate(${x},${y})`}>
          <circle cx="90" cy="48" r="22" fill={`url(#${skinId})`} />
          <motion.circle cx="82" cy="46" r="3" fill="#1F2937" {...blink} />
          <motion.circle cx="98" cy="46" r="3" fill="#1F2937" {...{...blink, transition: { ...blink.transition, delay: 0.2 }}} />
          <path d="M80,56 Q90,64 100,56" stroke="#1F2937" strokeWidth="2" fill="none" strokeLinecap="round" />
          <rect x="70" y="68" width="40" height="48" rx="10" fill={`url(#${shirtId})`} />
          <rect x="74" y="116" width="10" height="32" rx="5" fill={`url(#${pantId})`} />
          <rect x="96" y="116" width="10" height="32" rx="5" fill={`url(#${pantId})`} />
          <motion.rect x="58" y="74" width="12" height="28" rx="6" fill={`url(#${shirtId})`}
            animate={shirtWave}
            style={{ originX: 64, originY: 74 }} transition={{ duration: 1.2, repeat: Infinity }} />
          <motion.rect x="110" y="74" width="12" height="28" rx="6" fill={`url(#${shirtId})`}
            animate={typeOrWave}
            style={{ originX: 110, originY: 74 }} transition={{ duration: 1.2, repeat: Infinity, delay: 0.15 }} />
        </g>
      </motion.svg>
    );
  };

  const VectorRobot = ({ x = 0, y = 0, float = true, active = true, palette }) => {
    const id = useId();
    const botId = `lp_bot_${id}`;
    const shadowId = `shadow_${id}`;
    const prefersReduced = useReducedMotion();

    const botStops = palette?.bot || ['#8BC6FF', '#B7E0FF'];

    const floatAnim = active && float && !prefersReduced ? { y: [0, -3, 0] } : {};
    const pulseAnim = active && !prefersReduced ? { scale: [1, 1.2, 1], opacity: [0.9, 1, 0.9] } : {};
    const eyeBlink = {
      animate: active && !prefersReduced ? { scale: [1, 0.9, 1] } : {},
      transition: { duration: 2, repeat: Infinity }
    };

    return (
      <motion.svg width="200" height="200" viewBox="0 0 200 200" className="overflow-visible" role="img" aria-label="Robot floating and blinking"
        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
        <title>Robot assistant</title>
        <defs>
          <linearGradient id={botId} x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor={botStops[0]} />
            <stop offset="100%" stopColor={botStops[1]} />
          </linearGradient>
          <filter id={shadowId} x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="2" stdDeviation="2" floodColor="#000" floodOpacity="0.18" />
          </filter>
        </defs>
        <g transform={`translate(${x},${y})`}>
          <motion.rect x="60" y="60" width="80" height="70" rx="16" fill={`url(#${botId})`} filter={`url(#${shadowId})`}
            animate={floatAnim} transition={{ duration: 2, repeat: Infinity }} />
          <line x1="100" y1="50" x2="100" y2="60" stroke="#60A5FA" strokeWidth="4" strokeLinecap="round" />
          <motion.circle cx="100" cy="46" r="6" fill="#60A5FA"
            animate={pulseAnim} transition={{ duration: 1.6, repeat: Infinity }} />
          <motion.circle cx="85" cy="86" r="6" fill="#0F172A" {...eyeBlink} />
          <motion.circle cx="115" cy="86" r="6" fill="#0F172A" {...{...eyeBlink, transition: { ...eyeBlink.transition, delay: 0.2 }}} />
          <path d="M85,100 Q100,112 115,100" stroke="#0F172A" strokeWidth="3" fill="none" strokeLinecap="round" />
        </g>
      </motion.svg>
    );
  };

  // Shared clock for perfectly synced loops using child component hooks
  const WaveDot = ({ t, i, x, y }) => {
    const s = useTransform(t, v => 1 + 0.3 * Math.sin((v * 2 * Math.PI) + i * 0.6));
    const o = useTransform(t, v => 0.4 + 0.6 * (0.5 + 0.5 * Math.sin((v * 2 * Math.PI) + i * 0.6)));
    return <motion.circle cx={x} cy={y} r="2.5" style={{ scale: s, opacity: o }} fill="#60A5FA" />;
  };

  const WaveDots = ({ count = 6, startX = 560, startY = 40, active = true }) => {
    const t = useMotionValue(0);
    useEffect(() => {
      if (!active) return;
      let raf;
      const loop = (ts) => { t.set((ts / 1000) % 1); raf = requestAnimationFrame(loop); };
      raf = requestAnimationFrame(loop);
      return () => cancelAnimationFrame(raf);
    }, [active]);
    return (
      <>
        {[...Array(count)].map((_, i) => (
          <WaveDot key={i} t={t} i={i} x={startX + i * 18} y={startY - i * 6} />
        ))}
      </>
    );
  };

  const TaskCard = ({ x, y, color = '#E0E7FF', delay = 0, active = true }) => (
    <motion.rect x={x} y={y} width="80" height="40" rx="10" fill={color}
      animate={active ? { y: [0, -6, 0] } : {}} transition={{ duration: 2.2, repeat: Infinity, delay }} />
  );
  const Coin = ({ cx, cy, delay = 0, active = true }) => (
    <motion.circle cx={cx} cy={cy} r="8" fill="#FDE68A" stroke="#F59E0B"
      animate={active ? { y: [0, -8, 0], rotate: [0, 10, 0] } : {}} transition={{ duration: 2, repeat: Infinity, delay }} />
  );
  const Bar = ({ x, h, delay = 0, active = true }) => (
    <motion.rect x={x} y={140 - h} width="16" height={h} rx="4" fill="#93C5FD"
      animate={active ? { height: [h * 0.6, h, h * 0.8, h] } : {}} transition={{ duration: 2.2, repeat: Infinity, delay }} />
  );

  const OnboardingScene = ({ inView = true }) => {
    const id = useId();
    const bg = `lp_bg_onb_${id}`;
    return (
      <motion.svg viewBox="0 0 800 200" className="w-full" role="img" aria-label="Onboarding with human and robot">
        <title>Onboarding</title>
        <defs>
          <linearGradient id={bg} x1="0" x2="1">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#F8FBFF" />
          </linearGradient>
        </defs>
        <rect width="800" height="200" rx="24" fill={`url(#${bg})`} />
        <VectorHuman x={80} y={20} action="wave" active={inView} />
        <motion.rect x="220" y="60" width="110" height="28" rx="14" fill="#93C5FD"
          animate={inView ? { x: [220, 240, 220] } : {}} transition={{ duration: 2, repeat: Infinity }} />
        <motion.circle cx="320" cy="74" r="10" fill="#60A5FA"
          animate={inView ? { scale: [1, 1.1, 1] } : {}} transition={{ duration: 1.5, repeat: Infinity }} />
        <rect x="360" y="40" width="90" height="100" rx="12" fill="#E5E7EB" />
        <VectorRobot x={520} y={10} active={inView} />
        <WaveDots active={inView} />
      </motion.svg>
    );
  };

  const TaskSchedulingScene = ({ inView = true }) => (
    <motion.svg viewBox="0 0 800 200" className="w-full" role="img" aria-label="Task scheduling with robot and humans">
      <title>Task Scheduling</title>
      <rect width="800" height="200" rx="24" fill="#FFFFFF" />
      <VectorRobot x={90} y={8} active={inView} />
      <TaskCard x={240} y={40} delay={0} active={inView} />
      <TaskCard x={240} y={95} color="#BEF0D5" delay={0.2} active={inView} />
      <TaskCard x={240} y={150} color="#FFD6E7" delay={0.4} active={inView} />
      <VectorHuman x={460} y={18} action="wave" active={inView} />
      <VectorHuman x={620} y={18} action="typing" active={inView} />
    </motion.svg>
  );

  const ExpenseManagementScene = ({ inView = true }) => (
    <motion.svg viewBox="0 0 800 200" className="w-full" role="img" aria-label="Expense management with robot, receipt and coins">
      <title>Expense Management</title>
      <rect width="800" height="200" rx="24" fill="#FFFFFF" />
      <VectorRobot x={120} y={6} active={inView} />
      <motion.rect x="260" y="40" width="90" height="110" rx="8" fill="#F3F4F6"
        animate={inView ? { y: [40, 36, 40] } : {}} transition={{ duration: 2, repeat: Infinity }} />
      {[0,1,2,3,4].map((i)=> (
        <rect key={i} x={268} y={54 + i*18} width={70 - i*6} height="6" rx="3" fill="#D1D5DB" />
      ))}
      {[0,1,2,3,4].map((i)=> (
        <Coin key={i} cx={420 + i*24} cy={120 - (i%2)*10} delay={i*0.1} active={inView} />
      ))}
      <VectorHuman x={600} y={18} action="wave" active={inView} />
    </motion.svg>
  );

  const PredictiveAnalyticsScene = ({ inView = true }) => (
    <motion.svg viewBox="0 0 800 200" className="w-full" role="img" aria-label="Predictive analytics with bars, robot and human">
      <title>Predictive Analytics</title>
      <rect width="800" height="200" rx="24" fill="#FFFFFF" />
      <VectorRobot x={100} y={10} active={inView} />
      <g transform="translate(300,30)">
        <Bar x={0} h={60} active={inView} />
        <Bar x={26} h={90} delay={0.2} active={inView} />
        <Bar x={52} h={50} delay={0.4} active={inView} />
        <Bar x={78} h={110} delay={0.6} active={inView} />
        <Bar x={104} h={80} delay={0.8} active={inView} />
      </g>
      <VectorHuman x={560} y={18} action="wave" active={inView} />
    </motion.svg>
  );

  const CollaborationScene = ({ inView = true }) => (
    <motion.svg viewBox="0 0 800 200" className="w-full" role="img" aria-label="Collaboration with chat bubbles">
      <title>Collaboration</title>
      <rect width="800" height="200" rx="24" fill="#FFFFFF" />
      <VectorHuman x={90} y={18} action="typing" active={inView} />
      <VectorRobot x={330} y={8} active={inView} />
      <VectorHuman x={560} y={18} action="wave" active={inView} />
      <motion.rect x={160} y={40} width="140" height="36" rx="12" fill="#F3F4F6"
        animate={inView ? { x: [160, 170, 160] } : {}} transition={{ duration: 2, repeat: Infinity }} />
      <motion.rect x={520} y={110} width="160" height="36" rx="12" fill="#E5E7EB"
        animate={inView ? { x: [520, 510, 520] } : {}} transition={{ duration: 2, repeat: Infinity }} />
    </motion.svg>
  );

  const ClosingScene = ({ inView = true }) => (
    <motion.svg viewBox="0 0 800 200" className="w-full" role="img" aria-label="Closing brand lockup">
      <title>Closing</title>
      <rect width="800" height="200" rx="24" fill="#FFFFFF" />
      <VectorHuman x={160} y={18} action="wave" active={inView} />
      <VectorRobot x={350} y={8} active={inView} />
      <VectorHuman x={540} y={18} action="wave" active={inView} />
      <motion.text x="240" y="160" fill="#111827" fontSize="22" fontWeight="700"
        animate={inView ? { opacity: [0.6, 1, 0.6] } : {}} transition={{ duration: 2, repeat: Infinity }}>
        BroBoard – Powered by AI
      </motion.text>
    </motion.svg>
  );

  const scenes = [
    { id: 'onboarding', title: 'Onboarding', Comp: OnboardingScene },
    { id: 'tasks', title: 'Task Scheduling', Comp: TaskSchedulingScene },
    { id: 'expenses', title: 'Expense Management', Comp: ExpenseManagementScene },
    { id: 'analytics', title: 'Predictive Analytics', Comp: PredictiveAnalyticsScene },
    { id: 'collab', title: 'Collaboration', Comp: CollaborationScene },
    { id: 'closing', title: 'Closing', Comp: ClosingScene }
  ];

  const ScenesSection = () => {
    const [idx, setIdx] = useState(0);
    const [auto, setAuto] = useState(true);
    const containerRef = useRef(null);
    const inView = useInView(containerRef, { amount: 0.4, margin: '0px 0px -15% 0px' });

    useEffect(() => {
      if (!auto) return;
      const t = setInterval(() => setIdx(prev => (prev + 1) % scenes.length), 6000);
      return () => clearInterval(t);
    }, [auto]);

    const Current = scenes[idx].Comp;
    return (
      <section id="scenes" className="py-20 px-6">
        <div className="max-w-7xl mx-auto" onMouseEnter={() => setAuto(false)} onMouseLeave={() => setAuto(true)}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">
              Product Demo
            </h2>
            <div className="flex items-center space-x-2">
              <button onClick={() => setIdx((idx - 1 + scenes.length) % scenes.length)} className="px-3 py-2 rounded-lg border text-sm hover:bg-gray-50">Prev</button>
              <button onClick={() => setIdx((idx + 1) % scenes.length)} className="px-3 py-2 rounded-lg border text-sm hover:bg-gray-50">Next</button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6">
            <AnimatePresence mode="wait">
              <motion.div
                ref={containerRef}
                key={scenes[idx].id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.3, ease: 'easeInOut' }}
                className="rounded-3xl border border-gray-200 bg-white shadow-xl overflow-hidden"
              >
                <div className="p-4 flex items-center justify-between">
                  <div className="text-sm font-semibold text-gray-700">{scenes[idx].title}</div>
                  <div className="flex space-x-1">
                    {scenes.map((s, i) => (
                      <div key={s.id} className={`w-2 h-2 rounded-full ${i === idx ? 'bg-blue-500' : 'bg-gray-300'}`} />
                    ))}
                  </div>
                </div>
                <div className="p-4">
                  <Current inView={inView} />
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>
    );
  };

  /* eslint-enable no-unused-vars */

  // Social Proof
  const SocialProofSection = () => (
    <section className="px-6 pb-8">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-6">
          <div className="text-sm font-semibold text-gray-500">Trusted by 5,000+ teams worldwide</div>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-6 items-center opacity-80">
          {['Acme', 'Globex', 'Umbrella', 'Soylent', 'Initech'].map((brand) => (
            <div key={brand} className="flex items-center justify-center h-12 rounded-xl bg-gradient-to-br from-gray-50 to-white border border-gray-200">
              <span className="text-gray-500 text-sm font-semibold">{brand}</span>
            </div>
          ))}
        </div>
        <div className="mt-6 text-center text-sm text-gray-600">5,000+ users • 724h saved • 94% efficiency boost</div>
      </div>
    </section>
  );

  // Inline SVG Feature Icons
  const FeatureIcon = ({ name }) => {
    const common = 'w-10 h-10 text-blue-500';
    switch (name) {
      case 'AI Task Robot':
        return (
          <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="5" y="7" width="14" height="10" rx="3" />
            <circle cx="9" cy="12" r="1.5" />
            <circle cx="15" cy="12" r="1.5" />
            <line x1="12" y1="4" x2="12" y2="7" />
            <circle cx="12" cy="3" r="1" />
          </svg>
        );
      case 'Expense Intelligence':
        return (
          <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="4" y="5" width="16" height="12" rx="3" />
            <path d="M8 9h8M8 13h5" />
            <circle cx="17" cy="13" r="1.5" />
          </svg>
        );
      case 'Predictive Analytics':
        return (
          <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 19V7M10 19V5M16 19v-6M4 19h16" />
          </svg>
        );
      case 'Real-time Processing':
        return (
          <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="8" />
            <path d="M12 8v5l3 2" />
          </svg>
        );
      case 'Neural Networks':
        return (
          <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="6" cy="6" r="2" /><circle cx="18" cy="6" r="2" />
            <circle cx="6" cy="18" r="2" /><circle cx="18" cy="18" r="2" />
            <line x1="8" y1="6" x2="16" y2="6" /><line x1="6" y1="8" x2="6" y2="16" />
            <line x1="18" y1="8" x2="18" y2="16" /><line x1="8" y1="18" x2="16" y2="18" />
          </svg>
        );
      case 'Automated Workflows':
        return (
          <svg className={common} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="4" y="4" width="6" height="6" rx="2" />
            <rect x="14" y="14" width="6" height="6" rx="2" />
            <path d="M10 7h4v4M7 10v4h4" />
          </svg>
        );
      default:
        return null;
    }
  };

  // How it Works
  const HowItWorksSection = () => (
    <section id="how-it-works" className="py-20 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">How it Works</h2>
          <p className="text-gray-600 mt-2">Sign up, add your team, and let AI organize the rest</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { title: 'Sign Up', desc: 'Create your workspace in seconds' },
            { title: 'Add Your Team', desc: 'Invite roommates or teammates' },
            { title: 'Let AI Organize', desc: 'Tasks, expenses, and schedules — done' }
          ].map((s, i) => (
            <motion.div key={s.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ delay: i * 0.1 }} className="p-6 rounded-2xl border bg-white shadow-sm hover:shadow-md">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-blue-500 to-purple-600 text-white flex items-center justify-center mb-4">{i+1}</div>
              <div className="font-semibold">{s.title}</div>
              <div className="text-sm text-gray-600">{s.desc}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );

  // Testimonials
  const TestimonialsSection = () => (
    <section id="testimonials" className="py-20 px-6 bg-gradient-to-b from-white to-blue-50">
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold">Loved by teams and households</h2>
          <p className="text-gray-600 mt-2">Real results from real users</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { quote: 'We saved 5+ hours per week on chores.', name: 'Sarah', role: 'Product Lead' },
            { quote: 'Splitting bills is instant. Zero arguments.', name: 'Mike', role: 'Resident' },
            { quote: 'The AI schedules better than we ever did.', name: 'Alex', role: 'Ops Manager' }
          ].map((t, i) => (
            <motion.div key={t.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
              transition={{ delay: i * 0.1 }} className="p-6 rounded-2xl border bg-white shadow-sm">
              <div className="text-gray-800 mb-4">“{t.quote}”</div>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-purple-500" />
                <div>
                  <div className="text-sm font-semibold">{t.name}</div>
                  <div className="text-xs text-gray-600">{t.role}</div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );

  // Pricing
  const PricingSection = () => {
    const [yearly, setYearly] = useState(true);
    const price = (m, y) => yearly ? y : m;
    return (
      <section id="pricing" className="py-20 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-4xl font-bold">Simple, transparent pricing</h2>
              <p className="text-gray-600">Start free. Upgrade anytime.</p>
            </div>
            <div className="flex items-center space-x-3">
              <span className={`text-sm ${yearly ? 'text-gray-400' : 'text-gray-900'}`}>Monthly</span>
              <button onClick={() => setYearly(v => !v)} className="w-12 h-7 rounded-full bg-gray-200 relative">
                <motion.span layout className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow ${yearly ? 'translate-x-5' : ''}`} />
              </button>
              <span className={`text-sm ${yearly ? 'text-gray-900' : 'text-gray-400'}`}>Yearly (-20%)</span>
            </div>
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[
              { name: 'Free', popular: false, m: 0, y: 0, perks: ['Up to 3 members', 'Tasks + Expenses', 'Basic AI suggestions'] },
              { name: 'Pro', popular: true, m: 12, y: 10, perks: ['Unlimited members', 'Advanced AI scheduling', 'Priority support'] },
              { name: 'Teams', popular: false, m: 24, y: 19, perks: ['All Pro features', 'Admin & SSO', 'Dedicated success manager'] },
            ].map((p, i) => (
              <motion.div key={p.name} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}
                className={`p-6 rounded-2xl border ${p.popular ? 'border-blue-500 shadow-xl' : 'border-gray-200 shadow'}`}>
                {p.popular && <div className="inline-block mb-3 px-2 py-1 text-xs font-semibold rounded-full bg-blue-50 text-blue-600">Most Popular</div>}
                <div className="text-xl font-bold mb-2">{p.name}</div>
                <div className="flex items-baseline space-x-1 mb-4">
                  <div className="text-4xl font-extrabold">${price(p.m, p.y)}</div>
                  <div className="text-sm text-gray-500">/user/mo</div>
                </div>
                <ul className="space-y-2 mb-6">
                  {p.perks.map(perk => (
                    <li key={perk} className="flex items-center space-x-2 text-sm">
                      <span className="text-green-500">✓</span><span>{perk}</span>
                    </li>
                  ))}
                </ul>
                <button className={`w-full py-3 rounded-xl font-semibold ${p.popular ? 'bg-gradient-to-r from-blue-500 to-purple-600 text-white' : 'border'}`}>
                  {p.name === 'Free' ? 'Start Free' : 'Start Trial'}
                </button>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    );
  };

  // Footer
  const Footer = () => (
    <footer className="px-6 py-16 bg-gradient-to-b from-white to-gray-50 border-t">
      <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-8">
        <div>
          <div className="text-2xl font-bold bg-gradient-to-r from-blue-500 to-purple-600 bg-clip-text text-transparent">BroBoard</div>
          <p className="text-sm text-gray-600 mt-2">AI productivity for teams and households.</p>
          <div className="flex space-x-3 mt-4">
            {['twitter', 'github', 'linkedin'].map(s => (
              <a key={s} href="#" className="w-9 h-9 rounded-full bg-gray-200 flex items-center justify-center text-gray-600 hover:bg-gray-300">{s[0].toUpperCase()}</a>
            ))}
          </div>
        </div>
        <div>
          <div className="font-semibold mb-3">Company</div>
          <ul className="space-y-2 text-sm text-gray-600">
            <li><a href="#">About</a></li>
            <li><a href="#">Blog</a></li>
            <li><a href="#">Careers</a></li>
          </ul>
        </div>
        <div>
          <div className="font-semibold mb-3">Legal</div>
          <ul className="space-y-2 text-sm text-gray-600">
            <li><a href="#">Privacy</a></li>
            <li><a href="#">Terms</a></li>
          </ul>
        </div>
        <div>
          <div className="font-semibold mb-3">Subscribe</div>
          <div className="flex">
            <input className="flex-1 border rounded-l-xl px-3 py-2" placeholder="Your email" />
            <button className="px-4 rounded-r-xl bg-gradient-to-r from-blue-500 to-purple-600 text-white">Join</button>
          </div>
        </div>
      </div>
      <div className="text-xs text-gray-500 mt-8 text-center">© {new Date().getFullYear()} BroBoard. All rights reserved.</div>
    </footer>
  );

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
              {['Features', 'How It Works', 'Pricing', 'Testimonials'].map((item, index) => (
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
                  animate={{ backgroundSize: ["100% 100%", "150% 150%", "100% 100%"] }}
                  transition={{ duration: 3, repeat: Infinity }}
                >
                  AI that Manages Your Teamwork.
                </motion.span>
              </motion.h1>
              <div className={`text-lg ${isDarkMode ? 'text-gray-300' : 'text-gray-600'} italic mb-2`}>
                Tasks, expenses, and collaboration — optimized by AI in real-time.
              </div>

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
                    <span>Start Free</span>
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
                  See Demo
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
                
                
                <div className="relative z-10">
                  <h3 className="text-2xl font-bold mb-6">Human + AI Collaboration</h3>

                  {/* Illustration */}
                  <div className="flex items-center justify-center space-x-6 mb-6">
                    <VectorHuman x={0} y={0} action="typing" active />
                    <VectorRobot x={0} y={0} active />
                  </div>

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

      <SocialProofSection />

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
                tagline: 'Never argue over chores again',
                description: 'Intelligent robot that analyzes, schedules, and assigns tasks based on team patterns and individual strengths.',
                features: ['Smart Auto-Assignment', 'Complexity Analysis', 'Performance Prediction']
              },
              {
                icon: '💰',
                title: 'Expense Intelligence',
                tagline: 'Split bills in seconds',
                description: 'AI robot processes receipts, categorizes expenses, and calculates fair splits automatically.',
                features: ['Receipt Scanning', 'Smart Categorization', 'Fair Split Algorithms']
              },
              {
                icon: '📊',
                title: 'Predictive Analytics',
                tagline: 'Stay ahead of bottlenecks',
                description: 'Advanced AI forecasts team performance, identifies bottlenecks, and suggests improvements.',
                features: ['Performance Forecasting', 'Bottleneck Detection', 'Optimization Suggestions']
              },
              {
                icon: '⚡',
                title: 'Real-time Processing',
                tagline: 'Live updates everywhere',
                description: 'Lightning-fast AI processing with live updates and instant synchronization across all devices.',
                features: ['Instant Updates', 'Live Sync', 'Real-time Analysis']
              },
              {
                icon: '🧠',
                title: 'Neural Networks',
                tagline: 'Always getting smarter',
                description: 'Deep learning algorithms continuously improve task assignment and expense management.',
                features: ['Continuous Learning', 'Pattern Recognition', 'Smart Optimization']
              },
              {
                icon: '🔄',
                title: 'Automated Workflows',
                tagline: 'Set it and forget it',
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
                <div className="mb-4">
                  <FeatureIcon name={feature.title} />
                </div>
                <h3 className="text-2xl font-bold mb-1 group-hover:text-blue-500 transition-colors duration-300">
                  {feature.title}
                </h3>
                <p className={`${isDarkMode ? 'text-gray-400' : 'text-gray-500'} text-sm mb-4`}>{feature.tagline}</p>
                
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

      <HowItWorksSection />

      <TestimonialsSection />
      <PricingSection />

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
                Start saving hours with BroBoard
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
                10,000+ teams
              </motion.span> already saving time with BroBoard. Try it free — no credit card required.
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
                  <span>Start Free Trial</span>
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
                  <span>Book a Demo</span>
                </button>
              </motion.div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      <Footer />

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
