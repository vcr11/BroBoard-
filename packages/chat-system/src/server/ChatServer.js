
const { Server } = require('socket.io');
const MessageProcessor = require('../services/MessageProcessor');
const ModerationService = require('../services/ModerationService');
const TypingIndicator = require('../services/TypingIndicator');

class ChatServer {
  constructor(httpServer, options = {}) {
    this.io = new Server(httpServer, {
      cors: {
        origin: options.allowedOrigins || ["http://localhost:3000", "http://localhost:3001"],
        methods: ["GET", "POST"]
      },
      ...options.socketOptions
    });

    this.messageProcessor = new MessageProcessor(options.messageOptions);
    this.moderationService = new ModerationService(options.moderationOptions);
    this.typingIndicator = new TypingIndicator();
    
    this.rooms = new Map(); // Room management
    this.userSessions = new Map(); // User session management
    this.messageHistory = new Map(); // In-memory message history
    
    this.setupEventHandlers();
    console.log('🚀 Chat Server initialized');
  }

  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log(`👤 User connected: ${socket.id}`);
      
      // Handle user authentication
      socket.on('authenticate', async (data) => {
        await this.handleAuthentication(socket, data);
      });

      // Handle joining rooms/groups
      socket.on('join_group', async (data) => {
        await this.handleJoinGroup(socket, data);
      });

      // Handle leaving rooms/groups
      socket.on('leave_group', async (data) => {
        await this.handleLeaveGroup(socket, data);
      });

      // Handle sending messages
      socket.on('send_message', async (data) => {
        await this.handleSendMessage(socket, data);
      });

      // Handle typing indicators
      socket.on('typing_start', (data) => {
        this.typingIndicator.startTyping(socket, data);
      });

      socket.on('typing_stop', (data) => {
        this.typingIndicator.stopTyping(socket, data);
      });

      // Handle message reactions
      socket.on('add_reaction', async (data) => {
        await this.handleAddReaction(socket, data);
      });

      // Handle message editing
      socket.on('edit_message', async (data) => {
        await this.handleEditMessage(socket, data);
      });

      // Handle message deletion
      socket.on('delete_message', async (data) => {
        await this.handleDeleteMessage(socket, data);
      });

