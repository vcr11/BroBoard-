
const WebSocket = require('ws');

class WebSocketService {
  constructor() {
    this.wss = null;
    this.clients = new Map(); // userId -> websocket connection
  }

  initialize(server) {
    this.wss = new WebSocket.Server({ server });
    
    this.wss.on('connection', (ws, req) => {
      console.log('🔌 New WebSocket connection');
      
      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          
          if (data.type === 'authenticate') {
            this.authenticateClient(ws, data.token);
          } else if (data.type === 'chat_message') {
            // Handle real-time chat messages
            this.handleChatMessage(ws, data.data);
          } else if (data.type === 'user_typing') {
            // Handle typing indicators
            this.handleUserTyping(ws, data.data);
          } else if (data.type === 'user_stopped_typing') {
            // Handle stopped typing indicators
            this.handleUserStoppedTyping(ws, data.data);
          }
        } catch (error) {
          console.error('WebSocket message error:', error);
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Invalid message format'
          }));
        }
      });

      ws.on('close', () => {
        this.removeClient(ws);
      });

      ws.on('error', (error) => {
        console.error('WebSocket error:', error);
        this.removeClient(ws);
      });
    });
  }

  authenticateClient(ws, token) {
    try {
      const jwt = require('jsonwebtoken');
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      
      ws.userId = decoded.id;
      this.clients.set(decoded.id, ws);
      
      ws.send(JSON.stringify({
        type: 'authenticated',
        success: true
      }));
      
      console.log(`✅ User ${decoded.id} authenticated via WebSocket`);
    } catch (error) {
      ws.send(JSON.stringify({
        type: 'authentication_error',
        error: 'Invalid token'
      }));
    }
  }

  removeClient(ws) {
    if (ws.userId) {
      this.clients.delete(ws.userId);
      console.log(`🔌 User ${ws.userId} disconnected`);
    }
  }

  // Real-time notifications
  notifyUser(userId, data) {
    const client = this.clients.get(userId);
    if (client && client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(data));
    }
  }

  // Broadcast to group members
  notifyGroup(groupCode, data, excludeUserId = null) {
    this.clients.forEach((client, userId) => {
      if (userId !== excludeUserId && client.readyState === WebSocket.OPEN) {
        // Note: In production, you'd check if user belongs to the group
        client.send(JSON.stringify(data));
      }
    });
  }

  // Real-time task updates
  notifyTaskUpdate(taskData, groupCode) {
    this.notifyGroup(groupCode, {
      type: 'task_update',
      data: taskData,
      timestamp: new Date().toISOString()
    });
  }

  // Real-time expense updates
  notifyExpenseUpdate(expenseData, groupCode) {
    this.notifyGroup(groupCode, {
      type: 'expense_update',
      data: expenseData,
      timestamp: new Date().toISOString()
    });
  }

  // AI insights notifications
  notifyAIInsight(insight, userId) {
    this.notifyUser(userId, {
      type: 'ai_insight',
      data: insight,
      timestamp: new Date().toISOString()
    });
  }

  // Analytics update notifications
  notifyAnalyticsUpdate(analyticsData, groupCode) {
    this.notifyGroup(groupCode, {
      type: 'analytics_update',
      data: analyticsData,
      timestamp: new Date().toISOString()
    });
  }

  // Real-time data refresh
  async triggerAnalyticsRefresh(groupCode) {
    try {
      // This would trigger a recalculation of analytics
      this.notifyGroup(groupCode, {
        type: 'analytics_refresh_needed',
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error triggering analytics refresh:', error);
    }
  }

  // Handle chat message broadcasting
  async handleChatMessage(ws, messageData) {
    if (ws.userId && ws.groupCode) {
      try {
        // Ensure message is saved to database first
        const Chat = require('../models/Chat');
        const savedMessage = await Chat.createMessage({
          ...messageData,
          groupCode: ws.groupCode
        });

        // Then broadcast the saved message
        this.notifyGroup(ws.groupCode, {
          type: 'chat_message',
          data: savedMessage,
          timestamp: new Date().toISOString()
        }, ws.userId);
      } catch (error) {
        console.error('Error handling chat message:', error);
        // Send error back to sender
        ws.send(JSON.stringify({
          type: 'message_error',
          error: 'Failed to save message'
        }));
      }
    }
  }

  // Handle typing indicators
  handleUserTyping(ws, typingData) {
    if (ws.userId) {
      // Get user's group from database and store in ws if not present
      if (!ws.groupCode) {
        this.setUserGroup(ws);
      }
      
      if (ws.groupCode) {
        this.notifyGroup(ws.groupCode, {
          type: 'user_typing',
          data: typingData,
          timestamp: new Date().toISOString()
        }, ws.userId);
      }
    }
  }

  // Handle user stopped typing
  handleUserStoppedTyping(ws, typingData) {
    if (ws.userId && ws.groupCode) {
      this.notifyGroup(ws.groupCode, {
        type: 'user_stopped_typing',
        data: typingData,
        timestamp: new Date().toISOString()
      }, ws.userId);
    }
  }

  // Set user's group code for WebSocket
  async setUserGroup(ws) {
    try {
      const User = require('../models/User');
      const user = await User.findById(ws.userId);
      if (user && user.group_code) {
        ws.groupCode = user.group_code;
      }
    } catch (error) {
      console.error('Error setting user group for WebSocket:', error);
    }
  }

  // Chat-specific methods
  notifyChatMessage(groupCode, messageData, excludeUserId = null) {
    this.notifyGroup(groupCode, {
      type: 'chat_message',
      data: messageData,
      timestamp: new Date().toISOString()
    }, excludeUserId);
  }

  notifyUserTyping(groupCode, typingData, excludeUserId = null) {
    this.notifyGroup(groupCode, {
      type: 'user_typing',
      data: typingData,
      timestamp: new Date().toISOString()
    }, excludeUserId);
  }

  notifyUserOnline(userId, groupCode) {
    this.notifyGroup(groupCode, {
      type: 'user_online',
      data: { userId },
      timestamp: new Date().toISOString()
    });
  }

  notifyUserOffline(userId, groupCode) {
    this.notifyGroup(groupCode, {
      type: 'user_offline',
      data: { userId },
      timestamp: new Date().toISOString()
    });
  }
}

module.exports = new WebSocketService();
