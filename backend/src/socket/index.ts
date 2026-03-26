import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { logger } from '../utils/logger';
import { isMember } from '../modules/groups/groups.service';

let io: Server | null = null;

export function initSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: env.FRONTEND_URL,
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  // Authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.query.token;
    if (!token || typeof token !== 'string') {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, env.JWT_SECRET) as { userId: string; email: string };
      socket.data.user = decoded;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    logger.info({ userId: socket.data.user?.userId }, 'Socket connected');

    socket.on('group:join', async (data: { groupId: string }) => {
      try {
        const member = await isMember(data.groupId, socket.data.user.userId);
        if (member) {
          socket.join(`group:${data.groupId}`);
          logger.debug({ groupId: data.groupId, userId: socket.data.user.userId }, 'Joined group room');
        }
      } catch (err) {
        logger.error(err, 'Error joining group room');
      }
    });

    socket.on('group:leave', (data: { groupId: string }) => {
      socket.leave(`group:${data.groupId}`);
      logger.debug({ groupId: data.groupId }, 'Left group room');
    });

    socket.on('disconnect', () => {
      logger.info({ userId: socket.data.user?.userId }, 'Socket disconnected');
    });
  });

  return io;
}

export function getIO(): Server {
  if (!io) {
    throw new Error('Socket.IO not initialized');
  }
  return io;
}

export function setIO(server: Server): void {
  io = server;
}