      // Handle disconnection
      socket.on('disconnect', () => {
        this.handleDisconnection(socket);
      });
    });
  }

  async handleAuthentication(socket, data) {
    try {
      const { userId, token, userInfo } = data;
      
      // Verify token (integrate with your auth system)
      const isValid = await this.verifyToken(token);
      
      if (isValid) {
        socket.userId = userId;
        socket.userInfo = userInfo;
        
        this.userSessions.set(userId, {
          socketId: socket.id,
          socket: socket,
          userInfo: userInfo,
          connectedAt: new Date(),
          isOnline: true
        });

        socket.emit('authenticated', {
          success: true,
          userId: userId,
          message: 'Successfully authenticated'
        });

        console.log(`✅ User ${userId} authenticated successfully`);
      } else {
        socket.emit('authentication_failed', {
          success: false,
          message: 'Invalid token'
        });
      }
    } catch (error) {
      console.error('❌ Authentication error:', error);
      socket.emit('authentication_failed', {
        success: false,
        message: 'Authentication failed'
      });
    }
  }

  async handleJoinGroup(socket, data) {
    try {
      const { groupCode, userId } = data;
      
      if (!socket.userId) {
        socket.emit('error', { message: 'Not authenticated' });
        return;
      }

      // Join the room
      socket.join(groupCode);
      
      // Update room membership
      if (!this.rooms.has(groupCode)) {
        this.rooms.set(groupCode, new Set());
      }
      this.rooms.get(groupCode).add(userId);

      // Get recent message history
      const recentMessages = this.getRecentMessages(groupCode, 50);

      // Notify user they joined
      socket.emit('joined_group', {
        groupCode,
        recentMessages,
        memberCount: this.rooms.get(groupCode).size
      });

      // Notify other group members
      socket.to(groupCode).emit('user_joined', {
        userId,
        userInfo: socket.userInfo,
        timestamp: new Date()
      });

      console.log(`👥 User ${userId} joined group ${groupCode}`);
    } catch (error) {
      console.error('❌ Join group error:', error);
      socket.emit('error', { message: 'Failed to join group' });
    }
  }

  async handleLeaveGroup(socket, data) {
    try {
      const { groupCode, userId } = data;
      
      socket.leave(groupCode);
      
      if (this.rooms.has(groupCode)) {
        this.rooms.get(groupCode).delete(userId);
      }

      socket.to(groupCode).emit('user_left', {
        userId,
        userInfo: socket.userInfo,
        timestamp: new Date()
      });

      console.log(`👋 User ${userId} left group ${groupCode}`);
    } catch (error) {
      console.error('❌ Leave group error:', error);
    }
  }

  async handleSendMessage(socket, data) {
    try {
      const { groupCode, message, type = 'text', metadata = {} } = data;
      
      if (!socket.userId) {
        socket.emit('error', { message: 'Not authenticated' });
        return;
      }

      // Process and moderate message
      const processedMessage = await this.messageProcessor.processMessage(message, type);
      const moderationResult = await this.moderationService.moderateMessage(processedMessage);

      if (!moderationResult.approved) {
        socket.emit('message_rejected', {
          reason: moderationResult.reason,
          message: 'Message was rejected by moderation'
        });
        return;
      }

      // Create message object
      const messageObj = {
        id: this.generateMessageId(),
        userId: socket.userId,
        userInfo: socket.userInfo,
        content: processedMessage,
        type,
        metadata,
        groupCode,
        timestamp: new Date(),
        reactions: {},
        edited: false,
        deleted: false
      };

      // Store message in history
      this.storeMessage(groupCode, messageObj);

      // Broadcast message to group
      this.io.to(groupCode).emit('new_message', messageObj);

      console.log(`💬 Message sent in group ${groupCode} by user ${socket.userId}`);
    } catch (error) {
      console.error('❌ Send message error:', error);
      socket.emit('error', { message: 'Failed to send message' });
    }
  }

  async handleAddReaction(socket, data) {
    try {
      const { messageId, reaction, groupCode } = data;
      
      // Find and update message with reaction
      const messages = this.messageHistory.get(groupCode) || [];
      const messageIndex = messages.findIndex(msg => msg.id === messageId);
      
      if (messageIndex !== -1) {
        const message = messages[messageIndex];
        if (!message.reactions[reaction]) {
          message.reactions[reaction] = [];
        }
        
        if (!message.reactions[reaction].includes(socket.userId)) {
          message.reactions[reaction].push(socket.userId);
          
          this.io.to(groupCode).emit('reaction_added', {
            messageId,
            reaction,
            userId: socket.userId,
            reactions: message.reactions
          });
        }
      }
    } catch (error) {
      console.error('❌ Add reaction error:', error);
    }
  }

  handleDisconnection(socket) {
    if (socket.userId) {
      this.userSessions.delete(socket.userId);
      console.log(`👤 User ${socket.userId} disconnected`);
    }
  }

  // Utility methods
  async verifyToken(token) {
    // Implement your token verification logic here
    return true; // Placeholder
  }

  generateMessageId() {
    return `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  storeMessage(groupCode, message) {
    if (!this.messageHistory.has(groupCode)) {
      this.messageHistory.set(groupCode, []);
    }
    
    const messages = this.messageHistory.get(groupCode);
    messages.push(message);
    
    // Keep only last 1000 messages per group
    if (messages.length > 1000) {
      messages.splice(0, messages.length - 1000);
    }
  }

  getRecentMessages(groupCode, limit = 50) {
    const messages = this.messageHistory.get(groupCode) || [];
    return messages.slice(-limit);
  }

  // Get server stats
  getStats() {
    return {
      connectedUsers: this.userSessions.size,
      activeRooms: this.rooms.size,
      totalMessages: Array.from(this.messageHistory.values()).reduce((total, messages) => total + messages.length, 0),
      uptime: process.uptime()
    };
  }
}

module.exports = ChatServer;
