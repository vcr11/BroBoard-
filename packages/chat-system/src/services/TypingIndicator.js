
class TypingIndicator {
  constructor(options = {}) {
    this.typingTimeout = options.typingTimeout || 3000; // 3 seconds
    this.typingUsers = new Map(); // roomId -> Set of user IDs
    this.typingTimers = new Map(); // userId -> timer
  }

  startTyping(socket, data) {
    try {
      const { userId, userName, groupCode, channel } = data;
      const roomKey = this.getRoomKey(groupCode, channel);
      
      if (!userId || !groupCode) {
        console.warn('Invalid typing start data:', data);
        return;
      }

      // Initialize room if it doesn't exist
      if (!this.typingUsers.has(roomKey)) {
        this.typingUsers.set(roomKey, new Set());
      }

      // Add user to typing list
      const typingInRoom = this.typingUsers.get(roomKey);
      const wasEmpty = typingInRoom.size === 0;
      
      typingInRoom.add(userId);

      // Clear existing timer for this user
      if (this.typingTimers.has(userId)) {
        clearTimeout(this.typingTimers.get(userId));
      }

      // Set new timer to auto-stop typing
      const timer = setTimeout(() => {
        this.stopTyping(socket, data);
      }, this.typingTimeout);
      
      this.typingTimers.set(userId, timer);

      // Broadcast typing indicator to others in the room
      socket.to(groupCode).emit('user_typing', {
        userId,
        userName,
        channel,
        groupCode,
        timestamp: new Date().toISOString()
      });

      console.log(`👆 User ${userName} (${userId}) started typing in ${roomKey}`);

    } catch (error) {
      console.error('Start typing error:', error);
    }
  }

  stopTyping(socket, data) {
    try {
      const { userId, userName, groupCode, channel } = data;
      const roomKey = this.getRoomKey(groupCode, channel);

      if (!userId || !groupCode) {
        console.warn('Invalid typing stop data:', data);
        return;
      }

      // Remove user from typing list
      if (this.typingUsers.has(roomKey)) {
        const typingInRoom = this.typingUsers.get(roomKey);
        typingInRoom.delete(userId);

        // Clean up empty rooms
        if (typingInRoom.size === 0) {
          this.typingUsers.delete(roomKey);
        }
      }

      // Clear timer
      if (this.typingTimers.has(userId)) {
        clearTimeout(this.typingTimers.get(userId));
        this.typingTimers.delete(userId);
      }

      // Broadcast stop typing to others in the room
      socket.to(groupCode).emit('user_stopped_typing', {
        userId,
        userName,
        channel,
        groupCode,
        timestamp: new Date().toISOString()
      });

      console.log(`✋ User ${userName} (${userId}) stopped typing in ${roomKey}`);

    } catch (error) {
      console.error('Stop typing error:', error);
    }
  }

  handleUserDisconnect(userId) {
    try {
      // Clear any existing timer
      if (this.typingTimers.has(userId)) {
        clearTimeout(this.typingTimers.get(userId));
        this.typingTimers.delete(userId);
      }

      // Remove user from all typing rooms
      for (const [roomKey, typingSet] of this.typingUsers) {
        if (typingSet.has(userId)) {
          typingSet.delete(userId);
          
          // Clean up empty rooms
          if (typingSet.size === 0) {
            this.typingUsers.delete(roomKey);
          }
        }
      }

      console.log(`🔌 Cleaned up typing indicators for disconnected user ${userId}`);

    } catch (error) {
      console.error('User disconnect cleanup error:', error);
    }
  }

  getTypingUsers(groupCode, channel = 'general') {
    const roomKey = this.getRoomKey(groupCode, channel);
    const typingSet = this.typingUsers.get(roomKey);
    return typingSet ? Array.from(typingSet) : [];
  }

  isUserTyping(userId, groupCode, channel = 'general') {
    const roomKey = this.getRoomKey(groupCode, channel);
    const typingSet = this.typingUsers.get(roomKey);
    return typingSet ? typingSet.has(userId) : false;
  }

  getRoomKey(groupCode, channel = 'general') {
    return `${groupCode}:${channel}`;
  }

  getTypingStatus(groupCode, channel = 'general') {
    const roomKey = this.getRoomKey(groupCode, channel);
    const typingUsers = this.getTypingUsers(groupCode, channel);
    
    return {
      roomKey,
      typingCount: typingUsers.length,
      typingUsers,
      hasTypingUsers: typingUsers.length > 0
    };
  }

  getAllTypingStatus() {
    const status = {};
    
    for (const [roomKey, typingSet] of this.typingUsers) {
      const [groupCode, channel] = roomKey.split(':');
      status[roomKey] = {
        groupCode,
        channel: channel || 'general',
        typingCount: typingSet.size,
        typingUsers: Array.from(typingSet)
      };
    }

    return status;
  }

  cleanupStaleIndicators() {
    // This method can be called periodically to clean up any stale indicators
    const now = Date.now();
    const staleThreshold = this.typingTimeout * 2; // Double the normal timeout

    for (const [userId, timer] of this.typingTimers) {
      // Force cleanup of very old timers
      const timerAge = now - timer._idleStart;
      if (timerAge > staleThreshold) {
        clearTimeout(timer);
        this.typingTimers.delete(userId);
        
        // Remove from all rooms
        for (const [roomKey, typingSet] of this.typingUsers) {
          typingSet.delete(userId);
          if (typingSet.size === 0) {
            this.typingUsers.delete(roomKey);
          }
        }
        
        console.log(`🧹 Cleaned up stale typing indicator for user ${userId}`);
      }
    }
  }

  getStats() {
    return {
      activeRooms: this.typingUsers.size,
      totalTypingUsers: Array.from(this.typingUsers.values())
        .reduce((total, set) => total + set.size, 0),
      activeTimers: this.typingTimers.size,
      typingTimeout: this.typingTimeout
    };
  }

  // Utility method to start cleanup interval
  startCleanupInterval(intervalMs = 30000) { // 30 seconds
    this.cleanupInterval = setInterval(() => {
      this.cleanupStaleIndicators();
    }, intervalMs);
    
    console.log(`🧹 Started typing indicator cleanup interval (${intervalMs}ms)`);
  }

  stopCleanupInterval() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      console.log('🧹 Stopped typing indicator cleanup interval');
    }
  }
}

module.exports = TypingIndicator;
