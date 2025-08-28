
const socketIo = require('socket.io');

class SocketService {
  constructor(server) {
    this.io = socketIo(server, {
      cors: {
        origin: "*",
        methods: ["GET", "POST"]
      }
    });
    
    this.setupEventHandlers();
  }

  setupEventHandlers() {
    this.io.on('connection', (socket) => {
      console.log('User connected:', socket.id);

      socket.on('join-group', (groupCode) => {
        socket.join(`group_${groupCode}`);
        console.log(`User ${socket.id} joined group ${groupCode}`);
      });

      socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
      });
    });
  }

  notifyGroup(groupCode, event, data) {
    this.io.to(`group_${groupCode}`).emit(event, data);
  }

  notifyUser(userId, event, data) {
    this.io.to(`user_${userId}`).emit(event, data);
  }
}

module.exports = SocketService;
