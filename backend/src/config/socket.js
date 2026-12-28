import { Server } from 'socket.io';

let ioInstance = null;

export function initSocket(httpServer) {
  const allowedOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  ioInstance = new Server(httpServer, {
    cors: {
      origin: allowedOrigin.split(',').map((o) => o.trim()),
      credentials: true,
    },
  });

  ioInstance.on('connection', (socket) => {
    socket.on('join:role', (role) => {
      if (role) socket.join(`role:${role}`);
    });
    socket.on('join:user', (userId) => {
      if (userId) socket.join(`user:${userId}`);
    });
    socket.on('join:hostel', (hostelId) => {
      if (hostelId) socket.join(`hostel:${hostelId}`);
    });
    socket.on('disconnect', () => {});
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}

export function emitEvent(event, payload, rooms = []) {
  if (!ioInstance) return;
  if (rooms.length === 0) {
    ioInstance.emit(event, payload);
  } else {
    rooms.forEach((room) => ioInstance.to(room).emit(event, payload));
  }
}
