import React from 'react';
import { motion } from 'framer-motion';

const ErrorState = ({ title = "Something went wrong", message, onRetry, showSupport = true }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="text-center py-12"
  >
    <div className="w-16 h-16 bg-red-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
      <span className="text-red-500 text-2xl">⚠️</span>
    </div>
    <h3 className="text-lg font-semibold text-slate-800 mb-2">{title}</h3>
    <p className="text-slate-600 mb-6 max-w-md mx-auto">
      {message || "Data is taking longer than expected. Please try again."}
    </p>
    <div className="flex gap-3 justify-center">
      {onRetry && (
        <button
          onClick={onRetry}
          className="bg-gradient-to-r from-blue-500 to-purple-600 text-white px-6 py-2 rounded-xl hover:shadow-lg transition-all duration-200"
        >
          Try Again
        </button>
      )}
      {showSupport && (
        <button className="border border-slate-300 text-slate-600 px-6 py-2 rounded-xl hover:bg-slate-50 transition-all">
          Contact Support
        </button>
      )}
    </div>
  </motion.div>
);

const SkeletonLoader = ({ type = "card", count = 3 }) => {
  if (type === "task") {
    return (
      <div className="space-y-4">
        {Array.from({ length: count }).map((_, i) => (
          <div key={i} className="bg-slate-50 rounded-2xl p-5 border border-slate-200/50 animate-pulse">
            <div className="flex items-center gap-4">
              <div className="w-6 h-6 bg-slate-200 rounded-full"></div>
              <div className="flex-1">
                <div className="h-4 bg-slate-200 rounded w-3/4 mb-2"></div>
                <div className="h-3 bg-slate-200 rounded w-1/2"></div>
              </div>
              <div className="w-16 h-6 bg-slate-200 rounded"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/50 animate-pulse">
          <div className="h-4 bg-slate-200 rounded w-1/4 mb-4"></div>
          <div className="space-y-2">
            <div className="h-3 bg-slate-200 rounded w-full"></div>
            <div className="h-3 bg-slate-200 rounded w-3/4"></div>
          </div>
        </div>
      ))}
    </div>
  );
};

export { ErrorState, SkeletonLoader };