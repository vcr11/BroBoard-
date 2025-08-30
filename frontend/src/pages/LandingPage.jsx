import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from "react-router-dom";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
} from "framer-motion";

const LandingPage = () => {
  const navigate = useNavigate();
  const [currentFeature, setCurrentFeature] = useState(0);
  const [isVisible, setIsVisible] = useState(false);
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);
  const { scrollYProgress } = useScroll({ target: containerRef });

  const smoothScrollY = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
  });
  const heroY = useTransform(smoothScrollY, [0, 1], [0, -100]);
  const heroOpacity = useTransform(smoothScrollY, [0, 0.3], [1, 0]);

  useEffect(() => {
    setIsVisible(true);
    const interval = setInterval(() => {
      setCurrentFeature((prev) => (prev + 1) % 4);
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const handleMouseMove = (e) => {
      setMousePosition({ x: e.clientX, y: e.clientY });
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const features = [
    {
      icon: "🎯",
      title: "Smart Goals",
      desc: "AI-powered goal tracking with predictive insights",
      gradient: "from-blue-500 to-indigo-600",
    },
    {
      icon: "⚡",
      title: "Instant Setup",
      desc: "Get started in seconds with zero configuration",
      gradient: "from-purple-500 to-pink-600",
    },
    {
      icon: "🤖",
      title: "AI Assistant",
      desc: "Your intelligent helper that learns your workflow",
      gradient: "from-green-500 to-teal-600",
    },
    {
      icon: "📈",
      title: "Analytics",
      desc: "Data-driven insights with real-time reporting",
      gradient: "from-orange-500 to-red-600",
    },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        delayChildren: 0.3,
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: {
      y: 0,
      opacity: 1,
      transition: {
        type: "spring",
        stiffness: 100,
        damping: 10,
      },
    },
  };

  const BroboardLogo = () => (
    <motion.div
      initial={{ opacity: 0, scale: 0.5, rotate: -10 }}
      animate={{ opacity: 1, scale: 1, rotate: 0 }}
      transition={{
        duration: 1,
        type: "spring",
        stiffness: 260,
        damping: 20,
      }}
      className="flex items-center space-x-3"
    >
      <motion.div
        className="relative"
        whileHover={{ scale: 1.1, rotate: 5 }}
        transition={{ type: "spring", stiffness: 400, damping: 10 }}
      >
        <motion.div
          animate={{
            boxShadow: [
              "0 0 20px rgba(99, 102, 241, 0.3)",
              "0 0 40px rgba(99, 102, 241, 0.6)",
              "0 0 20px rgba(99, 102, 241, 0.3)",
            ],
          }}
          transition={{ duration: 3, repeat: Infinity }}
          className="w-12 h-12 bg-gradient-to-br from-indigo-500 via-purple-600 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg"
        >
          <motion.span
            animate={{ rotate: [0, 360] }}
            transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
            className="text-white font-bold text-xl"
          >
            B
          </motion.span>
        </motion.div>
        <motion.div
          className="absolute -inset-1 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-2xl blur opacity-30"
          animate={{ scale: [1, 1.05, 1] }}
          transition={{ duration: 2, repeat: Infinity }}
        />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: 0.5, duration: 0.8 }}
      >
        <motion.h1
          className="text-2xl font-bold bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 bg-clip-text text-transparent"
          whileHover={{ scale: 1.05 }}
        >
          BroBoard
        </motion.h1>
        <motion.p
          className="text-gray-500 text-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          Where teams thrive together
        </motion.p>
      </motion.div>
    </motion.div>
  );

  const FloatingElement = ({ delay, className, children }) => (
    <motion.div
      initial={{ opacity: 0, y: 100 }}
      animate={{
        opacity: [0, 1, 1, 0],
        y: [100, -20, -40, -100],
        x: [0, 10, -10, 0],
      }}
      transition={{
        duration: 8,
        repeat: Infinity,
        delay,
        ease: "easeInOut",
      }}
      className={`absolute ${className}`}
    >
      {children}
    </motion.div>
  );

  return (
    <div ref={containerRef} className="min-h-screen bg-white overflow-hidden">
      {/* Animated Background */}
      <div className="fixed inset-0 pointer-events-none">
        <motion.div
          animate={{
            background: [
              "radial-gradient(circle at 20% 50%, rgba(99, 102, 241, 0.1) 0%, transparent 50%)",
              "radial-gradient(circle at 80% 30%, rgba(168, 85, 247, 0.1) 0%, transparent 50%)",
              "radial-gradient(circle at 40% 70%, rgba(99, 102, 241, 0.1) 0%, transparent 50%)",
            ],
          }}
          transition={{ duration: 10, repeat: Infinity }}
          className="absolute inset-0"
        />

        {/* Floating particles */}
        <FloatingElement delay={0} className="top-1/4 left-1/4">
          <div className="w-3 h-3 bg-indigo-400 rounded-full blur-sm opacity-60" />
        </FloatingElement>
        <FloatingElement delay={2} className="top-1/3 right-1/4">
          <div className="w-2 h-2 bg-purple-400 rounded-full blur-sm opacity-40" />
        </FloatingElement>
        <FloatingElement delay={4} className="bottom-1/3 left-1/3">
          <div className="w-4 h-4 bg-blue-400 rounded-full blur-sm opacity-50" />
        </FloatingElement>
      </div>

      {/* Header */}
      <motion.header
        initial={{ opacity: 0, y: -50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, type: "spring", stiffness: 100 }}
        className="relative z-50 bg-white/90 backdrop-blur-xl border-b border-gray-100/50 px-6 py-4 sticky top-0"
      >
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <BroboardLogo />

          <motion.div
            className="flex items-center space-x-8"
            variants={containerVariants}
            initial="hidden"
            animate="visible"
          >
            <motion.nav
              variants={itemVariants}
              className="hidden lg:flex items-center space-x-8"
            >
              {["Products", "Solutions", "Resources", "Pricing"].map(
                (item, index) => (
                  <motion.span
                    key={item}
                    className="text-gray-600 hover:text-indigo-600 font-medium transition-all duration-300 cursor-pointer relative overflow-hidden group"
                    whileHover={{ scale: 1.05 }}
                  >
                    {item}
                    <motion.div className="absolute bottom-0 left-0 w-full h-0.5 bg-indigo-600 transform -translate-x-full group-hover:translate-x-0 transition-transform duration-300" />
                  </motion.span>
                ),
              )}
            </motion.nav>

            <motion.div
              variants={itemVariants}
              className="flex items-center space-x-4"
            >
              <Link to="/login">
                <motion.button
                  className="px-6 py-2.5 text-gray-600 hover:text-indigo-600 font-medium transition-all duration-300 rounded-lg hover:bg-indigo-50"
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                >
                  Log in
                </motion.button>
              </Link>
              <Link to="/register">
                <motion.button
                  className="relative px-8 py-3 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl font-semibold shadow-lg overflow-hidden group"
                  whileHover={{
                    scale: 1.05,
                    boxShadow: "0 10px 40px rgba(99, 102, 241, 0.4)",
                  }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 400, damping: 10 }}
                >
                  <motion.div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <span className="relative z-10">Get Started →</span>
                </motion.button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </motion.header>

      {/* Hero Section */}
      <motion.section
        style={{ y: heroY, opacity: heroOpacity }}
        className="relative px-6 py-24 bg-gradient-to-br from-gray-50 via-blue-50/30 to-indigo-50/50"
      >
        <div className="max-w-6xl mx-auto text-center relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.2, type: "spring", stiffness: 80 }}
            className="mb-8"
          >
            <motion.span
              initial={{ opacity: 0, scale: 0.5 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.5, duration: 0.8, type: "spring" }}
              className="inline-flex items-center px-4 py-2 bg-indigo-100 text-indigo-700 rounded-full text-sm font-medium mb-8"
            >
              <motion.span
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                className="mr-2"
              >
                ✨
              </motion.span>
              Introducing AI-powered team management
            </motion.span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
            className="text-6xl lg:text-7xl font-bold mb-6 leading-tight"
          >
            <motion.span
              className="block text-gray-900"
              initial={{ opacity: 0, x: -50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3, duration: 0.8 }}
            >
              One AI work platform
            </motion.span>
            <motion.span
              className="block mt-2"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5, duration: 0.8 }}
            >
              for any kind of{" "}
              <motion.span
                className="bg-gradient-to-r from-indigo-600 via-purple-600 to-blue-600 bg-clip-text text-transparent relative"
                animate={{
                  backgroundPosition: ["0% 50%", "100% 50%", "0% 50%"],
                }}
                transition={{ duration: 5, repeat: Infinity }}
                style={{ backgroundSize: "200% 200%" }}
              >
                teamwork
                <motion.div
                  className="absolute -bottom-2 left-0 right-0 h-1 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-full"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 1, duration: 0.8 }}
                />
              </motion.span>
            </motion.span>
          </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.8 }}
              className="text-xl text-gray-600 mb-12 max-w-4xl mx-auto leading-relaxed"
            >
              Plan and execute work across projects, teams, and households with a
              unified, AI-first collaboration suite that adapts to your workflow
              and grows with your needs.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 1 }}
              className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-12"
            >
              <Link to="/register">
                <motion.button
                  className="relative px-10 py-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-2xl font-semibold text-lg shadow-xl overflow-hidden group"
                  whileHover={{
                    scale: 1.05,
                    boxShadow: "0 20px 60px rgba(99, 102, 241, 0.4)",
                  }}
                  whileTap={{ scale: 0.95 }}
                  transition={{ type: "spring", stiffness: 400, damping: 10 }}
                >
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600"
                    initial={{ opacity: 0 }}
                    whileHover={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                  />
                  <span className="relative z-10 flex items-center space-x-2">
                    <span>Start Free Today</span>
                    <motion.span
                      animate={{ x: [0, 5, 0] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    >
                      →
                    </motion.span>
                  </span>
                </motion.button>
              </Link>

              <Link to="/login">
                <motion.button
                  className="px-10 py-4 border-2 border-gray-300 text-gray-700 rounded-2xl font-semibold text-lg hover:border-indigo-600 hover:text-indigo-600 transition-all duration-300 bg-white/80 backdrop-blur-sm"
                  whileHover={{
                    scale: 1.05,
                    borderColor: "#6366f1",
                    backgroundColor: "rgba(99, 102, 241, 0.05)",
                  }}
                  whileTap={{ scale: 0.95 }}
                >
                  Watch Demo
                </motion.button>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.5, duration: 1 }}
              className="flex items-center justify-center space-x-8 text-sm text-gray-500"
            >
              {[
                { icon: "✨", text: "No credit card needed" },
                { icon: "🚀", text: "Unlimited time on Free plan" },
                { icon: "⚡", text: "Setup in under 30 seconds" },
              ].map((item, index) => (
                <motion.span
                  key={index}
                  className="flex items-center space-x-2"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.7 + index * 0.1 }}
                  whileHover={{ scale: 1.05 }}
                >
                  <motion.span
                    animate={{ rotate: [0, 360] }}
                    transition={{ duration: 4, repeat: Infinity, delay: index }}
                  >
                    {item.icon}
                  </motion.span>
                  <span>{item.text}</span>
                </motion.span>
              ))}
            </motion.div>
          </div>

          <motion.div
            className="absolute top-20 right-20 w-32 h-32 bg-gradient-to-br from-indigo-400/20 to-purple-400/20 rounded-3xl backdrop-blur-sm"
            animate={{
              y: [0, -20, 0],
              rotate: [0, 5, 0],
            }}
            transition={{
              duration: 6,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          />
          <motion.div
            className="absolute bottom-20 left-20 w-24 h-24 bg-gradient-to-br from-blue-400/20 to-indigo-400/20 rounded-2xl backdrop-blur-sm"
            animate={{
              y: [0, 15, 0],
              rotate: [0, -3, 0],
            }}
            transition={{
              duration: 8,
              repeat: Infinity,
              ease: "easeInOut",
              delay: 1,
            }}
          />
        </motion.section>

        {/* Feature Showcase */}
        <section className="px-6 py-24 bg-white relative">
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8 }}
              className="text-center mb-16"
            >
              <motion.h2
                className="text-5xl font-bold text-gray-900 mb-6"
                initial={{ opacity: 0, scale: 0.5 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, type: "spring" }}
              >
                Built for modern teams
              </motion.h2>
              <motion.p
                className="text-xl text-gray-600 max-w-3xl mx-auto"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.3, duration: 0.8 }}
              >
                Experience the future of collaboration with AI-powered insights,
                real-time synchronization, and intelligent automation.
              </motion.p>
            </motion.div>

            <div className="grid lg:grid-cols-2 gap-20 items-center">
              {/* Left Side - Interactive Features */}
              <motion.div
                initial={{ opacity: 0, x: -100 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 1, type: "spring", stiffness: 80 }}
                className="space-y-8"
              >
                <motion.div
                  className="bg-white rounded-3xl p-8 shadow-2xl border border-gray-100 relative overflow-hidden"
                  whileHover={{ scale: 1.02, y: -5 }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                >
                  <motion.div
                    className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-purple-500"
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: 0.5, duration: 1 }}
                  />

                  <h3 className="text-2xl font-bold text-gray-900 mb-8">
                    What would you like to manage?
                  </h3>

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
                      { icon: "🚀", label: "Product", active: false },
                    ].map((item, index) => (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, scale: 0.5 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ delay: index * 0.1, type: "spring" }}
                        whileHover={{
                          scale: 1.1,
                          rotateZ: item.active ? 0 : 5,
                        }}
                        className={`p-4 rounded-2xl text-center transition-all duration-300 cursor-pointer relative overflow-hidden ${
                          item.active
                            ? "bg-gradient-to-br from-indigo-600 to-purple-600 text-white shadow-xl"
                            : "bg-gray-50 hover:bg-gray-100 text-gray-700 hover:shadow-lg"
                        }`}
                      >
                        {item.active && (
                          <motion.div
                            className="absolute inset-0 bg-gradient-to-br from-purple-600 to-pink-600 opacity-0"
                            whileHover={{ opacity: 1 }}
                            transition={{ duration: 0.3 }}
                          />
                        )}
                        <div className="relative z-10">
                          <motion.div
                            className="text-2xl mb-2"
                            animate={
                              item.active ? {
                                boxShadow: [
                                  "0 0 10px rgba(255,255,255,0.2)",
                                  "0 0 20px rgba(255,255,255,0.4)",
                                  "0 0 10px rgba(255,255,255,0.2)",
                                ],
                                rotate: [0, 10, -10, 0],
                              } : {}
                            }
                            transition={{ duration: 2, repeat: Infinity }}
                          >
                            {item.icon}
                          </motion.div>
                          <div className="text-sm font-medium">{item.label}</div>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>

                {/* Animated Feature Cards */}
                <div className="grid grid-cols-2 gap-6">
                  {features.map((feature, index) => (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 50, rotateX: -15 }}
                      whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                      viewport={{ once: true }}
                      transition={{
                        delay: index * 0.1,
                        duration: 0.8,
                        type: "spring",
                        stiffness: 100,
                      }}
                      whileHover={{
                        scale: 1.05,
                        y: -10,
                        rotateY: 5,
                        boxShadow: "0 25px 60px rgba(0,0,0,0.1)",
                      }}
                      className={`p-6 rounded-3xl transition-all duration-500 cursor-pointer relative overflow-hidden ${
                        currentFeature === index
                          ? `bg-gradient-to-br ${feature.gradient} text-white shadow-2xl`
                          : "bg-white hover:bg-gray-50 text-gray-700 shadow-xl border border-gray-100"
                      }`}
                    >
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent"
                        initial={{ opacity: 0 }}
                        whileHover={{ opacity: 1 }}
                        transition={{ duration: 0.3 }}
                      />

                      <div className="relative z-10">
                        <motion.div
                          className="text-4xl mb-4"
                          animate={
                            currentFeature === index
                              ? {
                                  scale: [1, 1.2, 1],
                                  rotate: [0, 10, 0],
                                }
                              : {}
                          }
                          transition={{ duration: 2, repeat: Infinity }}
                        >
                          {feature.icon}
                        </motion.div>
                        <h4 className="font-bold text-lg mb-3">
                          {feature.title}
                        </h4>
                        <p className="text-sm opacity-90 leading-relaxed">
                          {feature.desc}
                        </p>
                      </div>
                    </motion.div>
                  ))}
                </div>
              </motion.div>

              {/* Right Side - Enhanced Mock Dashboard */}
              <motion.div
                initial={{ opacity: 0, x: 100, rotateY: -15 }}
                whileInView={{ opacity: 1, x: 0, rotateY: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 1.2, type: "spring", stiffness: 80 }}
                className="relative perspective-1000"
              >
                <motion.div
                  className="bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden relative"
                  whileHover={{
                    scale: 1.02,
                    rotateY: 5,
                    rotateX: 2,
                    boxShadow: "0 30px 80px rgba(0,0,0,0.15)",
                  }}
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                >
                  {/* Glow effect */}
                  <motion.div
                    className="absolute -inset-1 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-3xl blur opacity-20"
                    animate={{ scale: [1, 1.02, 1] }}
                    transition={{ duration: 3, repeat: Infinity }}
                  />

                  {/* Dashboard Header */}
                  <motion.div
                    className="relative bg-gradient-to-r from-indigo-600 to-purple-600 p-6"
                    initial={{ opacity: 0, y: -20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                  >
                    <div className="flex items-center justify-between text-white">
                      <div className="flex items-center space-x-3">
                        <motion.div
                          className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm"
                          whileHover={{ rotate: 360 }}
                          transition={{ duration: 0.8 }}
                        >
                          <span className="text-sm font-bold">B</span>
                        </motion.div>
                        <span className="font-semibold text-lg">
                          Project Dashboard
                        </span>
                      </div>
                      <motion.div
                        className="flex items-center space-x-2"
                        animate={{ scale: [1, 1.1, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                      >
                        <div className="w-3 h-3 bg-green-400 rounded-full"></div>
                        <span className="text-sm">Live</span>
                      </motion.div>
                    </div>
                  </motion.div>

                  {/* Dashboard Content */}
                  <div className="p-8 relative">
                    <motion.div
                      className="mb-8"
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 }}
                    >
                      <h4 className="font-semibold text-gray-900 mb-6 text-lg">
                        AI Smart Goals
                      </h4>
                      <div className="space-y-4">
                        {[
                          {
                            progress: 85,
                            color: "indigo",
                            task: "Frontend Development",
                          },
                          {
                            progress: 92,
                            color: "green",
                            task: "API Integration",
                          },
                          {
                            progress: 78,
                            color: "purple",
                            task: "Database Setup",
                          },
                          { progress: 95, color: "blue", task: "Testing & QA" },
                        ].map((item, index) => (
                          <motion.div
                            key={index}
                            initial={{ opacity: 0, x: -30 }}
                            whileInView={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.7 + index * 0.1 }}
                            whileHover={{ scale: 1.02, x: 5 }}
                            className="group p-4 bg-gray-50 rounded-2xl hover:bg-gray-100 transition-all duration-300"
                          >
                            <div className="flex items-center space-x-4">
                              <motion.div
                                className={`w-5 h-5 bg-${item.color}-600 rounded-lg`}
                                whileHover={{ rotate: 45, scale: 1.2 }}
                              />
                              <div className="flex-1">
                                <div className="flex items-center justify-between mb-2">
                                  <span className="font-medium text-gray-900">
                                    {item.task}
                                  </span>
                                  <span className="text-sm text-gray-600">
                                    {item.progress}%
                                  </span>
                                </div>
                                <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                                  <motion.div
                                    className={`h-2 bg-gradient-to-r from-${item.color}-500 to-${item.color}-600 rounded-full`}
                                    initial={{ width: 0 }}
                                    whileInView={{ width: `${item.progress}%` }}
                                    transition={{
                                      delay: 1 + index * 0.1,
                                      duration: 1.5,
                                      ease: "easeOut",
                                    }}
                                  />
                                </div>
                              </div>
                              <motion.div
                                className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center"
                                whileHover={{ scale: 1.2, rotate: 360 }}
                                transition={{ duration: 0.3 }}
                              >
                                <span className="text-xs text-green-600">✓</span>
                              </motion.div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>

                    <motion.div
                      className="flex items-center justify-center p-6 bg-gradient-to-r from-green-50 to-emerald-50 rounded-2xl border border-green-200"
                      initial={{ opacity: 0, scale: 0.8 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 1.2, type: "spring" }}
                      whileHover={{ scale: 1.05 }}
                    >
                      <motion.div
                        className="flex items-center space-x-3 text-green-700"
                        animate={{ x: [-5, 5, -5] }}
                        transition={{ duration: 3, repeat: Infinity }}
                      >
                        <motion.span
                          className="w-3 h-3 bg-green-500 rounded-full"
                          animate={{ scale: [1, 1.5, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        />
                        <span className="font-semibold">
                          All systems operational
                        </span>
                        <motion.span
                          animate={{ rotate: [0, 360] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        >
                          🚀
                        </motion.span>
                      </motion.div>
                    </motion.div>
                  </div>
                </motion.div>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Enhanced Testimonials */}
        <section className="px-6 py-24 bg-gradient-to-br from-gray-50 to-blue-50/30">
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="text-center mb-16"
            >
              <motion.h3
                className="text-4xl font-bold text-gray-900 mb-6"
                initial={{ opacity: 0, scale: 0.5 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", duration: 0.8 }}
              >
                Loved by teams worldwide
              </motion.h3>
              <motion.p
                className="text-gray-600 text-lg"
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                Join thousands of teams already transforming their workflow
              </motion.p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-8 mb-20">
              {[
                {
                  quote:
                    "BroBoard's AI insights helped us increase productivity by 40%. The automation features are game-changing!",
                  author: "Sarah Chen",
                  role: "Product Manager",
                  company: "TechCorp",
                  avatar: "S",
                  rating: 5,
                },
                {
                  quote:
                    "Finally, a tool that understands how real teams work. The household features are surprisingly powerful.",
                  author: "Mike Johnson",
                  role: "Family Organizer",
                  company: "Johnson Household",
                  avatar: "M",
                  rating: 5,
                },
                {
                  quote:
                    "The expense tracking with predictive budgeting saved our startup $50K in the first quarter.",
                  author: "Alex Rivera",
                  role: "Finance Lead",
                  company: "StartupXYZ",
                  avatar: "A",
                  rating: 5,
                },
              ].map((testimonial, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 100, rotateX: -15 }}
                  whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    delay: index * 0.2,
                    duration: 0.8,
                    type: "spring",
                    stiffness: 100,
                  }}
                  whileHover={{
                    scale: 1.03,
                    y: -10,
                    boxShadow: "0 25px 60px rgba(0,0,0,0.1)",
                  }}
                  className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100 relative overflow-hidden"
                >
                  <motion.div
                    className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-yellow-400 to-orange-500"
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    transition={{ delay: index * 0.2 + 0.5, duration: 1 }}
                  />

                  <motion.div
                    className="flex text-yellow-500 text-lg mb-6"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    transition={{ delay: index * 0.2 + 0.8 }}
                  >
                    {[...Array(testimonial.rating)].map((_, i) => (
                      <motion.span
                        key={i}
                        initial={{ opacity: 0, scale: 0 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        transition={{ delay: index * 0.2 + 0.8 + i * 0.1 }}
                        whileHover={{ scale: 1.3, rotate: 360 }}
                      >
                        ⭐
                      </motion.span>
                    ))}
                  </motion.div>

                  <motion.p
                    className="text-gray-700 mb-8 italic text-lg leading-relaxed"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    transition={{ delay: index * 0.2 + 1 }}
                  >
                    "{testimonial.quote}"
                  </motion.p>

                  <div className="flex items-center space-x-4">
                    <motion.div
                      className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-purple-600 rounded-full flex items-center justify-center text-white font-bold text-lg shadow-lg"
                      whileHover={{ scale: 1.1, rotate: 5 }}
                    >
                      {testimonial.avatar}
                    </motion.div>
                    <div>
                      <div className="font-semibold text-gray-900 text-lg">
                        {testimonial.author}
                      </div>
                      <div className="text-gray-600">
                        {testimonial.role}, {testimonial.company}
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Trust Indicators */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="text-center"
            >
              <p className="text-gray-600 mb-8 text-lg">
                Trusted by innovative teams worldwide
              </p>
              <div className="flex flex-wrap justify-center items-center gap-8 text-gray-500">
                {[
                  { icon: "🏢", label: "Enterprise Ready", color: "blue" },
                  { icon: "🔒", label: "Bank-Level Security", color: "green" },
                  { icon: "⚡", label: "99.9% Uptime", color: "yellow" },
                  { icon: "🚀", label: "Infinitely Scalable", color: "purple" },
                  { icon: "🎯", label: "AI-Powered", color: "pink" },
                ].map((badge, index) => (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, y: 20, scale: 0.8 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ delay: index * 0.1, type: "spring" }}
                    whileHover={{
                      scale: 1.1,
                      y: -5,
                      color: `rgb(var(--color-${badge.color}-600))`,
                    }}
                    className="flex items-center space-x-2 px-4 py-2 bg-white rounded-full shadow-lg font-medium transition-all duration-300 cursor-pointer"
                  >
                    <motion.span
                      animate={{ rotate: [0, 360] }}
                      transition={{ duration: 4, repeat: Infinity, delay: index }}
                    >
                      {badge.icon}
                    </motion.span>
                    <span>{badge.label}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </div>
        </section>

        {/* Use Cases Section */}
        <section className="px-6 py-24 bg-white">
          <div className="max-w-7xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="text-center mb-20"
            >
              <motion.h3
                className="text-5xl font-bold text-gray-900 mb-6"
                initial={{ opacity: 0, scale: 0.5 }}
                whileInView={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", duration: 0.8 }}
              >
                Perfect for any team structure
              </motion.h3>
              <motion.p
                className="text-xl text-gray-600 max-w-3xl mx-auto"
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
              >
                From households to enterprises, BroBoard adapts to your unique
                workflow
              </motion.p>
            </motion.div>

            <div className="grid md:grid-cols-3 gap-10">
              {[
                {
                  icon: "🏠",
                  title: "Households",
                  description:
                    "Coordinate chores, expenses, and family schedules with AI-powered suggestions",
                  benefits: [
                    "Smart chore rotation",
                    "Automated expense splitting",
                    "Family calendar sync",
                  ],
                  gradient: "from-emerald-500 to-teal-600",
                  mockData: { tasks: "12", savings: "$240" },
                },
                {
                  icon: "💼",
                  title: "Small Teams",
                  description:
                    "Boost productivity with intelligent task management and team insights",
                  benefits: [
                    "AI task assignment",
                    "Performance analytics",
                    "Burnout prevention",
                  ],
                  gradient: "from-blue-500 to-indigo-600",
                  mockData: { productivity: "+40%", efficiency: "95%" },
                },
                {
                  icon: "🚀",
                  title: "Enterprises",
                  description:
                    "Scale efficiently with advanced automation and business intelligence",
                  benefits: [
                    "Enterprise security",
                    "Custom integrations",
                    "Advanced reporting",
                  ],
                  gradient: "from-purple-500 to-pink-600",
                  mockData: { users: "10K+", savings: "$2M+" },
                },
              ].map((useCase, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, y: 100, rotateX: -20 }}
                  whileInView={{ opacity: 1, y: 0, rotateX: 0 }}
                  viewport={{ once: true }}
                  transition={{
                    delay: index * 0.2,
                    duration: 0.8,
                    type: "spring",
                    stiffness: 100,
                  }}
                  whileHover={{
                    scale: 1.05,
                    y: -15,
                    rotateY: 5,
                    boxShadow: "0 30px 80px rgba(0,0,0,0.12)",
                  }}
                  className="bg-white rounded-3xl p-8 shadow-xl border border-gray-100 relative overflow-hidden group"
                >
                  {/* Animated background gradient */}
                  <motion.div
                    className={`absolute inset-0 bg-gradient-to-br ${useCase.gradient} opacity-0 group-hover:opacity-5 transition-opacity duration-500`}
                  />

                  {/* Content */}
                  <div className="relative z-10">
                    <motion.div
                      className="text-5xl mb-6"
                      whileHover={{
                        scale: 1.2,
                        rotate: [0, -10, 10, 0],
                        y: -5,
                      }}
                      transition={{ duration: 0.5 }}
                    >
                      {useCase.icon}
                    </motion.div>

                    <h4 className="font-bold text-2xl text-gray-900 mb-4">
                      {useCase.title}
                    </h4>
                    <p className="text-gray-600 mb-8 leading-relaxed text-lg">
                      {useCase.description}
                    </p>

                    {/* Mock metrics */}
                    <motion.div
                      className="mb-6 p-4 bg-gray-50 rounded-2xl"
                      initial={{ opacity: 0, scale: 0.8 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      transition={{ delay: index * 0.2 + 0.5 }}
                    >
                      <div className="flex justify-between text-sm">
                        {Object.entries(useCase.mockData).map(([key, value]) => (
                          <div key={key} className="text-center">
                            <motion.div
                              className="font-bold text-xl text-gray-900"
                              initial={{ opacity: 0, y: 20 }}
                              whileInView={{ opacity: 1, y: 0 }}
                              transition={{ delay: index * 0.2 + 0.8 }}
                            >
                              {value}
                            </motion.div>
                            <div className="text-gray-600 capitalize">{key}</div>
                          </div>
                        ))}
                      </div>
                    </motion.div>

                    <ul className="space-y-3">
                      {useCase.benefits.map((benefit, idx) => (
                        <motion.li
                          key={idx}
                          initial={{ opacity: 0, x: -20 }}
                          whileInView={{ opacity: 1, x: 0 }}
                          transition={{ delay: index * 0.2 + 0.3 + idx * 0.1 }}
                          whileHover={{ x: 5 }}
                          className="flex items-center text-gray-700 group"
                        >
                          <motion.span
                            className="text-green-500 mr-3 text-lg"
                            whileHover={{ scale: 1.3, rotate: 360 }}
                          >
                            ✓
                          </motion.span>
                          <span className="group-hover:text-gray-900 transition-colors">
                            {benefit}
                          </span>
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-6 py-24">
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.8 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1, type: "spring", stiffness: 80 }}
            className="max-w-5xl mx-auto text-center relative"
          >
            <motion.div
              className="bg-gradient-to-br from-indigo-600 via-purple-600 to-blue-700 rounded-3xl p-12 text-white relative overflow-hidden"
              whileHover={{ scale: 1.02 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
            >
              {/* Animated background effects */}
              <motion.div
                className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-purple-600/50 to-pink-600/50"
                animate={{ opacity: [0.3, 0.6, 0.3] }}
                transition={{ duration: 4, repeat: Infinity }}
              />

              {/* Floating elements */}
              <motion.div
                className="absolute top-4 right-4 w-20 h-20 bg-white/10 rounded-full backdrop-blur-sm"
                animate={{
                  scale: [1, 1.2, 1],
                  rotate: [0, 180, 360],
                }}
                transition={{ duration: 8, repeat: Infinity }}
              />
              <motion.div
                className="absolute bottom-4 left-4 w-16 h-16 bg-white/10 rounded-2xl backdrop-blur-sm"
                animate={{
                  y: [0, -20, 0],
                  rotate: [0, -10, 0],
                }}
                transition={{ duration: 6, repeat: Infinity, delay: 2 }}
              />

              <div className="relative z-10">
                <motion.h3
                  className="text-4xl font-bold mb-6"
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  Ready to transform your teamwork?
                </motion.h3>

                <motion.p
                  className="text-xl mb-10 opacity-90 max-w-2xl mx-auto"
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                >
                  Join thousands of teams already using BroBoard to work smarter,
                  not harder
                </motion.p>

                <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-6 mb-10">
                  <Link to="/register">
                    <motion.button
                      className="relative px-10 py-4 bg-white text-indigo-600 rounded-2xl font-bold text-lg shadow-xl overflow-hidden group"
                      whileHover={{
                        scale: 1.05,
                        boxShadow: "0 20px 60px rgba(255,255,255,0.3)",
                      }}
                      whileTap={{ scale: 0.95 }}
                      transition={{ type: "spring", stiffness: 400, damping: 10 }}
                    >
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-indigo-50 to-purple-50"
                        initial={{ x: "-100%" }}
                        whileHover={{ x: "0%" }}
                        transition={{ duration: 0.3 }}
                      />
                      <span className="relative z-10 flex items-center space-x-2">
                        <span>Start Free Today</span>
                        <motion.span
                          animate={{ x: [0, 5, 0] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                        >
                          🚀
                        </motion.span>
                      </span>
                    </motion.button>
                  </Link>

                  <Link to="/login">
                    <motion.button
                      className="px-10 py-4 border-2 border-white/50 text-white rounded-2xl font-semibold text-lg hover:bg-white/10 transition-all duration-300 backdrop-blur-sm"
                      whileHover={{
                        scale: 1.05,
                        borderColor: "rgba(255,255,255,1)",
                        backgroundColor: "rgba(255,255,255,0.1)",
                      }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Sign In
                    </motion.button>
                  </Link>
                </div>

                <motion.div
                  className="flex flex-wrap items-center justify-center gap-6 text-sm opacity-80"
                  initial={{ opacity: 0 }}
                  whileInView={{ opacity: 0.8 }}
                  transition={{ delay: 0.8 }}
                >
                  {[
                    "✨ Free forever plan",
                    "🚀 Upgrade anytime",
                    "💳 No credit card required",
                    "🛡️ Enterprise security",
                  ].map((item, index) => (
                    <motion.span
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 0.8, y: 0 }}
                      transition={{ delay: 0.8 + index * 0.1 }}
                      whileHover={{ scale: 1.05, opacity: 1 }}
                      className="flex items-center space-x-1 transition-all duration-300"
                    >
                      {item}
                    </motion.span>
                  ))}
                </motion.div>
              </div>
            </motion.div>
          </motion.div>
        </section>

        {/* Mouse follower effect */}
        <motion.div
          className="fixed w-6 h-6 bg-gradient-to-br from-indigo-500 to-purple-500 rounded-full pointer-events-none z-50 mix-blend-difference"
          animate={{
            x: mousePosition.x - 12,
            y: mousePosition.y - 12,
          }}
          transition={{
            type: "spring",
            stiffness: 500,
            damping: 28,
          }}
        />
      </div>
    );
  };

  export default LandingPage;