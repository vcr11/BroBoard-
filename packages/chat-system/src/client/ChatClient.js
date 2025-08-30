
const io = require('socket.io-client');

class ChatClient {
  constructor(serverUrl, options = {}) {
    this.serverUrl = serverUrl;
    this.options = {
      autoConnect: options.autoConnect !== false,
      reconnection: options.reconnection !== false,
      reconnectionAttempts: options.reconnectionAttempts || 5,
      reconnectionDelay: options.reconnectionDelay || 1000,
      ...options
    };
    
    this.socket = null;
    this.isConnected = false;
    this.eventHandlers = new Map();
    this.messageQueue = [];
    this.currentGroup = null;
    this.currentUser = null;
  }

  connect(token, userInfo) {
    try {
      this.socket = io(this.serverUrl, this.options);
      this.currentUser = userInfo;
      
      this.setupEventHandlers();
      
      this.socket.on('connect', () => {
        console.log('🔌 Connected to chat server');
        this.isConnected = true;
        this.authenticate(token, userInfo);
        this.processMessageQueue();
      });

      this.socket.on('disconnect', () => {
        console.log('🔌 Disconnected from chat server');
        this.isConnected = false;
      });

      return this;
    } catch (error) {
      console.error('Chat client connection error:', error);
      throw error;
    }
  }

  setupEventHandlers() {
    // Authentication
    this.socket.on('authenticated', (data) => {
      console.log('✅ Chat authentication successful');
      this.emit('authenticated', data);
    });

    this.socket.on('authentication_failed', (data) => {
      console.error('❌ Chat authentication failed:', data);
      this.emit('authentication_failed', data);
    });

    // Group management
    this.socket.on('joined_group', (data) => {
      this.currentGroup = data.groupCode;
      this.emit('joined_group', data);
    });

    this.socket.on('user_joined', (data) => {
      this.emit('user_joined', data);
    });

    this.socket.on('user_left', (data) => {
      this.emit('user_left', data);
    });

    // Messages
    this.socket.on('new_message', (data) => {
      this.emit('new_message', data);
    });

    this.socket.on('message_rejected', (data) => {
      this.emit('message_rejected', data);
    });

    this.socket.on('message_edited', (data) => {
      this.emit('message_edited', data);
    });

    this.socket.on('message_deleted', (data) => {
      this.emit('message_deleted', data);
    });

    // Reactions
    this.socket.on('reaction_added', (data) => {
      this.emit('reaction_added', data);
    });

    // Typing indicators
    this.socket.on('user_typing', (data) => {
      this.emit('user_typing', data);
    });

    this.socket.on('user_stopped_typing', (data) => {
      this.emit('user_stopped_typing', data);
    });

    // Online status
    this.socket.on('user_online', (data) => {
      this.emit('user_online', data);
    });

    this.socket.on('user_offline', (data) => {
      this.emit('user_offline', data);
    });

    // Errors
    this.socket.on('error', (data) => {
      console.error('Chat error:', data);
      this.emit('error', data);
    });
  }

  authenticate(token, userInfo) {
    if (this.socket && this.isConnected) {
      this.socket.emit('authenticate', {
        token,
        userId: userInfo.id,
        userInfo
      });
    }
  }

  joinGroup(groupCode) {
    if (this.socket && this.isConnected && this.currentUser) {
      this.socket.emit('join_group', {
        groupCode,
        userId: this.currentUser.id
      });
    } else {
      this.queueMessage('join_group', { groupCode, userId: this.currentUser?.id });
    }
  }

  leaveGroup(groupCode) {
    if (this.socket && this.isConnected && this.currentUser) {
      this.socket.emit('leave_group', {
        groupCode,
        userId: this.currentUser.id
      });
    }
  }

  sendMessage(message, type = 'text', metadata = {}) {
    const messageData = {
      groupCode: this.currentGroup,
      message,
      type,
      metadata
    };

    if (this.socket && this.isConnected) {
      this.socket.emit('send_message', messageData);
    } else {
      this.queueMessage('send_message', messageData);
    }
  }

  startTyping(channel = 'general') {
    if (this.socket && this.isConnected && this.currentUser && this.currentGroup) {
      this.socket.emit('typing_start', {
        userId: this.currentUser.id,
        userName: this.currentUser.name,
        groupCode: this.currentGroup,
        channel
      });
    }
  }

  stopTyping(channel = 'general') {
    if (this.socket && this.isConnected && this.currentUser && this.currentGroup) {
      this.socket.emit('typing_stop', {
        userId: this.currentUser.id,
        userName: this.currentUser.name,
        groupCode: this.currentGroup,
        channel
      });
    }
  }

  addReaction(messageId, reaction) {
    if (this.socket && this.isConnected && this.currentGroup) {
      this.socket.emit('add_reaction', {
        messageId,
        reaction,
        groupCode: this.currentGroup
      });
    }
  }

  editMessage(messageId, newText) {
    if (this.socket && this.isConnected && this.currentGroup) {
      this.socket.emit('edit_message', {
        messageId,
        newText,
        groupCode: this.currentGroup
      });
    }
  }

  deleteMessage(messageId) {
    if (this.socket && this.isConnected && this.currentGroup) {
      this.socket.emit('delete_message', {
        messageId,
        groupCode: this.currentGroup
      });
    }
  }

  queueMessage(event, data) {
    this.messageQueue.push({ event, data, timestamp: Date.now() });
  }

  processMessageQueue() {
    while (this.messageQueue.length > 0) {
      const { event, data } = this.messageQueue.shift();
      this.socket.emit(event, data);
    }
  }

  on(event, handler) {
    if (!this.eventHandlers.has(event)) {
      this.eventHandlers.set(event, new Set());
    }
    this.eventHandlers.get(event).add(handler);
  }

  off(event, handler) {
    if (this.eventHandlers.has(event)) {
      this.eventHandlers.get(event).delete(handler);
    }
  }

  emit(event, data) {
    if (this.eventHandlers.has(event)) {
      this.eventHandlers.get(event).forEach(handler => {
        try {
          handler(data);
        } catch (error) {
          console.error(`Error in event handler for ${event}:`, error);
        }
      });
    }
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
      this.currentGroup = null;
    }
  }

  getStatus() {
    return {
      connected: this.isConnected,
      currentGroup: this.currentGroup,
      currentUser: this.currentUser?.id,
      queuedMessages: this.messageQueue.length
    };
  }
}

module.exports = ChatClient;
