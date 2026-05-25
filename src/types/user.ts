// User and Authentication Types

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  name: string;  // Alias for fullName for compatibility
  role: UserRole;
  department: string;
  title: string;
  avatar?: string;
  permissions: Permission[];
  preferences: UserPreferences;
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
}

export type UserRole = 
  | 'mso'           // Medical Safety Officer
  | 'senior_mso'    // Senior Medical Safety Officer
  | 'manager'       // Safety Manager
  | 'director'      // Safety Director
  | 'admin'         // System Administrator
  | 'reviewer'      // Document Reviewer
  | 'auditor';      // Compliance Auditor

export type Permission =
  | 'document:create'
  | 'document:read'
  | 'document:update'
  | 'document:delete'
  | 'document:approve'
  | 'document:export'
  | 'document:archive'
  | 'comment:create'
  | 'comment:resolve'
  | 'workflow:manage'
  | 'user:manage'
  | 'system:configure'
  | 'audit:view';

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  notifications: NotificationPreferences;
  defaultView: 'list' | 'grid' | 'kanban';
  timezone: string;
  language: string;
}

export interface NotificationPreferences {
  email: boolean;
  inApp: boolean;
  desktop: boolean;
  assignmentAlerts: boolean;
  approvalAlerts: boolean;
  commentMentions: boolean;
  deadlineReminders: boolean;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  token?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface Session {
  id: string;
  userId: string;
  token: string;
  expiresAt: Date;
  createdAt: Date;
  ipAddress: string;
  userAgent: string;
}
