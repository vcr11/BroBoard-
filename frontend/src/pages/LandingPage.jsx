import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
  useInView,
} from "framer-motion";

const LandingPage = () => {
  const navigate = useNavigate();
  const [currentFeature, setCurrentFeature] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [cursorVariant, setCursorVariant] = useState("default");
  const [isLoading, setIsLoading] = useState(true);
  const [activeSection, setActiveSection] = useState(0);

  const containerRef = useRef(null);
  const heroRef = useRef(null);
  const featuresRef = useRef(null);
  const testimonialsRef = useRef(null);

  const { scrollYProgress } = useScroll({ target: containerRef });
  const heroInView = useInView(heroRef, { once: false });
  const featuresInView = useInView(featuresRef, { once: false });
  const testimonialsInView = useInView(testimonialsRef, { once: false });

  const smoothScrollY = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
  });

  const heroY = useTransform(smoothScrollY, [0, 1], [0, -200]);
  const heroOpacity = useTransform(smoothScrollY, [0, 0.3], [1, 0]);
  const heroScale = useTransform(smoothScrollY, [0, 0.5], [1, 0.8]);

  // Interactive cursor
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  useEffect(() => {
    // Loading animation
    setTimeout(() => setIsLoading(false), 2000);
    setIsVisible(true);

    const interval = setInterval(() => {
      setCurrentFeature((prev) => (prev + 1) % 6);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
      cursorX.set(e.clientX - 16);
      cursorY.set(e.clientY - 16);
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [cursorX, cursorY]);

  // Scroll-based section detection
  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY;
      const windowHeight = window.innerHeight;

      if (scrollPos < windowHeight * 0.5) setActiveSection(0);
      else if (scrollPos < windowHeight * 1.5) setActiveSection(1);
      else if (scrollPos < windowHeight * 2.5) setActiveSection(2);
      else setActiveSection(3);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const features = [
    {
      icon: "🎯",
      title: "AI-Powered Goals",
      desc: "Intelligent goal tracking with predictive insights and automated milestone detection",
      gradient: "from-blue-500 via-purple-500 to-indigo-600",
      stats: "40% faster goal completion",
      visual: "🎯🔮✨",
    },
    {
      icon: "⚡",
      title: "Lightning Setup",
      desc: "Zero-configuration deployment with intelligent workspace adaptation",
      gradient: "from-yellow-400 via-orange-500 to-red-600",
      stats: "< 30 seconds setup",
      visual: "⚡🚀💫",
    },
    {
      icon: "🤖",
      title: "Neural Assistant",
      desc: "Advanced AI that learns your workflow patterns and optimizes productivity",
      gradient: "from-green-400 via-blue-500 to-purple-600",
      stats: "85% task automation",
      visual: "🤖🧠⚡",
    },
    {
      icon: "📊",
      title: "Quantum Analytics",
      desc: "Real-time insights with predictive modeling and performance optimization",
      gradient: "from-pink-500 via-red-500 to-orange-600",
      stats: "360° team insights",
      visual: "📊📈🔬",
    },
    {
      icon: "🔐",
      title: "Enterprise Security",
      desc: "Military-grade encryption with advanced threat detection and compliance",
      gradient: "from-gray-600 via-blue-700 to-indigo-800",
      stats: "99.99% security uptime",
      visual: "🔐🛡️🔒",
    },
    {
      icon: "🌐",
      title: "Global Sync",
      desc: "Real-time collaboration across continents with intelligent conflict resolution",
      gradient: "from-teal-400 via-cyan-500 to-blue-600",
      stats: "< 50ms global sync",
      visual: "🌐🔄⚡",
    },
  ];

  const testimonials = [
    {
      quote: "BroBoard's AI completely transformed our workflow. We've seen a 300% increase in productivity and our team happiness scores are through the roof!",
      author: "Sarah Chen",
      role: "VP of Engineering",
      company: "TechUnicorn",
      avatar: "S",
      rating: 5,
      stats: "300% productivity boost",
      color: "from-blue-500 to-purple-600",
    },
    {
      quote: "The predictive analytics helped us prevent burnout before it happened. It's like having a team wellness expert built into our workflow.",
      author: "Marcus Rodriguez",
      role: "Team Lead",
      company: "InnovateNow",
      avatar: "M",
      rating: 5,
      stats: "Zero burnout incidents",
      color: "from-green-500 to-blue-600",
    },
    {
      quote: "Our ROI increased by 400% in just 3 months. The AI insights revealed optimization opportunities we never knew existed.",
      author: "Emily Zhang",
      role: "CEO",
      company: "FutureScale",
      avatar: "E",
      rating: 5,
      stats: "400% ROI increase",
      color: "from-purple-500 to-pink-600",
    },
  ];

  // Loading Screen
  if (isLoading) {
    return (
      <motion.div
        className="fixed inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-blue-900 flex items-center justify-center z-50"
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
      >
        <motion.div
          className="text-center"
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1 }}
        >
          <motion.div
            className="w-20 h-20 bg-white rounded-2xl flex items-center justify-center mb-8"
            animate={{
              rotate: [0, 360],
              scale: [1, 1.2, 1],
            }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <span className="text-3xl font-bold text-indigo-600">B</span>
          </motion.div>
          <motion.h1
            className="text-4xl font-bold text-white mb-4"
            animate={{ opacity: [0.5, 1, 0.5] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            BroBoard
          </motion.h1>
          <motion.div
            className="w-64 h-2 bg-white/20 rounded-full overflow-hidden"
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.5 }}
          >
            <motion.div
              className="h-full bg-gradient-to-r from-blue-400 to-purple-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: "100%" }}
              transition={{ duration: 1.5, ease: "easeInOut" }}
            />
          </motion.div>
        </motion.div>
      </motion.div>
    );
  }

  const InteractiveLogo = () => (
    <motion.div
      className="flex items-center space-x-4 cursor-pointer"
      whileHover={{ scale: 1.05 }}
      onMouseEnter={() => setCursorVariant("text")}
      onMouseLeave={() => setCursorVariant("default")}
    >
      <motion.div
        className="relative"
        whileHover={{ rotate: 360 }}
        transition={{ duration: 0.8, ease: "easeInOut" }}
      >
        <motion.div
          className="w-14 h-14 bg-gradient-to-br from-blue-600 via-purple-600 to-indigo-700 rounded-2xl flex items-center justify-center shadow-2xl"
          animate={{
            boxShadow: [
              "0 0 30px rgba(99, 102, 241, 0.4)",
              "0 0 60px rgba(147, 51, 234, 0.6)",
              "0 0 30px rgba(99, 102, 241, 0.4)",
            ],
          }}
          transition={{ duration: 3, repeat: Infinity }}
        >
          <motion.span
            className="text-white font-bold text-xl"
            animate={{ rotate: [0, -360] }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
          >
            B
          </motion.span>
        </motion.div>
        <motion.div
          className="absolute -inset-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl blur-lg opacity-30"
          animate={{
            scale: [1, 1.1, 1],
            rotate: [0, 180, 360],
          }}
          transition={{ duration: 4, repeat: Infinity }}
        />
      </motion.div>

      <motion.div>
        <motion.h1
          className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-700 bg-clip-text text-transparent"
          whileHover={{ scale: 1.05 }}
        >
          BroBoard
        </motion.h1>
        <motion.p
          className="text-gray-500 text-sm font-medium"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
        >
          AI-Powered Collaboration
        </motion.p>
      </motion.div>
    </motion.div>
  );

  const ParticleField = () => (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {[...Array(50)].map((_, i) => (
        <motion.div
          key={i}
          className="absolute w-1 h-1 bg-blue-400 rounded-full"
          initial={{
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            opacity: 0,
          }}
          animate={{
            y: [null, -100],
            opacity: [0, 1, 0],
          }}
          transition={{
            duration: Math.random() * 3 + 2,
            repeat: Infinity,
            delay: Math.random() * 2,
          }}
          style={{
            left: Math.random() * 100 + '%',
          }}
        />
      ))}
    </div>
  );

  return (
    <div ref={containerRef} className="min-h-screen bg-black overflow-hidden relative">
      {/* Custom Cursor */}
      <motion.div
        className="fixed w-8 h-8 pointer-events-none z-50 mix-blend-difference"
        style={{ x: cursorX, y: cursorY }}
      >
        <motion.div
          className="w-full h-full bg-white rounded-full"
          variants={{
            default: { scale: 1 },
            text: { scale: 1.5 },
            button: { scale: 2 },
          }}
          animate={cursorVariant}
          transition={{ type: "spring", stiffness: 500, damping: 28 }}
        />
      </motion.div>

      {/* Particle Field */}
      <ParticleField />

      {/* Dynamic Background */}
      <motion.div
        className="fixed inset-0 -z-10"
        animate={{
          background: [
            "radial-gradient(circle at 20% 50%, rgba(59, 130, 246, 0.15) 0%, transparent 70%)",
            "radial-gradient(circle at 80% 30%, rgba(147, 51, 234, 0.15) 0%, transparent 70%)",
            "radial-gradient(circle at 40% 80%, rgba(99, 102, 241, 0.15) 0%, transparent 70%)",
            "radial-gradient(circle at 60% 20%, rgba(168, 85, 247, 0.15) 0%, transparent 70%)",
          ],
        }}
        transition={{ duration: 20, repeat: Infinity }}
      />

      {/* Navigation */}
      <motion.header
        className="fixed top-0 w-full z-40 bg-black/80 backdrop-blur-xl border-b border-white/10"
        initial={{ y: -100 }}
        animate={{ y: 0 }}
        transition={{ duration: 1, type: "spring", stiffness: 100 }}
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <InteractiveLogo />

          <motion.nav
            className="hidden lg:flex items-center space-x-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
          >
            {["Features", "Solutions", "Pricing", "Enterprise"].map((item, index) => (
              <motion.a
                key={item}
                href={`#${item.toLowerCase()}`}
                className="text-gray-300 hover:text-white font-medium transition-all duration-300 relative group"
                whileHover={{ scale: 1.05, y: -2 }}
                onMouseEnter={() => setCursorVariant("text")}
                onMouseLeave={() => setCursorVariant("default")}
              >
                {item}
                <motion.div
                  className="absolute -bottom-1 left-0 w-full h-0.5 bg-gradient-to-r from-blue-500 to-purple-500"
                  initial={{ scaleX: 0 }}
                  whileHover={{ scaleX: 1 }}
                  transition={{ duration: 0.3 }}
                />
                {activeSection === index && (
                  <motion.div
                    className="absolute -bottom-1 left-0 w-full h-0.5 bg-gradient-to-r from-blue-500 to-purple-500"
                    layoutId="activeSection"
                  />
                )}
              </motion.a>
            ))}
          </motion.nav>

          <motion.div
            className="flex items-center space-x-4"
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.7 }}
          >
            <Link to="/login">
              <motion.button
                className="px-6 py-2 text-gray-300 hover:text-white font-medium transition-all duration-300"
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onMouseEnter={() => setCursorVariant("button")}
                onMouseLeave={() => setCursorVariant("default")}
              >
                Sign In
              </motion.button>
            </Link>
            <Link to="/register">
              <motion.button
                className="relative px-8 py-3 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-semibold shadow-xl overflow-hidden group"
                whileHover={{
                  scale: 1.05,
                  boxShadow: "0 20px 60px rgba(59, 130, 246, 0.4)",
                }}
                whileTap={{ scale: 0.95 }}
                onMouseEnter={() => setCursorVariant("button")}
                onMouseLeave={() => setCursorVariant("default")}
              >
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600"
                  initial={{ x: "-100%" }}
                  whileHover={{ x: "0%" }}
                  transition={{ duration: 0.3 }}
                />
                <span className="relative z-10">Get Started Free</span>
              </motion.button>
            </Link>
          </motion.div>
        </div>
      </motion.header>

      {/* Hero Section */}
      <motion.section
        ref={heroRef}
        style={{ y: heroY, opacity: heroOpacity, scale: heroScale }}
        className="relative min-h-screen flex items-center justify-center px-6 pt-20"
      >
        <div className="max-w-6xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 1.2, type: "spring", stiffness: 80 }}
          >
            <motion.span
              className="inline-flex items-center px-4 py-2 bg-white/10 backdrop-blur-sm text-blue-300 rounded-full text-sm font-medium mb-8 border border-white/20"
              initial={{ opacity: 0, scale: 0.5 }}
              animate={heroInView ? { opacity: 1, scale: 1 } : {}}
              transition={{ delay: 0.3, duration: 0.8 }}
              whileHover={{ scale: 1.05 }}
            >
              <motion.span
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 3, repeat: Infinity }}
                className="mr-2"
              >
                ✨
              </motion.span>
              Introducing the future of teamwork
            </motion.span>
          </motion.div>

          <motion.h1
            className="text-7xl lg:text-8xl font-bold mb-8 leading-tight"
            initial={{ opacity: 0, y: 100 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 1, delay: 0.5 }}
          >
            <motion.span
              className="block text-white mb-4"
              animate={{
                backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
              }}
              transition={{ duration: 5, repeat: Infinity }}
            >
              Transform Your
            </motion.span>
            <motion.span
              className="block bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent"
              style={{ backgroundSize: "200% 200%" }}
              animate={{
                backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
              }}
              transition={{ duration: 3, repeat: Infinity }}
            >
              Team's Potential
            </motion.span>
          </motion.h1>

          <motion.p
            className="text-2xl text-gray-300 mb-12 max-w-4xl mx-auto leading-relaxed"
            initial={{ opacity: 0, y: 50 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, delay: 0.8 }}
          >
            Experience the next generation of collaboration with AI-powered insights, 
            real-time synchronization, and intelligent automation that adapts to your workflow.
          </motion.p>

          <motion.div
            className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-16"
            initial={{ opacity: 0, y: 50 }}
            animate={heroInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8, delay: 1 }}
          >
            <Link to="/register">
              <motion.button
                className="relative px-12 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl font-bold text-lg shadow-2xl overflow-hidden group"
                whileHover={{
                  scale: 1.05,
                  boxShadow: "0 25px 80px rgba(59, 130, 246, 0.4)",
                }}
                whileTap={{ scale: 0.95 }}
                onMouseEnter={() => setCursorVariant("button")}
                onMouseLeave={() => setCursorVariant("default")}
              >
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600"
                  initial={{ opacity: 0 }}
                  whileHover={{ opacity: 1 }}
                  transition={{ duration: 0.3 }}
                />
                <span className="relative z-10 flex items-center space-x-3">
                  <span>Start Your Journey</span>
                  <motion.span
                    animate={{ x: [0, 10, 0] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    🚀
                  </motion.span>
                </span>
              </motion.button>
            </Link>

            <motion.button
              className="px-12 py-4 border-2 border-white/30 text-white rounded-2xl font-semibold text-lg hover:bg-white/10 transition-all duration-300 backdrop-blur-sm"
              whileHover={{
                scale: 1.05,
                borderColor: "rgba(255,255,255,0.8)",
                backgroundColor: "rgba(255,255,255,0.1)",
              }}
              whileTap={{ scale: 0.95 }}
              onMouseEnter={() => setCursorVariant("button")}
              onMouseLeave={() => setCursorVariant("default")}
            >
              Watch Demo
            </motion.button>
          </motion.div>

          <motion.div
            className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center"
            initial={{ opacity: 0 }}
            animate={heroInView ? { opacity: 1 } : {}}
            transition={{ delay: 1.5, duration: 1 }}
          >
            {[
              { icon: "⚡", stat: "< 30s", label: "Setup Time" },
              { icon: "🤖", stat: "85%", label: "Task Automation" },
              { icon: "📈", stat: "300%", label: "Productivity Boost" },
            ].map((item, index) => (
              <motion.div
                key={index}
                className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-6"
                initial={{ opacity: 0, y: 30 }}
                animate={heroInView ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: 1.7 + index * 0.1 }}
                whileHover={{ scale: 1.05, backgroundColor: "rgba(255,255,255,0.1)" }}
              >
                <motion.div
                  className="text-4xl mb-2"
                  animate={{ rotate: [0, 360] }}
                  transition={{ duration: 4, repeat: Infinity, delay: index }}
                >
                  {item.icon}
                </motion.div>
                <div className="text-3xl font-bold text-white mb-1">{item.stat}</div>
                <div className="text-gray-400">{item.label}</div>
              </motion.div>
            ))}
          </motion.div>
        </div>

        {/* Floating Elements */}
        <motion.div
          className="absolute top-32 right-32 w-40 h-40 bg-gradient-to-br from-blue-500/20 to-purple-500/20 rounded-3xl backdrop-blur-sm"
          animate={{
            y: [0, -30, 0],
            rotate: [0, 10, 0],
            scale: [1, 1.1, 1],
          }}
          transition={{ duration: 8, repeat: Infinity }}
        />
        <motion.div
          className="absolute bottom-40 left-32 w-32 h-32 bg-gradient-to-br from-purple-500/20 to-pink-500/20 rounded-2xl backdrop-blur-sm"
          animate={{
            y: [0, 20, 0],
            rotate: [0, -5, 0],
            scale: [1, 0.9, 1],
          }}
          transition={{ duration: 6, repeat: Infinity, delay: 2 }}
        />
      </motion.section>

      {/* Interactive Features Section */}
      <motion.section
        ref={featuresRef}
        className="py-32 px-6 relative"
        initial={{ opacity: 0 }}
        animate={featuresInView ? { opacity: 1 } : {}}
        transition={{ duration: 1 }}
      >
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-20"
            initial={{ opacity: 0, y: 50 }}
            animate={featuresInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8 }}
          >
            <motion.h2
              className="text-6xl font-bold text-white mb-6"
              whileInView={{ scale: [0.8, 1] }}
              transition={{ duration: 0.8 }}
            >
              Revolutionary Features
            </motion.h2>
            <motion.p
              className="text-xl text-gray-400 max-w-3xl mx-auto"
              initial={{ opacity: 0 }}
              animate={featuresInView ? { opacity: 1 } : {}}
              transition={{ delay: 0.3 }}
            >
              Discover the cutting-edge capabilities that make BroBoard the ultimate collaboration platform
            </motion.p>
          </motion.div>

          <div className="grid lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                className="relative group cursor-pointer"
                initial={{ opacity: 0, y: 100 }}
                animate={featuresInView ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: index * 0.1, duration: 0.8 }}
                whileHover={{ scale: 1.05, y: -10 }}
                onMouseEnter={() => setCursorVariant("button")}
                onMouseLeave={() => setCursorVariant("default")}
              >
                <motion.div
                  className={`relative overflow-hidden rounded-3xl p-8 h-80 bg-gradient-to-br ${feature.gradient} opacity-90 group-hover:opacity-100 transition-all duration-500`}
                  whileHover={{
                    boxShadow: "0 30px 100px rgba(0,0,0,0.3)",
                  }}
                >
                  {/* Animated Background Pattern */}
                  <motion.div
                    className="absolute inset-0 opacity-20"
                    animate={{
                      backgroundPosition: ["0% 0%", "100% 100%"],
                    }}
                    transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
                    style={{
                      backgroundImage: "linear-gradient(45deg, transparent 40%, rgba(255,255,255,0.1) 50%, transparent 60%)",
                      backgroundSize: "20px 20px",
                    }}
                  />

                  <div className="relative z-10 h-full flex flex-col">
                    <motion.div
                      className="text-5xl mb-4"
                      animate={currentFeature === index ? {
                        scale: [1, 1.3, 1],
                        rotate: [0, 360],
                      } : {}}
                      transition={{ duration: 2 }}
                    >
                      {feature.icon}
                    </motion.div>

                    <h3 className="text-2xl font-bold text-white mb-4">
                      {feature.title}
                    </h3>

                    <p className="text-white/90 text-lg mb-6 flex-grow">
                      {feature.desc}
                    </p>

                    <motion.div
                      className="bg-white/20 backdrop-blur-sm rounded-xl p-3 text-center"
                      whileHover={{ scale: 1.05 }}
                    >
                      <div className="text-white font-bold text-lg">{feature.stats}</div>
                      <div className="text-white/80 text-sm">{feature.visual}</div>
                    </motion.div>
                  </div>

                  {/* Hover Glow Effect */}
                  <motion.div
                    className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    initial={{ scale: 0 }}
                    whileHover={{ scale: 1 }}
                  />
                </motion.div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Interactive Dashboard Preview */}
      <section className="py-32 px-6 relative">
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 50 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-6xl font-bold text-white mb-6">
              See It In Action
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              Experience the interface that's changing how teams collaborate
            </p>
          </motion.div>

          <motion.div
            className="relative max-w-5xl mx-auto"
            initial={{ opacity: 0, scale: 0.8 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 1, type: "spring" }}
            whileHover={{ scale: 1.02 }}
          >
            <motion.div
              className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl overflow-hidden shadow-2xl"
              animate={{
                boxShadow: [
                  "0 0 100px rgba(59, 130, 246, 0.3)",
                  "0 0 200px rgba(147, 51, 234, 0.3)",
                  "0 0 100px rgba(59, 130, 246, 0.3)",
                ],
              }}
              transition={{ duration: 4, repeat: Infinity }}
            >
              {/* Mock Dashboard Header */}
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6">
                <div className="flex items-center justify-between text-white">
                  <div className="flex items-center space-x-4">
                    <motion.div
                      className="w-12 h-12 bg-white/20 rounded-xl backdrop-blur-sm flex items-center justify-center"
                      animate={{ rotate: [0, 360] }}
                      transition={{ duration: 10, repeat: Infinity, ease: "linear" }}
                    >
                      <span className="text-lg font-bold">B</span>
                    </motion.div>
                    <div>
                      <h3 className="text-xl font-bold">Team Dashboard</h3>
                      <p className="text-blue-100">Real-time collaboration</p>
                    </div>
                  </div>
                  <motion.div
                    className="flex items-center space-x-2"
                    animate={{ scale: [1, 1.1, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse"></div>
                    <span className="text-sm">Live Updates</span>
                  </motion.div>
                </div>
              </div>

              {/* Mock Dashboard Content */}
              <div className="p-8 space-y-6">
                <div className="grid grid-cols-3 gap-6">
                  {[
                    { label: "Active Tasks", value: "24", trend: "+12%" },
                    { label: "Team Efficiency", value: "94%", trend: "+8%" },
                    { label: "Projects", value: "8", trend: "+2" },
                  ].map((stat, index) => (
                    <motion.div
                      key={index}
                      className="bg-white/5 rounded-2xl p-6 border border-white/10"
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.1 }}
                      whileHover={{ scale: 1.05 }}
                    >
                      <div className="text-3xl font-bold text-white mb-2">{stat.value}</div>
                      <div className="text-gray-400 mb-2">{stat.label}</div>
                      <motion.div
                        className="text-green-400 text-sm font-medium"
                        animate={{ opacity: [0.7, 1, 0.7] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        {stat.trend}
                      </motion.div>
                    </motion.div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <motion.div
                    className="bg-white/5 rounded-2xl p-6 border border-white/10"
                    whileHover={{ scale: 1.02 }}
                  >
                    <h4 className="text-white font-semibold mb-4">AI Insights</h4>
                    <div className="space-y-3">
                      {[
                        "🎯 Team velocity up 23% this week",
                        "⚡ Recommended break in 2 hours",
                        "🚀 New automation available",
                      ].map((insight, index) => (
                        <motion.div
                          key={index}
                          className="text-gray-300 text-sm"
                          initial={{ opacity: 0, x: -20 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.1 }}
                        >
                          {insight}
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>

                  <motion.div
                    className="bg-white/5 rounded-2xl p-6 border border-white/10"
                    whileHover={{ scale: 1.02 }}
                  >
                    <h4 className="text-white font-semibold mb-4">Quick Actions</h4>
                    <div className="space-y-2">
                      {["Create Task", "Start Meeting", "Generate Report"].map((action, index) => (
                        <motion.button
                          key={index}
                          className="w-full text-left p-3 bg-white/5 rounded-lg text-gray-300 hover:bg-white/10 transition-all"
                          whileHover={{ x: 5 }}
                          whileTap={{ scale: 0.98 }}
                        >
                          {action}
                        </motion.button>
                      ))}
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Enhanced Testimonials */}
      <motion.section
        ref={testimonialsRef}
        className="py-32 px-6 relative"
        initial={{ opacity: 0 }}
        animate={testimonialsInView ? { opacity: 1 } : {}}
        transition={{ duration: 1 }}
      >
        <div className="max-w-7xl mx-auto">
          <motion.div
            className="text-center mb-20"
            initial={{ opacity: 0, y: 50 }}
            animate={testimonialsInView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.8 }}
          >
            <h2 className="text-6xl font-bold text-white mb-6">
              Trusted Worldwide
            </h2>
            <p className="text-xl text-gray-400 max-w-3xl mx-auto">
              Join thousands of teams already transforming their productivity
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((testimonial, index) => (
              <motion.div
                key={index}
                className="relative group"
                initial={{ opacity: 0, y: 100 }}
                animate={testimonialsInView ? { opacity: 1, y: 0 } : {}}
                transition={{ delay: index * 0.2, duration: 0.8 }}
                whileHover={{ scale: 1.05, y: -10 }}
                onMouseEnter={() => setCursorVariant("text")}
                onMouseLeave={() => setCursorVariant("default")}
              >
                <motion.div
                  className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 h-full relative overflow-hidden"
                  whileHover={{
                    boxShadow: "0 30px 100px rgba(0,0,0,0.3)",
                  }}
                >
                  {/* Rating Stars */}
                  <motion.div
                    className="flex text-yellow-400 text-xl mb-6"
                    initial={{ opacity: 0 }}
                    animate={testimonialsInView ? { opacity: 1 } : {}}
                    transition={{ delay: index * 0.2 + 0.5 }}
                  >
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <motion.span
                        key={i}
                        initial={{ scale: 0, rotate: -180 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ delay: index * 0.2 + 0.5 + i * 0.1, type: "spring" }}
                        whileHover={{ scale: 1.3, rotate: 360 }}
                      >
                        ⭐
                      </motion.span>
                    ))}
                  </motion.div>

                  <blockquote className="text-white text-lg mb-8 leading-relaxed">
                    "{testimonial.quote}"
                  </blockquote>

                  <div className="flex items-center space-x-4 mb-6">
                    <motion.div
                      className={`w-14 h-14 bg-gradient-to-br ${testimonial.color} rounded-full flex items-center justify-center text-white font-bold text-xl shadow-lg`}
                      whileHover={{ scale: 1.1, rotate: 5 }}
                    >
                      {testimonial.avatar}
                    </motion.div>
                    <div>
                      <div className="font-semibold text-white text-lg">
                        {testimonial.author}
                      </div>
                      <div className="text-gray-400">
                        {testimonial.role}, {testimonial.company}
                      </div>
                    </div>
                  </div>

                  <motion.div
                    className="bg-white/10 backdrop-blur-sm rounded-xl p-3 text-center"
                    whileHover={{ scale: 1.05 }}
                  >
                    <div className="text-white font-bold">{testimonial.stats}</div>
                  </motion.div>

                  {/* Hover Glow */}
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                  />
                </motion.div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.section>

      {/* Call to Action */}
      <section className="py-32 px-6 relative">
        <motion.div
          className="max-w-5xl mx-auto text-center"
          initial={{ opacity: 0, scale: 0.8 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, type: "spring" }}
        >
          <motion.div
            className="relative bg-gradient-to-br from-blue-900/50 via-purple-900/50 to-indigo-900/50 backdrop-blur-xl border border-white/20 rounded-3xl p-16 overflow-hidden"
            whileHover={{ scale: 1.02 }}
          >
            {/* Animated Background */}
            <motion.div
              className="absolute inset-0 bg-gradient-to-br from-blue-600/20 to-purple-600/20"
              animate={{
                scale: [1, 1.1, 1],
                rotate: [0, 180, 360],
              }}
              transition={{ duration: 20, repeat: Infinity }}
            />

            <div className="relative z-10">
              <motion.h2
                className="text-5xl lg:text-6xl font-bold text-white mb-6"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
              >
                Ready to Revolutionize
                <br />
                <motion.span
                  className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent"
                  animate={{
                    backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
                  }}
                  transition={{ duration: 3, repeat: Infinity }}
                  style={{ backgroundSize: "200% 200%" }}
                >
                  Your Workflow?
                </motion.span>
              </motion.h2>

              <motion.p
                className="text-xl text-gray-300 mb-12 max-w-3xl mx-auto"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
              >
                Join the revolution. Experience AI-powered collaboration that adapts, 
                learns, and grows with your team.
              </motion.p>

              <motion.div
                className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-12"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
              >
                <Link to="/register">
                  <motion.button
                    className="relative px-12 py-4 bg-white text-black rounded-2xl font-bold text-lg shadow-2xl overflow-hidden group"
                    whileHover={{
                      scale: 1.05,
                      boxShadow: "0 25px 80px rgba(255,255,255,0.3)",
                    }}
                    whileTap={{ scale: 0.95 }}
                    onMouseEnter={() => setCursorVariant("button")}
                    onMouseLeave={() => setCursorVariant("default")}
                  >
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-blue-600 to-purple-600"
                      initial={{ x: "-100%" }}
                      whileHover={{ x: "0%" }}
                      transition={{ duration: 0.3 }}
                    />
                    <span className="relative z-10 group-hover:text-white transition-colors duration-300">
                      Start Free Today
                    </span>
                  </motion.button>
                </Link>

                <motion.button
                  className="px-12 py-4 border-2 border-white/50 text-white rounded-2xl font-semibold text-lg hover:bg-white/10 transition-all duration-300"
                  whileHover={{
                    scale: 1.05,
                    borderColor: "rgba(255,255,255,1)",
                  }}
                  whileTap={{ scale: 0.95 }}
                  onMouseEnter={() => setCursorVariant("button")}
                  onMouseLeave={() => setCursorVariant("default")}
                >
                  Schedule Demo
                </motion.button>
              </motion.div>

              <motion.div
                className="flex flex-wrap items-center justify-center gap-8 text-sm text-gray-400"
                initial={{ opacity: 0 }}
                whileInView={{ opacity: 1 }}
                transition={{ delay: 0.8 }}
              >
                {[
                  "✨ 14-day free trial",
                  "💳 No credit card required",
                  "🚀 Setup in under 30 seconds",
                  "🛡️ Enterprise-grade security",
                ].map((item, index) => (
                  <motion.span
                    key={index}
                    className="flex items-center space-x-2"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.8 + index * 0.1 }}
                    whileHover={{ scale: 1.05, color: "#ffffff" }}
                  >
                    {item}
                  </motion.span>
                ))}
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      </section>
    </div>
  );
};

export default LandingPage;