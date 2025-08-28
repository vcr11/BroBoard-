
import React, { useState, useEffect } from 'react';
import { taskAPI } from '../api/api';

const SmartNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    checkForSmartNotifications();
    
    // Check every hour for new notifications
    const interval = setInterval(checkForSmartNotifications, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const checkForSmartNotifications = async () => {
    try {
      const response = await taskAPI.getMyTasks();
      const tasks = response.data.tasks || [];
      
      const now = new Date();
      const smartNotifications = [];

      tasks.forEach(task => {
        if (task.status === 'completed') return;
        
        const dueDate = new Date(task.dueDate);
        const timeDiff = dueDate.getTime() - now.getTime();
        const daysDiff = Math.ceil(timeDiff / (1000 * 3600 * 24));

        // Smart notification logic
        if (daysDiff === 1) {
          smartNotifications.push({
            id: `due-tomorrow-${task.id}`,
            type: 'due-tomorrow',
            title: 'Task Due Tomorrow',
            message: `"${task.title}" is due tomorrow`,
            priority: task.priority,
            taskId: task.id,
            timestamp: now
          });
        } else if (daysDiff === 0) {
          smartNotifications.push({
            id: `due-today-${task.id}`,
            type: 'due-today',
            title: 'Task Due Today',
            message: `"${task.title}" is due today`,
            priority: 'high',
            taskId: task.id,
            timestamp: now
          });
        } else if (daysDiff < 0) {
          smartNotifications.push({
            id: `overdue-${task.id}`,
            type: 'overdue',
            title: 'Overdue Task',
            message: `"${task.title}" is ${Math.abs(daysDiff)} day(s) overdue`,
            priority: 'high',
            taskId: task.id,
            timestamp: now
          });
        }
      });

      // Filter out notifications we've already shown recently
      const recentNotifications = JSON.parse(
        localStorage.getItem('recentNotifications') || '[]'
      );
      
      const newNotifications = smartNotifications.filter(notif => 
        !recentNotifications.some(recent => 
          recent.id === notif.id && 
          new Date(recent.timestamp).toDateString() === new Date().toDateString()
        )
      );

      if (newNotifications.length > 0) {
        setNotifications(prev => [...newNotifications, ...prev]);
        
        // Update recent notifications in localStorage
        const updatedRecent = [...newNotifications, ...recentNotifications].slice(0, 50);
        localStorage.setItem('recentNotifications', JSON.stringify(updatedRecent));
        
        // Show browser notification if permission granted
        if (Notification.permission === 'granted') {
          newNotifications.forEach(notif => {
            new Notification(notif.title, {
              body: notif.message,
              icon: '/favicon.ico',
              tag: notif.id
            });
          });
        }
      }
    } catch (error) {
      console.error('Error checking for smart notifications:', error);
    }
  };

  const requestNotificationPermission = async () => {
    if ('Notification' in window && Notification.permission === 'default') {
      await Notification.requestPermission();
    }
  };

  const dismissNotification = (notificationId) => {
    setNotifications(prev => prev.filter(n => n.id !== notificationId));
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'due-today': return '🔴';
      case 'due-tomorrow': return '🟡';
      case 'overdue': return '⚠️';
      default: return '📝';
    }
  };

  const unreadCount = notifications.length;

  return (
    <div className="relative">
      {/* Notification Bell */}
      <button
        onClick={() => setShowNotifications(!showNotifications)}
        className="relative p-2 text-gray-300 hover:text-white transition-colors"
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-5 5v-5zM11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notification Dropdown */}
      {showNotifications && (
        <div className="absolute right-0 mt-2 w-80 bg-gray-800 rounded-lg shadow-lg z-50 border border-gray-700">
          <div className="p-4 border-b border-gray-700">
            <div className="flex justify-between items-center">
              <h3 className="text-white font-semibold">Smart Notifications</h3>
              <button
                onClick={requestNotificationPermission}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                Enable Alerts
              </button>
            </div>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-gray-400">
                No new notifications
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className="p-4 border-b border-gray-700 hover:bg-gray-700 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <span className="text-lg">{getNotificationIcon(notification.type)}</span>
                      <div>
                        <h4 className="text-white font-medium text-sm">
                          {notification.title}
                        </h4>
                        <p className="text-gray-300 text-sm">
                          {notification.message}
                        </p>
                        <span className="text-xs text-gray-500">
                          {new Date(notification.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => dismissNotification(notification.id)}
                      className="text-gray-400 hover:text-white ml-2"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SmartNotifications;
