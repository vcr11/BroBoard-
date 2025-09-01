import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const TopBar = () => {
  const navigate = useNavigate();
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showAI, setShowAI] = useState(false);

  // Global keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Cmd/Ctrl + K for search
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowSearch(true);
      }
      // Escape to close modals
      if (e.key === 'Escape') {
        setShowSearch(false);
        setShowQuickAdd(false);
        setShowAI(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const SearchModal = () => (
    <AnimatePresence>
      {showSearch && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-20 p-4 z-50">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white/10 backdrop-blur-xl rounded-2xl w-full max-w-2xl border border-white/20"
          >
            <div className="p-4 border-b border-white/10">
              <div className="relative">
                <svg className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-blue-200/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                  type="text"
                  placeholder="Search tasks, expenses, people..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 bg-transparent text-white placeholder-blue-200/60 focus:outline-none text-lg"
                  autoFocus
                />
                <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-blue-200/60 text-sm">
                  ESC to close
                </div>
              </div>
            </div>
            
            {searchQuery && (
              <div className="p-4">
                <div className="text-blue-200/60 text-sm mb-3">Search results for "{searchQuery}"</div>
                <div className="space-y-2">
                  <div className="p-3 bg-white/10 rounded-xl hover:bg-white/20 cursor-pointer transition-colors">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                        <span className="text-blue-400">📝</span>
                      </div>
                      <div>
                        <div className="text-white font-medium">Sample Task</div>
                        <div className="text-blue-200/60 text-sm">Tasks • Due tomorrow</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {!searchQuery && (
              <div className="p-4">
                <div className="text-blue-200/60 text-sm mb-3">Recent</div>
                <div className="space-y-2">
                  <div className="p-3 bg-white/10 rounded-xl hover:bg-white/20 cursor-pointer transition-colors">
                    <div className="flex items-center space-x-3">
                      <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                        <span className="text-green-400">📋</span>
                      </div>
                      <div>
                        <div className="text-white font-medium">Tasks Board</div>
                        <div className="text-blue-200/60 text-sm">Last accessed today</div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  const QuickAddModal = () => (
    <AnimatePresence>
      {showQuickAdd && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="bg-white/10 backdrop-blur-xl rounded-2xl p-6 w-full max-w-md border border-white/20"
          >
            <h3 className="text-xl font-bold text-white mb-4">Quick Add</h3>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => { setShowQuickAdd(false); navigate('/create-task'); }}
                className="flex flex-col items-center space-y-2 p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
              >
                <span className="text-3xl">📝</span>
                <span className="text-white font-medium">Task</span>
              </button>
              <button
                onClick={() => { setShowQuickAdd(false); navigate('/expenses'); }}
                className="flex flex-col items-center space-y-2 p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
              >
                <span className="text-3xl">💳</span>
                <span className="text-white font-medium">Expense</span>
              </button>
              <button
                onClick={() => { setShowQuickAdd(false); navigate('/teams'); }}
                className="flex flex-col items-center space-y-2 p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
              >
                <span className="text-3xl">👥</span>
                <span className="text-white font-medium">Invite</span>
              </button>
              <button
                onClick={() => { setShowQuickAdd(false); navigate('/boards'); }}
                className="flex flex-col items-center space-y-2 p-4 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
              >
                <span className="text-3xl">📋</span>
                <span className="text-white font-medium">Board</span>
              </button>
            </div>
            <button
              onClick={() => setShowQuickAdd(false)}
              className="w-full mt-4 py-2 text-blue-200/70 hover:text-white transition-colors"
            >
              Cancel
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <>
      <div className="h-16 bg-white/5 backdrop-blur-xl border-b border-white/10 flex items-center justify-between px-6">
        {/* Search */}
        <div className="flex-1 max-w-2xl">
          <button
            onClick={() => setShowSearch(true)}
            className="w-full flex items-center space-x-3 px-4 py-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors text-left"
          >
            <svg className="w-5 h-5 text-blue-200/60" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span className="text-blue-200/60">Search anything...</span>
            <div className="ml-auto flex items-center space-x-1 text-blue-200/40 text-xs">
              <kbd className="px-2 py-1 bg-white/10 rounded">⌘</kbd>
              <kbd className="px-2 py-1 bg-white/10 rounded">K</kbd>
            </div>
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center space-x-3 ml-6">
          <button
            onClick={() => setShowQuickAdd(true)}
            className="p-2 bg-blue-500/20 hover:bg-blue-500/30 text-blue-300 rounded-xl transition-colors"
            title="Quick Add (Ctrl+N)"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
          </button>

          <button
            onClick={() => setShowAI(true)}
            className="p-2 bg-purple-500/20 hover:bg-purple-500/30 text-purple-300 rounded-xl transition-colors"
            title="AI Assistant"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
            </svg>
          </button>
        </div>
      </div>

      <SearchModal />
      <QuickAddModal />
    </>
  );
};

export default TopBar;