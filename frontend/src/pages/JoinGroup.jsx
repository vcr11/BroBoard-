import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../api/api';
import { toast } from 'react-toastify';
import { useAuth } from '../contexts/AuthContext';

const JoinGroup = () => {
  const { joinCode } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [joining, setJoining] = useState(false);
  const [groupInfo, setGroupInfo] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      // Store join code for after login
      localStorage.setItem('pendingJoinCode', joinCode);
      navigate('/login');
      return;
    }

    if (joinCode) {
      handleJoin();
    }
  }, [joinCode, isAuthenticated]);

  const handleJoin = async () => {
    setJoining(true);
    try {
      const response = await api.post('/groups/join', {
        join_code: joinCode
      });

      if (response.data.success) {
        toast.success('Successfully joined the group!');
        navigate('/group-selector');
      }
    } catch (error) {
      const errorMsg = error.response?.data?.error || 'Failed to join group';
      toast.error(errorMsg);
      
      if (errorMsg === 'Invalid join code' || errorMsg === 'Join code expired') {
        navigate('/group-selector');
      }
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 relative overflow-hidden flex items-center justify-center p-6">
      {/* Animated Background */}
      <div className="absolute inset-0 -z-10">
        <motion.div
          className="absolute top-1/4 left-1/4 w-96 h-96 bg-gradient-to-br from-blue-400/20 to-purple-400/20 rounded-full filter blur-3xl"
          animate={{
            x: [0, 100, 0],
            y: [0, -50, 0],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "linear"
          }}
        />
        <motion.div
          className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-gradient-to-br from-purple-400/20 to-pink-400/20 rounded-full filter blur-3xl"
          animate={{
            x: [0, -100, 0],
            y: [0, 50, 0],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "linear"
          }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="bg-white/10 backdrop-blur-xl rounded-3xl p-12 text-center max-w-md w-full border border-white/20 shadow-2xl relative z-10"
      >
        {joining ? (
          <>
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              className="w-16 h-16 border-4 border-blue-400/30 border-t-blue-400 rounded-full mx-auto mb-6"
            />
            <h2 className="text-3xl font-bold text-white mb-4">Joining Group...</h2>
            <p className="text-blue-200/80 text-lg">Code: <span className="font-mono bg-white/20 px-2 py-1 rounded-lg">{joinCode}</span></p>
            <div className="mt-6">
              <div className="w-full bg-white/20 rounded-full h-2">
                <motion.div
                  className="h-full bg-gradient-to-r from-blue-500 to-purple-600 rounded-full"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
              </div>
            </div>
          </>
        ) : (
          <>
            <motion.div
              animate={{ 
                rotate: [0, 10, -10, 0],
                scale: [1, 1.1, 1]
              }}
              transition={{ duration: 4, repeat: Infinity }}
              className="text-8xl mb-8"
            >
              🔑
            </motion.div>
            <h2 className="text-3xl font-bold text-white mb-4">Join Group</h2>
            <p className="text-blue-200/80 text-lg mb-8 leading-relaxed">
              You're about to join a group with code:
            </p>
            <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-4 mb-8 border border-white/30">
              <span className="font-mono text-2xl text-white font-bold tracking-widest">{joinCode}</span>
            </div>
            <motion.button
              whileHover={{ scale: 1.05, y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={handleJoin}
              className="bg-gradient-to-r from-green-500 to-blue-600 hover:from-green-600 hover:to-blue-700 text-white px-10 py-4 rounded-2xl font-bold text-lg shadow-xl transition-all duration-300 flex items-center justify-center space-x-3 mx-auto"
            >
              <span>✨</span>
              <span>Join Now</span>
              <motion.span
                animate={{ x: [0, 3, 0] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              >
                →
              </motion.span>
            </motion.button>
          </>
        )}
      </motion.div>
    </div>
  );
};

export default JoinGroup;