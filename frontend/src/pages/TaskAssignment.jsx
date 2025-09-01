import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../contexts/AuthContext';
import api from '../api/api';

const TaskAssignment = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [assignments, setAssignments] = useState([]);
  const [unassigned, setUnassigned] = useState([]);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  const runAutoAssignment = async () => {
    try {
      setLoading(true);
      setError('');
      
      const response = await api.post('/auto-assign/run');
      const data = response.data;
      
      if (data.success) {
        setAssignments(data.assignments || []);
        setUnassigned(data.unassignedRemaining || []);
        setSummary(data.summary);
      } else {
        throw new Error('Auto-assignment failed');
      }
    } catch (error) {
      console.error('Error running auto-assignment:', error);
      setError(error.response?.data?.error || 'Failed to run auto-assignment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="max-w-6xl mx-auto px-6 py-8">
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-800 mb-2">🤖 Smart Task Assignment</h1>
              <p className="text-slate-600">Automatically assign tasks based on availability and workload</p>
            </div>
            <motion.button
              onClick={runAutoAssignment}
              disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.05 }}
              whileTap={{ scale: loading ? 1 : 0.95 }}
              className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg flex items-center gap-2"
            >
              {loading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Running Assignment...
                </>
              ) : (
                <>
                  🚀 Run Auto Assignment
                </>
              )}
            </motion.button>
          </div>
        </motion.div>

        {/* Error Message */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4"
          >
            <div className="flex items-center">
              <div className="text-red-500 mr-3">⚠️</div>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </motion.div>
        )}

        {/* Summary */}
        {summary && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 bg-white rounded-2xl shadow-lg border border-slate-200 p-6"
          >
            <h2 className="text-xl font-bold text-slate-800 mb-4">📊 Assignment Summary</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-blue-50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-blue-600">{summary.totalTasks}</div>
                <div className="text-sm text-blue-700">Total Tasks</div>
              </div>
              <div className="bg-green-50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-green-600">{summary.assigned}</div>
                <div className="text-sm text-green-700">Successfully Assigned</div>
              </div>
              <div className="bg-orange-50 rounded-xl p-4 text-center">
                <div className="text-2xl font-bold text-orange-600">{summary.unassigned}</div>
                <div className="text-sm text-orange-700">Remaining Unassigned</div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Assignments */}
        {assignments.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 bg-white rounded-2xl shadow-lg border border-slate-200 p-6"
          >
            <h2 className="text-xl font-bold text-slate-800 mb-4">✅ Successful Assignments</h2>
            <div className="space-y-3">
              {assignments.map((assignment, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center justify-between bg-green-50 rounded-xl p-4 border border-green-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                      ✓
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-800">{assignment.taskTitle}</h3>
                      <p className="text-sm text-slate-600">Assigned to {assignment.assignedTo}</p>
                    </div>
                  </div>
                  <div className="text-sm text-green-700 bg-green-100 px-3 py-1 rounded-full">
                    Workload: {assignment.workloadBefore}
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Unassigned Tasks */}
        {unassigned.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 bg-white rounded-2xl shadow-lg border border-slate-200 p-6"
          >
            <h2 className="text-xl font-bold text-slate-800 mb-4">⚠️ Unassigned Tasks</h2>
            <div className="space-y-3">
              {unassigned.map((task, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="flex items-center justify-between bg-orange-50 rounded-xl p-4 border border-orange-200"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center text-white font-bold text-sm">
                      !
                    </div>
                    <div>
                      <h3 className="font-semibold text-slate-800">{task.taskTitle}</h3>
                      <p className="text-sm text-slate-600">{task.reason}</p>
                    </div>
                  </div>
                  <div className="text-sm text-orange-700 bg-orange-100 px-3 py-1 rounded-full">
                    Manual Assignment Needed
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Getting Started */}
        {!summary && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-2xl shadow-lg border border-slate-200 p-8 text-center"
          >
            <div className="text-6xl mb-4">🤖</div>
            <h2 className="text-2xl font-bold text-slate-800 mb-4">Smart Task Assignment</h2>
            <p className="text-slate-600 mb-6 max-w-2xl mx-auto">
              Our AI-powered assignment system considers team member availability, current workload, 
              and task priorities to automatically assign tasks fairly and efficiently.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl">⚖️</span>
                </div>
                <h3 className="font-semibold text-slate-800 mb-2">Fair Distribution</h3>
                <p className="text-sm text-slate-600">Balances workload across team members</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl">📅</span>
                </div>
                <h3 className="font-semibold text-slate-800 mb-2">Availability Aware</h3>
                <p className="text-sm text-slate-600">Considers member availability schedules</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl">🎯</span>
                </div>
                <h3 className="font-semibold text-slate-800 mb-2">Priority Based</h3>
                <p className="text-sm text-slate-600">Assigns high priority tasks first</p>
              </div>
            </div>
            <motion.button
              onClick={runAutoAssignment}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-8 py-3 rounded-xl font-semibold hover:from-blue-600 hover:to-purple-700 transition-all duration-200 shadow-lg"
            >
              Get Started with Auto Assignment
            </motion.button>
          </motion.div>
        )}
      </div>
    </div>
  );
};

export default TaskAssignment;