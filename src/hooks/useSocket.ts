import { useEffect, useRef, useCallback, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { User } from '../types';

interface CollaboratorPresence {
  userId: string;
  name: string;
  avatar?: string;
  activeSection?: string;
  cursor?: { line: number; column: number };
  lastActive: Date;
}

interface UseSocketOptions {
  documentId: string;
  user: User | null;
  onDocumentUpdate?: (document: unknown) => void;
  onCollaboratorJoin?: (collaborator: CollaboratorPresence) => void;
  onCollaboratorLeave?: (userId: string) => void;
  onCursorMove?: (userId: string, section: string, cursor?: { line: number; column: number }) => void;
  onCommentAdded?: (sectionKey: string, comment: unknown) => void;
}

export function useSocket(options: UseSocketOptions) {
  const {
    documentId,
    user,
    onDocumentUpdate,
    onCollaboratorJoin,
    onCollaboratorLeave,
    onCursorMove,
    onCommentAdded,
  } = options;

  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [collaborators, setCollaborators] = useState<CollaboratorPresence[]>([]);

  // Initialize socket connection
  useEffect(() => {
    if (!documentId || !user) return;

    const socket = io(window.location.origin, {
      path: '/socket.io',
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      // Join the document room
      socket.emit('join-document', { documentId, user });
    });

    socket.on('disconnect', () => {
      setIsConnected(false);
    });

    // Handle user joined
    socket.on('user-joined', (data: { user: CollaboratorPresence }) => {
      setCollaborators((prev) => {
        if (prev.find((c) => c.userId === data.user.userId)) return prev;
        return [...prev, { ...data.user, lastActive: new Date() }];
      });
      onCollaboratorJoin?.(data.user);
    });

    // Handle user left
    socket.on('user-left', (data: { userId: string }) => {
      setCollaborators((prev) => prev.filter((c) => c.userId !== data.userId));
      onCollaboratorLeave?.(data.userId);
    });

    // Handle document updates
    socket.on('document-updated', (data: { userId: string; document: unknown }) => {
      if (data.userId !== user.id) {
        onDocumentUpdate?.(data.document);
      }
    });

    // Handle cursor moves
    socket.on('cursor-update', (data: { userId: string; section: string; cursor?: { line: number; column: number } }) => {
      setCollaborators((prev) =>
        prev.map((c) =>
          c.userId === data.userId
            ? { ...c, activeSection: data.section, cursor: data.cursor, lastActive: new Date() }
            : c
        )
      );
      onCursorMove?.(data.userId, data.section, data.cursor);
    });

    // Handle new comments
    socket.on('new-comment', (data: { sectionKey: string; comment: unknown }) => {
      onCommentAdded?.(data.sectionKey, data.comment);
    });

    // Handle presence updates
    socket.on('presence-update', (data: { collaborators: CollaboratorPresence[] }) => {
      setCollaborators(data.collaborators.filter((c) => c.userId !== user.id));
    });

    return () => {
      socket.emit('leave-document', { documentId, userId: user.id });
      socket.disconnect();
    };
  }, [documentId, user, onDocumentUpdate, onCollaboratorJoin, onCollaboratorLeave, onCursorMove, onCommentAdded]);

  // Emit document change
  const emitDocumentChange = useCallback((document: unknown) => {
    if (socketRef.current && user) {
      socketRef.current.emit('document-change', {
        documentId,
        document,
        userId: user.id,
      });
    }
  }, [documentId, user]);

  // Emit cursor move
  const emitCursorMove = useCallback((section: string, cursor?: { line: number; column: number }) => {
    if (socketRef.current && user) {
      socketRef.current.emit('cursor-move', {
        documentId,
        userId: user.id,
        userName: user.fullName,
        section,
        cursor,
      });
    }
  }, [documentId, user]);

  // Emit comment
  const emitComment = useCallback((sectionKey: string, comment: unknown) => {
    if (socketRef.current) {
      socketRef.current.emit('add-comment', {
        documentId,
        sectionKey,
        comment,
      });
    }
  }, [documentId]);

  // Emit typing indicator
  const emitTyping = useCallback((section: string, isTyping: boolean) => {
    if (socketRef.current && user) {
      socketRef.current.emit('typing', {
        documentId,
        userId: user.id,
        userName: user.fullName,
        section,
        isTyping,
      });
    }
  }, [documentId, user]);

  return {
    isConnected,
    collaborators,
    emitDocumentChange,
    emitCursorMove,
    emitComment,
    emitTyping,
  };
}
