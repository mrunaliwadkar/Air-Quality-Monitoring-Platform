const socketIo = require('socket.io');

let io;

module.exports = {
  init: (server) => {
    io = socketIo(server, {
      cors: {
        origin: '*', // Locked down in production
        methods: ['GET', 'POST'],
      },
    });

    io.on('connection', (socket) => {
      console.log(`New client connected: ${socket.id}`);

      // Client requests to subscribe to live readings of a device
      socket.on('subscribe:device', ({ deviceId }) => {
        if (deviceId) {
          socket.join(`device:${deviceId}`);
          console.log(`Socket ${socket.id} joined room device:${deviceId}`);
        }
      });

      // Client requests to unsubscribe from live readings of a device
      socket.on('unsubscribe:device', ({ deviceId }) => {
        if (deviceId) {
          socket.leave(`device:${deviceId}`);
          console.log(`Socket ${socket.id} left room device:${deviceId}`);
        }
      });

      // Client joins user-specific room to receive custom alert notifications
      socket.on('subscribe:user', ({ userId }) => {
        if (userId) {
          socket.join(`user:${userId}`);
          console.log(`Socket ${socket.id} joined room user:${userId}`);
        }
      });

      socket.on('disconnect', () => {
        console.log(`Client disconnected: ${socket.id}`);
      });
    });

    return io;
  },

  getIo: () => {
    if (!io) {
      throw new Error('Socket.io has not been initialized!');
    }
    return io;
  },

  emitToDevice: (deviceId, event, data) => {
    if (io) {
      io.to(`device:${deviceId}`).emit(event, data);
    }
  },

  emitToUser: (userId, event, data) => {
    if (io) {
      io.to(`user:${userId}`).emit(event, data.toString ? data : data);
    }
  },
};
