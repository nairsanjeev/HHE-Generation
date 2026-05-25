// Export all types
export * from './hhe.js';
export * from './user.js';
export * from './agent.js';
export * from './escalation.js';
export * from './rlhf.js';

// Common Types
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  metadata?: {
    page?: number;
    limit?: number;
    total?: number;
    hasMore?: boolean;
  };
}

export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface SelectOption {
  value: string;
  label: string;
  description?: string;
  icon?: string;
  disabled?: boolean;
}

export interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  read: boolean;
  createdAt: Date;
  actionUrl?: string;
  metadata?: Record<string, unknown>;
}

export type NotificationType =
  | 'assignment'
  | 'approval_request'
  | 'approval_complete'
  | 'comment_mention'
  | 'document_update'
  | 'deadline_reminder'
  | 'system';

export interface CollaborationSession {
  id: string;
  documentId: string;
  participants: CollaborationParticipant[];
  startedAt: Date;
  lastActivityAt: Date;
}

export interface CollaborationParticipant {
  userId: string;
  userName: string;
  avatar?: string;
  cursorPosition?: CursorPosition;
  isActive: boolean;
  joinedAt: Date;
  lastSeenAt: Date;
  color: string;
}

export interface CursorPosition {
  sectionId: string;
  offset: number;
}

export interface RealTimeUpdate {
  type: 'content_change' | 'cursor_move' | 'selection_change' | 'comment_add' | 'presence_update';
  documentId: string;
  userId: string;
  payload: unknown;
  timestamp: Date;
}
