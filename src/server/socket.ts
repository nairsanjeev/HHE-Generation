// WebSocket Handler for Real-time Collaboration
import { Server as SocketIOServer, Socket } from 'socket.io';
import { CollaborationParticipant, RealTimeUpdate } from '../types/index.js';

interface DocumentRoom {
  documentId: string;
  participants: Map<string, CollaborationParticipant>;
}

const documentRooms = new Map<string, DocumentRoom>();

// Predefined colors for participants
const PARTICIPANT_COLORS = [
  '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
  '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
];

export function initializeSocketIO(io: SocketIOServer): void {
  io.on('connection', (socket: Socket) => {
    console.log(`Client connected: ${socket.id}`);

    // Join document room for collaboration
    socket.on('join-document', (data: { documentId: string; userId: string; userName: string; avatar?: string }) => {
      const { documentId, userId, userName, avatar } = data;
      
      socket.join(documentId);

      // Initialize room if not exists
      if (!documentRooms.has(documentId)) {
        documentRooms.set(documentId, {
          documentId,
          participants: new Map(),
        });
      }

      const room = documentRooms.get(documentId)!;
      const colorIndex = room.participants.size % PARTICIPANT_COLORS.length;

      const participant: CollaborationParticipant = {
        userId,
        userName,
        avatar,
        isActive: true,
        joinedAt: new Date(),
        lastSeenAt: new Date(),
        color: PARTICIPANT_COLORS[colorIndex],
      };

      room.participants.set(userId, participant);

      // Notify others in the room
      socket.to(documentId).emit('participant-joined', participant);

      // Send current participants to the new joiner
      socket.emit('participants-list', Array.from(room.participants.values()));

      console.log(`User ${userName} joined document ${documentId}`);
    });

    // Leave document room
    socket.on('leave-document', (data: { documentId: string; userId: string }) => {
      const { documentId, userId } = data;
      
      socket.leave(documentId);

      const room = documentRooms.get(documentId);
      if (room) {
        room.participants.delete(userId);
        socket.to(documentId).emit('participant-left', { userId });

        // Clean up empty rooms
        if (room.participants.size === 0) {
          documentRooms.delete(documentId);
        }
      }
    });

    // Cursor position update
    socket.on('cursor-update', (data: { documentId: string; userId: string; position: { sectionId: string; offset: number } }) => {
      const { documentId, userId, position } = data;
      
      const room = documentRooms.get(documentId);
      if (room && room.participants.has(userId)) {
        const participant = room.participants.get(userId)!;
        participant.cursorPosition = position;
        participant.lastSeenAt = new Date();
        
        socket.to(documentId).emit('cursor-moved', { userId, position, color: participant.color });
      }
    });

    // Content change
    socket.on('content-change', (data: { documentId: string; userId: string; sectionId: string; change: unknown }) => {
      const { documentId, userId, sectionId, change } = data;
      
      socket.to(documentId).emit('content-updated', {
        userId,
        sectionId,
        change,
        timestamp: new Date(),
      });
    });

    // Comment added
    socket.on('comment-add', (data: { documentId: string; userId: string; comment: unknown }) => {
      const { documentId, userId, comment } = data;
      
      socket.to(documentId).emit('comment-added', {
        userId,
        comment,
        timestamp: new Date(),
      });
    });

    // Comment resolved
    socket.on('comment-resolve', (data: { documentId: string; userId: string; commentId: string }) => {
      const { documentId, userId, commentId } = data;
      
      socket.to(documentId).emit('comment-resolved', {
        userId,
        commentId,
        timestamp: new Date(),
      });
    });

    // Agent progress update
    socket.on('subscribe-agent-progress', (data: { documentId: string }) => {
      socket.join(`agent-progress-${data.documentId}`);
    });

    // Typing indicator
    socket.on('typing-start', (data: { documentId: string; userId: string; sectionId: string }) => {
      socket.to(data.documentId).emit('user-typing', {
        userId: data.userId,
        sectionId: data.sectionId,
        isTyping: true,
      });
    });

    socket.on('typing-stop', (data: { documentId: string; userId: string; sectionId: string }) => {
      socket.to(data.documentId).emit('user-typing', {
        userId: data.userId,
        sectionId: data.sectionId,
        isTyping: false,
      });
    });

    // Disconnect handling
    socket.on('disconnect', () => {
      console.log(`Client disconnected: ${socket.id}`);
      
      // Remove participant from all rooms
      documentRooms.forEach((room, documentId) => {
        room.participants.forEach((participant, odUserId) => {
          // In a real app, you'd track socket.id to userId mapping
          // For now, we'll let explicit leave-document handle cleanup
        });
      });
    });
  });
}

// Helper to broadcast agent progress
export function broadcastAgentProgress(
  io: SocketIOServer,
  documentId: string,
  progress: {
    currentStep: string;
    progress: number;
    currentAgent?: string;
    status: string;
    message?: string;
  }
): void {
  io.to(`agent-progress-${documentId}`).emit('agent-progress', {
    documentId,
    ...progress,
    timestamp: new Date(),
  });
}
