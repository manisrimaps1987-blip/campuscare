import type { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import mongoose from 'mongoose';
import { verifyAuthToken, parseCookies } from './utils/security.ts';
import { User } from './models/User.ts';
import { Complaint } from './models/Complaint.ts';

let ioInstance: SocketIOServer | null = null;

interface AuthedSocket extends Socket {
  userId?: string;
  userRole?: string;
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    path: '/socket.io',
    cors: {
      origin: (origin, callback) => {
        // Allow same-origin / preview iframe requests cleanly
        callback(null, origin || true);
      },
      credentials: true,
    },
  });

  io.use(async (socket: AuthedSocket, next) => {
    try {
      const authToken = socket.handshake.auth?.token as string | undefined;
      const cookies = parseCookies(socket.handshake.headers.cookie);
      const token = authToken || cookies.cc_token;

      if (!token) {
        return next(new Error('Unauthorized'));
      }

      const payload = verifyAuthToken(token);
      const user = await User.findById(payload.sub);
      if (!user || !user.isActive) {
        return next(new Error('Unauthorized'));
      }

      socket.userId = String(user._id);
      socket.userRole = user.role;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket: AuthedSocket) => {
    if (!socket.userId) {
      socket.disconnect();
      return;
    }

    socket.join(`user:${socket.userId}`);
    if (socket.userRole === 'admin') {
      socket.join('role:admin');
    }

    socket.on('join:complaint', async (complaintId: string) => {
      try {
        if (!complaintId || !mongoose.Types.ObjectId.isValid(complaintId)) return;
        const complaint = await Complaint.findById(complaintId).select('student assignedStaff');
        if (!complaint) return;

        const isOwner = String(complaint.student) === socket.userId;
        const isAssignedStaff =
          complaint.assignedStaff && String(complaint.assignedStaff) === socket.userId;
        const isAdmin = socket.userRole === 'admin';

        if (!isOwner && !isAssignedStaff && !isAdmin) {
          socket.emit('error:complaint_access', {
            message: 'Not authorized to join this complaint room.',
          });
          return;
        }

        socket.join(`complaint:${complaintId}`);
      } catch {
        // Ignore invalid room join attempts
      }
    });

    socket.on('leave:complaint', (complaintId: string) => {
      if (complaintId && typeof complaintId === 'string') {
        socket.leave(`complaint:${complaintId}`);
      }
    });
  });

  ioInstance = io;
  return io;
}

export function getIO(): SocketIOServer | null {
  return ioInstance;
}

export function emitNotificationToUser(userId: string, notification: unknown): void {
  if (!ioInstance) return;
  ioInstance.to(`user:${userId}`).emit('notification:new', notification);
}

export function emitComplaintCreatedToAdmins(complaint: unknown): void {
  if (!ioInstance) return;
  ioInstance.to('role:admin').emit('complaint:created', complaint);
}

export function emitComplaintUpdated(
  complaintId: string,
  payload: unknown,
  involvedUserIds: string[]
): void {
  if (!ioInstance) return;
  ioInstance.to(`complaint:${complaintId}`).emit('complaint:updated', payload);
  ioInstance.to('role:admin').emit('complaint:updated', payload);
  for (const uid of involvedUserIds) {
    if (uid) {
      ioInstance.to(`user:${uid}`).emit('complaint:updated', payload);
    }
  }
}

export function emitChatMessage(complaintId: string, message: unknown): void {
  if (!ioInstance) return;
  ioInstance.to(`complaint:${complaintId}`).emit('chat:message', message);
}
