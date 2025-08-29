
import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAppContext } from '../App';

const NotificationBell = () => {
  const context = useAppContext();
  const [isOpen, setIsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    // Mock notifications for now
    const mockNotifications = [
      {
        id: 1,
        message: "New task assigned: Complete project proposal",
        timestamp: new Date().toISOString(),
        read: false,
        type: 'task'
      },
      {
        id: 2,
        message: "Expense approved: Office supplies",
        timestamp: new Date(Date.now() - 3600000).toISOString(),
        read: false,
        type: 'expense'
      }
    ];

    // Only set mock notifications if the context notifications are not yet initialized or are empty
    if (context && context.setNotifications && (!context.notifications || context.notifications.length === 0)) {
      context.setNotifications(mockNotifications);
    }
  }, [context]);

  useEffect(() => {
    if (context && context.notifications && Array.isArray(context.notifications)) {
      setUnreadCount(context.notifications.filter(n => !n.read).length);
    }
  }, [context?.notifications]);

  // Return null if context is not available
  if (!context) {
    return null;
  }

  const { notifications = [], setNotifications = () => {} } = context;

  const markAsRead = (notificationId) => {
    if (setNotifications && typeof setNotifications === 'function') {
      setNotifications(prev => 
        Array.isArray(prev) ? prev.map(n => n.id === notificationId ? {...n, read: true} : n) : []
      );
    }
  };

  const markAllAsRead = () => {
    if (setNotifications && typeof setNotifications === 'function') {
      setNotifications(prev => 
        Array.isArray(prev) ? prev.map(n => ({ ...n, read: true })) : []
      );
      setUnreadCount(0);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all duration-200"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-3.5-3.5a2.828 2.828 0 000-4L19 7h-5m0 10H9m6 0a1 1 0 01-1-1v-4a5 5 0 00-10 0v4a1 1 0 01-1 1m12 0h1m-1 0v-1a1 1 0 00-1-1h-1m2 2h-1" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -10 }}
            className="absolute right-0 mt-2 w-80 bg-white rounded-xl border border-gray-200 shadow-xl z-50"
          >
            <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-sm text-indigo-600 hover:text-indigo-800"
                >
                  Mark all read
                </button>
              )}
            </div>
            <div className="max-h-64 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-4 py-6 text-center text-gray-500">
                  No notifications
                </div>
              ) : (
                (notifications || []).slice(0, 5).map(notification => (
                  <div
                    key={notification.id}
                    className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50 cursor-pointer ${
                      !notification.read ? 'bg-indigo-50' : ''
                    }`}
                    onClick={() => markAsRead(notification.id)}
                  >
                    <div className="flex items-start space-x-3">
                      <div className={`w-2 h-2 rounded-full mt-2 ${
                        !notification.read ? 'bg-indigo-500' : 'bg-gray-300'
                      }`} />
                      <div className="flex-1">
                        <p className="text-sm text-gray-900">{notification.message}</p>
                        <p className="text-xs text-gray-500 mt-1">
                          {new Date(notification.timestamp).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default NotificationBell;
